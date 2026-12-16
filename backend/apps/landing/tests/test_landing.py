"""Tests for the landing page module."""
import json
import re

import pytest
from accounts.tests.factories import PASSWORD, AdminFactory, SuperAdminFactory, UserFactory
from django.core import mail
from django.core.files.uploadedfile import SimpleUploadedFile
from landing.models import (
    AboutSection,
    DownloadableLink,
    Hero,
    ServiceCard,
    SubOrganization,
)
from rest_framework import status
from rest_framework.test import APIClient

CONTENT_URL = "/api/landing/content/"
HERO_URL = "/api/landing/sections/hero/"
ABOUT_URL = "/api/landing/sections/about/"
MISSION_URL = "/api/landing/sections/mission/"
VISION_URL = "/api/landing/sections/vision/"
CONTACT_URL = "/api/landing/sections/contact/"
SERVICE_CARDS_URL = "/api/landing/service-cards/"
DOWNLOADABLE_LINKS_URL = "/api/landing/downloadable-links/"
SUB_ORGS_URL = "/api/landing/sub-organizations/"
ADMIN_SUB_ORGS_URL = "/api/landing/admin/sub-organizations/"
FEEDBACK_URL = "/api/landing/feedback/"

PNG_1PX = bytes.fromhex(
    "89504e470d0a1a0a0000000d4948445200000001000000010806000000"
    "1f15c4890000000d49444154789c626001000000ffff03000006000557"
    "bfabd40000000049454e44ae426082"
)
PDF_MINIMAL = b"%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n%%EOF\n"

LOGIN_URL = "/api/auth/login/"


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def admin_user():
    return AdminFactory.create()


@pytest.fixture
def super_admin():
    return SuperAdminFactory.create()


@pytest.fixture
def officer():
    return UserFactory.create()


def login(client, email, password=PASSWORD):
    return client.post(LOGIN_URL, {"email": email, "password": password}, format="json")


def env(response):
    return json.loads(response.content.decode("utf-8"))


def auth_headers(client, user):
    response = login(client, user.email)
    assert response.status_code == status.HTTP_200_OK
    tokens = env(response)["data"]
    return {"HTTP_AUTHORIZATION": f"Bearer {tokens['access']}"}


# ---------------------------------------------------------------------------
# Public content
# ---------------------------------------------------------------------------

class TestLandingContent:
    def test_public_content_is_open(self, api_client):
        response = api_client.get(CONTENT_URL)
        assert response.status_code == status.HTTP_200_OK
        payload = env(response)
        assert payload["success"] is True
        data = payload["data"]
        for section in ("hero", "about", "mission", "vision", "contact"):
            assert section in data
        assert data["service_cards"] == []
        assert data["downloadable_links"] == []

    def test_content_includes_active_items(self, api_client, admin_user):
        ServiceCard.objects.create(title="Ebooks", order=1)
        ServiceCard.objects.create(title="Hidden", is_active=False)
        response = api_client.get(CONTENT_URL)
        data = env(response)["data"]
        titles = [card["title"] for card in data["service_cards"]]
        assert titles == ["Ebooks"]

    def test_hero_serializes_fields(self, api_client, admin_user):
        Hero.objects.create(title="Welcome")
        response = api_client.get(CONTENT_URL)
        hero = env(response)["data"]["hero"]
        assert hero["title"] == "Welcome"


# ---------------------------------------------------------------------------
# Singleton sections
# ---------------------------------------------------------------------------

