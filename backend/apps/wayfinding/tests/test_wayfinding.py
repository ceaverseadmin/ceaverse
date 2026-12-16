"""Tests for the wayfinding module."""
import io
import json

import pytest
from accounts.tests.factories import PASSWORD, AdminFactory, UserFactory
from django.core.files.uploadedfile import SimpleUploadedFile
from floorplans.models import Building
from PIL import Image
from rest_framework import status
from rest_framework.test import APIClient
from wayfinding.models import RoomLocation, RoomLocationImage

LOCATIONS_URL = "/api/wayfinding/locations/"

LOGIN_URL = "/api/auth/login/"


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def admin_user():
    return AdminFactory.create()


@pytest.fixture
def officer():
    return UserFactory.create()


@pytest.fixture
def building():
    return Building.objects.create(name="Engineering Building", code="ENG")


def login(client, email, password=PASSWORD):
    return client.post(LOGIN_URL, {"email": email, "password": password}, format="json")


def env(response):
    return json.loads(response.content.decode("utf-8"))


def auth_headers(client, user):
    response = login(client, user.email)
    assert response.status_code == status.HTTP_200_OK
    tokens = env(response)["data"]
    return {"HTTP_AUTHORIZATION": f"Bearer {tokens['access']}"}


def _make_png_bytes():
    buffer = io.BytesIO()
    Image.new("RGB", (1, 1), (30, 60, 200)).save(buffer, "PNG")
    return buffer.getvalue()


def make_image(name="photo.png"):
    return SimpleUploadedFile(
        name, _make_png_bytes(), content_type="image/png"
    )


def make_location(building, **overrides):
    kwargs = {
        "building": building,
        "name": "CEA Lounge",
        "code": "ENG-201",
        "category": "service",
        "floor": "2F",
    }
    kwargs.update(overrides)
    return kwargs


# ---------------------------------------------------------------------------
# Public directory
# ---------------------------------------------------------------------------

class TestPublicDirectory:
    def test_list_is_open(self, api_client, building):
        RoomLocation.objects.create(**make_location(building))
        response = api_client.get(LOCATIONS_URL)
        assert response.status_code == status.HTTP_200_OK
        names = [r["name"] for r in env(response)["data"]["results"]]
        assert names == ["CEA Lounge"]

    def test_list_hides_inactive(self, api_client, building):
        RoomLocation.objects.create(**make_location(building))
        RoomLocation.objects.create(**make_location(building, name="Closed", is_active=False))
        response = api_client.get(LOCATIONS_URL)
        names = [r["name"] for r in env(response)["data"]["results"]]
        assert names == ["CEA Lounge"]

    def test_includes_building_name(self, api_client, building):
        RoomLocation.objects.create(**make_location(building))
        response = api_client.get(LOCATIONS_URL)
        assert env(response)["data"]["results"][0]["building_name"] == "Engineering Building"

    def test_includes_gallery_images(self, api_client, building):
        location = RoomLocation.objects.create(**make_location(building))
        RoomLocationImage.objects.create(
            location=location, image=make_image("one.png"), order=0
        )
        RoomLocationImage.objects.create(
            location=location, image=make_image("two.png"), order=1
        )
        response = api_client.get(LOCATIONS_URL)
        images = env(response)["data"]["results"][0]["images"]
        assert len(images) == 2
        assert images[0]["id"]
        assert "/media/wayfinding/locations/" in images[0]["image"]

    def test_filter_by_building_and_category(self, api_client, building):
        other = Building.objects.create(name="Other", code="OTH")
        RoomLocation.objects.create(**make_location(building))
        RoomLocation.objects.create(**make_location(other, name="Other Office"))
        RoomLocation.objects.create(**make_location(building, name="Lab", category="laboratory"))
        response = api_client.get(
            LOCATIONS_URL,
            {"building": str(building.id), "category": "service"},
        )
        names = [r["name"] for r in env(response)["data"]["results"]]
        assert names == ["CEA Lounge"]

    def test_search_by_name_and_building(self, api_client, building):
        RoomLocation.objects.create(**make_location(building))
        RoomLocation.objects.create(**make_location(building, name="Dean's Office", code="ENG-101"))
        response = api_client.get(LOCATIONS_URL, {"search": "lounge"})
        names = [r["name"] for r in env(response)["data"]["results"]]
        assert names == ["CEA Lounge"]
        response = api_client.get(LOCATIONS_URL, {"search": "engineering"})
        assert len(env(response)["data"]["results"]) == 2


