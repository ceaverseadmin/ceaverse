"""Ebook views.

Public visitors can browse the active catalog; only staff roles can manage
books. The queryset automatically hides inactive books from the public, while
the admin endpoint exposes the full catalog.
"""
import logging
import re
import time

import requests
from accounts.audit import AuditLogMixin
from accounts.permissions import IsAdminOrHigher, IsAdminOrReadOnly
from django.conf import settings
from django.db.models import Q
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Book
from .serializers import BookSerializer

logger = logging.getLogger(__name__)

YOUTUBE_SEARCH_URL = "https://www.googleapis.com/youtube/v3/search"
YOUTUBE_VIDEOS_URL = "https://www.googleapis.com/youtube/v3/videos"
GOOGLE_BOOKS_URL = "https://www.googleapis.com/books/v1/volumes"
EXTERNAL_API_TIMEOUT = 10

# Curated markdown lists fetched from public GitHub repos (no API key needed).
CURATED_LIST_SOURCES = [
    {
        "label": "Free Programming Books",
        "url": "https://raw.githubusercontent.com/EbookFoundation/free-programming-books/main/books/free-programming-books-subjects.md",
    },
    {
        "label": "Free Programming Books (by language)",
        "url": "https://raw.githubusercontent.com/EbookFoundation/free-programming-books/main/books/free-programming-books-langs.md",
    },
]
CURATED_CACHE_TTL = 3600
_curated_cache = {}

_ENTRY_RE = re.compile(r"^\s*[*-]\s+\[([^\]]+)\]\((https?://[^)\s]+)\)(.*)$")
_HEADING_RE = re.compile(r"^#{2,4}\s+(.+?)\s*#*\s*$")
_META_RE = re.compile(r"\s+-\s+(.+)$")
_TAG_RE = re.compile(r"\*\([^)]*\)\*|\([^)]*\)|\*")


class CategoryListMixin:
    """Expose distinct non-empty category values for the viewset's queryset."""

    @action(detail=False, methods=["get"])
    def categories(self, request):
        values = (
            self.get_queryset()
            .exclude(category="")
            .values_list("category", flat=True)
            .distinct()
            .order_by("category")
        )
        return Response(
            {
                "success": True,
                "message": None,
                "data": list(values),
                "errors": None,
            }
        )

    @action(detail=False, methods=["get"])
    def subjects(self, request):
        """Distinct non-empty subject values for filter dropdowns."""
        values = (
            self.get_queryset()
            .exclude(subject="")
            .values_list("subject", flat=True)
            .distinct()
            .order_by("subject")
        )
        return Response(
            {
                "success": True,
                "message": None,
                "data": list(values),
                "errors": None,
            }
        )


class BookViewSet(AuditLogMixin, CategoryListMixin, viewsets.ModelViewSet):
    queryset = Book.objects.all()
    serializer_class = BookSerializer
    permission_classes = (IsAdminOrReadOnly,)
    http_method_names = ["get", "post", "patch", "delete"]
    filterset_fields = ["category", "year_level", "subject", "is_active"]
    search_fields = ["title", "author", "description"]
    ordering_fields = ["order", "created_at", "title"]
    ordering = ["order", "-created_at"]

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user
        if not (user and user.is_authenticated and user.is_administrator):
            queryset = queryset.filter(is_active=True)
        # Blank course means "for all programs": include those books when a
        # specific program filter is applied.
        course = self.request.query_params.get("course")
        if course:
            queryset = queryset.filter(Q(course=course) | Q(course=""))
        return queryset


class BookAdminViewSet(
    AuditLogMixin, CategoryListMixin, viewsets.ModelViewSet
):
    """Full catalog for administrators, including hidden books."""

    queryset = Book.objects.all()
    serializer_class = BookSerializer
    permission_classes = (IsAdminOrHigher,)
    http_method_names = ["get", "post", "patch", "delete"]
    filterset_fields = ["category", "year_level", "course", "subject", "is_active"]
    search_fields = ["title", "author", "description"]
    ordering_fields = ["order", "created_at", "title"]
    ordering = ["order", "-created_at"]


