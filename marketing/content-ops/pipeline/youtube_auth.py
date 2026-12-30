"""YouTube OAuth 2.0 Authentication and Token Management.

Handles generating authorization URLs, code-to-token exchanges, token caching,
and seamless background access token refresh for automated publishing and analytics.
"""
from __future__ import annotations

import json
import logging
import os
import time
from pathlib import Path
from typing import Any, Dict, List, Optional
from urllib.parse import urlencode
import requests

logger = logging.getLogger("youtube_auth")

ROOT = Path(__file__).resolve().parents[3]
ENV_FILE = ROOT / "marketing/.env"
if ENV_FILE.exists():
    for line in ENV_FILE.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip())

STATE_DIR = Path(__file__).resolve().parents[1] / "state"
TOKEN_CACHE_FILE = STATE_DIR / "youtube_tokens.json"

AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth"
TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token"

DEFAULT_SCOPES = [
    "https://www.googleapis.com/auth/youtube.upload",
    "https://www.googleapis.com/auth/youtube",
    "https://www.googleapis.com/auth/youtube.force-ssl",
    "https://www.googleapis.com/auth/youtube.readonly",
    "https://www.googleapis.com/auth/yt-analytics.readonly",
]


def has_scope(required_scope: str) -> bool:
    """Returns True when the cached token metadata explicitly lists required_scope (or no scope metadata is recorded)."""
    if not TOKEN_CACHE_FILE.exists():
        return True
    try:
        data = json.loads(TOKEN_CACHE_FILE.read_text())
        scope_str = str(data.get("scope") or "").strip()
        if not scope_str:
            return True
        return required_scope in scope_str.split()
    except Exception:
        return True


def get_client_credentials() -> tuple[Optional[str], Optional[str]]:
    """Retrieves client ID and client secret from environment or token cache."""
    client_id = os.getenv("YOUTUBE_CLIENT_ID")
    client_secret = os.getenv("YOUTUBE_CLIENT_SECRET")

    if not client_id or not client_secret:
        if TOKEN_CACHE_FILE.exists():
            try:
                data = json.loads(TOKEN_CACHE_FILE.read_text())
                client_id = client_id or data.get("client_id")
                client_secret = client_secret or data.get("client_secret")
            except Exception:
                pass

    return client_id, client_secret


def is_configured() -> bool:
    """Checks if minimum credentials (client_id, secret, and refresh token) are present."""
    client_id, client_secret = get_client_credentials()
    refresh_token = get_refresh_token()
    return bool(client_id and client_secret and refresh_token)


def get_refresh_token() -> Optional[str]:
    """Retrieves the refresh token from env or cached state."""
    token = os.getenv("YOUTUBE_REFRESH_TOKEN")
    if token:
        return token
    if TOKEN_CACHE_FILE.exists():
        try:
            data = json.loads(TOKEN_CACHE_FILE.read_text())
            return data.get("refresh_token")
        except Exception:
            pass
    return None


def get_authorization_url(
    redirect_uri: str = "urn:ietf:wg:oauth:2.0:oob",
    scopes: Optional[List[str]] = None,
) -> str:
    """Generates the Google OAuth 2.0 consent URL."""
    client_id, _ = get_client_credentials()
    if not client_id:
        raise ValueError(
            "YOUTUBE_CLIENT_ID is not configured in marketing/.env or environment."
        )

    scope_str = " ".join(scopes or DEFAULT_SCOPES)
    params = {
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": scope_str,
        "access_type": "offline",
        "prompt": "consent",
    }
    return f"{AUTH_ENDPOINT}?{urlencode(params)}"


