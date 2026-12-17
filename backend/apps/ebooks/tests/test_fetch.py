"""Tests for the external resource search endpoints (YouTube / Google Books)."""
import json
from unittest.mock import MagicMock, patch

import pytest
from accounts.tests.factories import PASSWORD, AdminFactory
from rest_framework import status
from rest_framework.test import APIClient

YOUTUBE_URL = "/api/ebooks/admin/fetch/youtube/"
BOOKS_URL_FETCH = "/api/ebooks/admin/fetch/books/"
LOGIN_URL = "/api/auth/login/"


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def admin_headers(api_client):
    admin = AdminFactory.create()
    response = api_client.post(
        LOGIN_URL, {"email": admin.email, "password": PASSWORD}, format="json"
    )
    tokens = json.loads(response.content)["data"]
    return {"HTTP_AUTHORIZATION": f"Bearer {tokens['access']}"}


def env(response):
    return json.loads(response.content.decode("utf-8"))


def _mock_response(payload, status_code=200):
    resp = MagicMock()
    resp.status_code = status_code
    resp.json.return_value = payload
    resp.text = json.dumps(payload)
    return resp


class TestYoutubeSearch:
    def test_requires_query(self, api_client, admin_headers):
        response = api_client.get(YOUTUBE_URL, **admin_headers)
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_requires_api_key(self, api_client, admin_headers, settings):
        settings.YOUTUBE_API_KEY = ""
        response = api_client.get(YOUTUBE_URL, {"q": "circuits"}, **admin_headers)
        assert response.status_code == status.HTTP_503_SERVICE_UNAVAILABLE

    def test_returns_mapped_results(self, api_client, admin_headers, settings):
        settings.YOUTUBE_API_KEY = "test-key"
        search_payload = {
            "items": [
                {
                    "id": {"videoId": "abc123"},
                    "snippet": {
                        "title": "Circuits Lecture",
                        "channelTitle": "EACSC",
                        "thumbnails": {
                            "medium": {"url": "https://img.youtube.com/vi/abc123/mq.jpg"}
                        },
                    },
                },
                {"id": {}, "snippet": {}},  # skipped: no videoId
            ]
        }
        videos_payload = {
            "items": [
                {
                    "id": "abc123",
                    "snippet": {"publishedAt": "2024-01-15T10:30:00Z"},
                    "contentDetails": {"duration": "PT12M34S"},
                    "statistics": {"viewCount": "1520000"},
                }
            ]
        }
        with patch("ebooks.views.requests.get") as mock_get:
            mock_get.side_effect = [
                _mock_response(search_payload),
                _mock_response(videos_payload),
            ]
            response = api_client.get(
                YOUTUBE_URL, {"q": "circuits"}, **admin_headers
            )
        assert response.status_code == status.HTTP_200_OK
        results = env(response)["data"]["results"]
        assert len(results) == 1
        assert results[0]["title"] == "Circuits Lecture"
        assert results[0]["author"] == "EACSC"
        assert results[0]["url"] == "https://www.youtube.com/watch?v=abc123"
        assert results[0]["thumbnail"].endswith("mq.jpg")
        assert results[0]["duration"] == "PT12M34S"
        assert results[0]["published_at"] == "2024-01-15T10:30:00Z"
        assert results[0]["view_count"] == 1520000

        call = mock_get.call_args_list[0]
        assert call.kwargs["params"]["key"] == "test-key"
        assert call.kwargs["params"]["videoEmbeddable"] == "true"
        assert call.kwargs["params"]["q"] == "circuits"

    def test_video_details_failure_still_returns_results(
        self, api_client, admin_headers, settings
    ):
        settings.YOUTUBE_API_KEY = "test-key"
        search_payload = {
            "items": [
                {
                    "id": {"videoId": "abc123"},
                    "snippet": {
                        "title": "Circuits Lecture",
                        "channelTitle": "EACSC",
                        "thumbnails": {},
                    },
                }
            ]
        }
        with patch("ebooks.views.requests.get") as mock_get:
            mock_get.side_effect = [
                _mock_response(search_payload),
                _mock_response({}, status_code=403),
            ]
            response = api_client.get(
                YOUTUBE_URL, {"q": "circuits"}, **admin_headers
            )
        assert response.status_code == status.HTTP_200_OK
        results = env(response)["data"]["results"]
        assert len(results) == 1
        assert results[0]["title"] == "Circuits Lecture"
        assert "view_count" not in results[0]

    def test_upstream_error(self, api_client, admin_headers, settings):
        settings.YOUTUBE_API_KEY = "test-key"
        with patch("ebooks.views.requests.get") as mock_get:
            mock_get.return_value = _mock_response({}, status_code=403)
            response = api_client.get(
                YOUTUBE_URL, {"q": "x"}, **admin_headers
            )
        assert response.status_code == status.HTTP_502_BAD_GATEWAY


