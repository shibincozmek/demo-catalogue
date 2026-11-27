
from django.urls import path

from .views import (
    PublicCollegeListView,
    PublicCollegeDetailView,
)

urlpatterns = [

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

]
