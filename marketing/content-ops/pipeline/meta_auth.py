"""Meta Graph API OAuth 2.0 Authentication, Page/Instagram Discovery, and Token Management.

Handles Facebook Login OAuth URL generation, authorization code exchange, short-to-long-lived
user token upgrade (60-day), Page Access Token & linked Instagram Business Account discovery,
appsecret_proof HMAC-SHA256 signing, and secure local token caching.
"""
from __future__ import annotations

import hashlib
import hmac
import json
import logging
import os
import time
from pathlib import Path
from typing import Any, Dict, List, Optional
from urllib.parse import urlencode
import requests

logger = logging.getLogger("meta_auth")

ROOT = Path(__file__).resolve().parents[3]
ENV_FILE = ROOT / "marketing/.env"
if ENV_FILE.exists():
    for _line in ENV_FILE.read_text().splitlines():
        _line = _line.strip()
        if _line and not _line.startswith("#") and "=" in _line:
            _k, _v = _line.split("=", 1)
            os.environ.setdefault(_k.strip(), _v.strip())

STATE_DIR = Path(__file__).resolve().parents[1] / "state"
TOKEN_CACHE_FILE = STATE_DIR / "meta_tokens.json"

DEFAULT_GRAPH_VERSION = "v25.0"
GRAPH_HOST = "https://graph.facebook.com"
OAUTH_DIALOG_HOST = "https://www.facebook.com"

DEFAULT_SCOPES = [
    "pages_show_list",
    "pages_read_engagement",
    "pages_manage_posts",
    "pages_manage_engagement",
    "pages_read_user_content",
    "read_insights",
    "instagram_basic",
    "instagram_content_publish",
    "instagram_manage_insights",
    "instagram_manage_comments",
    "business_management",
]

MESSAGING_SCOPES = [
    "pages_messaging",
    "instagram_manage_messages",
]


def get_graph_version() -> str:
    """Returns the configured Meta Graph API version (defaults to v25.0)."""
    ver = (os.getenv("META_GRAPH_VERSION") or DEFAULT_GRAPH_VERSION).strip()
    if not ver.startswith("v"):
        ver = f"v{ver}"
    return ver


def graph_url(path: str) -> str:
    """Constructs a full Graph API URL for the configured version."""
    clean = path.lstrip("/")
    return f"{GRAPH_HOST}/{get_graph_version()}/{clean}"


def _read_cached_tokens() -> Dict[str, Any]:
    if TOKEN_CACHE_FILE.exists():
        try:
            data = json.loads(TOKEN_CACHE_FILE.read_text())
            if isinstance(data, dict):
                return data
        except Exception:
            pass
    return {}


def get_app_credentials() -> tuple[Optional[str], Optional[str]]:
    """Retrieves Meta App ID and App Secret from environment or token cache."""
    app_id = os.getenv("META_APP_ID") or None
    app_secret = os.getenv("META_APP_SECRET") or None
    if not app_id or not app_secret:
        cached = _read_cached_tokens()
        app_id = app_id or cached.get("app_id")
        app_secret = app_secret or cached.get("app_secret")
    return app_id, app_secret