def _external_error(message):
    return Response(
        {"success": False, "message": message, "data": None, "errors": None},
        status=status.HTTP_502_BAD_GATEWAY,
    )


class _ExternalSearchView(APIView):
    """Shared plumbing for admin-only external resource search."""

    permission_classes = (IsAdminOrHigher,)

    def _query(self, request):
        query = request.query_params.get("q", "").strip()
        if not query:
            return None, Response(
                {
                    "success": False,
                    "message": "A search query (q) is required.",
                    "data": None,
                    "errors": None,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        return query, None

    def _fetch(self, url, params):
        try:
            response = requests.get(url, params=params, timeout=EXTERNAL_API_TIMEOUT)
        except requests.RequestException as exc:
            logger.warning("External resource API unreachable: %s", exc)
            return None, _external_error("The resource service is unreachable.")
        if response.status_code != 200:
            logger.warning(
                "External resource API error %s: %s", response.status_code, response.text[:300]
            )
            if response.status_code == 429:
                return None, Response(
                    {
                        "success": False,
                        "message": "Search is rate limited right now. Please try again in a minute.",
                        "data": None,
                        "errors": None,
                    },
                    status=status.HTTP_429_TOO_MANY_REQUESTS,
                )
            return None, _external_error("The resource service returned an error.")
        try:
            return response.json(), None
        except ValueError:
            return None, _external_error("The resource service returned invalid data.")


class YoutubeSearchView(_ExternalSearchView):
    """Search YouTube for embeddable videos (admin only)."""

    def get(self, request):
        query, error = self._query(request)
        if error:
            return error
        api_key = settings.YOUTUBE_API_KEY
        if not api_key:
            return Response(
                {
                    "success": False,
                    "message": "YouTube search is not configured on the server.",
                    "data": None,
                    "errors": None,
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        data, error = self._fetch(
            YOUTUBE_SEARCH_URL,
            {
                "part": "snippet",
                "type": "video",
                "videoEmbeddable": "true",
                "maxResults": 10,
                "q": query,
                "key": api_key,
            },
        )
        if error:
            return error

        results = []
        for item in data.get("items", []):
            video_id = (item.get("id") or {}).get("videoId")
            snippet = item.get("snippet") or {}
            if not video_id:
                continue
            thumbnails = snippet.get("thumbnails") or {}
            thumb = (
                thumbnails.get("medium")
                or thumbnails.get("high")
                or thumbnails.get("default")
                or {}
            )
            results.append(
                {
                    "id": video_id,
                    "title": snippet.get("title", ""),
                    "author": snippet.get("channelTitle", ""),
                    "thumbnail": thumb.get("url", ""),
                    "url": f"https://www.youtube.com/watch?v={video_id}",
                }
            )

        details = self._video_details([r["id"] for r in results], api_key)
        for result in results:
            detail = details.get(result["id"])
            if detail:
                result.update(detail)
        return Response({"results": results})

    def _video_details(self, video_ids, api_key):
        """Fetch duration/publish date/view count for the given video ids.

        Best-effort: returns an empty mapping when the videos endpoint is
        unavailable so search results are still returned.
        """
        if not video_ids:
            return {}
        data, error = self._fetch(
            YOUTUBE_VIDEOS_URL,
            {
                "part": "snippet,contentDetails,statistics",
                "id": ",".join(video_ids),
                "key": api_key,
            },
        )
        if error:
            logger.warning("YouTube videos detail lookup failed; returning search-only results")
            return {}

        details = {}
        for item in data.get("items", []):
            video_id = item.get("id")
            if not video_id:
                continue
            snippet = item.get("snippet") or {}
            stats = item.get("statistics") or {}
            try:
                view_count = int(stats.get("viewCount"))
            except (TypeError, ValueError):
                view_count = None
            details[video_id] = {
                "duration": (item.get("contentDetails") or {}).get("duration", ""),
                "published_at": snippet.get("publishedAt", ""),
                "view_count": view_count,
            }
        return details


class GoogleBooksSearchView(_ExternalSearchView):
    """Search Google Books for previewable books (admin only)."""

    def get(self, request):
        query, error = self._query(request)
        if error:
            return error

        params = {
            "q": query,
            "maxResults": 10,
            "filter": "partial",
        }
        if settings.GOOGLE_BOOKS_API_KEY:
            params["key"] = settings.GOOGLE_BOOKS_API_KEY

        data, error = self._fetch(GOOGLE_BOOKS_URL, params)
        if error:
            return error

        results = []
        for item in data.get("items", []):
            info = item.get("volumeInfo") or {}
            links = info.get("imageLinks") or {}
            url = info.get("previewLink") or info.get("infoLink") or ""
            try:
                page_count = int(info.get("pageCount"))
            except (TypeError, ValueError):
                page_count = None
            try:
                ratings_count = int(info.get("ratingsCount"))
            except (TypeError, ValueError):
                ratings_count = None
            try:
                average_rating = float(info.get("averageRating"))
            except (TypeError, ValueError):
                average_rating = None
            results.append(
                {
                    "id": item.get("id", ""),
                    "title": info.get("title", ""),
                    "author": ", ".join(info.get("authors") or []),
                    "description": info.get("description", ""),
                    "thumbnail": links.get("thumbnail", ""),
                    "url": url,
                    "publisher": info.get("publisher", ""),
                    "published_date": info.get("publishedDate", ""),
                    "page_count": page_count,
                    "categories": info.get("categories") or [],
                    "average_rating": average_rating,
                    "ratings_count": ratings_count,
                }
            )
        return Response({"results": results})


def _parse_markdown_entries(text):
    """Extract ``[title](url) - author`` entries and their section headings."""
    entries = []
    section = ""
    for line in text.splitlines():
        heading = _HEADING_RE.match(line)
        if heading:
            section = heading.group(1)
            continue
        match = _ENTRY_RE.match(line)
        if not match:
            continue
        title, url, rest = match.groups()
        meta = _META_RE.match(rest)
        author = _TAG_RE.sub("", meta.group(1)).strip() if meta else ""
        entries.append(
            {
                "title": title.strip(),
                "url": url.strip(),
                "author": author,
                "section": section,
            }
        )
    return entries


def _curated_entries(url):
    """Fetch and cache parsed entries for a curated list URL."""
    now = time.time()
    cached = _curated_cache.get(url)
    if cached and now - cached[0] < CURATED_CACHE_TTL:
        return cached[1]
    try:
        response = requests.get(url, timeout=EXTERNAL_API_TIMEOUT)
    except requests.RequestException as exc:
        logger.warning("Curated list unreachable %s: %s", url, exc)
        return cached[1] if cached else []
    if response.status_code != 200:
        logger.warning(
            "Curated list error %s: %s", response.status_code, response.text[:200]
        )
        return cached[1] if cached else []
    entries = _parse_markdown_entries(response.text)
    _curated_cache[url] = (now, entries)
    return entries


class CuratedListsSearchView(_ExternalSearchView):
    """Search curated free book/course lists hosted on GitHub (admin only)."""

    def get(self, request):
        query, error = self._query(request)
        if error:
            return error
        needle = query.lower()
        matches = []
        seen_urls = set()
        reachable = False
        for source in CURATED_LIST_SOURCES:
            entries = _curated_entries(source["url"])
            if entries:
                reachable = True
            for entry in entries:
                if entry["url"] in seen_urls:
                    continue
                haystack = " ".join(
                    [entry["title"], entry["author"], entry["section"]]
                ).lower()
                if needle not in haystack:
                    continue
                seen_urls.add(entry["url"])
                matches.append(
                    {
                        "id": f"{source['label']}:{entry['url']}",
                        "title": entry["title"],
                        "author": entry["author"],
                        "description": "",
                        "thumbnail": "",
                        "url": entry["url"],
                        "publisher": source["label"],
                        "section": entry["section"],
                    }
                )
        if not reachable:
            return _external_error("The curated resource lists are unreachable.")

        matches.sort(
            key=lambda item: (
                not item["title"].lower().startswith(needle),
                item["title"].lower(),
            )
        )
        return Response({"results": matches[:10]})
