"""Student-facing data: an in-memory copy holding only what public pages show.

The model's SQL runs against this copy, never the real database, so private
rows and columns are simply not there to be queried.
"""
import sqlite3
import time

from django.db.models import Q
from ebooks.models import Book
from floorplans.models import Building, FloorPlan
from lost_found.models import LostFoundItem
from wayfinding.models import RoomLocation

from .database import TIMEOUT_SECONDS, _fetch


def _sources():
    return {
        "books": (
            Book.objects.filter(is_active=True),
            ["title", "author", "description", "category", "year_level", "course", "pages"],
        ),
        "buildings": (
            Building.objects.filter(is_active=True),
            ["name", "code", "description"],
        ),
        "floor_plans": (
            FloorPlan.objects.filter(is_active=True, building__is_active=True),
            ["building__name", "floor_label"],
        ),
        "rooms": (
            RoomLocation.objects.filter(is_active=True, building__is_active=True),
            ["building__name", "name", "code", "category", "floor", "description"],
        ),
        "lost_found": (
            LostFoundItem.objects.filter(
                Q(status="open") | Q(status="matched") | Q(status="resolved"),
                is_public=True,
            ),
            ["item_type", "category", "title", "description", "location", "date", "status"],
        ),
    }


def _column(field):
    return field.replace("__", "_")


def tables():
    return set(_sources())


def describe_schema():
    lines = []
    for table, (queryset, fields) in _sources().items():
        parts = []
        for field in fields:
            text = _column(field)
            if "__" not in field and (choices := queryset.model._meta.get_field(field).choices):
                text += f" values={[c[0] for c in choices]}"
            parts.append(text)
        lines.append(f"{table}({', '.join(parts)})")
    return "\n".join(lines)


def run(sql):
    copy = sqlite3.connect(":memory:")
    try:
        for table, (queryset, fields) in _sources().items():
            names = ", ".join(f'"{_column(f)}"' for f in fields)
            marks = ", ".join("?" * len(fields))
            copy.execute(f'CREATE TABLE "{table}" ({names})')
            copy.executemany(
                f'INSERT INTO "{table}" VALUES ({marks})',
                (
                    [v if v is None or isinstance(v, int) else str(v) for v in row]
                    for row in queryset.values_list(*fields)
                ),
            )
        copy.commit()
        copy.execute("PRAGMA query_only = ON")
        if hasattr(copy, "setlimit"):  # Python 3.11+: cap the size of any value
            copy.setlimit(sqlite3.SQLITE_LIMIT_LENGTH, 100_000)
        deadline = time.monotonic() + TIMEOUT_SECONDS
        copy.set_progress_handler(lambda: time.monotonic() > deadline, 10_000)
        cursor = copy.execute(sql)
        return _fetch(cursor)
    finally:
        copy.close()
