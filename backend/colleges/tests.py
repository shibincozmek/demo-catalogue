from tempfile import TemporaryDirectory

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from django.test import override_settings
from django.contrib.auth import get_user_model
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from .models import College, CollegeManager, GalleryCategory, CollegeVideo


class CollegeAdminTests(TestCase):
    def test_admin_can_create_college(self):
        user_model = get_user_model()
        admin_user = user_model.objects.create_superuser(
            username="college-admin",
            email="college-admin@example.com",
            password="admin-password",
        )
        self.client.force_login(admin_user)

        response = self.client.post(
            "/admin/colleges/college/add/",
            {
                "name": "New College",
                "location": "Kerala",
                "is_active": "on",
                "_save": "Save",
            },
        )

        self.assertEqual(response.status_code, 302)
        self.assertTrue(College.objects.filter(name="New College").exists())


class CollegeManagerAdminTests(TestCase):
    def test_admin_can_create_college_manager(self):
        user_model = get_user_model()
        admin_user = user_model.objects.create_superuser(
            username="admin",
            email="admin@example.com",
            password="admin-password",
        )
        college = College.objects.create(name="Example College")
        self.client.force_login(admin_user)

        response = self.client.post(
            "/admin/colleges/collegemanager/add/",
            {
                "first_name": "Test",
                "last_name": "Manager",
                "username": "test-manager",
                "email": "manager@example.com",
                "password": "manager-password",
                "confirm_password": "manager-password",
                "college": college.pk,
                "is_active": "on",
                "_save": "Save",
            },
        )

        self.assertEqual(response.status_code, 302)
        manager = CollegeManager.objects.get(user__username="test-manager")
        self.assertEqual(manager.college, college)
        self.assertTrue(manager.user.check_password("manager-password"))

        response = self.client.get(
            f"/admin/colleges/collegemanager/{manager.pk}/change/"
        )
        self.assertContains(response, "http://localhost:5173/cm/login")


