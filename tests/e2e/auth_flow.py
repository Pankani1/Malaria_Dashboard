"""
Browser test of sign-in against the mock Supabase.

  NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54329 NEXT_PUBLIC_SUPABASE_ANON_KEY=test npm run build
  NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54329 NEXT_PUBLIC_SUPABASE_ANON_KEY=test npx next start -p 3100
  python tests/e2e/auth_flow.py
"""
import sys
import threading
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).parent))
import mock_supabase as mock  # noqa: E402

APP = "http://localhost:3100"
PROTECTED = ["/admin", "/cases", "/alerts", "/patients", "/stock", "/interventions"]


def path(page):
    return urlparse(page.url).path


def sign_in(page, email, password=mock.PASSWORD):
    page.fill("input[name=email]", email)
    page.fill("input[name=password]", password)
    page.click("button:text('Sign in')")
    page.wait_for_load_state("networkidle")


def main():
    srv = mock.server(54329)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        for target in PROTECTED:
            page.goto(APP + target)
            assert path(page) == "/login", f"{target} open to anonymous visitors"
        page.goto(APP + "/dashboard/data-sources")
        assert path(page) == "/dashboard/data-sources", "public page was blocked"

        page.goto(APP + "/cases")
        sign_in(page, "admin@x.test", "wrong")
        page.wait_for_selector("text=Sign-in failed")

        sign_in(page, "admin@x.test")
        page.wait_for_url(APP + "/cases")
        page.wait_for_timeout(1000)
        assert ("/rest/v1/case_reports", "admin@x.test") in mock.REQUESTS, "browser queries not using the session"

        page.goto(APP + "/admin")
        page.wait_for_selector("text=Signed in as admin@x.test (admin)")
        page.click("button:text('Sign out')")
        page.wait_for_url(APP + "/login")
        page.goto(APP + "/admin")
        assert path(page) == "/login", "still signed in after sign out"

        page = browser.new_context().new_page()
        page.goto(APP + "/admin")
        sign_in(page, "viewer@x.test")
        page.wait_for_selector("text=does not have staff access")
        page.goto(APP + "/patients")
        assert path(page) == "/login", "non-staff reached patient records"

        page.goto(APP + "/login?next=https://example.com")
        assert page.input_value("input[name=next]") == "/admin"
        browser.close()
    srv.shutdown()
    print("auth flow passed")


if __name__ == "__main__":
    main()
