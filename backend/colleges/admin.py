
from django.contrib import admin
from .models import College


@admin.register(College)
class CollegeAdmin(admin.ModelAdmin):

    list_display = (
        "name",
        "slug",
        "location",
        "is_active",
        "created_at",
    )

    list_filter = ("is_active",)

    search_fields = (
        "name",
        "slug",
        "location",
    )

    readonly_fields = (
        "slug",
        "created_at",
    )

    fields = (
        "name",
        "slug",
        "logo",
        "location",
        "is_active",
        "created_at",
    )
