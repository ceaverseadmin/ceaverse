import pytest
from chatbot import llm, public_data
from chatbot.guard import UnsafeQuery, validate
from django.core.cache import cache
from lost_found.models import LostFoundItem

pytestmark = pytest.mark.django_db


def test_only_public_rows_and_columns():
    LostFoundItem.objects.create(item_type="lost", title="Shown")
    LostFoundItem.objects.create(item_type="lost", title="Hidden", is_public=False)
    assert public_data.run("SELECT title FROM lost_found")[1] == [["Shown"]]
    with pytest.raises(Exception, match="no such column"):
        public_data.run("SELECT contact_email FROM lost_found")
    with pytest.raises(UnsafeQuery):
        validate("SELECT * FROM accounts_user", "sqlite", public_data.tables())


def test_public_endpoint_and_daily_cap(client, monkeypatch, settings):
    cache.clear()
    settings.CHATBOT_PUBLIC_DAILY_LIMIT = 1
    monkeypatch.setattr(llm, "complete", lambda messages: '{"reply": "Hello"}')
    url = "/api/chatbot/public/"
    assert client.post(url, {"question": "hi"}).json()["data"]["answer"] == "Hello"
    assert client.post(url, {"question": "hi"}).status_code == 429
