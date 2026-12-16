from django.contrib import admin

from .models import RoomLocation, RoomLocationImage


class RoomLocationImageInline(admin.TabularInline):
    model = RoomLocationImage
    extra = 0


@admin.register(RoomLocation)
class RoomLocationAdmin(admin.ModelAdmin):
    list_display = ["name", "code", "building", "category", "floor", "is_active"]
    list_filter = ["category", "building", "is_active"]
    search_fields = ["name", "code", "description", "building__name"]
    inlines = [RoomLocationImageInline]
