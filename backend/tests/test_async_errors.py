import asyncio
import socket
import logging
import pytest
import gc
import httpx
from app.core.async_errors import (
    LoopOutageMonitor,
    is_transient_infra_error,
    is_transient_network_error,
    install_asyncio_exception_handler,
)

def test_is_transient_network_error():
    # 1. socket.gaierror
    assert is_transient_network_error(socket.gaierror(-3, "Temporary failure in name resolution")) is True
    
    # 2. ConnectionResetError, etc.
    assert is_transient_network_error(ConnectionResetError()) is True
    assert is_transient_network_error(ConnectionRefusedError()) is True
    assert is_transient_network_error(BrokenPipeError()) is True
    
    # OSError with transient errno
    import errno
    assert is_transient_network_error(OSError(errno.ECONNRESET, "Connection reset")) is True
    assert is_transient_network_error(OSError(errno.ETIMEDOUT, "Timeout")) is True
    
    # Non-transient OSError
    assert is_transient_network_error(OSError(errno.EACCES, "Permission denied")) is False
    
    # 3. TimeoutError
    assert is_transient_network_error(asyncio.TimeoutError()) is True
    assert is_transient_network_error(TimeoutError()) is True
    
    # 4. httpx.TransportError
    assert is_transient_network_error(httpx.TransportError("Transport failed")) is True

def test_is_transient_network_error_false_for_general():
    assert is_transient_network_error(ValueError("Invalid value")) is False
    assert is_transient_network_error(RuntimeError("Runtime crash")) is False

@pytest.mark.asyncio
async def test_handler_logs_transient_at_warning(caplog):
    # Set caplog to capture WARNING and above
    caplog.set_level(logging.WARNING)
    
    loop = asyncio.get_running_loop()
    install_asyncio_exception_handler(loop)
    
    # Fetch installed handler
    handler = loop.get_exception_handler()
    assert handler is not None
    
    # Construct context with transient network error
    exc = socket.gaierror(-3, "DNS lookup failed")
    context = {
        "message": "Orphaned future crashed",
        "exception": exc,
        "future": asyncio.Future(),
    }
    
    # Invoke handler directly to ensure reliable execution in tests
    handler(loop, context)
    
    # Verify warning is logged, not error
    warnings = [r for r in caplog.records if r.levelname == "WARNING"]
    errors = [r for r in caplog.records if r.levelname == "ERROR"]
    
    assert len(warnings) == 1
    assert len(errors) == 0
    assert "Transient network error in async task/future" in warnings[0].message
    assert "gaierror: [Errno -3] DNS lookup failed" in warnings[0].message
    assert "Orphaned future crashed" in warnings[0].message
    assert warnings[0].name == "app.async_runtime"

@pytest.mark.asyncio
async def test_handler_logs_nontransient_at_error(caplog):
    caplog.set_level(logging.WARNING)
    
    loop = asyncio.get_running_loop()
    install_asyncio_exception_handler(loop)
    handler = loop.get_exception_handler()
    
    exc = ValueError("Fatal value error")
    context = {
        "message": "Task failed catastrophically",
        "exception": exc,
        "task": asyncio.current_task(),
    }
    
    handler(loop, context)
    
    warnings = [r for r in caplog.records if r.levelname == "WARNING"]
    errors = [r for r in caplog.records if r.levelname == "ERROR"]
    
    assert len(warnings) == 0
    assert len(errors) == 1
    assert errors[0].name == "app.async_runtime"
    
    # The first line of the logged error must start with the exception summary/type
    first_line = errors[0].message.split("\n")[0]
    assert "ValueError: Fatal value error" in first_line
    assert "Task failed catastrophically" in errors[0].message

@pytest.mark.asyncio
async def test_handler_fallback_on_internal_failure():
    loop = asyncio.get_running_loop()
    
    # Track default handler calls
    default_called = False
    def mock_default_handler(context):
        nonlocal default_called
        default_called = True
        
    loop.default_exception_handler = mock_default_handler
    install_asyncio_exception_handler(loop)
    handler = loop.get_exception_handler()
    
    # Passing context that causes internal failure (e.g. context is None or context.get throws)
    # Since we use dict methods on context, passing None will trigger an AttributeError inside handler
    handler(loop, None)
    
    assert default_called is True

