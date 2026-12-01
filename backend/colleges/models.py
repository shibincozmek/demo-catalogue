
from django.conf import settings
from django.db import models
from django.utils.text import slugify


class College(models.Model):
    name = models.CharField(max_length=200)

    slug = models.SlugField(
        max_length=220,
        unique=True,
        blank=True
    )

    logo = models.ImageField(
        upload_to="college_logos/",
        blank=True,
        null=True
    )

    # Hero section background image
    hero_background_image = models.ImageField(
        upload_to="colleges/hero/",
        blank=True,
        null=True
    )

    location = models.CharField(
        max_length=250,
        blank=True
    )

    about = models.TextField(
        max_length=2000,
        blank=True
    )

    enquiry_url = models.URLField(blank=True)

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]

    def save(self, *args, **kwargs):
        if not self.pk and not self.slug:
            base_slug = slugify(self.name) or "college"
            candidate = base_slug
            counter = 2

            while College.objects.filter(slug=candidate).exists():
                candidate = f"{base_slug}-{counter}"
                counter += 1

            self.slug = candidate

        elif self.pk:
            old = College.objects.filter(
                pk=self.pk
            ).only("slug").first()

            if old:
                self.slug = old.slug

        super().save(*args, **kwargs)

    @property
    def public_url_path(self):
        return f"/college/{self.slug}"

    def __str__(self):
        return self.name


class CollegeManager(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="college_manager_profile"
    )

    college = models.ForeignKey(
        College,
        on_delete=models.PROTECT,
        related_name="managers"
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["user__username"]

    def __str__(self):
        return f"{self.user.username} - {self.college.name}"


class Achievement(models.Model):
    college = models.ForeignKey(
        College,
        on_delete=models.CASCADE,
        related_name="achievements"
    )

    title = models.CharField(max_length=200)
    value = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    icon = models.CharField(max_length=100, blank=True)
    display_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["display_order", "id"]

    def __str__(self):
        return f"{self.college.name} - {self.title}"


class Course(models.Model):
    LEVEL_CHOICES = [
        ("UG", "Undergraduate"),
        ("PG", "Postgraduate"),
        ("DIPLOMA", "Diploma"),
        ("CERTIFICATE", "Certificate"),
    ]

    college = models.ForeignKey(
        College,
        on_delete=models.CASCADE,
        related_name="courses"
    )

    name = models.CharField(max_length=200)

    level = models.CharField(
        max_length=20,
        choices=LEVEL_CHOICES,
        default="UG"
    )

    duration = models.CharField(
        max_length=100,
        blank=True
    )

    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    display_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["display_order", "name"]

    def __str__(self):
        return f"{self.college.name} - {self.name}"


class GalleryCategory(models.Model):
    college = models.ForeignKey(
        College,
        on_delete=models.CASCADE,
        related_name="gallery_categories"
    )

    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=120)
    display_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["display_order", "name"]

        constraints = [
            models.UniqueConstraint(
                fields=["college", "slug"],
                name="unique_gallery_category_per_college"
            )
        ]

    def __str__(self):
        return f"{self.college.name} - {self.name}"


class GalleryItem(models.Model):
    college = models.ForeignKey(
        College,
        on_delete=models.CASCADE,
        related_name="gallery_items"
    )

    category = models.ForeignKey(
        GalleryCategory,
        on_delete=models.CASCADE,
        related_name="items"
    )

    title = models.CharField(
        max_length=200,
        blank=True
    )

    image = models.ImageField(
        upload_to="college_gallery/"
    )

    description = models.TextField(blank=True)
    display_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["display_order", "-created_at"]

    def __str__(self):
        return self.title or f"{self.college.name} Gallery Image"


class CollegeVideo(models.Model):
    college = models.ForeignKey(
        College,
        on_delete=models.CASCADE,
        related_name="videos",
    )

    category = models.ForeignKey(
        GalleryCategory,
        on_delete=models.CASCADE,
        related_name="videos",
    )

    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    video = models.FileField(upload_to="college_videos/")
    poster = models.ImageField(
        upload_to="college_video_posters/",
        blank=True,
        null=True,
    )
    display_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["display_order", "-created_at"]

    def __str__(self):
        return self.title or f"{self.college.name} Video"


class CollegeFooter(models.Model):
    college = models.OneToOneField(
        College,
        on_delete=models.CASCADE,
        related_name="footer"
    )

    # Contact information
    full_address = models.TextField(blank=True)

    contact_number = models.CharField(
        max_length=20,
        blank=True
    )

    contact_email = models.EmailField(blank=True)

    website = models.URLField(blank=True)

    # Social media links
    instagram_url = models.URLField(blank=True)
    facebook_url = models.URLField(blank=True)
    twitter_url = models.URLField(blank=True)
    linkedin_url = models.URLField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "College Footer"
        verbose_name_plural = "College Footers"

    def __str__(self):
        return f"{self.college.name} - Footer"
