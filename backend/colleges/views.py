
from django.contrib.auth import authenticate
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
)

from .serializers import (
    PublicCollegeSerializer,
    AchievementSerializer,
    GalleryCategorySerializer,
    GalleryItemSerializer,
    CollegeUpdateSerializer,
)


# --------------------------------------------------
# HELPER: GET THE LOGGED-IN CM'S COLLEGE
# --------------------------------------------------

def get_manager_college(request):
    try:
        return request.user.college_manager_profile.college
    except AttributeError:
        return None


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


def get_manager_college_for_user(user):
    try:
        return user.college_manager_profile.college
    except AttributeError:
        return None


def college_data(request, college):
    logo = None

    if college.logo:
        logo = request.build_absolute_uri(college.logo.url)

    return {
        "id": college.id,
        "name": college.name,
        "slug": college.slug,
        "logo": logo,
        "location": college.location,
        "about": college.about,
        "vision": college.vision,
        "mission": college.mission,
        "public_url": college.public_url_path,
    }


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

    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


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
            AchievementSerializer(achievements, many=True).data
        )

    serializer = AchievementSerializer(data=request.data)

    if serializer.is_valid():
        achievement = serializer.save(college=college)

        return Response(
            AchievementSerializer(achievement).data,
            status=status.HTTP_201_CREATED,
        )

    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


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

    if request.method == "GET":
        categories = GalleryCategory.objects.filter(
            college=college,
            is_active=True,
        )

        return Response(
            GalleryCategorySerializer(categories, many=True).data
        )

    name = str(request.data.get("name", "")).strip()

    if not name:
        return Response(
            {"message": "Category name is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    category_slug = slugify(name)

    category, created = GalleryCategory.objects.get_or_create(
        college=college,
        slug=category_slug,
        defaults={"name": name},
    )

    serializer = GalleryCategorySerializer(category)

    return Response(
        serializer.data,
        status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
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

    if request.method == "GET":
        images = GalleryItem.objects.filter(
            college=college,
            is_active=True,
        ).select_related("category")

        return Response(
            GalleryItemSerializer(
                images,
                many=True,
                context={"request": request},
            ).data
        )

    image_file = request.FILES.get("image")
    category_name = str(request.data.get("category", "")).strip()
    title = str(request.data.get("title", "")).strip()
    description = str(request.data.get("description", "")).strip()

    if not image_file:
        return Response(
            {"message": "Please select an image."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not category_name:
        return Response(
            {"message": "Gallery category is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    category_slug = slugify(category_name)

    category, _ = GalleryCategory.objects.get_or_create(
        college=college,
        slug=category_slug,
        defaults={"name": category_name},
    )

    image = GalleryItem.objects.create(
        college=college,
        category=category,
        title=title or image_file.name,
        description=description,
        image=image_file,
    )

    return Response(
        GalleryItemSerializer(
            image,
            context={"request": request},
        ).data,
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