def exchange_code_for_tokens(
    code: str,
    redirect_uri: str = "urn:ietf:wg:oauth:2.0:oob",
) -> Dict[str, Any]:
    """Exchanges an authorization code for access and refresh tokens, saving them."""
    client_id, client_secret = get_client_credentials()
    if not client_id or not client_secret:
        raise ValueError("Missing YOUTUBE_CLIENT_ID or YOUTUBE_CLIENT_SECRET.")

    payload = {
        "code": code.strip(),
        "client_id": client_id,
        "client_secret": client_secret,
        "redirect_uri": redirect_uri,
        "grant_type": "authorization_code",
    }

    resp = requests.post(TOKEN_ENDPOINT, data=payload, timeout=30)
    if not resp.ok:
        logger.error("Token exchange failed: status=%s body=%s", resp.status_code, resp.text)
        resp.raise_for_status()

    tokens = resp.json()
    tokens["client_id"] = client_id
    tokens["client_secret"] = client_secret
    tokens["obtained_at"] = int(time.time())
    if "expires_in" in tokens:
        tokens["expires_at"] = tokens["obtained_at"] + int(tokens["expires_in"])
    if tokens.get("refresh_token_expires_in") is not None:
        tokens["refresh_token_expires_at"] = tokens["obtained_at"] + int(tokens["refresh_token_expires_in"])
    else:
        tokens["refresh_token_expires_in"] = None
        tokens["refresh_token_expires_at"] = None

    save_tokens(tokens)
    return tokens


def refresh_access_token(refresh_token: Optional[str] = None) -> Dict[str, Any]:
    """Refreshes the access token using the refresh token."""
    client_id, client_secret = get_client_credentials()
    token = refresh_token or get_refresh_token()
    if not client_id or not client_secret or not token:
        raise ValueError(
            "Missing credentials to refresh token (client_id, client_secret, refresh_token required)."
        )

    payload = {
        "client_id": client_id,
        "client_secret": client_secret,
        "refresh_token": token,
        "grant_type": "refresh_token",
    }

    resp = requests.post(TOKEN_ENDPOINT, data=payload, timeout=30)
    if not resp.ok:
        logger.error("Token refresh failed: status=%s body=%s", resp.status_code, resp.text)
        resp.raise_for_status()

    data = resp.json()
    data["refresh_token"] = token
    data["client_id"] = client_id
    data["client_secret"] = client_secret
    data["obtained_at"] = int(time.time())
    if "expires_in" in data:
        data["expires_at"] = data["obtained_at"] + int(data["expires_in"])
    if data.get("refresh_token_expires_in") is not None:
        data["refresh_token_expires_at"] = data["obtained_at"] + int(data["refresh_token_expires_in"])
    else:
        # Google omits refresh_token_expires_in once the OAuth app is in Production (non-expiring grant).
        data["refresh_token_expires_in"] = None
        data["refresh_token_expires_at"] = None

    save_tokens(data)
    return data


def run_local_server_auth(port: int = 8080) -> Dict[str, Any]:
    """Runs a local temporary HTTP server on localhost:<port> to capture the OAuth redirect code automatically."""
    from http.server import HTTPServer, BaseHTTPRequestHandler
    from urllib.parse import urlparse, parse_qs
    import webbrowser

    redirect_uri = f"http://localhost:{port}/callback"
    auth_url = get_authorization_url(redirect_uri=redirect_uri)

    captured_code = {}

    class OAuthCallbackHandler(BaseHTTPRequestHandler):
        def do_GET(self):
            parsed = urlparse(self.path)
            if parsed.path == "/callback":
                params = parse_qs(parsed.query)
                code = params.get("code", [None])[0]
                if code:
                    captured_code["code"] = code
                    self.send_response(200)
                    self.send_header("Content-type", "text/html; charset=utf-8")
                    self.end_headers()
                    self.wfile.write(b"<html><body style='font-family:sans-serif;text-align:center;padding:50px;background:#0a0a0a;color:#fff;'><h2>YouTube Authorization Successful!</h2><p>You can close this tab and return to the terminal.</p></body></html>")
                else:
                    self.send_response(400)
                    self.end_headers()
                    self.wfile.write(b"Missing authorization code in redirect.")
            else:
                self.send_response(404)
                self.end_headers()

        def log_message(self, format, *args):
            pass

    import socket
    import subprocess
    import sys

    class DualStackHTTPServer(HTTPServer):
        address_family = socket.AF_INET6

        def server_bind(self):
            self.socket.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 0)
            super().server_bind()

    try:
        server: HTTPServer = DualStackHTTPServer(("::", port), OAuthCallbackHandler)
    except OSError:
        server = HTTPServer(("127.0.0.1", port), OAuthCallbackHandler)
    server.timeout = 120

    print(f"\n1. Open this URL in your browser to authorize:\n\n   {auth_url}\n")
    print(f"Waiting for authorization callback on {redirect_uri}...")

    try:
        if sys.platform == "darwin":
            subprocess.Popen(["/usr/bin/open", auth_url])
        else:
            webbrowser.open(auth_url)
    except Exception:
        pass

    while "code" not in captured_code:
        server.handle_request()

    server.server_close()

    code = captured_code.get("code")
    if not code:
        raise RuntimeError("Failed to capture authorization code from browser redirect.")

    return exchange_code_for_tokens(code, redirect_uri=redirect_uri)


