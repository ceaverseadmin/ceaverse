"""Validate model-generated SQL before it reaches the database."""
import sqlglot
from sqlglot import exp

from .catalog import allowed_columns

MAX_ROWS = 100


class UnsafeQuery(ValueError):
    pass


FORBIDDEN = (exp.Insert, exp.Update, exp.Delete, exp.Create, exp.Drop, exp.Alter,
             exp.Command, exp.Into, exp.Lock)


def validate(sql, dialect, available=None):
    try:
        statements = sqlglot.parse(sql, read=dialect)
    except sqlglot.errors.SqlglotError as error:
        raise UnsafeQuery("The query could not be parsed.") from error
    if len(statements) != 1 or not isinstance(statements[0], exp.Query):
        raise UnsafeQuery("Only a single SELECT statement is allowed.")
    tree = statements[0]
    if any(tree.find_all(*FORBIDDEN)):
        raise UnsafeQuery("Only read operations are allowed.")
    if any(tree.find_all(exp.Anonymous)):
        raise UnsafeQuery("That SQL function is not allowed.")

    tables = available or allowed_columns()
    ctes = {c.alias_or_name.lower() for c in tree.find_all(exp.CTE)}
    if any(c in tables or c.startswith(("pg_", "sqlite_")) for c in ctes):
        raise UnsafeQuery("Invalid query name.")
    for table in tree.find_all(exp.Table):
        if table.db or table.catalog or table.name.lower() not in {*tables, *ctes}:
            raise UnsafeQuery("The query uses a table that is not available.")
    # Re-render from the parsed tree so comments and odd syntax are dropped.
    return tree.sql(dialect=dialect, comments=False)