def compute_appsecret_proof(
    access_token: str,
    app_secret: Optional[str] = None,
) -> Optional[str]:
    """Computes HMAC-SHA256 appsecret_proof for server-to-server Graph API calls."""
    secret = app_secret
    if secret is None:
        _, secret = get_app_credentials()
    if not secret or not access_token:
        return None
    return hmac.new(
        secret.encode("utf-8"),
        access_token.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def get_page_credentials() -> Dict[str, Optional[str]]:
    """Retrieves Page ID, Page Access Token, and linked IG User ID from env or cache."""
    cached = _read_cached_tokens()
    page_id = os.getenv("META_PAGE_ID") or cached.get("page_id")
    page_token = (
        os.getenv("META_PAGE_ACCESS_TOKEN")
        or os.getenv("META_ACCESS_TOKEN")
        or cached.get("page_access_token")
    )
    ig_user_id = os.getenv("META_IG_USER_ID") or cached.get("ig_user_id")
    return {
        "page_id": page_id or None,
        "page_access_token": page_token or None,
        "ig_user_id": ig_user_id or None,
        "page_name": cached.get("page_name"),
        "ig_username": cached.get("ig_username"),
    }


def auth_params(access_token: Optional[str] = None) -> Dict[str, str]:
    """Returns query/body auth params with access_token and optional appsecret_proof."""
    token = access_token or get_page_credentials().get("page_access_token")
    if not token:
        raise ValueError(
            "Meta Page Access Token is not configured. Run `meta-auth` or set META_PAGE_ACCESS_TOKEN in marketing/.env."
        )
    params: Dict[str, str] = {"access_token": token}
    proof = compute_appsecret_proof(token)
    if proof:
        params["appsecret_proof"] = proof
    return params


def is_configured(require_ig: bool = False) -> bool:
    """Checks purely locally whether minimum Meta credentials are present."""
    creds = get_page_credentials()
    has_token = bool(creds.get("page_access_token"))
    has_page = bool(creds.get("page_id"))
    if not (has_token and has_page):
        return False
    if require_ig:
        return bool(creds.get("ig_user_id"))
    return True


def get_authorization_url(
    redirect_uri: str = "http://localhost:8080/callback",
    scopes: Optional[List[str]] = None,
    include_messaging: bool = False,
    state: Optional[str] = None,
) -> str:
    """Generates the Facebook Login OAuth 2.0 dialog URL."""
    app_id, _ = get_app_credentials()
    if not app_id:
        raise ValueError(
            "META_APP_ID is not configured in marketing/.env or environment."
        )

    effective_scopes = list(scopes or DEFAULT_SCOPES)
    if include_messaging:
        for sc in MESSAGING_SCOPES:
            if sc not in effective_scopes:
                effective_scopes.append(sc)

    params: Dict[str, str] = {
        "client_id": app_id,
        "redirect_uri": redirect_uri,
        "scope": ",".join(effective_scopes),
        "response_type": "code",
    }
    if state:
        params["state"] = state

    return f"{OAUTH_DIALOG_HOST}/{get_graph_version()}/dialog/oauth?{urlencode(params)}"


def _raise_for_graph_error(resp: requests.Response, context: str) -> None:
    if resp.ok:
        return
    msg = f"{context} failed: status={resp.status_code}"
    try:
        err = resp.json().get("error") or {}
        if err:
            msg += f" code={err.get('code')} subcode={err.get('error_subcode')} message={err.get('message')}"
    except Exception:
        pass
    logger.error(msg)
    raise RuntimeError(msg)


def exchange_for_long_lived_user_token(short_lived_token: str) -> Dict[str, Any]:
    """Exchanges a short-lived user token for a 60-day long-lived user token."""
    app_id, app_secret = get_app_credentials()
    if not app_id or not app_secret:
        raise ValueError("Missing META_APP_ID or META_APP_SECRET.")

    params = {
        "grant_type": "fb_exchange_token",
        "client_id": app_id,
        "client_secret": app_secret,
        "fb_exchange_token": short_lived_token.strip(),
    }
    resp = requests.get(graph_url("oauth/access_token"), params=params, timeout=15)
    _raise_for_graph_error(resp, "Long-lived user token exchange")
    data = resp.json()
    now = int(time.time())
    data["obtained_at"] = now
    if "expires_in" in data:
        data["expires_at"] = now + int(data["expires_in"])
    return data


def exchange_code_for_user_token(
    code: str,
    redirect_uri: str = "http://localhost:8080/callback",
) -> Dict[str, Any]:
    """Exchanges an OAuth authorization code for a user token and upgrades it to long-lived."""
    app_id, app_secret = get_app_credentials()
    if not app_id or not app_secret:
        raise ValueError("Missing META_APP_ID or META_APP_SECRET.")

    params = {
        "client_id": app_id,
        "client_secret": app_secret,
        "redirect_uri": redirect_uri,
        "code": code.strip(),
    }
    resp = requests.get(graph_url("oauth/access_token"), params=params, timeout=15)
    _raise_for_graph_error(resp, "OAuth code exchange")
    short_data = resp.json()
    short_token = short_data.get("access_token")
    if not short_token:
        raise RuntimeError("OAuth code exchange did not return access_token.")

    return exchange_for_long_lived_user_token(short_token)


def discover_pages_and_instagram(
    user_access_token: str,
    target_page_id: Optional[str] = None,
) -> Dict[str, Any]:
    """Lists managed Facebook Pages and selects the target page + linked IG Business Account."""
    params: Dict[str, str] = {
        "fields": "id,name,username,access_token,tasks,instagram_business_account{id,username,name,followers_count}",
        "access_token": user_access_token.strip(),
    }
    proof = compute_appsecret_proof(user_access_token.strip())
    if proof:
        params["appsecret_proof"] = proof

    resp = requests.get(graph_url("me/accounts"), params=params, timeout=15)
    _raise_for_graph_error(resp, "Page & Instagram discovery (/me/accounts)")
    pages = resp.json().get("data", [])
    if not pages:
        raise RuntimeError(
            "No Facebook Pages returned by /me/accounts. Ensure the user has admin/task access and granted pages_show_list."
        )

    desired_id = target_page_id or os.getenv("META_PAGE_ID") or None
    selected: Optional[Dict[str, Any]] = None
    if desired_id:
        for page in pages:
            if str(page.get("id")) == str(desired_id):
                selected = page
                break
        if selected is None:
            raise RuntimeError(f"Requested META_PAGE_ID {desired_id} was not found among managed Pages.")
    else:
        for page in pages:
            if page.get("instagram_business_account"):
                selected = page
                break
        if selected is None:
            selected = pages[0]

    ig = selected.get("instagram_business_account") or {}
    app_id, app_secret = get_app_credentials()

    token_bundle: Dict[str, Any] = {
        "graph_version": get_graph_version(),
        "user_access_token": user_access_token.strip(),
        "page_id": selected.get("id"),
        "page_name": selected.get("name"),
        "page_username": selected.get("username"),
        "page_access_token": selected.get("access_token"),
        "page_tasks": selected.get("tasks") or [],
        "ig_user_id": ig.get("id"),
        "ig_username": ig.get("username"),
        "ig_name": ig.get("name"),
        "ig_followers_count": ig.get("followers_count"),
        "obtained_at": int(time.time()),
        "available_pages": [
            {
                "id": p.get("id"),
                "name": p.get("name"),
                "ig_user_id": (p.get("instagram_business_account") or {}).get("id"),
                "ig_username": (p.get("instagram_business_account") or {}).get("username"),
            }
            for p in pages
        ],
    }
    if app_id:
        token_bundle["app_id"] = app_id
    if app_secret:
        token_bundle["app_secret"] = app_secret

    save_tokens(token_bundle)
    return token_bundle


def complete_oauth_flow(
    code: str,
    redirect_uri: str = "http://localhost:8080/callback",
    target_page_id: Optional[str] = None,
) -> Dict[str, Any]:
    """Completes code -> long-lived user token -> Page & IG discovery and saves state."""
    user_tokens = exchange_code_for_user_token(code=code, redirect_uri=redirect_uri)
    bundle = discover_pages_and_instagram(
        user_access_token=user_tokens["access_token"],
        target_page_id=target_page_id,
    )
    if "expires_at" in user_tokens:
        bundle["user_token_expires_at"] = user_tokens["expires_at"]
        save_tokens(bundle)
    return bundle


def bootstrap_from_user_token(
    token: str,
    target_page_id: Optional[str] = None,
) -> Dict[str, Any]:
    """Bootstraps Page + IG credentials from a User Access Token or System User Token."""
    clean_token = token.strip()
    app_id, app_secret = get_app_credentials()
    expires_at = None
    if app_id and app_secret:
        try:
            upgraded = exchange_for_long_lived_user_token(clean_token)
            clean_token = upgraded["access_token"]
            expires_at = upgraded.get("expires_at")
        except RuntimeError as exc:
            # System User tokens cannot be exchanged via fb_exchange_token and do not expire.
            logger.warning("Skipping long-lived user token exchange; using provided token directly: %s", exc)

    bundle = discover_pages_and_instagram(
        user_access_token=clean_token,
        target_page_id=target_page_id,
    )
    if expires_at:
        bundle["user_token_expires_at"] = expires_at
        save_tokens(bundle)
    return bundle


def run_local_server_auth(
    port: int = 8080,
    target_page_id: Optional[str] = None,
    include_messaging: bool = False,
) -> Dict[str, Any]:
    """Runs a local HTTP server on localhost:<port> to capture Facebook Login redirect automatically."""
    from http.server import BaseHTTPRequestHandler, HTTPServer
    from urllib.parse import parse_qs, urlparse
    import webbrowser

    redirect_uri = f"http://localhost:{port}/callback"
    auth_url = get_authorization_url(
        redirect_uri=redirect_uri,
        include_messaging=include_messaging,
    )

    captured: Dict[str, Optional[str]] = {}

    class OAuthCallbackHandler(BaseHTTPRequestHandler):
        def do_GET(self):
            parsed = urlparse(self.path)
            if parsed.path == "/callback":
                params = parse_qs(parsed.query)
                code = params.get("code", [None])[0]
                err = params.get("error_description", params.get("error", [None]))[0]
                if code:
                    captured["code"] = code
                    self.send_response(200)
                    self.send_header("Content-type", "text/html; charset=utf-8")
                    self.end_headers()
                    self.wfile.write(
                        b"<html><body style='font-family:sans-serif;text-align:center;padding:50px;background:#0a0a0a;color:#fff;'>"
                        b"<h2>Meta Graph Authorization Successful!</h2>"
                        b"<p>You can close this tab and return to the terminal.</p></body></html>"
                    )
                else:
                    captured["error"] = err or "missing_code"
                    self.send_response(400)
                    self.send_header("Content-type", "text/html; charset=utf-8")
                    self.end_headers()
                    self.wfile.write(b"Authorization failed or missing code in redirect.")
            else:
                self.send_response(404)
                self.end_headers()

        def log_message(self, format, *args):
            pass

    server = HTTPServer(("localhost", port), OAuthCallbackHandler)
    server.timeout = 180

    print(f"\n1. Open this URL in your browser to authorize Web3Chess Meta Graph access:\n\n   {auth_url}\n")
    print(f"Waiting for authorization callback on {redirect_uri}...")

    try:
        webbrowser.open(auth_url)
    except Exception:
        pass

    while "code" not in captured and "error" not in captured:
        server.handle_request()

    server.server_close()

    if captured.get("error"):
        raise RuntimeError(f"Meta OAuth redirect error: {captured['error']}")
    code = captured.get("code")
    if not code:
        raise RuntimeError("Failed to capture authorization code from browser redirect.")

    return complete_oauth_flow(
        code=code,
        redirect_uri=redirect_uri,
        target_page_id=target_page_id,
    )


def debug_token(token: Optional[str] = None) -> Dict[str, Any]:
    """Inspects token validity, scopes, and expiration via /debug_token."""
    app_id, app_secret = get_app_credentials()
    if not app_id or not app_secret:
        return {"available": False, "error": "missing_app_credentials"}

    target = token or get_page_credentials().get("page_access_token")
    if not target:
        return {"available": False, "error": "missing_token"}

    params = {
        "input_token": target,
        "access_token": f"{app_id}|{app_secret}",
    }
    resp = requests.get(graph_url("debug_token"), params=params, timeout=15)
    _raise_for_graph_error(resp, "Token debug inspection")
    data = resp.json().get("data") or {}
    return {
        "available": True,
        "app_id": data.get("app_id"),
        "type": data.get("type"),
        "is_valid": data.get("is_valid"),
        "expires_at": data.get("expires_at"),
        "data_access_expires_at": data.get("data_access_expires_at"),
        "scopes": data.get("scopes") or [],
    }


def save_tokens(tokens: Dict[str, Any]) -> None:
    """Persists Meta token state to marketing/content-ops/state/meta_tokens.json (chmod 600)."""
    STATE_DIR.mkdir(parents=True, exist_ok=True)
    existing = _read_cached_tokens()
    merged = {**existing, **tokens}
    TOKEN_CACHE_FILE.write_text(json.dumps(merged, indent=2) + "\n")
    try:
        os.chmod(TOKEN_CACHE_FILE, 0o600)
    except OSError:
        pass
