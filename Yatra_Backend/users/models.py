from django.db import models
from django.contrib.auth.models import AbstractUser

# Create your models here.
class User(AbstractUser):
    class Role(models.TextChoices):
        GUEST = "guest", "Guest"
        HOST = "host", "Host"
        STAFF = "staff", "Staff"

    role = models.CharField(max_length=10, choices=Role.choices, default=Role.GUEST)
    phone = models.CharField(max_length=20, blank=True)
    avatar = models.ImageField(upload_to="avatars/", blank=True, null=True)

    def save(self, *args, **kwargs):
        # Keep role and Django's admin flags in sync
        if self.is_superuser:
            self.role = self.Role.STAFF
        if self.role == self.Role.STAFF:
            self.is_staff = True
        super().save(*args, **kwargs)

    @property
    def is_guest(self):
        return self.role == self.Role.GUEST

    @property
    def is_host(self):
        return self.role == self.Role.HOST

    @property
    def is_staff_role(self):
        return self.role == self.Role.STAFF

    def __str__(self):
        return f"{self.username} ({self.role})"