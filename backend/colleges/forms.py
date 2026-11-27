
from django import forms
from django.contrib.auth import get_user_model
from django.db import transaction

from .models import CollegeManager

User = get_user_model()


class CollegeManagerForm(forms.ModelForm):

    username = forms.CharField(max_length=150)
    email = forms.EmailField()
    first_name = forms.CharField(max_length=150, required=False)
    last_name = forms.CharField(max_length=150, required=False)

    password = forms.CharField(
        required=False,
        widget=forms.PasswordInput
    )

    confirm_password = forms.CharField(
        required=False,
        widget=forms.PasswordInput
    )

    is_active = forms.BooleanField(
        required=False,
        initial=True,
        label="Active account"
    )

    class Meta:
        model = CollegeManager
        fields = ["college"]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        if self.instance and self.instance.pk:
            user = self.instance.user

            self.fields["username"].initial = user.username
            self.fields["email"].initial = user.email
            self.fields["first_name"].initial = user.first_name
            self.fields["last_name"].initial = user.last_name
            self.fields["is_active"].initial = user.is_active

    def clean_username(self):
        username = self.cleaned_data["username"].strip()

        users = User.objects.filter(username=username)

        if self.instance and self.instance.pk:
            users = users.exclude(pk=self.instance.user_id)

        if users.exists():
            raise forms.ValidationError(
                "This username is already taken."
            )

        return username

    def clean(self):
        cleaned_data = super().clean()

        password = cleaned_data.get("password")
        confirm_password = cleaned_data.get("confirm_password")

        if not self.instance.pk and not password:
            self.add_error("password", "Password is required.")

        if password or confirm_password:
            if password != confirm_password:
                self.add_error(
                    "confirm_password",
                    "Passwords do not match."
                )

        return cleaned_data

    @transaction.atomic
    def save(self, commit=True):
        manager = super().save(commit=False)

        username = self.cleaned_data["username"]
        email = self.cleaned_data["email"]
        password = self.cleaned_data["password"]
        first_name = self.cleaned_data["first_name"]
        last_name = self.cleaned_data["last_name"]
        is_active = self.cleaned_data["is_active"]

        if self.instance.pk:

            # Update existing CM account
            user = self.instance.user

            user.username = username
            user.email = email
            user.first_name = first_name
            user.last_name = last_name
            user.is_active = is_active

            if password:
                user.set_password(password)

            user.save()

            manager.college = self.cleaned_data["college"]

        else:

            # Create a new CM login account
            user = User.objects.create_user(
                username=username,
                email=email,
                password=password,
                first_name=first_name,
                last_name=last_name,
                is_active=is_active
            )

            manager = CollegeManager(
                user=user,
                college=self.cleaned_data["college"]
            )

        # Django Admin saves the manager object separately
        if commit:
            manager.save()

        return manager
