"""Print the SQL that creates the read-only Postgres role for the chatbot."""
from chatbot.catalog import allowed_columns
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Print GRANT statements for the chatbot's read-only role."

    def handle(self, *args, **options):
        lines = [
            "CREATE ROLE chatbot_ro LOGIN PASSWORD 'CHANGE-ME-to-a-strong-password';",
            "GRANT USAGE ON SCHEMA public TO chatbot_ro;",
        ]
        for table, columns in allowed_columns().items():
            cols = ", ".join(f'"{c}"' for c in sorted(columns))
            lines.append(f'GRANT SELECT ({cols}) ON "{table}" TO chatbot_ro;')
        self.stdout.write("\n".join(lines))
