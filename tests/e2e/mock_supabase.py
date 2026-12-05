"""
A tiny stand-in for the Supabase endpoints sign-in uses. TESTING ONLY.
It checks this app's behaviour, not Supabase's or the database's.
"""
import base64
import json
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

USERS = {
    "admin@x.test": ("11111111-1111-1111-1111-111111111111", "admin"),
    "viewer@x.test": ("22222222-2222-2222-2222-222222222222", "public"),
}
PASSWORD = "test-password"
REQUESTS: list[tuple[str, str]] = []  # (path, token subject)


def b64(obj):
    return base64.urlsafe_b64encode(json.dumps(obj).encode()).decode().rstrip("=")


def user(email):
    return {"id": USERS[email][0], "email": email, "aud": "authenticated", "role": "authenticated",
            "app_metadata": {}, "user_metadata": {}, "created_at": "2026-01-01T00:00:00Z"}


def token(email):
    claims = {"sub": USERS[email][0], "email": email, "role": "authenticated", "exp": int(time.time()) + 3600}
    return f'{b64({"alg": "HS256", "typ": "JWT"})}.{b64(claims)}.{b64("sig")}'


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def email(self):
        parts = self.headers.get("Authorization", "").removeprefix("Bearer ").split(".")
        if len(parts) != 3:
            return None
        return json.loads(base64.urlsafe_b64decode(parts[1] + "==")).get("email")

    def send(self, status, body):
        data = json.dumps(body).encode()
        self.send_response(status)
        for key, value in (("Content-Type", "application/json"), ("Access-Control-Allow-Origin", "*"),
                           ("Access-Control-Allow-Headers", "*"), ("Access-Control-Allow-Methods", "*"),
                           ("Content-Length", str(len(data)))):
            self.send_header(key, value)
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self):
        self.send(200, {})

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or "{}")
        path = urlparse(self.path).path
        if path == "/auth/v1/token":
            email = body.get("email")
            if email not in USERS or body.get("password") != PASSWORD:
                return self.send(400, {"error": "invalid_grant", "error_description": "Invalid login credentials"})
            return self.send(200, {"access_token": token(email), "token_type": "bearer", "expires_in": 3600,
                                   "expires_at": int(time.time()) + 3600, "refresh_token": "r", "user": user(email)})
        self.send(204 if path == "/auth/v1/logout" else 404, {})

    def do_GET(self):
        url, email = urlparse(self.path), self.email()
        REQUESTS.append((url.path, email or "anon"))
        if url.path == "/auth/v1/user":
            return self.send(200, user(email)) if email in USERS else self.send(401, {"message": "no session"})
        if url.path == "/rest/v1/profiles" and email in USERS:
            wanted = parse_qs(url.query).get("id", [""])[0].removeprefix("eq.")
            rows = [{"role": USERS[email][1]}] if wanted == USERS[email][0] else []
            return self.send(200, rows)
        self.send(200, [])


def server(port):
    return ThreadingHTTPServer(("127.0.0.1", port), Handler)
