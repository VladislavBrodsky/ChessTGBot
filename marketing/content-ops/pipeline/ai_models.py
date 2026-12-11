"""One door for every Claude call in content-ops: model roster (main / emergency / premium) plus a usage ledger.

Every attempt is appended to state/ai_usage.jsonl with model, outcome, latency, tokens and cost, so
`ai_report.py` can compare models on speed, cost, reliability and (joined with post views) results.

Failover policy:
- refusal  -> handled server-side by `fallbacks` (routed by refusal category); never retried on emergency.
- overload / rate limit / 5xx / network / retired model on main -> one attempt on the emergency model.
- anything else (bad request, auth) -> raised as is.
"""
from __future__ import annotations

import json
import os
import time
from datetime import datetime, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
CONFIG_PATH = HERE / "ai_models.json"
USAGE_LOG = Path(os.environ.get("W3_AI_USAGE_LOG", HERE.parent / "state" / "ai_usage.jsonl"))
FALLBACK_BETA = "server-side-fallback-2026-07-01"
EMERGENCY_STATUS = {404, 408, 429, 500, 502, 503, 504, 529}


def config() -> dict:
    return json.loads(CONFIG_PATH.read_text())


def role(name: str) -> dict:
    """Resolved {model, effort} for a role; env overrides apply to main."""
    spec = dict(config()["roles"][name])
    if name == "main":
        spec["model"] = os.environ.get("W3_WRITER_MODEL", spec["model"])
        spec["effort"] = os.environ.get("W3_WRITER_EFFORT", spec["effort"])
    return spec


def load_env(path: Path = HERE.parents[1] / ".env") -> None:
    """Fill env vars from marketing/.env; an exported-but-empty var (some shells export ANTHROPIC_API_KEY="") is filled too."""
    if path.exists():
        for line in path.read_text().splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, value = (part.strip() for part in line.split("=", 1))
                if value and not os.environ.get(key):
                    os.environ[key] = value


def configured() -> bool:
    return bool(os.environ.get("ANTHROPIC_API_KEY") or os.environ.get("ANTHROPIC_AUTH_TOKEN"))


def _tokens(usage) -> dict:
    get = lambda k: int(getattr(usage, k, 0) or 0)
    return {"input": get("input_tokens"), "output": get("output_tokens"),
            "cache_read": get("cache_read_input_tokens"), "cache_write": get("cache_creation_input_tokens")}


def cost_usd(model: str, tokens: dict) -> float | None:
    price = config()["pricing_usd_per_mtok"].get(model)
    if not price:
        return None
    usd = (tokens["input"] * price["input"] + tokens["output"] * price["output"]
           + tokens["cache_read"] * price["cache_read"] + tokens["cache_write"] * price["input"] * 1.25)
    return round(usd / 1_000_000, 6)


def _record(row: dict) -> None:
    USAGE_LOG.parent.mkdir(parents=True, exist_ok=True)
    with USAGE_LOG.open("a") as fh:
        fh.write(json.dumps(row, ensure_ascii=False) + "\n")


def _served_fallback(usage) -> bool:
    return any(getattr(it, "type", None) == "fallback_message" for it in (getattr(usage, "iterations", None) or []))


def _attempt(client, role_name: str, spec: dict, task: str, ref: str | None, request: dict, output_format: dict | None = None):
    started = time.monotonic()
    row = {"at": datetime.now(timezone.utc).isoformat(timespec="seconds"), "task": task, "ref": ref,
           "role": role_name, "model_requested": spec["model"], "effort": spec["effort"]}
    try:
        response = client.beta.messages.create(
            model=spec["model"], betas=[FALLBACK_BETA], fallbacks=config().get("server_fallback", "default"),
            output_config={"effort": spec["effort"], **({"format": output_format} if output_format else {})}, **request)
    except Exception as exc:
        row.update(outcome="error", latency_s=round(time.monotonic() - started, 2),
                   error=f"{type(exc).__name__}: {getattr(exc, 'status_code', '')}".rstrip(": "))
        _record(row)
        raise
    latency = time.monotonic() - started
    tokens = _tokens(response.usage)
    served = getattr(response, "model", spec["model"])
    row.update(model_served=served, server_fallback=_served_fallback(response.usage),
               stop_reason=response.stop_reason,
               outcome="refused" if response.stop_reason == "refusal" else "truncated" if response.stop_reason == "max_tokens" else "ok",
               latency_s=round(latency, 2), out_tok_per_s=round(tokens["output"] / latency, 1) if latency > 0 else None,
               tokens=tokens, cost_usd=cost_usd(served, tokens), request_id=getattr(response, "_request_id", None))
    _record(row)
    return response, row


def _emergency_worthy(exc: Exception) -> bool:
    import anthropic
    if isinstance(exc, anthropic.APIConnectionError):  # includes timeouts
        return True
    return isinstance(exc, anthropic.APIStatusError) and exc.status_code in EMERGENCY_STATUS


def create(*, task: str, messages: list, system=None, max_tokens: int = 16000, ref: str | None = None,
           role_name: str = "main", output_format: dict | None = None):
    """Messages API call with roster failover and ledger. Returns (response, ledger_row)."""
    import anthropic

    cfg = config()
    request = {"max_tokens": max_tokens, "messages": messages, **({"system": system} if system else {})}
    client = anthropic.Anthropic(max_retries=cfg.get("main_max_retries", 2), timeout=float(os.environ.get("W3_AI_TIMEOUT") or cfg.get("timeout_seconds", 300)))
    try:
        return _attempt(client, role_name, role(role_name), task, ref, request, output_format)
    except Exception as exc:
        if role_name == "emergency" or not _emergency_worthy(exc):
            raise
    return _attempt(client, "emergency", role("emergency"), task, ref, request, output_format)