# ---------------------------------------------------------------------------
# Admin management
# ---------------------------------------------------------------------------

class TestAdminManagement:
    def test_admin_can_create(self, api_client, admin_user, building):
        headers = auth_headers(api_client, admin_user)
        response = api_client.post(
            LOCATIONS_URL,
            {**make_location(building), "building": building.id},
            format="json",
            **headers,
        )
        assert response.status_code == status.HTTP_201_CREATED
        data = env(response)["data"]
        assert data["building_name"] == "Engineering Building"

    def test_admin_can_update(self, api_client, admin_user, building):
        headers = auth_headers(api_client, admin_user)
        location = RoomLocation.objects.create(**make_location(building))
        response = api_client.patch(
            f"{LOCATIONS_URL}{location.id}/",
            {"name": "CEA Student Center"},
            format="json",
            **headers,
        )
        assert response.status_code == status.HTTP_200_OK
        location.refresh_from_db()
        assert location.name == "CEA Student Center"

    def test_officer_cannot_create(self, api_client, officer, building):
        headers = auth_headers(api_client, officer)
        response = api_client.post(
            LOCATIONS_URL,
            {**make_location(building), "building": building.id},
            format="json",
            **headers,
        )
        assert response.status_code == status.HTTP_403_FORBIDDEN

    def test_admin_can_upload_reorder_and_delete_images(
        self, api_client, admin_user, building
    ):
        headers = auth_headers(api_client, admin_user)
        response = api_client.post(
            LOCATIONS_URL,
            {
                "building": building.id,
                "name": "Photo Lab",
                "category": "laboratory",
                "gallery_images": [make_image("one.png"), make_image("two.png")],
            },
            format="multipart",
            **headers,
        )
        assert response.status_code == status.HTTP_201_CREATED
        location_id = env(response)["data"]["id"]
        images = env(response)["data"]["images"]
        assert len(images) == 2
        first_id, second_id = images[0]["id"], images[1]["id"]

        response = api_client.patch(
            f"{LOCATIONS_URL}{location_id}/",
            {"gallery_images": make_image("three.png")},
            format="multipart",
            **headers,
        )
        assert response.status_code == status.HTTP_200_OK
        images = env(response)["data"]["images"]
        assert len(images) == 3
        third_id = images[-1]["id"]

        response = api_client.patch(
            f"{LOCATIONS_URL}{location_id}/",
            {
                "delete_image_ids": [first_id],
                "image_order": [third_id, second_id],
            },
            format="multipart",
            **headers,
        )
        assert response.status_code == status.HTTP_200_OK
        images = env(response)["data"]["images"]
        assert [image["id"] for image in images] == [third_id, second_id]
        assert RoomLocationImage.objects.filter(location_id=location_id).count() == 2

    def test_rejects_non_image_upload(self, api_client, admin_user, building):
        headers = auth_headers(api_client, admin_user)
        response = api_client.post(
            LOCATIONS_URL,
            {
                "building": building.id,
                "name": "Bad Photo",
                "gallery_images": [
                    SimpleUploadedFile(
                        "bad.txt", b"not an image", content_type="text/plain"
                    )
                ],
            },
            format="multipart",
            **headers,
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_anonymous_cannot_create(self, api_client, building):
        response = api_client.post(
            LOCATIONS_URL,
            {**make_location(building), "building": building.id},
            format="json",
        )
        assert response.status_code == status.HTTP_401_UNAUTHORIZED
