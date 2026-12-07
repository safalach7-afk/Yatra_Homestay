from django.urls import path
from rest_framework.routers import SimpleRouter

from .views import CategoryListView, PostViewSet

router = SimpleRouter()
router.register("posts", PostViewSet, basename="post")

urlpatterns = router.urls + [
    path("post-categories/", CategoryListView.as_view(), name="post-categories"),
]