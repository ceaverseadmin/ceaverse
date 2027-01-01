"""The only tables and columns the chatbot may read.

Anything not listed (password hashes, emails, contact details, student names,
message text, tokens) is blocked by the database layer, not just the prompt.
"""
from django.apps import apps

ALLOWED = {
    "accounts.User": "id role full_name is_active created_at",
    "ebooks.Book": "id title author category year_level course pages is_active created_at",
    "floorplans.Building": "id name code description is_active",
    "floorplans.FloorPlan": "id building floor_label is_active",
    "wayfinding.RoomLocation": "id building name code category floor description is_active",
    "lost_found.LostFoundItem": (
        "id item_type category title location date status is_public "
        "claimed_at found_at turned_over_at created_at"
    ),
    "student_voice.VoiceSubmission": "id category status created_at",
    "landing.SubOrganization": "id name is_active",
}


def _models():
    for label, names in ALLOWED.items():
        model = apps.get_model(label)
        yield model, [model._meta.get_field(n) for n in names.split()]


def allowed_columns():
    return {m._meta.db_table: {f.column for f in fs} for m, fs in _models()}


def describe_schema():
    lines = []
    for model, fields in _models():
        columns = []
        for f in fields:
            text = f"{f.column} {f.get_internal_type()}"
            if f.primary_key:
                text += " PK"
            if f.is_relation:
                target = f.related_model._meta
                text += f" FK->{target.db_table}.{target.pk.column}"
            if f.choices:
                text += f" values={[c[0] for c in f.choices]}"
            columns.append(text)
        lines.append(f"{model._meta.db_table}({', '.join(columns)})")
    return "\n".join(lines)
