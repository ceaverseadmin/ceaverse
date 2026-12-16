"""Shared helpers for ordered image galleries."""
import uuid

MAX_GALLERY_IMAGES = 10


def clean_uuid_list(value):
    """Keep only valid UUID strings from a list field."""
    valid = []
    for raw in value:
        try:
            valid.append(str(uuid.UUID(str(raw))))
        except (ValueError, AttributeError, TypeError):
            continue
    return valid


def gallery_image_data(images):
    """Serialise persisted gallery images as ``{id, image}`` entries."""
    return [
        {"id": str(image.id), "image": image.image.url}
        for image in images
    ]