class TestSingletonSections:
    def test_admin_can_update_hero(self, api_client, admin_user):
        headers = auth_headers(api_client, admin_user)
        response = api_client.patch(
            HERO_URL, {"title": "EA-CSC Portal"}, format="json", **headers
        )
        assert response.status_code == status.HTTP_200_OK
        assert env(response)["data"]["title"] == "EA-CSC Portal"
        assert Hero.objects.count() == 1

    def test_singleton_always_has_single_row(self, api_client, admin_user):
        headers = auth_headers(api_client, admin_user)
        api_client.patch(HERO_URL, {"title": "A"}, format="json", **headers)
        api_client.patch(HERO_URL, {"title": "B"}, format="json", **headers)
        hero = Hero.objects.get()
        assert hero.pk == 1
        assert hero.title == "B"

    def test_get_creates_default_section(self, api_client, admin_user):
        headers = auth_headers(api_client, admin_user)
        response = api_client.get(HERO_URL, **headers)
        assert response.status_code == status.HTTP_200_OK
        assert Hero.objects.count() == 1

    def test_admin_can_remove_hero_image(self, api_client, admin_user):
        background = SimpleUploadedFile("hero.png", PNG_1PX, content_type="image/png")
        hero = Hero.objects.create(title="Welcome", background_image=background)
        headers = auth_headers(api_client, admin_user)
        response = api_client.patch(
            HERO_URL, {"remove_image": True}, format="json", **headers
        )
        assert response.status_code == status.HTTP_200_OK
        assert env(response)["data"]["background_image"] is None
        hero.refresh_from_db()
        assert not hero.background_image

    def test_admin_can_remove_about_image(self, api_client, admin_user):
        image = SimpleUploadedFile("about.png", PNG_1PX, content_type="image/png")
        about = AboutSection.objects.create(title="About us", image=image)
        headers = auth_headers(api_client, admin_user)
        response = api_client.patch(
            ABOUT_URL, {"remove_image": True}, format="json", **headers
        )
        assert response.status_code == status.HTTP_200_OK
        assert env(response)["data"]["image"] is None
        about.refresh_from_db()
        assert not about.image

    def test_hero_image_kept_without_remove_flag(self, api_client, admin_user):
        background = SimpleUploadedFile("hero.png", PNG_1PX, content_type="image/png")
        hero = Hero.objects.create(title="Welcome", background_image=background)
        headers = auth_headers(api_client, admin_user)
        response = api_client.patch(
            HERO_URL, {"title": "EA-CSC"}, format="json", **headers
        )
        assert response.status_code == status.HTTP_200_OK
        hero.refresh_from_db()
        assert hero.background_image
        assert env(response)["data"]["background_image"].endswith(".png")

    def test_officer_cannot_update(self, api_client, officer):
        headers = auth_headers(api_client, officer)
        response = api_client.patch(
            HERO_URL, {"title": "Nope"}, format="json", **headers
        )
        assert response.status_code == status.HTTP_403_FORBIDDEN

    def test_anonymous_cannot_update(self, api_client):
        response = api_client.patch(HERO_URL, {"title": "Nope"}, format="json")
        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_all_section_endpoints_exist(self, api_client, admin_user):
        headers = auth_headers(api_client, admin_user)
        for url in (ABOUT_URL, MISSION_URL, VISION_URL, CONTACT_URL):
            assert api_client.get(url, **headers).status_code == status.HTTP_200_OK


# ---------------------------------------------------------------------------
# Service cards
# ---------------------------------------------------------------------------

class TestServiceCards:
    def test_admin_can_create(self, api_client, admin_user):
        headers = auth_headers(api_client, admin_user)
        response = api_client.post(
            SERVICE_CARDS_URL,
            {"title": "Ebooks", "icon": "book", "order": 1},
            format="json",
            **headers,
        )
        assert response.status_code == status.HTTP_201_CREATED
        assert env(response)["data"]["title"] == "Ebooks"

    def test_officer_cannot_create(self, api_client, officer):
        headers = auth_headers(api_client, officer)
        response = api_client.post(
            SERVICE_CARDS_URL, {"title": "Nope"}, format="json", **headers
        )
        assert response.status_code == status.HTTP_403_FORBIDDEN

    def test_anonymous_cannot_list(self, api_client):
        assert api_client.get(SERVICE_CARDS_URL).status_code == status.HTTP_401_UNAUTHORIZED

    def test_orders_by_order(self, api_client, admin_user):
        headers = auth_headers(api_client, admin_user)
        ServiceCard.objects.create(title="Second", order=2)
        ServiceCard.objects.create(title="First", order=1)
        response = api_client.get(SERVICE_CARDS_URL, **headers)
        titles = [card["title"] for card in env(response)["data"]["results"]]
        assert titles == ["First", "Second"]


