
from rest_framework import serializers

from .models import (
    College,
    Achievement,
    GalleryCategory,
    GalleryItem,
    CollegeVideo,
    CollegeFooter,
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


class CollegeVideoSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(
        source="category.name",
        read_only=True,
    )

    category_slug = serializers.CharField(
        source="category.slug",
        read_only=True,
    )

    video_url = serializers.SerializerMethodField()
    poster = serializers.SerializerMethodField()

    class Meta:
        model = CollegeVideo
        fields = [
            "id",
            "title",
            "description",
            "video_url",
            "poster",
            "category",
            "category_name",
            "category_slug",
            "display_order",
            "is_active",
        ]
        read_only_fields = [
            "id",
            "video_url",
            "poster",
            "category_name",
            "category_slug",
        ]

    def get_video_url(self, obj):
        if not obj.video:
            return None

        url = obj.video.url
        request = self.context.get("request")
        return request.build_absolute_uri(url) if request else url

    def get_poster(self, obj):
        if not obj.poster:
            return None

        url = obj.poster.url
        request = self.context.get("request")
        return request.build_absolute_uri(url) if request else url


# ==========================================
# COLLEGE FOOTER SERIALIZER
# ==========================================

class CollegeFooterSerializer(serializers.ModelSerializer):

    class Meta:
        model = CollegeFooter

        fields = [
            "id",
            "full_address",
            "contact_number",
            "contact_email",
            "website",
            "instagram_url",
            "facebook_url",
            "twitter_url",
            "linkedin_url",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]


# ==========================================
# COLLEGE UPDATE SERIALIZER
# ==========================================

class CollegeUpdateSerializer(serializers.ModelSerializer):

    hero_background_image = serializers.ImageField(
        required=False,
        allow_null=True,
    )

    class Meta:
        model = College

        fields = [
            "about",
            "enquiry_url",
            "hero_background_image",
        ]


# ==========================================
# PUBLIC COLLEGE SERIALIZER
# ==========================================

class PublicCollegeSerializer(serializers.ModelSerializer):

    logo = serializers.SerializerMethodField()

    hero_background_image = serializers.SerializerMethodField()

    public_url = serializers.SerializerMethodField()

    achievements = serializers.SerializerMethodField()

    courses = serializers.SerializerMethodField()

    gallery = serializers.SerializerMethodField()

    gallery_categories = serializers.SerializerMethodField()

    videos = serializers.SerializerMethodField()

    footer = serializers.SerializerMethodField()

    class Meta:
        model = College

        fields = [
            "id",
            "name",
            "slug",
            "logo",
            "hero_background_image",
            "location",
            "about",
            "enquiry_url",
            "public_url",
            "achievements",
            "courses",
            "gallery",
            "gallery_categories",
            "videos",
            "footer",
        ]

    def get_logo(self, obj):
        request = self.context.get("request")

        if not obj.logo:
            return None

        url = obj.logo.url

        if request:
            return request.build_absolute_uri(url)

        return url

    def get_hero_background_image(self, obj):
        request = self.context.get("request")

        if not obj.hero_background_image:
            return None

        url = obj.hero_background_image.url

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
            .exclude(category__name__regex=r"^\d+$")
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
            .exclude(name__regex=r"^\d+$")
            .order_by("display_order", "name")
        )

        return GalleryCategorySerializer(
            items,
            many=True,
        ).data

    def get_videos(self, obj):
        items = (
            obj.videos
            .filter(
                is_active=True,
                category__is_active=True,
            )
            .exclude(category__slug="posters")
            .exclude(category__name__regex=r"^\d+$")
            .select_related("category")
            .order_by("display_order", "-created_at")
        )

        return CollegeVideoSerializer(
            items,
            many=True,
            context=self.context,
        ).data

    def get_footer(self, obj):
        try:
            footer = obj.footer
        except CollegeFooter.DoesNotExist:
            return None

        return CollegeFooterSerializer(
            footer,
            context=self.context,
        ).data
