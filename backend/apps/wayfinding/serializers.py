"""Wayfinding serializers."""
from common.image_gallery import (
    MAX_GALLERY_IMAGES,
    clean_uuid_list,
    gallery_image_data,
)
from common.validators import validate_image
from django.db.models import Max
from rest_framework import serializers

from .models import RoomLocation, RoomLocationImage


class RoomLocationSerializer(serializers.ModelSerializer):
    building_name = serializers.CharField(source="building.name", read_only=True)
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
        model = RoomLocation
        fields = [
            "id",
            "building",
            "building_name",
            "name",
            "code",
            "category",
            "floor",
            "description",
            "images",
            "gallery_images",
            "delete_image_ids",
            "image_order",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "building_name", "created_at", "updated_at"]

    def get_images(self, obj):
        return gallery_image_data(obj.images.all())

    def validate_delete_image_ids(self, value):
        return clean_uuid_list(value)

    def validate_image_order(self, value):
        return clean_uuid_list(value)

    def _add_gallery_images(self, location, images):
        start = (
            location.images.aggregate(max_order=Max("order"))["max_order"] or 0
        ) + 1
        RoomLocationImage.objects.bulk_create(
            [
                RoomLocationImage(location=location, image=image, order=start + index)
                for index, image in enumerate(images)
            ]
        )

    def create(self, validated_data):
        images = validated_data.pop("gallery_images", [])
        validated_data.pop("delete_image_ids", None)
        validated_data.pop("image_order", None)
        location = super().create(validated_data)
        if images:
            self._add_gallery_images(location, images)
        return location

    def update(self, instance, validated_data):
        images = validated_data.pop("gallery_images", None)
        delete_ids = validated_data.pop("delete_image_ids", None)
        image_order = validated_data.pop("image_order", None)
        if delete_ids:
            instance.images.filter(id__in=delete_ids).delete()
        instance = super().update(instance, validated_data)
        if image_order:
            for index, image_id in enumerate(image_order):
                instance.images.filter(id=image_id).update(order=index)
        if images:
            self._add_gallery_images(instance, images)
        return instance