class TestGoogleBooksSearch:
    def test_requires_query(self, api_client, admin_headers):
        response = api_client.get(BOOKS_URL_FETCH, **admin_headers)
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_returns_mapped_results(self, api_client, admin_headers, settings):
        settings.GOOGLE_BOOKS_API_KEY = ""
        payload = {
            "items": [
                {
                    "id": "vol1",
                    "volumeInfo": {
                        "title": "Engineering Mathematics",
                        "authors": ["Smith", "Jones"],
                        "description": "A textbook",
                        "imageLinks": {"thumbnail": "https://books.google.com/t.jpg"},
                        "previewLink": "https://books.google.com/preview",
                        "publisher": "Tech Press",
                        "publishedDate": "2020-05",
                        "pageCount": 640,
                        "categories": ["Engineering", "Mathematics"],
                        "averageRating": 4.5,
                        "ratingsCount": 120,
                    },
                }
            ]
        }
        with patch("ebooks.views.requests.get") as mock_get:
            mock_get.return_value = _mock_response(payload)
            response = api_client.get(
                BOOKS_URL_FETCH, {"q": "engineering math"}, **admin_headers
            )
        assert response.status_code == status.HTTP_200_OK
        results = env(response)["data"]["results"]
        assert len(results) == 1
        assert results[0]["title"] == "Engineering Mathematics"
        assert results[0]["author"] == "Smith, Jones"
        assert results[0]["url"] == "https://books.google.com/preview"
        assert results[0]["publisher"] == "Tech Press"
        assert results[0]["published_date"] == "2020-05"
        assert results[0]["page_count"] == 640
        assert results[0]["categories"] == ["Engineering", "Mathematics"]
        assert results[0]["average_rating"] == 4.5
        assert results[0]["ratings_count"] == 120
        call = mock_get.call_args
        assert "key" not in call.kwargs["params"]

    def test_uses_api_key_when_set(self, api_client, admin_headers, settings):
        settings.GOOGLE_BOOKS_API_KEY = "books-key"
        with patch("ebooks.views.requests.get") as mock_get:
            mock_get.return_value = _mock_response({"items": []})
            api_client.get(BOOKS_URL_FETCH, {"q": "x"}, **admin_headers)
        assert mock_get.call_args.kwargs["params"]["key"] == "books-key"


LISTS_URL = "/api/ebooks/admin/fetch/lists/"


class TestCuratedListsSearch:
    MARKDOWN = """# Title

### Algorithms & Data Structures

* [Algorithms](https://example.com/algorithms) - Jeff Erickson (PDF)
* [Data Structures](https://example.com/ds) - Wikibooks

### Machine Learning

- [Deep Learning Book](https://example.com/dl) - Goodfellow et al.
"""

    def test_returns_parsed_matches(self, api_client, admin_headers):
        from ebooks import views

        views._curated_cache.clear()
        markdown_resp = MagicMock()
        markdown_resp.status_code = 200
        markdown_resp.text = self.MARKDOWN
        with patch("ebooks.views.requests.get") as mock_get:
            mock_get.return_value = markdown_resp
            response = api_client.get(LISTS_URL, {"q": "learning"}, **admin_headers)
        assert response.status_code == status.HTTP_200_OK
        results = env(response)["data"]["results"]
        assert len(results) == 1
        assert results[0]["title"] == "Deep Learning Book"
        assert results[0]["url"] == "https://example.com/dl"
        assert results[0]["author"] == "Goodfellow et al."
        assert results[0]["section"] == "Machine Learning"
        assert results[0]["publisher"] == "Free Programming Books"

    def test_upstream_failure(self, api_client, admin_headers):
        from ebooks import views

        views._curated_cache.clear()
        with patch("ebooks.views.requests.get") as mock_get:
            mock_get.return_value = _mock_response({}, status_code=500)
            response = api_client.get(LISTS_URL, {"q": "x"}, **admin_headers)
        assert response.status_code == status.HTTP_502_BAD_GATEWAY


class TestFetchPermissions:
    def test_anonymous_cannot_search(self, api_client):
        response = api_client.get(YOUTUBE_URL, {"q": "x"})
        assert response.status_code == status.HTTP_401_UNAUTHORIZED
        response = api_client.get(BOOKS_URL_FETCH, {"q": "x"})
        assert response.status_code == status.HTTP_401_UNAUTHORIZED
