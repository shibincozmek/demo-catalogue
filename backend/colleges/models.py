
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

    location = models.CharField(
        max_length=250,
        blank=True
    )

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]

    def save(self, *args, **kwargs):

        # Generate slug only when creating a new college
        if not self.pk and not self.slug:

            base_slug = slugify(self.name) or "college"
            candidate = base_slug
            counter = 2

            while College.objects.filter(
                slug=candidate
            ).exists():

                candidate = f"{base_slug}-{counter}"
                counter += 1

            self.slug = candidate

        # Keep existing slug unchanged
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
