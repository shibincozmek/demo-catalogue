
from django.contrib import admin
from django.conf import settings
from django.utils.html import format_html

from .models import College, CollegeManager
from .forms import CollegeManagerForm


@admin.register(College)
class CollegeAdmin(admin.ModelAdmin):

    list_display = (
        "name",
        "slug",
        "location",
        "manager_count",
        "is_active",
        "created_at",
        "view_public_link",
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
        "view_public_link",
    )

    fields = (
        "name",
        "slug",
        "logo",
        "location",
        "is_active",
        "view_public_link",
        "created_at",
    )

    def manager_count(self, obj):
        return obj.managers.count()

    manager_count.short_description = "Total CMs"

    def view_public_link(self, obj):
        if not obj or not obj.slug:
            return "Save the college to generate its link"

        frontend_url = getattr(
            settings,
            "COLLEGE_FRONTEND_URL",
            "http://localhost:5173"
        )

        url = f"{frontend_url.rstrip('/')}{obj.public_url_path}"

        return format_html(
            '<a href="{}" target="_blank">{}</a>',
            url,
            url
        )

    view_public_link.short_description = "College Website"



@admin.register(CollegeManager)
class CollegeManagerAdmin(admin.ModelAdmin):

    form = CollegeManagerForm

    list_display = (
        "username",
        "full_name",
        "email",
        "college",
        "account_status",
        "view_login_link",
        "created_at",
    )

    list_filter = (
        "college",
        "user__is_active",
    )

    search_fields = (
        "user__username",
        "user__email",
        "user__first_name",
        "user__last_name",
        "college__name",
    )

    fields = (
        "first_name",
        "last_name",
        "username",
        "email",
        "password",
        "confirm_password",
        "college",
        "is_active",
        "view_login_link",
    )

    readonly_fields = ("view_login_link",)

    def username(self, obj):
        return obj.user.username

    username.short_description = "Username"

    def full_name(self, obj):
        return obj.user.get_full_name() or "-"

    full_name.short_description = "Full Name"

    def email(self, obj):
        return obj.user.email

    email.short_description = "Email"

    def account_status(self, obj):
        return "Active" if obj.user.is_active else "Inactive"

    account_status.short_description = "Status"

    def view_login_link(self, obj):
        if not obj or not obj.pk:
            return "Save the CM to generate the login link"

        frontend_url = getattr(
            settings,
            "COLLEGE_FRONTEND_URL",
            "http://localhost:5173"
        )
        url = f"{frontend_url.rstrip('/')}/cm/login"

        return format_html(
            '<a href="{}" target="_blank">{}</a>',
            url,
            url
        )

    view_login_link.short_description = "CM Login Page"

    def save_model(self, request, obj, form, change):
        obj.save()

    def delete_model(self, request, obj):
        obj.user.delete()

    def delete_queryset(self, request, queryset):
        user_ids = list(
            queryset.values_list("user_id", flat=True)
        )

        from django.contrib.auth import get_user_model
        User = get_user_model()

        User.objects.filter(pk__in=user_ids).delete()

