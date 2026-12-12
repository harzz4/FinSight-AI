"""Isolated ASGI smoke tests for the main financial API flows."""

import asyncio
import json
import os
import tempfile
import unittest
from pathlib import Path
from urllib.parse import urlsplit


_db_handle, _db_path = tempfile.mkstemp(prefix="finsight-tests-", suffix=".db")
os.close(_db_handle)
Path(_db_path).unlink(missing_ok=True)
os.environ["DATABASE_URL"] = f"sqlite:///{Path(_db_path).as_posix()}"
os.environ["CORS_ORIGINS"] = "http://localhost:5173"

from database.database import SessionLocal, engine
from main import app
from models.transaction import Transaction


def api_request(method, path, payload=None, headers=None):
    request_url = urlsplit(path)
    path = request_url.path
    body = json.dumps(payload).encode("utf-8") if payload is not None else b""
    request_headers = [(b"host", b"testserver")]
    if body:
        request_headers.extend(
            [(b"content-type", b"application/json"), (b"content-length", str(len(body)).encode())]
        )
    if headers:
        request_headers.extend((key.lower().encode(), value.encode()) for key, value in headers.items())

    messages = []
    body_sent = False

    async def receive():
        nonlocal body_sent
        if not body_sent:
            body_sent = True
            return {"type": "http.request", "body": body, "more_body": False}
        return {"type": "http.disconnect"}

    async def send(message):
        messages.append(message)

    scope = {
        "type": "http",
        "asgi": {"version": "3.0", "spec_version": "2.3"},
        "http_version": "1.1",
        "method": method.upper(),
        "scheme": "http",
        "path": path,
        "raw_path": path.encode("utf-8"),
        "query_string": request_url.query.encode("utf-8"),
        "root_path": "",
        "headers": request_headers,
        "client": ("testclient", 50000),
        "server": ("testserver", 80),
        "state": {},
    }
    asyncio.run(app(scope, receive, send))

    start = next(message for message in messages if message["type"] == "http.response.start")
    response_body = b"".join(
        message.get("body", b"")
        for message in messages
        if message["type"] == "http.response.body"
    )
    response_headers = {key.decode().lower(): value.decode() for key, value in start["headers"]}
    content_type = response_headers.get("content-type", "")
    response_json = (
        json.loads(response_body)
        if response_body and "application/json" in content_type
        else None
    )
    return start["status"], response_headers, response_json


class FinancialApiFlowTests(unittest.TestCase):
    @classmethod
    def tearDownClass(cls):
        engine.dispose()
        Path(_db_path).unlink(missing_ok=True)

    def setUp(self):
        with SessionLocal() as db:
            db.query(Transaction).delete()
            db.commit()

    def test_financial_api_flow(self):
        status, _, health = api_request("GET", "/health")
        self.assertEqual(status, 200)
        self.assertEqual(health, {"status": "healthy", "database": "connected"})
        self.assertEqual(api_request("GET", "/docs")[0], 200)
        self.assertEqual(api_request("GET", "/api/transactions/")[2], [])

        root_status, root_headers, root_payload = api_request("GET", "/")
        self.assertEqual(root_status, 200)
        if (Path(__file__).resolve().parents[1] / "frontend" / "dist" / "index.html").is_file():
            self.assertIn("text/html", root_headers.get("content-type", ""))
        else:
            self.assertIn("Welcome", root_payload["message"])
        self.assertEqual(api_request("GET", "/api")[0], 404)
        self.assertEqual(api_request("GET", "/api/not-a-real-route")[0], 404)

        status, _, income = api_request(
            "POST",
            "/api/transactions/",
            {"title": "Pay day", "amount": 50000, "type": "income", "category": "Salary"},
        )
        self.assertEqual(status, 200)
        status, _, expense = api_request(
            "POST",
            "/api/transactions/",
            {
                "title": "Grocery shop",
                "amount": 2500,
                "type": "expense",
                "category": "Food & Groceries",
                "description": "Weekly groceries",
            },
        )
        self.assertEqual(status, 200)

        status, _, transactions = api_request("GET", "/api/transactions/")
        self.assertEqual(status, 200)
        self.assertEqual(len(transactions), 2)
        self.assertEqual(transactions[0]["title"], "Grocery shop")
        self.assertEqual(
            api_request("GET", "/api/transactions/summary")[2],
            {"total_income": 50000.0, "total_expenses": 2500.0, "balance": 47500.0},
        )

        self.assertEqual(
            api_request(
                "POST", "/api/analytics/suggest-category", {"title": "Metro ride", "type": "expense"}
            )[2],
            {"category": "Transport"},
        )
        self.assertEqual(
            api_request(
                "POST", "/api/analytics/suggest-category", {"title": "Monthly salary", "type": "income"}
            )[2],
            {"category": "Salary"},
        )

        status, _, insights = api_request("GET", "/api/analytics/ml-insights")
        self.assertEqual(status, 200)
        self.assertEqual(insights["insights"]["top_spending_category"], "Food & Groceries")
        _, _, budgeted_insights = api_request("GET", "/api/analytics/ml-insights?monthly_budget=10000")
        self.assertEqual(budgeted_insights["insights"]["budget_used_percentage"], 25.0)

        invalid_status, _, _ = api_request(
            "POST",
            "/api/transactions/",
            {"title": "Invalid", "amount": 0, "type": "expense", "category": "Other"},
        )
        self.assertEqual(invalid_status, 422)

        delete_status, _, deleted = api_request("DELETE", f"/api/transactions/{expense['id']}")
        self.assertEqual(delete_status, 200)
        self.assertIn("deleted", deleted["message"])
        self.assertEqual(len(api_request("GET", "/api/transactions/")[2]), 1)

        preflight_status, preflight_headers, _ = api_request(
            "OPTIONS",
            "/api/transactions/",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type",
            },
        )
        self.assertEqual(preflight_status, 200)
        self.assertEqual(preflight_headers["access-control-allow-origin"], "http://localhost:5173")


if __name__ == "__main__":
    unittest.main()
