"""Regression checks for one-instance background service startup."""

import ast
from pathlib import Path
import pytest


def test_stripe_reconciliation_loop_is_started_once():
    """The reconciliation loop must not double-run external Stripe polling."""
    main_path = Path(__file__).parents[1] / "app" / "main.py"
    tree = ast.parse(main_path.read_text(encoding="utf-8"))

    calls = [
        node
        for node in ast.walk(tree)
        if isinstance(node, ast.Call)
        and isinstance(node.func, ast.Name)
        and node.func.id == "run_owned_services"
    ]

    assert len(calls) == 1


@pytest.mark.asyncio
async def test_disabled_owned_loops_stay_idle_instead_of_exiting_in_prod(monkeypatch):
    """Disabled services under run_owned_services must sleep, not return (exiting restarts the whole cohort)."""
    import asyncio
    from types import SimpleNamespace
    from app.services import deposit_crawler, solvency_service, stripe_reconciliation

    fake_settings = SimpleNamespace(
        TESTING=False,
        STRIPE_SECRET_KEY=None,
        MASTER_WALLET_ADDRESS="",
        TON_API_KEY="",
        SOLVENCY_ALERTS_ENABLED=False,
        GAS_FLOAT_ALERTS_ENABLED=False,
    )
    monkeypatch.setattr(stripe_reconciliation, "get_settings", lambda: fake_settings)
    monkeypatch.setattr(deposit_crawler, "get_settings", lambda: fake_settings)
    monkeypatch.setattr(solvency_service, "get_settings", lambda: fake_settings)

    for factory in (
        stripe_reconciliation.start_stripe_reconciliation_loop,
        deposit_crawler.start_deposit_crawler,
        solvency_service.start_solvency_alert_loop,
        solvency_service.start_gas_float_alert_loop,
    ):
        sleeps = []

        async def fake_sleep(seconds, _sleeps=sleeps):
            _sleeps.append(seconds)
            if seconds >= 3600:
                raise asyncio.CancelledError

        monkeypatch.setattr(asyncio, "sleep", fake_sleep)
        with pytest.raises(asyncio.CancelledError):
            await factory()
        assert 3600 in sleeps


@pytest.mark.asyncio
async def test_long_interval_loops_retry_shortly_after_transient_db_timeout(monkeypatch, caplog):
    import asyncio
    import logging
    from types import SimpleNamespace
    from app.core import database as db_mod
    from app.services import ledger_audit, subscription_service

    class FailingSession:
        async def __aenter__(self):
            raise TimeoutError()

        async def __aexit__(self, *args):
            return False

    monkeypatch.setattr(db_mod, "AsyncSessionLocal", lambda: FailingSession())
    monkeypatch.setattr(ledger_audit, "AsyncSessionLocal", lambda: FailingSession(), raising=False)

    for fn in (subscription_service.start_subscription_checker, ledger_audit.start_ledger_audit_loop):
        sleeps = []

        async def fake_sleep(seconds, _sleeps=sleeps):
            _sleeps.append(seconds)
            if len(_sleeps) >= 3:
                raise asyncio.CancelledError

        monkeypatch.setattr(asyncio, "sleep", fake_sleep)
        with caplog.at_level(logging.WARNING):
            with pytest.raises(asyncio.CancelledError):
                await fn()
        # Initial startup sleep, then 60s transient retry (not 6h/12h), then 60s again.
        assert sleeps[1:] == [60, 60]