class GalleryCategoryApiTests(TestCase):
    client_class = APIClient

    def test_category_list_creates_categories_for_each_college(self):
        user_model = get_user_model()
        first_college = College.objects.create(name="First College")
        first_user = user_model.objects.create_user(
            username="first-manager",
            password="password",
        )
        CollegeManager.objects.create(
            user=first_user,
            college=first_college,
        )
        first_token = Token.objects.create(user=first_user)

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Token {first_token.key}"
        )
        first_response = self.client.get("/api/cm/gallery/categories/")

        expected_names = {"Sports", "Events", "Campus", "Arts", "Posters"}
        self.assertEqual(first_response.status_code, 200)
        self.assertEqual(
            {category["name"] for category in first_response.json()},
            expected_names,
        )
        self.assertEqual(
            GalleryCategory.objects.filter(college=first_college).count(),
            len(expected_names),
        )

        second_college = College.objects.create(name="Second College")
        second_user = user_model.objects.create_user(
            username="second-manager",
            password="password",
        )
        CollegeManager.objects.create(
            user=second_user,
            college=second_college,
        )
        second_token = Token.objects.create(user=second_user)

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Token {second_token.key}"
        )
        second_response = self.client.get("/api/cm/gallery/categories/")

        self.assertEqual(second_response.status_code, 200)
        self.assertEqual(
            {category["name"] for category in second_response.json()},
            expected_names,
        )
        self.assertEqual(
            GalleryCategory.objects.filter(college=second_college).count(),
            len(expected_names),
        )

    def test_custom_category_is_returned_only_for_its_college(self):
        user_model = get_user_model()
        college = College.objects.create(name="Custom Category College")
        user = user_model.objects.create_user(
            username="category-manager",
            password="password",
        )
        CollegeManager.objects.create(user=user, college=college)
        token = Token.objects.create(user=user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")

        create_response = self.client.post(
            "/api/cm/gallery/categories/",
            {"name": "Graduation Day"},
            content_type="application/json",
        )

        self.assertEqual(create_response.status_code, 201)
        category = create_response.json()["category"]
        self.assertEqual(category["name"], "Graduation Day")

        other_college = College.objects.create(name="Other College")
        college_response = self.client.get(
            f"/api/public/colleges/{college.slug}/"
        )
        other_response = self.client.get(
            f"/api/public/colleges/{other_college.slug}/"
        )

        college_category_names = {
            item["name"]
            for item in college_response.json()["gallery_categories"]
        }
        other_category_names = {
            item["name"]
            for item in other_response.json()["gallery_categories"]
        }
        self.assertIn("Graduation Day", college_category_names)
        self.assertNotIn("Graduation Day", other_category_names)

    def test_gallery_upload_saves_multiple_images_with_shared_description(self):
        user_model = get_user_model()
        college = College.objects.create(name="Multi Image College")
        user = user_model.objects.create_user(
            username="multi-image-manager",
            password="password",
        )
        CollegeManager.objects.create(user=user, college=college)
        token = Token.objects.create(user=user)
        category = GalleryCategory.objects.create(
            college=college,
            name="Celebrations",
            slug="celebrations",
        )

        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")

        with TemporaryDirectory() as media_root:
            with override_settings(MEDIA_ROOT=media_root):
                response = self.client.post(
                    "/api/cm/gallery/",
                    {
                        "images": [
                            SimpleUploadedFile(
                                "first.jpg",
                                b"first image",
                                content_type="image/jpeg",
                            ),
                            SimpleUploadedFile(
                                "second.jpg",
                                b"second image",
                                content_type="image/jpeg",
                            ),
                        ],
                        "category": str(category.id),
                        "description": "Graduation celebration",
                    },
                )

        self.assertEqual(response.status_code, 201)
        gallery_items = response.json()["gallery"]
        self.assertEqual(len(gallery_items), 2)
        self.assertEqual(
            {item["description"] for item in gallery_items},
            {"Graduation celebration"},
        )
        self.assertEqual(
            {item["category"] for item in gallery_items},
            {category.id},
        )


class CollegeVideoApiTests(TestCase):
    client_class = APIClient

    def setUp(self):
        user_model = get_user_model()
        self.college = College.objects.create(name="Video College")
        user = user_model.objects.create_user(
            username="video-manager",
            password="password",
        )
        CollegeManager.objects.create(user=user, college=self.college)
        token = Token.objects.create(user=user)
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Token {token.key}"
        )
        self.category = GalleryCategory.objects.create(
            college=self.college,
            name="Events",
            slug="events",
        )

    def test_video_upload_is_categorized_and_returned_publicly(self):
        with TemporaryDirectory() as media_root:
            with override_settings(MEDIA_ROOT=media_root):
                response = self.client.post(
                    "/api/cm/gallery/videos/",
                    {
                        "video": SimpleUploadedFile(
                            "campus-event.mp4",
                            b"video content",
                            content_type="video/mp4",
                        ),
                        "category": str(self.category.id),
                        "title": "Campus event",
                        "description": "Annual celebration",
                    },
                )

                self.assertEqual(response.status_code, 201)
                saved_video = response.json()["video"]
                self.assertEqual(saved_video["category"], self.category.id)
                self.assertEqual(saved_video["category_slug"], "events")
                self.assertTrue(saved_video["video_url"].endswith("campus-event.mp4"))
                self.assertTrue(
                    CollegeVideo.objects.filter(
                        college=self.college,
                        category=self.category,
                    ).exists()
                )

                public_response = self.client.get(
                    f"/api/public/colleges/{self.college.slug}/"
                )

        self.assertEqual(public_response.status_code, 200)
        public_videos = public_response.json()["videos"]
        self.assertEqual(len(public_videos), 1)
        self.assertEqual(public_videos[0]["title"], "Campus event")

    def test_video_upload_rejects_posters_category(self):
        posters = GalleryCategory.objects.create(
            college=self.college,
            name="Posters",
            slug="posters",
        )

        response = self.client.post(
            "/api/cm/gallery/videos/",
            {
                "video": SimpleUploadedFile(
                    "poster-video.mp4",
                    b"video content",
                    content_type="video/mp4",
                ),
                "category": str(posters.id),
            },
        )

        self.assertEqual(response.status_code, 400)
        self.assertFalse(CollegeVideo.objects.exists())

    def test_video_upload_rejects_non_video_files(self):
        response = self.client.post(
            "/api/cm/gallery/videos/",
            {
                "video": SimpleUploadedFile(
                    "notes.txt",
                    b"not a video",
                    content_type="text/plain",
                ),
                "category": str(self.category.id),
            },
        )

        self.assertEqual(response.status_code, 400)
        self.assertFalse(CollegeVideo.objects.exists())


class CollegeFooterApiTests(TestCase):
    client_class = APIClient

    def test_footer_api_does_not_return_footer_description(self):
        user_model = get_user_model()
        college = College.objects.create(name="Footer Test College")
        user = user_model.objects.create_user(
            username="footer-manager",
            password="password",
        )
        CollegeManager.objects.create(user=user, college=college)
        token = Token.objects.create(user=user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")

        response = self.client.get("/api/cm/footer/")

        self.assertEqual(response.status_code, 200)
        self.assertNotIn("footer_description", response.json()["footer"])


class CollegeEnquiryLinkApiTests(TestCase):
    client_class = APIClient

    def test_manager_can_set_public_course_enquiry_link(self):
        user_model = get_user_model()
        college = College.objects.create(name="Enquiry Link College")
        user = user_model.objects.create_user(
            username="enquiry-manager",
            password="password",
        )
        CollegeManager.objects.create(user=user, college=college)
        token = Token.objects.create(user=user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")

        enquiry_url = "https://apply.example.edu/courses"
        update_response = self.client.patch(
            "/api/cm/college/",
            {"enquiry_url": enquiry_url},
            format="multipart",
        )

        self.assertEqual(update_response.status_code, 200)
        self.assertEqual(
            update_response.json()["college"]["enquiry_url"],
            enquiry_url,
        )

        public_response = self.client.get(
            f"/api/public/colleges/{college.slug}/"
        )
        self.assertEqual(public_response.status_code, 200)
        self.assertEqual(
            public_response.json()["public_url"],
            f"/{college.slug}",
        )
        self.assertEqual(
            public_response.json()["enquiry_url"],
            enquiry_url,
        )
