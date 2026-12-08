import os
import psycopg


def connect(url: str | None = None):
    """Direct Postgres connection. Needs DATABASE_URL (server-side only, never in the browser)."""
    url = url or os.environ.get("DATABASE_URL")
    if not url:
        raise SystemExit("DATABASE_URL is not set (Supabase: Project Settings > Database > Connection string)")
    return psycopg.connect(url)
