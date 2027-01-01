# Database chatbot

Admins and super admins open **Admin > Assistant** (`/admin/assistant`).

## Flow
question -> `service.py` asks the model for SQL -> `guard.py` allows one SELECT on
listed tables -> `database.py` runs it read-only (5 s, 100 rows) -> the model
explains the rows. `catalog.py` is the single list of readable columns.

## Run locally (SQLite)
1. `pip install -r requirements/development.txt`
2. In `backend/.env` set the model:
   - OpenAI: `CHATBOT_LLM_API_KEY=...`, `CHATBOT_LLM_MODEL=<a chat model>`
   - Ollama (free, local): `CHATBOT_LLM_BASE_URL=http://127.0.0.1:11434/v1`,
     `CHATBOT_LLM_MODEL=<a model you pulled>`
3. `python manage.py migrate`, `seed`, `runserver`; then `npm run dev` in `frontend/`.

## Production (Neon Postgres)
1. `python manage.py chatbot_grants` prints SQL. Change the password, then run it
   in the Neon SQL editor. Create the role with SQL, not the Neon console: console
   roles get broad privileges.
2. Set `CHATBOT_DATABASE_URL` (that role), `CHATBOT_LLM_API_KEY` and
   `CHATBOT_LLM_MODEL` on Render. Without the URL the chatbot refuses to query.
3. After adding a column to `catalog.py`, run the new GRANT.

## Privacy
Questions and returned rows are sent to the model provider. Emails, contact
details, password hashes, founder names and Student Voice text are not readable.
Staff full names are.

## Debugging
Rejected queries and errors appear in the server log (`chatbot` logger).
"AI service is unavailable": check model, key and base URL.

## Student assistant
`/ask` is public. It queries an in-memory copy of public data (`public_data.py`),
so it needs no database role. Limits: 5 questions a minute per visitor and
`CHATBOT_PUBLIC_DAILY_LIMIT` a day (counted per server process, so two workers
can allow about double). Also set a spending limit with your model provider.
If a public page starts hiding something, update `public_data.py` to match.
