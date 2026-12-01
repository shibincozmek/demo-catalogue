
from pathlib import Path

from django.contrib.auth import authenticate
from django.db import transaction
from django.utils.text import slugify

from rest_framework import generics, status
from rest_framework.decorators import (
    api_view,
    permission_classes,
    authentication_classes,
    parser_classes,
)
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.authentication import TokenAuthentication
from rest_framework.authtoken.models import Token
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.response import Response

from .models import (
    College,
    Achievement,
    GalleryCategory,
    GalleryItem,
    CollegeVideo,
    CollegeFooter,
)

from .serializers import (
    PublicCollegeSerializer,
    AchievementSerializer,
    GalleryCategorySerializer,
    GalleryItemSerializer,
    CollegeVideoSerializer,
    CollegeUpdateSerializer,
    CollegeFooterSerializer,
)


# --------------------------------------------------
# GALLERY CATEGORY CONFIGURATION
# --------------------------------------------------

ALLOWED_GALLERY_CATEGORIES = [
    "Sports",
    "Events",
    "Campus",
    "Arts",
    "Posters",
]


# --------------------------------------------------
# HELPERS
# --------------------------------------------------

def get_manager_college(request):
    try:
        return request.user.college_manager_profile.college
    except AttributeError:
        return None


def get_manager_college_for_user(user):
    try:
        return user.college_manager_profile.college
    except AttributeError:
        return None


def college_data(request, college):
    logo = None
    hero_background_image = None

    if college.logo:
        logo = request.build_absolute_uri(college.logo.url)

    if college.hero_background_image:
        hero_background_image = request.build_absolute_uri(
            college.hero_background_image.url
        )

    return {
        "id": college.id,
        "name": college.name,
        "slug": college.slug,
        "logo": logo,
        "hero_background_image": hero_background_image,
        "location": college.location,
        "about": college.about,
        "enquiry_url": college.enquiry_url,
        "public_url": college.public_url_path,
    }


def active_gallery_categories(college):
    """
    Return active categories for this college, excluding numeric legacy rows.
    """

    return (
        GalleryCategory.objects
        .filter(
            college=college,
            is_active=True,
        )
        .exclude(name__regex=r"^\d+$")
        .order_by("display_order", "name")
    )


def ensure_gallery_categories(college):
    for name in ALLOWED_GALLERY_CATEGORIES:
        GalleryCategory.objects.get_or_create(
            college=college,
            slug=slugify(name),
            defaults={
                "name": name,
                "is_active": True,
            },
        )


def get_gallery_category_by_id(college, category_id):
    """
    Find an existing category using its database ID.
    The category must belong to the logged-in CM's college.
    """

    return GalleryCategory.objects.filter(
        id=category_id,
        college=college,
        is_active=True,
    ).exclude(name__regex=r"^\d+$").first()


# --------------------------------------------------
# PUBLIC COLLEGE LIST
# GET /api/public/colleges/
# --------------------------------------------------

class PublicCollegeListView(generics.ListAPIView):
    serializer_class = PublicCollegeSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        return College.objects.filter(is_active=True)


# --------------------------------------------------
# PUBLIC COLLEGE DETAIL
# GET /api/public/colleges/<slug>/
# --------------------------------------------------

class PublicCollegeDetailView(generics.RetrieveAPIView):
    serializer_class = PublicCollegeSerializer
    permission_classes = [AllowAny]
    lookup_field = "slug"

    def get_queryset(self):
        return College.objects.filter(is_active=True)


# --------------------------------------------------
# CM LOGIN
# POST /api/cm/login/
# --------------------------------------------------

