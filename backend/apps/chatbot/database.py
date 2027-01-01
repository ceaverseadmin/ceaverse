"""Run a validated query with read-only access, a timeout and a row limit."""
import sqlite3
import time

from django.conf import settings
from django.db import connections, transaction

from .catalog import allowed_columns
from .guard import MAX_ROWS

TIMEOUT_SECONDS = 5
# SQLite authorizer action codes: SELECT, FUNCTION, RECURSIVE, READ.
_ALWAYS_OK, _READ = {21, 31, 33}, 20


def alias():
    return "chatbot" if "chatbot" in settings.DATABASES else "default"


def dialect():
    return "postgres" if connections[alias()].vendor == "postgresql" else "sqlite"


def run(sql):
    connection = connections[alias()]
    if connection.vendor == "postgresql":
        # Column grants on the read-only role are the real boundary.
        if alias() != "chatbot":
            raise RuntimeError("CHATBOT_DATABASE_URL (read-only role) is not set.")
        with transaction.atomic(using=alias()), connection.cursor() as cursor:
            cursor.execute("SET TRANSACTION READ ONLY")
            cursor.execute(f"SET LOCAL statement_timeout = {TIMEOUT_SECONDS * 1000}")
            cursor.execute(sql)
            return _fetch(cursor)
    return _run_sqlite(connection, sql)


def _run_sqlite(connection, sql):
    tables = allowed_columns()

    def authorize(action, table, column, *_):
        if action in _ALWAYS_OK:
            return sqlite3.SQLITE_OK
        # An empty column name means a row count such as COUNT(*).
        if action == _READ and table in tables and (not column or column in tables[table]):
            return sqlite3.SQLITE_OK
        return sqlite3.SQLITE_DENY

    connection.ensure_connection()
    raw = connection.connection
    deadline = time.monotonic() + TIMEOUT_SECONDS
    with connection.cursor() as cursor:
        raw.set_authorizer(authorize)
        raw.set_progress_handler(lambda: time.monotonic() > deadline, 10_000)
        try:
            cursor.execute(sql)
            return _fetch(cursor)
        finally:
            raw.set_authorizer(lambda *_: sqlite3.SQLITE_OK)
            raw.set_progress_handler(None, 0)


def _fetch(cursor):
    columns = [c[0] for c in cursor.description]
    rows = cursor.fetchmany(MAX_ROWS + 1)
    return columns, [[_plain(v) for v in r] for r in rows[:MAX_ROWS]], len(rows) > MAX_ROWS


def _plain(value):
    return value if value is None or isinstance(value, (bool, int, float, str)) else str(value)
