
from django.urls import path

from .views import (
    PublicCollegeListView,
    PublicCollegeDetailView,
    cm_login,
    cm_me,
    cm_college,
    cm_footer,
    cm_achievements,
    cm_delete_achievement,
    cm_gallery_categories,
    cm_gallery,
    cm_delete_gallery_image,
    cm_gallery_videos,
    cm_delete_gallery_video,
)

urlpatterns = [
    # Public APIs
    path(
        "public/colleges/",
        PublicCollegeListView.as_view(),
        name="public-college-list",
    ),
    path(
        "public/colleges/<slug:slug>/",
        PublicCollegeDetailView.as_view(),
        name="public-college-detail",
    ),

    # CM authentication
    path("cm/login/", cm_login, name="cm-login"),
    path("cm/me/", cm_me, name="cm-me"),

    # CM college details
    path("cm/college/", cm_college, name="cm-college"),

    # CM footer details
    path("cm/footer/", cm_footer, name="cm-footer"),

    # CM achievements
    path("cm/achievements/", cm_achievements, name="cm-achievements"),
    path(
        "cm/achievements/<int:achievement_id>/",
        cm_delete_achievement,
        name="cm-delete-achievement",
    ),

    # CM gallery
    path(
        "cm/gallery/categories/",
        cm_gallery_categories,
        name="cm-gallery-categories",
    ),
    path("cm/gallery/", cm_gallery, name="cm-gallery"),
    path(
        "cm/gallery/<int:image_id>/",
        cm_delete_gallery_image,
        name="cm-delete-gallery-image",
    ),
    path("cm/gallery/videos/", cm_gallery_videos, name="cm-gallery-videos"),
    path(
        "cm/gallery/videos/<int:video_id>/",
        cm_delete_gallery_video,
        name="cm-delete-gallery-video",
    ),
]
