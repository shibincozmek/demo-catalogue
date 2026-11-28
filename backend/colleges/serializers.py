
from rest_framework import serializers

from .models import (
    College,
    Achievement,
    GalleryCategory,
    GalleryItem,
)


# ==========================================
# ACHIEVEMENT SERIALIZER
# ==========================================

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


# ==========================================
# GALLERY CATEGORY SERIALIZER
# ==========================================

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
        read_only_fields = [
            "id",
            "slug",
        ]


# ==========================================
# GALLERY ITEM SERIALIZER
# ==========================================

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

        if request:
            return request.build_absolute_uri(url)

        return url


# ==========================================
# COLLEGE UPDATE SERIALIZER
# ==========================================

class CollegeUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = College

        fields = [
            "about",
            "vision",
            "mission",
        ]


# ==========================================
# PUBLIC COLLEGE SERIALIZER
# ==========================================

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

        if request:
            return request.build_absolute_uri(url)

        return url

    def get_public_url(self, obj):
        return obj.public_url_path

    def get_achievements(self, obj):
        items = obj.achievements.filter(
            is_active=True
        )

        return AchievementSerializer(
            items,
            many=True,
        ).data

    def get_courses(self, obj):
        # Connect the Course model here when available.
        return []

    def get_gallery(self, obj):
        items = (
            obj.gallery_items
            .filter(is_active=True)
            .select_related("category")
            .order_by("display_order", "-id")
        )

        return GalleryItemSerializer(
            items,
            many=True,
            context=self.context,
        ).data

    def get_gallery_categories(self, obj):
        items = (
            obj.gallery_categories
            .filter(is_active=True)
            .order_by("display_order", "name")
        )

        return GalleryCategorySerializer(
            items,
            many=True,
        ).data