@api_view(["POST"])
@permission_classes([AllowAny])
def cm_login(request):
    username = request.data.get("username")
    password = request.data.get("password")

    if not username or not password:
        return Response(
            {"message": "Username and password are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    user = authenticate(
        request,
        username=username,
        password=password,
    )

    if not user:
        return Response(
            {"message": "Invalid username or password."},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    if not user.is_active:
        return Response(
            {"message": "Your account is inactive."},
            status=status.HTTP_403_FORBIDDEN,
        )

    college = get_manager_college_for_user(user)

    if not college:
        return Response(
            {"message": "No college manager profile is assigned."},
            status=status.HTTP_403_FORBIDDEN,
        )

    if not college.is_active:
        return Response(
            {"message": "This college is currently inactive."},
            status=status.HTTP_403_FORBIDDEN,
        )

    token, _ = Token.objects.get_or_create(user=user)

    return Response(
        {
            "message": "Login successful.",
            "token": token.key,
            "user": {
                "id": user.id,
                "username": user.username,
                "first_name": user.first_name,
                "last_name": user.last_name,
                "email": user.email,
            },
            "college": college_data(request, college),
        },
        status=status.HTTP_200_OK,
    )


# --------------------------------------------------
# CM PROFILE
# GET /api/cm/me/
# --------------------------------------------------

@api_view(["GET"])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def cm_me(request):
    college = get_manager_college(request)

    if not college:
        return Response(
            {"message": "No college manager profile is assigned."},
            status=status.HTTP_403_FORBIDDEN,
        )

    return Response(
        {
            "user": {
                "id": request.user.id,
                "username": request.user.username,
                "first_name": request.user.first_name,
                "last_name": request.user.last_name,
                "email": request.user.email,
            },
            "college": college_data(request, college),
        }
    )


# --------------------------------------------------
# CM COLLEGE DETAILS
# GET / PATCH /api/cm/college/
# --------------------------------------------------

@api_view(["GET", "PATCH"])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def cm_college(request):
    college = get_manager_college(request)

    if not college:
        return Response(
            {"message": "No college assigned."},
            status=status.HTTP_403_FORBIDDEN,
        )

    if request.method == "GET":
        return Response(college_data(request, college))

    serializer = CollegeUpdateSerializer(
        college,
        data=request.data,
        partial=True,
    )

    if serializer.is_valid():
        serializer.save()

        return Response(
            {
                "message": "College information saved successfully.",
                "college": college_data(request, college),
            }
        )

    return Response(
        serializer.errors,
        status=status.HTTP_400_BAD_REQUEST,
    )


# --------------------------------------------------
# CM FOOTER DETAILS
# GET / PATCH /api/cm/footer/
# --------------------------------------------------

@api_view(["GET", "PATCH"])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def cm_footer(request):
    """
    GET:
        Retrieve the logged-in CM's college footer.

    PATCH:
        Update the logged-in CM's college footer.

    The college is always determined from the authenticated user.
    The frontend cannot choose or change the college.
    """

    college = get_manager_college(request)

    if not college:
        return Response(
            {"message": "No college assigned."},
            status=status.HTTP_403_FORBIDDEN,
        )

    if not college.is_active:
        return Response(
            {"message": "This college is currently inactive."},
            status=status.HTTP_403_FORBIDDEN,
        )

    # Get the existing footer or create an empty one.
    footer, created = CollegeFooter.objects.get_or_create(
        college=college
    )

    # ----------------------------------------------
    # GET: FETCH FOOTER DETAILS
    # ----------------------------------------------

    if request.method == "GET":

        serializer = CollegeFooterSerializer(
            footer,
            context={"request": request},
        )

        return Response(
            {
                "message": "Footer details retrieved successfully.",
                "footer": serializer.data,
            },
            status=status.HTTP_200_OK,
        )

    # ----------------------------------------------
    # PATCH: UPDATE FOOTER DETAILS
    # ----------------------------------------------

    serializer = CollegeFooterSerializer(
        footer,
        data=request.data,
        partial=True,
        context={"request": request},
    )

    if serializer.is_valid():
        serializer.save()

        return Response(
            {
                "message": "Footer details updated successfully.",
                "footer": serializer.data,
            },
            status=status.HTTP_200_OK,
        )

    return Response(
        {
            "message": "Please correct the footer information.",
            "errors": serializer.errors,
        },
        status=status.HTTP_400_BAD_REQUEST,
    )


# --------------------------------------------------
# CM ACHIEVEMENTS
# GET / POST /api/cm/achievements/
# --------------------------------------------------

@api_view(["GET", "POST"])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def cm_achievements(request):
    college = get_manager_college(request)

    if not college:
        return Response(
            {"message": "No college assigned."},
            status=status.HTTP_403_FORBIDDEN,
        )

    if request.method == "GET":
        achievements = Achievement.objects.filter(
            college=college,
            is_active=True,
        )

        return Response(
            AchievementSerializer(
                achievements,
                many=True,
            ).data
        )

    serializer = AchievementSerializer(data=request.data)

    if serializer.is_valid():
        achievement = serializer.save(college=college)

        return Response(
            AchievementSerializer(achievement).data,
            status=status.HTTP_201_CREATED,
        )

    return Response(
        serializer.errors,
        status=status.HTTP_400_BAD_REQUEST,
    )


# --------------------------------------------------
# DELETE ACHIEVEMENT
# DELETE /api/cm/achievements/<id>/
# --------------------------------------------------

@api_view(["DELETE"])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def cm_delete_achievement(request, achievement_id):
    college = get_manager_college(request)

    if not college:
        return Response(
            {"message": "No college assigned."},
            status=status.HTTP_403_FORBIDDEN,
        )

    achievement = Achievement.objects.filter(
        id=achievement_id,
        college=college,
    ).first()

    if not achievement:
        return Response(
            {"message": "Achievement not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    achievement.delete()

    return Response(status=status.HTTP_204_NO_CONTENT)


# --------------------------------------------------
# CM GALLERY CATEGORIES
# GET / POST /api/cm/gallery/categories/
# --------------------------------------------------

@api_view(["GET", "POST"])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def cm_gallery_categories(request):
    college = get_manager_college(request)

    if not college:
        return Response(
            {"message": "No college assigned."},
            status=status.HTTP_403_FORBIDDEN,
        )

    # GET: Ensure standard categories exist, then return this college's categories.
    if request.method == "GET":
        ensure_gallery_categories(college)
        categories = active_gallery_categories(college)

        serializer = GalleryCategorySerializer(
            categories,
            many=True,
        )

        return Response(serializer.data)

    # POST: Create a category scoped to the logged-in CM's college.
    name = str(request.data.get("name", "")).strip()

    if not name:
        return Response(
            {"name": ["Please enter a category name."]},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if len(name) > 100:
        return Response(
            {"name": ["Category names must be 100 characters or fewer."]},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if name.isdigit():
        return Response(
            {"name": ["Category names cannot contain only numbers."]},
            status=status.HTTP_400_BAD_REQUEST,
        )

    category_slug = slugify(name)

    if not category_slug:
        return Response(
            {"name": ["Enter a category name containing letters or numbers."]},
            status=status.HTTP_400_BAD_REQUEST,
        )

    category, created = GalleryCategory.objects.get_or_create(
        college=college,
        slug=category_slug,
        defaults={
            "name": name,
            "is_active": True,
        },
    )

    if not category.is_active:
        category.is_active = True
        category.save(update_fields=["is_active"])

    return Response(
        {
            "message": (
                "Category created successfully."
                if created
                else "Category already exists."
            ),
            "category": GalleryCategorySerializer(category).data,
        },
        status=(
            status.HTTP_201_CREATED
            if created
            else status.HTTP_200_OK
        ),
    )


# --------------------------------------------------
# CM GALLERY
# GET / POST /api/cm/gallery/
# --------------------------------------------------

@api_view(["GET", "POST"])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def cm_gallery(request):
    college = get_manager_college(request)

    if not college:
        return Response(
            {"message": "No college assigned."},
            status=status.HTTP_403_FORBIDDEN,
        )

    # ----------------------------------------------
    # GET: FETCH GALLERY IMAGES
    # ----------------------------------------------

    if request.method == "GET":

        images = (
            GalleryItem.objects
            .filter(
                college=college,
                is_active=True,
                category__is_active=True,
            )
            .exclude(category__name__regex=r"^\d+$")
            .select_related("category")
            .order_by("display_order", "-created_at")
        )

        serializer = GalleryItemSerializer(
            images,
            many=True,
            context={"request": request},
        )

        return Response(serializer.data)

    # ----------------------------------------------
    # POST: UPLOAD IMAGE
    # ----------------------------------------------

    image_files = request.FILES.getlist("images")
    legacy_single_image = not image_files
    if not image_files:
        image_file = request.FILES.get("image")
        image_files = [image_file] if image_file else []

    category_id = request.data.get("category")

    title = str(
        request.data.get("title", "")
    ).strip()

    description = str(
        request.data.get("description", "")
    ).strip()

    if not image_files:
        return Response(
            {"images": ["Please select at least one image."]},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not category_id:
        return Response(
            {"category": ["Please select a category."]},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        category_id = int(category_id)
    except (TypeError, ValueError):
        return Response(
            {"category": ["Invalid category selection."]},
            status=status.HTTP_400_BAD_REQUEST,
        )

    category = get_gallery_category_by_id(
        college,
        category_id,
    )

    if not category:
        return Response(
            {
                "category": [
                    "Please select an active category belonging to your college."
                ]
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    with transaction.atomic():
        gallery_images = [
            GalleryItem.objects.create(
                college=college,
                category=category,
                title=title or image_file.name,
                description=description,
                image=image_file,
                is_active=True,
            )
            for image_file in image_files
        ]

    serializer = GalleryItemSerializer(
        gallery_images,
        many=True,
        context={"request": request},
    )
    serialized_gallery = serializer.data
    if legacy_single_image and len(serialized_gallery) == 1:
        serialized_gallery = serialized_gallery[0]

    return Response(
        {
            "message": "Gallery images uploaded successfully.",
            "gallery": serialized_gallery,
        },
        status=status.HTTP_201_CREATED,
    )


# --------------------------------------------------
# DELETE GALLERY IMAGE
# DELETE /api/cm/gallery/<id>/
# --------------------------------------------------

@api_view(["DELETE"])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def cm_delete_gallery_image(request, image_id):
    college = get_manager_college(request)

    if not college:
        return Response(
            {"message": "No college assigned."},
            status=status.HTTP_403_FORBIDDEN,
        )

    image = GalleryItem.objects.filter(
        id=image_id,
        college=college,
    ).first()

    if not image:
        return Response(
            {"message": "Gallery image not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if image.image:
        image.image.delete(save=False)

    image.delete()

    return Response(status=status.HTTP_204_NO_CONTENT)


# --------------------------------------------------
# CM GALLERY VIDEOS
# GET / POST /api/cm/gallery/videos/
# --------------------------------------------------

@api_view(["GET", "POST"])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser, JSONParser])
def cm_gallery_videos(request):
    college = get_manager_college(request)

    if not college:
        return Response(
            {"message": "No college assigned."},
            status=status.HTTP_403_FORBIDDEN,
        )

    if request.method == "GET":
        videos = (
            CollegeVideo.objects
            .filter(
                college=college,
                is_active=True,
                category__is_active=True,
            )
            .exclude(category__slug="posters")
            .select_related("category")
            .order_by("display_order", "-created_at")
        )

        return Response(
            CollegeVideoSerializer(
                videos,
                many=True,
                context={"request": request},
            ).data
        )

    video_file = request.FILES.get("video")
    if not video_file:
        return Response(
            {"video": ["Please select a video file."]},
            status=status.HTTP_400_BAD_REQUEST,
        )

    allowed_extensions = {".mp4", ".m4v", ".mov", ".webm", ".ogv", ".ogg"}
    if Path(video_file.name).suffix.lower() not in allowed_extensions:
        return Response(
            {"video": ["Upload an MP4, M4V, MOV, WebM, OGV or OGG video."]},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if not video_file.size:
        return Response(
            {"video": ["The selected video file is empty."]},
            status=status.HTTP_400_BAD_REQUEST,
        )

    category_id = request.data.get("category")
    if not category_id:
        return Response(
            {"category": ["Please select a category."]},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        category_id = int(category_id)
    except (TypeError, ValueError):
        return Response(
            {"category": ["Invalid category selection."]},
            status=status.HTTP_400_BAD_REQUEST,
        )

    category = get_gallery_category_by_id(college, category_id)
    if not category or category.slug == "posters":
        return Response(
            {
                "category": [
                    "Please select an active, non-Posters category belonging to your college."
                ]
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    title = str(request.data.get("title", "")).strip() or video_file.name
    if len(title) > 200:
        return Response(
            {"title": ["Video titles must be 200 characters or fewer."]},
            status=status.HTTP_400_BAD_REQUEST,
        )

    video = CollegeVideo.objects.create(
        college=college,
        category=category,
        title=title,
        description=str(request.data.get("description", "")).strip(),
        video=video_file,
        is_active=True,
    )

    return Response(
        {
            "message": "Gallery video uploaded successfully.",
            "video": CollegeVideoSerializer(
                video,
                context={"request": request},
            ).data,
        },
        status=status.HTTP_201_CREATED,
    )


# --------------------------------------------------
# DELETE GALLERY VIDEO
# DELETE /api/cm/gallery/videos/<id>/
# --------------------------------------------------

@api_view(["DELETE"])
@authentication_classes([TokenAuthentication])
@permission_classes([IsAuthenticated])
def cm_delete_gallery_video(request, video_id):
    college = get_manager_college(request)

    if not college:
        return Response(
            {"message": "No college assigned."},
            status=status.HTTP_403_FORBIDDEN,
        )

    video = CollegeVideo.objects.filter(
        id=video_id,
        college=college,
    ).first()

    if not video:
        return Response(
            {"message": "Gallery video not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if video.video:
        video.video.delete(save=False)
    if video.poster:
        video.poster.delete(save=False)

    video.delete()

    return Response(status=status.HTTP_204_NO_CONTENT)
