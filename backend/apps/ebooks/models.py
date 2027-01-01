"""Ebooks module — catalog of PDF study materials."""
from common.upload import UploadToPath
from common.validators import validate_image, validate_pdf
from django.db import models


class Book(models.Model):
    """A study material (PDF file and/or external URL) with an optional cover image."""

    class Category(models.TextChoices):
        SUBJECT = "subject", "Subject"
        ARCHIVE = "archive", "Archive"
        RESEARCH = "research", "Research"
        YOUTUBE = "youtube", "Youtube Resource"
        TEXTBOOK = "textbook", "Textbook"
        MODULE = "module", "Module"
        REFERENCE = "reference", "Reference"
        SYLLABUS = "syllabus", "Syllabus"

    class YearLevel(models.TextChoices):
        FIRST = "1st", "1st Year"
        SECOND = "2nd", "2nd Year"
        THIRD = "3rd", "3rd Year"
        FOURTH = "4th", "4th Year"
        FIFTH = "5th", "5th Year"

    class Course(models.TextChoices):
        BSCPE = "BSCpE", "BSCpE"
        BSCE = "BSCE", "BSCE"
        BSARCHI = "BSARCHI", "BSARCHI"
        BSECE = "BSECE", "BSECE"

    title = models.CharField(max_length=200)
    author = models.CharField(max_length=200, blank=True)
    description = models.TextField(blank=True)
    cover = models.ImageField(
        upload_to=UploadToPath("ebooks/covers"),
        blank=True,
        null=True,
        validators=[validate_image],
    )
    file = models.FileField(
        upload_to=UploadToPath("ebooks/files"),
        blank=True,
        null=True,
        validators=[validate_pdf],
    )
    url = models.URLField(max_length=500, blank=True, default="")
    category = models.CharField(max_length=80, default=Category.TEXTBOOK)
    year_level = models.CharField(
        max_length=10, choices=YearLevel.choices, blank=True, default=""
    )
    course = models.CharField(
        max_length=10, choices=Course.choices, blank=True, default=""
    )
    subject = models.CharField(max_length=120, blank=True, default="")
    pages = models.PositiveIntegerField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["order", "-created_at"]
        indexes = [
            models.Index(fields=["category", "is_active"]),
            models.Index(fields=["-created_at"]),
        ]

    def __str__(self):
        return self.title