@pytest.mark.asyncio
async def test_unretrieved_future_exception_warning_only(caplog):
    """End-to-end regression test for the production alert this fix was written for:

        Future exception was never retrieved
        future: <Future finished exception=gaierror(-3, 'Temporary failure in name resolution')>

    Unlike the tests above, this one does NOT call the handler directly — it lets
    asyncio's own Future destructor route the unretrieved exception, which is the
    only path that proves the handler is actually installed and wired up.
    """
    caplog.set_level(logging.WARNING)

    loop = asyncio.get_running_loop()
    install_asyncio_exception_handler(loop)

    # 1. Create a future, set a transient exception, then discard the reference.
    f = loop.create_future()
    f.set_exception(socket.gaierror(-3, "Temporary failure in name resolution"))
    del f

    # 2. Collect the future so its destructor reports the unretrieved exception,
    #    then yield so the loop can run the handler it schedules.
    gc.collect()
    await asyncio.sleep(0.01)
    gc.collect()
    await asyncio.sleep(0.01)

    # The exception must surface as a WARNING from our handler...
    warnings = [
        r for r in caplog.records
        if r.levelname == "WARNING" and r.name == "app.async_runtime"
    ]
    assert len(warnings) == 1, (
        "the orphaned-future gaierror did not reach app.async_runtime — the loop "
        f"exception handler is not installed. Captured: {[(r.name, r.levelname) for r in caplog.records]}"
    )
    assert "Transient network error in async task/future" in warnings[0].message
    assert "gaierror" in warnings[0].message

    # ...and must NOT page admins as an ERROR from any logger. An ERROR on the
    # `asyncio` logger specifically means the default handler ran instead of ours,
    # which is the exact production regression this guards.
    errors = [r for r in caplog.records if r.levelname == "ERROR"]
    assert errors == [], f"orphaned future paged as ERROR: {[(r.name, r.message) for r in errors]}"


def test_is_transient_infra_error_classifies_db_redis_and_unwraps():
    from sqlalchemy import exc as sa_exc
    from redis import exceptions as redis_exc
    from app.core.coordination import SharedStateUnavailable

    assert is_transient_infra_error(TimeoutError()) is True
    assert is_transient_infra_error(SharedStateUnavailable("busy")) is True
    assert is_transient_infra_error(redis_exc.ConnectionError("redis down")) is True
    assert is_transient_infra_error(sa_exc.OperationalError("SELECT 1", {}, TimeoutError())) is True
    assert is_transient_infra_error(sa_exc.ProgrammingError("BAD SQL", {}, ValueError("syntax"))) is False
    assert is_transient_infra_error(ValueError("bug")) is False


def test_loop_outage_monitor_gates_transient_and_alerts_bugs(caplog):
    test_log = logging.getLogger("tests.loop_monitor")
    monitor = LoopOutageMonitor("Sample loop", failures_before_alert=3, reminder_interval=2)

    with caplog.at_level(logging.INFO, logger=test_log.name):
        # Transient failures stay at WARNING until threshold, then alert on threshold + reminder.
        transient_results = [monitor.record_failure(test_log, TimeoutError()) for _ in range(5)]
        monitor.record_success(test_log)
        # Non-transient bugs alert immediately on the very first failure.
        bug_result = monitor.record_failure(test_log, ValueError("unexpected state"))

    assert transient_results == [True] * 5
    assert bug_result is False

    records = [r for r in caplog.records if r.name == test_log.name]
    warnings = [r for r in records if r.levelno == logging.WARNING]
    errors = [r for r in records if r.levelno == logging.ERROR]
    infos = [r for r in records if r.levelno == logging.INFO]

    assert len(warnings) == 3  # failures 1, 2, and 4
    assert [e.getMessage().splitlines()[0] for e in errors] == [
        "Sample loop sustained outage",
        "Sample loop sustained outage",
        "Sample loop failed: ValueError: unexpected state",
    ]
    assert len(infos) == 1 and "recovered after 5 consecutive failed tick(s)" in infos[0].getMessage()


def test_asyncpg_engine_configures_connect_and_command_timeouts(monkeypatch):
    from unittest.mock import MagicMock
    from app.core import database as db_mod

    captured = {}

    def fake_create_engine(url, **kwargs):
        captured["url"] = url
        captured["kwargs"] = kwargs
        return MagicMock()

    monkeypatch.setattr(db_mod, "create_async_engine", fake_create_engine)
    db_mod._build_async_engine("postgresql+asyncpg://user:pw@postgres.railway.internal/railway")

    assert captured["kwargs"]["connect_args"] == {
        "timeout": db_mod.settings.DB_CONNECT_TIMEOUT_SECONDS,
        "command_timeout": db_mod.settings.DB_COMMAND_TIMEOUT_SECONDS,
    }