def save_tokens(tokens: Dict[str, Any]) -> None:
    """Persists token state to marketing/content-ops/state/youtube_tokens.json."""
    STATE_DIR.mkdir(parents=True, exist_ok=True)
    existing = {}
    if TOKEN_CACHE_FILE.exists():
        try:
            existing = json.loads(TOKEN_CACHE_FILE.read_text())
        except Exception:
            existing = {}

    merged = {**existing, **tokens}
    TOKEN_CACHE_FILE.write_text(json.dumps(merged, indent=2) + "\n")


def get_access_token() -> str:
    """Returns a valid access token, auto-refreshing if expired or nearing expiry."""
    cached = {}
    if TOKEN_CACHE_FILE.exists():
        try:
            cached = json.loads(TOKEN_CACHE_FILE.read_text())
        except Exception:
            cached = {}

    access_token = cached.get("access_token")
    expires_at = cached.get("expires_at", 0)
    now = int(time.time())

    # If token exists and has >60 seconds of life remaining, return it
    if access_token and expires_at - now > 60:
        return access_token

    # Otherwise refresh
    new_tokens = refresh_access_token()
    return new_tokens["access_token"]


def token_health() -> Dict[str, Any]:
    """Reports local OAuth token metadata and warns before Google's 7-day Testing-mode refresh token expires."""
    now = int(time.time())
    cached: Dict[str, Any] = {}
    if TOKEN_CACHE_FILE.exists():
        try:
            cached = json.loads(TOKEN_CACHE_FILE.read_text())
        except Exception:
            cached = {}
    obtained_at = int(cached.get("obtained_at") or 0)
    expires_at = int(cached.get("expires_at") or 0)
    refresh_expires_at = cached.get("refresh_token_expires_at")
    if refresh_expires_at is None and cached.get("refresh_token_expires_in") is not None and obtained_at:
        refresh_expires_at = obtained_at + int(cached["refresh_token_expires_in"])
    refresh_remaining_s = (int(refresh_expires_at) - now) if refresh_expires_at is not None else None
    can_comment = has_scope("https://www.googleapis.com/auth/youtube.force-ssl") or has_scope(
        "https://www.googleapis.com/auth/youtube"
    )
    warning = None
    if refresh_remaining_s is not None:
        if refresh_remaining_s <= 0:
            warning = (
                "YouTube OAuth refresh token has EXPIRED (Testing app 7-day limit). "
                "Switch Google Cloud OAuth Consent Screen to 'In Production' and run `daily.py youtube-auth --local`."
            )
        elif refresh_remaining_s < 48 * 3600:
            hrs = round(refresh_remaining_s / 3600, 1)
            warning = (
                f"YouTube OAuth refresh token expires in {hrs}h (Google Testing-mode 7-day limit). "
                "Publish OAuth app to Production in Google Cloud Console and re-auth via `daily.py youtube-auth --local`."
            )
    return {
        "configured": is_configured(),
        "has_refresh_token": bool(get_refresh_token()),
        "access_expires_in_s": (expires_at - now) if expires_at else None,
        "refresh_expires_in_s": refresh_remaining_s,
        "refresh_expiring_soon": bool(refresh_remaining_s is not None and refresh_remaining_s < 48 * 3600),
        "can_comment": can_comment,
        "warning": warning,
    }


def get_auth_headers() -> Dict[str, str]:
    """Returns the authorization header dict with a valid Bearer token."""
    return {"Authorization": f"Bearer {get_access_token()}"}
