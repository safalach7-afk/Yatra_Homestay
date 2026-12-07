"""
Django settings for the Yatra Homestays project.
This file is organized into clear sections to make it easy to read and modify.
"""

import os
from datetime import timedelta
from pathlib import Path

import dj_database_url
from dotenv import load_dotenv

# ==============================================================================
# 1. BASE DIRECTORY & ENVIRONMENT VARIABLES
# ==============================================================================
# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent

# Load secret keys and database URLs from the .env file
load_dotenv(BASE_DIR / ".env")

SECRET_KEY = os.getenv("SECRET_KEY", "dev-only-change-me")
DEBUG = os.getenv("DEBUG", "False").lower() == "true"
ALLOWED_HOSTS = [h.strip() for h in os.getenv("ALLOWED_HOSTS", "").split(",") if h.strip()]


# ==============================================================================
# 2. INSTALLED APPS (The parts of our project)
# ==============================================================================
INSTALLED_APPS = [
    # Third-party UI theme for Django Admin
    'jazzmin',

    # Default Django apps
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",

    # Third-party packages (API, Auth, Filters, Docs, Rich Text)
    "rest_framework",
    "rest_framework_simplejwt",
    "django_filters",
    "corsheaders",
    "drf_spectacular",
    "django_ckeditor_5",

    # Our custom apps
    "users",
    "stays",
    "blog",
]


# ==============================================================================
# 3. MIDDLEWARE (The pipes data flows through)
# ==============================================================================
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "corsheaders.middleware.CorsMiddleware",  # Allows Next.js to talk to Django
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"


# ==============================================================================
# 4. DATABASE
# ==============================================================================
# Uses SQLite by default (for local dev). 
# If DATABASE_URL is set in .env, it connects to PostgreSQL automatically.
DATABASE_URL = os.getenv("DATABASE_URL") or f"sqlite:///{BASE_DIR / 'db.sqlite3'}"
DATABASES = {"default": dj_database_url.parse(DATABASE_URL, conn_max_age=600)}


# ==============================================================================
# 5. AUTHENTICATION & PASSWORDS
# ==============================================================================
# Tells Django to use our custom User model (with the 'role' field)
AUTH_USER_MODEL = "users.User"

# Rules for how strong a user's password must be
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]


# ==============================================================================
# 6. INTERNATIONALIZATION (Language & Time)
# ==============================================================================
LANGUAGE_CODE = "en-us"
TIME_ZONE = "Asia/Kathmandu"  # Set to Nepal time
USE_I18N = True
USE_TZ = True


# ==============================================================================
# 7. STATIC & MEDIA FILES (CSS, JavaScript, Images)
# ==============================================================================
STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"  # Where user-uploaded photos are saved

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"


# ==============================================================================
# 8. CORS (Cross-Origin Resource Sharing)
# ==============================================================================
# Allows our Next.js frontend (localhost:3000) to make requests to Django
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]


# ==============================================================================
# 9. REST FRAMEWORK & API SETTINGS
# ==============================================================================
REST_FRAMEWORK = {
    # Use JWT tokens for authentication
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ],
    # Only allow logged-in users to write data (read-only for public)
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticatedOrReadOnly",
    ],
    # Paginate API responses (12 items per page)
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 12,
    # Enable filtering, searching, and ordering
    "DEFAULT_FILTER_BACKENDS": [
        "django_filters.rest_framework.DjangoFilterBackend",
        "rest_framework.filters.SearchFilter",
        "rest_framework.filters.OrderingFilter",
    ],
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "EXCEPTION_HANDLER": "config.exceptions.api_exception_handler",
    "TEST_REQUEST_DEFAULT_FORMAT": "json",

    # Rate Limiting (stops spam bots from crashing the server)
    "DEFAULT_THROTTLE_CLASSES": [
        "rest_framework.throttling.AnonRateThrottle",
        "rest_framework.throttling.UserRateThrottle",
        "rest_framework.throttling.ScopedRateThrottle",
    ],
    "DEFAULT_THROTTLE_RATES": {
        "anon": "300/min",
        "user": "600/min",
        "login": "20/min",
        "quote": "60/min",
        "comment_create": "10/hour",
        "booking_create": "20/hour",
    },
}


# ==============================================================================
# 10. JWT TOKEN SETTINGS
# ==============================================================================
# How long a user stays logged in before needing to refresh their token
SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=30),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
    "AUTH_HEADER_TYPES": ("Bearer",),
}


# ==============================================================================
# 11. SWAGGER API DOCUMENTATION (drf-spectacular)
# ==============================================================================
SPECTACULAR_SETTINGS = {
    "TITLE": "Yatra Homestays API",
    "DESCRIPTION": (
        "Homestay booking platform and travel blog for Nepali villages.\n\n"
        "**Logging in:** call `POST /api/v1/auth/token/`, copy the `access` value, click "
        "**Authorize** and paste it (the token only, without the word Bearer).\n\n"
        "**Errors:** business-rule failures return `{\"detail\": \"...\"}`; invalid input returns "
        "field errors such as `{\"guests\": [\"...\"]}`."
    ),
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "SCHEMA_PATH_PREFIX": r"/api/v1",
    "COMPONENT_SPLIT_REQUEST": True,
    "SWAGGER_UI_SETTINGS": {"persistAuthorization": True, "displayRequestDuration": True},
    "TAGS": [
        {"name": "auth", "description": "Login, token refresh and the current user."},
        {"name": "homestays", "description": "Public catalogue, availability calendar and reviews."},
        {"name": "host", "description": "Host dashboard: own listings, photos, blocked dates, booking requests."},
        {"name": "bookings", "description": "Guest dashboard: price quote, bookings, cancel and review."},
        {"name": "posts", "description": "Travel blog and moderated comments."},
    ],
}


# ==============================================================================
# 12. CKEDITOR 5 (Rich Text Editor for Blog Posts)
# ==============================================================================
CKEDITOR_5_FILE_UPLOAD_PERMISSION = "staff"  # Only staff can upload images
CKEDITOR_5_UPLOAD_PATH = "post-images/"
CKEDITOR_5_CONFIGS = {
    "default": {
        # The buttons that appear on the editor toolbar
        "toolbar": [
            "heading", "|", "bold", "italic", "link", "|",
            "bulletedList", "numberedList", "blockQuote", "|",
            "imageUpload", "|", "undo", "redo",
        ],
        "heading": {
            "options": [
                {"model": "paragraph", "title": "Paragraph", "class": "ck-heading_paragraph"},
                {"model": "heading2", "view": "h2", "title": "Heading 2", "class": "ck-heading_heading2"},
                {"model": "heading3", "view": "h3", "title": "Heading 3", "class": "ck-heading_heading3"},
            ]
        },
    }
}