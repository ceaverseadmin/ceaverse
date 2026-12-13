"""Lost & Found serializers."""
from common.validators import validate_image
from rest_framework import serializers

from .models import LostFoundItem, LostFoundItemImage

MAX_GALLERY_IMAGES = 5


def item_images_data(obj):
    """Combined photo list: legacy cover image first, then gallery images."""
    urls = []
    if obj.image:
        urls.append(obj.image.url)
    urls.extend(image.image.url for image in obj.gallery_images.all())
    return [{"image": url} for url in urls]


class PublicItemSerializer(serializers.ModelSerializer):
    """Serializer for the public list and detail views."""

    image = serializers.ImageField(
        required=False,
        allow_null=True,
        validators=[validate_image],
    )
    images = serializers.SerializerMethodField()

    class Meta:
        model = LostFoundItem
        fields = [
            "id",
            "item_type",
            "category",
            "title",
            "description",
            "location",
            "date",
            "image",
            "images",
            "contact_name",
            "contact_email",
            "status",
            "claimed_at",
            "founder_name",
            "founder_contact",
            "founder_location",
            "founder_course",
            "founder_year_level",
            "found_at",
            "turnover_requested_at",
            "turned_over_at",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "status",
            "claimed_at",
            "founder_name",
            "founder_contact",
            "founder_location",
            "founder_course",
            "founder_year_level",
            "found_at",
            "turnover_requested_at",
            "turned_over_at",
            "created_at",
        ]

    def get_images(self, obj):
        return item_images_data(obj)


class PublicCreateSerializer(PublicItemSerializer):
    """Adds submission contact fields."""

    images = serializers.ListField(
        child=serializers.ImageField(validators=[validate_image]),
        required=False,
        write_only=True,
        max_length=MAX_GALLERY_IMAGES,
    )

    class Meta(PublicItemSerializer.Meta):
        fields = [
            "id",
            "item_type",
            "category",
            "title",
            "description",
            "location",
            "date",
            "image",
            "images",
            "contact_name",
            "contact_email",
            "status",
            "created_at",
        ]
        read_only_fields = ["id", "status", "created_at"]

    def validate(self, attrs):
        email = attrs.get("contact_email")
        if email and not attrs.get("contact_name"):
            attrs["contact_name"] = email.split("@")[0]
        return attrs

    def create(self, validated_data):
        images = validated_data.pop("images", [])
        item = super().create(validated_data)
        for index, image in enumerate(images):
            LostFoundItemImage.objects.create(
                item=item, image=image, order=index
            )
        return item


class FoundReportSerializer(serializers.Serializer):
    """Payload when a visitor reports finding a lost item."""

    founder_name = serializers.CharField(max_length=120)
    founder_contact = serializers.CharField(max_length=200)
    founder_location = serializers.CharField(
        max_length=200, required=False, allow_blank=True, default=""
    )
    founder_course = serializers.CharField(
        max_length=10, required=False, allow_blank=True, default=""
    )
    founder_year_level = serializers.CharField(
        max_length=10, required=False, allow_blank=True, default=""
    )

    def validate_founder_name(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Founder name is required.")
        return cleaned

    def validate_founder_contact(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Contact details are required.")
        return cleaned


class AdminItemSerializer(serializers.ModelSerializer):
    image = serializers.ImageField(
        required=False,
        allow_null=True,
        validators=[validate_image],
    )
    images = serializers.SerializerMethodField()

    class Meta:
        model = LostFoundItem
        fields = [
            "id",
            "item_type",
            "category",
            "title",
            "description",
            "location",
            "date",
            "image",
            "images",
            "contact_name",
            "contact_email",
            "status",
            "claimed_at",
            "founder_name",
            "founder_contact",
            "founder_location",
            "founder_course",
            "founder_year_level",
            "found_at",
            "turnover_requested_at",
            "turned_over_at",
            "is_public",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "claimed_at",
            "found_at",
            "turnover_requested_at",
            "created_at",
            "updated_at",
        ]

    def get_images(self, obj):
        return item_images_data(obj)
