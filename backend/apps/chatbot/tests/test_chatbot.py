"""The LLM is faked; SQL validation and database access are real."""
import pytest
from chatbot import database, llm, service
from chatbot.guard import UnsafeQuery, validate
from django.db import DatabaseError

pytestmark = pytest.mark.django_db


@pytest.mark.parametrize(
    "sql",
    [
        "DELETE FROM ebooks_book",
        "SELECT 1; DROP TABLE ebooks_book",
        "SELECT * FROM django_session",
        "SELECT load_extension('x')",
        "WITH x AS (DELETE FROM ebooks_book RETURNING *) SELECT * FROM x",
    ],
)
def test_guard_blocks(sql):
    with pytest.raises(UnsafeQuery):
        validate(sql, "postgres")


@pytest.mark.parametrize(
    "sql",
    [
        "SELECT password FROM accounts_user",
        "SELECT * FROM accounts_user",
        "SELECT id FROM accounts_user WHERE email LIKE 'a%'",
    ],
)
def test_private_columns_are_denied(sql):
    with pytest.raises(DatabaseError):
        database.run(validate(sql, "sqlite"))


def test_count_join_and_cte():
    assert database.run("SELECT COUNT(*) FROM accounts_user")[1] == [[0]]
    database.run(
        "WITH r AS (SELECT building_id FROM wayfinding_roomlocation) "
        "SELECT b.name, COUNT(*) FROM r JOIN floorplans_building b "
        "ON b.id = r.building_id GROUP BY b.name"
    )


def test_answer_flow(monkeypatch):
    replies = iter(['{"sql": "SELECT COUNT(*) AS total FROM ebooks_book"}', "None."])
    monkeypatch.setattr(llm, "complete", lambda messages: next(replies))
    result = service.answer("How many books?", [])
    assert result["rows"] == [[0]]
    assert result["answer"] == "None."


def test_endpoint_requires_login(client):
    response = client.post("/api/chatbot/ask/", {"question": "hi"})
    assert response.status_code == 401
