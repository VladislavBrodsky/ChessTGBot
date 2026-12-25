import logging
import asyncio
import socket
import errno
import asyncpg
import httpx
from redis import exceptions as redis_exceptions
from sqlalchemy import exc as sa_exc
from app.core.coordination import SharedStateUnavailable
from app.core.logger import exception_summary

logger = logging.getLogger("app.async_runtime")

_TRANSIENT_INFRA_TYPES = (
    SharedStateUnavailable,
    sa_exc.OperationalError,
    sa_exc.InterfaceError,
    sa_exc.TimeoutError,
    asyncpg.PostgresConnectionError,
    asyncpg.InterfaceError,
    asyncpg.TooManyConnectionsError,
    redis_exceptions.ConnectionError,
    redis_exceptions.TimeoutError,
    redis_exceptions.BusyLoadingError,
)


def is_transient_network_error(exc: BaseException) -> bool:
    """True for transient network errors (DNS failures, connection drops, socket timeouts)
    that occur on orphaned tasks/futures and should be logged as warnings instead of paging admins.
    """
    if isinstance(exc, socket.gaierror):
        return True

    if isinstance(exc, (ConnectionResetError, ConnectionRefusedError, BrokenPipeError)):
        return True

    if isinstance(exc, OSError):
        # Transient socket/OS error codes
        transient_errnos = {
            errno.ECONNRESET,
            errno.ECONNREFUSED,
            errno.EPIPE,
            errno.ETIMEDOUT,
            errno.EHOSTUNREACH,
            errno.ENETUNREACH,
        }
        if exc.errno in transient_errnos:
            return True

    if isinstance(exc, (asyncio.TimeoutError, TimeoutError)):
        return True

    if isinstance(exc, httpx.TransportError):
        return True

    return False


def is_transient_infra_error(exc: BaseException) -> bool:
    """True for transient network, DB connectivity, pool/connect timeout, or Redis lock errors."""
    seen: set[int] = set()
    stack: list[BaseException] = [exc]
    while stack:
        current = stack.pop()
        if id(current) in seen:
            continue
        seen.add(id(current))
        if is_transient_network_error(current) or isinstance(current, _TRANSIENT_INFRA_TYPES):
            return True
        for attr in ("orig", "__cause__", "__context__"):
            nested = getattr(current, attr, None)
            if isinstance(nested, BaseException) and id(nested) not in seen:
                stack.append(nested)
    return False


class LoopOutageMonitor:
    """Gates admin alerts so transient infra blips warn first and alert only when sustained."""

    def __init__(
        self,
        service_name: str,
        *,
        failures_before_alert: int = 5,
        reminder_interval: int = 15,
    ):
        self.service_name = service_name
        self.failures_before_alert = max(1, failures_before_alert)
        self.reminder_interval = max(1, reminder_interval)
        self.consecutive_failures = 0

    def record_success(self, log: logging.Logger) -> None:
        if self.consecutive_failures:
            log.info(
                "%s recovered after %s consecutive failed tick(s).",
                self.service_name,
                self.consecutive_failures,
            )
            self.consecutive_failures = 0

    def record_failure(self, log: logging.Logger, exc: BaseException) -> bool:
        """Log failure and gate alerts for transient infra errors. Returns True if transient."""
        summary = exception_summary(exc)
        if not is_transient_infra_error(exc):
            log.error("%s failed: %s", self.service_name, summary, exc_info=exc)
            return False

        self.consecutive_failures += 1
        past = self.consecutive_failures - self.failures_before_alert
        if past >= 0 and past % self.reminder_interval == 0:
            # First line is the alert-dedupe fingerprint: keep it stable across reminders.
            log.error(
                "%s sustained outage\nConsecutive failures: %s\nLast error: %s",
                self.service_name,
                self.consecutive_failures,
                summary,
                exc_info=exc,
            )
        else:
            log.warning(
                "%s transient error (%s/%s before alerting): %s",
                self.service_name,
                self.consecutive_failures,
                self.failures_before_alert,
                summary,
            )
        return True

def install_asyncio_exception_handler(loop: asyncio.AbstractEventLoop):
    """Installs a custom exception handler on the asyncio loop to route transient errors
    on orphaned futures to WARNING and non-transient errors to ERROR (which alerts admins).
    """
    def handler(loop, context):
        try:
            exc = context.get("exception")
            message = context.get("message", "Unhandled exception in event loop")
            future = context.get("future")
            task = context.get("task")

            ref = task or future
            ref_repr = repr(ref) if ref else "None"

            if exc is not None:
                if is_transient_network_error(exc):
                    # Transient error: log as warning
                    summary = exception_summary(exc)
                    logger.warning(
                        f"Transient network error in async task/future: {summary}\n"
                        f"Message: {message}\n"
                        f"Future/Task: {ref_repr}"
                    )
                else:
                    # Non-transient error: log as error with exc_info so it pages admins
                    summary = exception_summary(exc)
                    logger.error(
                        f"Unhandled error in async task/future: {summary}\n"
                        f"Message: {message}\n"
                        f"Future/Task: {ref_repr}",
                        exc_info=exc
                    )
            else:
                # No exception in context (message only)
                logger.error(
                    f"Unhandled async loop message: {message}\n"
                    f"Future/Task: {ref_repr}"
                )
        except Exception:
            # Fall back to default handler if custom handler itself crashes
            try:
                loop.default_exception_handler(context)
            except Exception:
                pass

    loop.set_exception_handler(handler)
