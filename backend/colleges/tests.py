from django.test import TestCase
from django.contrib.auth import get_user_model

from .models import College, CollegeManager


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
