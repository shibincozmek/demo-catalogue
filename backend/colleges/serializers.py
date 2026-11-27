
from rest_framework import serializers

from .models import (
    College,
    Achievement,
    GalleryCategory,
    GalleryItem,
)


class AchievementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Achievement
        fields = [
            "id",
            "title",
            "value",
            "description",
            "icon",
            "display_order",
            "is_active",
        ]
        read_only_fields = ["id"]


class GalleryCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = GalleryCategory
        fields = [
            "id",
            "name",
            "slug",
            "display_order",
            "is_active",
        ]
        read_only_fields = ["id", "slug"]


class GalleryItemSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(
        source="category.name",
        read_only=True,
    )

    category_slug = serializers.CharField(
        source="category.slug",
        read_only=True,
    )

    image = serializers.SerializerMethodField()

    class Meta:
        model = GalleryItem
        fields = [
            "id",
            "title",
            "image",
            "description",
            "category",
            "category_name",
            "category_slug",
            "display_order",
            "is_active",
        ]
        read_only_fields = [
            "id",
            "image",
            "category_name",
            "category_slug",
        ]

    def get_image(self, obj):
        request = self.context.get("request")

        if not obj.image:
            return None

        url = obj.image.url

        return request.build_absolute_uri(url) if request else url


class CollegeUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = College
        fields = [
            "about",
            "vision",
            "mission",
        ]


class PublicCollegeSerializer(serializers.ModelSerializer):
    logo = serializers.SerializerMethodField()
    public_url = serializers.SerializerMethodField()
    achievements = serializers.SerializerMethodField()
    courses = serializers.SerializerMethodField()
    gallery = serializers.SerializerMethodField()
    gallery_categories = serializers.SerializerMethodField()

    class Meta:
        model = College
        fields = [
            "id",
            "name",
            "slug",
            "logo",
            "location",
            "about",
            "vision",
            "mission",
            "public_url",
            "achievements",
            "courses",
            "gallery",
            "gallery_categories",
        ]

    def get_logo(self, obj):
        request = self.context.get("request")

        if not obj.logo:
            return None

        url = obj.logo.url
        return request.build_absolute_uri(url) if request else url

    def get_public_url(self, obj):
        return obj.public_url_path

    def get_achievements(self, obj):
        items = obj.achievements.filter(is_active=True)
        return AchievementSerializer(items, many=True).data

    def get_courses(self, obj):
        # Keep this empty until the Course model and its API
        # are connected. This avoids depending on a model
        # that may not yet exist in your project.
        return []

    def get_gallery(self, obj):
        items = obj.gallery_items.filter(is_active=True).select_related("category")
        return GalleryItemSerializer(
            items,
            many=True,
            context=self.context,
        ).data

    def get_gallery_categories(self, obj):
        items = obj.gallery_categories.filter(is_active=True)
        return GalleryCategorySerializer(items, many=True).data
