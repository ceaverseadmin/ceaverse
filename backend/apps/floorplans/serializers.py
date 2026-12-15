"""Floor plan serializers."""
import uuid

from common.validators import validate_image, validate_pdf
from django.db.models import Max
from rest_framework import serializers

from .models import Building, BuildingImage, FloorPlan

MAX_GALLERY_IMAGES = 10


def building_images_data(obj):
    """Combined photo list: cover image first, then gallery images."""
    data = []
    if obj.image:
        data.append({"id": None, "image": obj.image.url})
    data.extend(
        {"id": str(image.id), "image": image.image.url}
        for image in obj.gallery_images.all()
    )
    return data


def clean_uuid_list(value):
    """Keep only valid UUID strings from a list field."""
    valid = []
    for raw in value:
        try:
            valid.append(str(uuid.UUID(str(raw))))
        except (ValueError, AttributeError, TypeError):
            continue
    return valid


class FloorPlanSerializer(serializers.ModelSerializer):
    file = serializers.FileField(validators=[validate_pdf])

    class Meta:
        model = FloorPlan
        fields = ["id", "building", "floor_label", "file", "order", "is_active", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at"]


class FloorPlanNestedSerializer(serializers.ModelSerializer):
    class Meta:
        model = FloorPlan
        fields = ["id", "floor_label", "file", "order"]
        read_only_fields = fields


class BuildingSerializer(serializers.ModelSerializer):
    image = serializers.ImageField(
        required=False,
        allow_null=True,
        validators=[validate_image],
    )
    images = serializers.SerializerMethodField()
    gallery_images = serializers.ListField(
        child=serializers.ImageField(validators=[validate_image]),
        required=False,
        write_only=True,
        max_length=MAX_GALLERY_IMAGES,
    )
    delete_image_ids = serializers.ListField(
        child=serializers.CharField(),
        required=False,
        write_only=True,
    )
    image_order = serializers.ListField(
        child=serializers.CharField(),
        required=False,
        write_only=True,
    )

    class Meta:
        model = Building
        fields = [
            "id",
            "name",
            "code",
            "description",
            "image",
            "images",
            "gallery_images",
            "delete_image_ids",
            "image_order",
            "order",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_images(self, obj):
        return building_images_data(obj)

    def validate_delete_image_ids(self, value):
        return clean_uuid_list(value)

    def validate_image_order(self, value):
        return clean_uuid_list(value)

    def _add_gallery_images(self, building, images):
        start = (
            building.gallery_images.aggregate(max_order=Max("order"))["max_order"]
            or 0
        ) + 1
        BuildingImage.objects.bulk_create(
            [
                BuildingImage(building=building, image=image, order=start + index)
                for index, image in enumerate(images)
            ]
        )

    def create(self, validated_data):
        images = validated_data.pop("gallery_images", [])
        building = super().create(validated_data)
        if images:
            self._add_gallery_images(building, images)
        return building

    def update(self, instance, validated_data):
        images = validated_data.pop("gallery_images", None)
        delete_ids = validated_data.pop("delete_image_ids", None)
        image_order = validated_data.pop("image_order", None)
        if delete_ids:
            instance.gallery_images.filter(id__in=delete_ids).delete()
        instance = super().update(instance, validated_data)
        if image_order:
            for index, image_id in enumerate(image_order):
                instance.gallery_images.filter(id=image_id).update(order=index)
        if images:
            self._add_gallery_images(instance, images)
        return instance


class BuildingDetailSerializer(BuildingSerializer):
    floor_plans = serializers.SerializerMethodField()

    class Meta(BuildingSerializer.Meta):
        fields = [*BuildingSerializer.Meta.fields, "floor_plans"]

    def get_floor_plans(self, obj):
        user = getattr(self.context.get("request"), "user", None)
        queryset = obj.floor_plans.all()
        if not (user and user.is_authenticated and user.is_administrator):
            queryset = queryset.filter(is_active=True)
        return FloorPlanNestedSerializer(queryset, many=True).data