# ---------------------------------------------------------------------------
# Downloadable links
# ---------------------------------------------------------------------------

class TestDownloadableLinks:
    def test_requires_file_or_url(self, api_client, admin_user):
        headers = auth_headers(api_client, admin_user)
        response = api_client.post(
            DOWNLOADABLE_LINKS_URL,
            {"label": "Brochure"},
            format="json",
            **headers,
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_accepts_external_url(self, api_client, admin_user):
        headers = auth_headers(api_client, admin_user)
        response = api_client.post(
            DOWNLOADABLE_LINKS_URL,
            {"label": "Portal", "external_url": "https://ea-csc.example"},
            format="json",
            **headers,
        )
        assert response.status_code == status.HTTP_201_CREATED

    def test_accepts_pdf_upload(self, api_client, admin_user):
        headers = auth_headers(api_client, admin_user)
        pdf = SimpleUploadedFile("handbook.pdf", PDF_MINIMAL, content_type="application/pdf")
        response = api_client.post(
            DOWNLOADABLE_LINKS_URL,
            {"label": "Handbook", "file": pdf},
            format="multipart",
            **headers,
        )
        assert response.status_code == status.HTTP_201_CREATED
        file_url = env(response)["data"]["file"]
        assert file_url.endswith(".pdf")
        assert re.search(r"/media/landing/downloads/[0-9a-f]{32}\.pdf$", file_url)

    def test_uploaded_file_uses_unique_name(self, api_client, admin_user):
        headers = auth_headers(api_client, admin_user)
        pdf = SimpleUploadedFile("handbook.pdf", PDF_MINIMAL, content_type="application/pdf")
        api_client.post(
            DOWNLOADABLE_LINKS_URL,
            {"label": "Handbook", "file": pdf},
            format="multipart",
            **headers,
        )
        stored = DownloadableLink.objects.get().file.name
        assert re.fullmatch(r"landing/downloads/[0-9a-f]{32}\.pdf", stored)

    def test_rejects_non_pdf(self, api_client, admin_user):
        headers = auth_headers(api_client, admin_user)
        png = SimpleUploadedFile("cover.png", PNG_1PX, content_type="image/png")
        response = api_client.post(
            DOWNLOADABLE_LINKS_URL,
            {"label": "Cover", "file": png},
            format="multipart",
            **headers,
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_download_cleanup(self, api_client, admin_user):
        headers = auth_headers(api_client, admin_user)
        pdf = SimpleUploadedFile("handbook.pdf", PDF_MINIMAL, content_type="application/pdf")
        create = api_client.post(
            DOWNLOADABLE_LINKS_URL,
            {"label": "Handbook", "file": pdf},
            format="multipart",
            **headers,
        )
        link_id = env(create)["data"]["id"]
        response = api_client.delete(
            f"{DOWNLOADABLE_LINKS_URL}{link_id}/", **headers
        )
        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert DownloadableLink.objects.count() == 0


# ---------------------------------------------------------------------------
# Sub-organizations and feedback
# ---------------------------------------------------------------------------

class TestSubOrganizations:
    def test_public_list_returns_active_only(self, api_client, admin_user):
        SubOrganization.objects.create(name="ICpEP", email="icep@example.com")
        SubOrganization.objects.create(name="Hidden", is_active=False)
        response = api_client.get(SUB_ORGS_URL)
        assert response.status_code == status.HTTP_200_OK
        data = env(response)["data"]
        names = [org["name"] for org in data["results"]]
        assert "ICpEP" in names
        assert "Hidden" not in names
        icep = next(org for org in data["results"] if org["name"] == "ICpEP")
        assert icep["can_receive_feedback"] is True
        assert "email" not in icep

    def test_public_list_uses_logo_url_fallback(self, api_client):
        SubOrganization.objects.create(
            name="PIICE Unique", logo_url="/logos/pice.jpg", is_active=True
        )
        response = api_client.get(SUB_ORGS_URL)
        org = next(
            o for o in env(response)["data"]["results"] if o["name"] == "PIICE Unique"
        )
        assert org["logo"] == "/logos/pice.jpg"

    def test_admin_can_create(self, api_client, admin_user):
        headers = auth_headers(api_client, admin_user)
        response = api_client.post(
            ADMIN_SUB_ORGS_URL,
            {"name": "ICeP", "email": "icep@example.com", "order": 1},
            format="json",
            **headers,
        )
        assert response.status_code == status.HTTP_201_CREATED
        assert SubOrganization.objects.filter(name="ICeP").exists()

    def test_officer_cannot_create(self, api_client, officer):
        headers = auth_headers(api_client, officer)
        response = api_client.post(
            ADMIN_SUB_ORGS_URL, {"name": "Nope"}, format="json", **headers
        )
        assert response.status_code == status.HTTP_403_FORBIDDEN

    def test_anonymous_cannot_list_admin(self, api_client):
        response = api_client.get(ADMIN_SUB_ORGS_URL)
        assert response.status_code == status.HTTP_401_UNAUTHORIZED


class TestFeedback:
    def test_sends_anonymous_email_to_org(self, api_client):
        org = SubOrganization.objects.create(
            name="ICpEP", email="icep@example.com"
        )
        response = api_client.post(
            FEEDBACK_URL,
            {"org": str(org.pk), "message": "Great work this semester!"},
            format="json",
        )
        assert response.status_code == status.HTTP_200_OK
        assert len(mail.outbox) == 1
        sent = mail.outbox[0]
        assert sent.to == ["icep@example.com"]
        assert "ICpEP" in sent.subject
        assert sent.subject.startswith("[")
        assert "Great work this semester!" in sent.body
        assert "CEAVERSE PORTAL" in sent.body
        assert "Anonymous" in sent.body
        assert sent.reply_to == []

    def test_includes_optional_sender_name(self, api_client):
        org = SubOrganization.objects.create(
            name="ICpEP", email="icep@example.com"
        )
        response = api_client.post(
            FEEDBACK_URL,
            {"org": str(org.pk), "message": "Hi", "name": "Kevin"},
            format="json",
        )
        assert response.status_code == status.HTTP_200_OK
        assert "— Kevin" in mail.outbox[0].body

    def test_rejects_unknown_org(self, api_client):
        response = api_client.post(
            FEEDBACK_URL,
            {"org": 999999, "message": "Hello"},
            format="json",
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert mail.outbox == []

    def test_rejects_org_without_email(self, api_client):
        org = SubOrganization.objects.create(name="No Email")
        response = api_client.post(
            FEEDBACK_URL,
            {"org": str(org.pk), "message": "Hello"},
            format="json",
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert mail.outbox == []

    def test_requires_message(self, api_client):
        org = SubOrganization.objects.create(name="ICpEP", email="icep@example.com")
        response = api_client.post(
            FEEDBACK_URL, {"org": str(org.pk)}, format="json"
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_ignores_sender_contact_fields(self, api_client):
        org = SubOrganization.objects.create(
            name="ICpEP", email="icep@example.com"
        )
        response = api_client.post(
            FEEDBACK_URL,
            {
                "org": str(org.pk),
                "message": "Hi",
                "email": "attacker@example.com",
                "contact": "09171234567",
            },
            format="json",
        )
        assert response.status_code == status.HTTP_200_OK
        assert len(mail.outbox) == 1
        assert mail.outbox[0].to == ["icep@example.com"]
        assert "attacker@example.com" not in mail.outbox[0].body
        assert "09171234567" not in mail.outbox[0].body
