from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ReadOnlyModelViewSet
from rest_framework import serializers
from rest_framework.views import APIView

from config.throttling import ActionScopedThrottleMixin
from .filters import PostFilter
from .models import Comment, Post
from .serializers import (
    CommentCreatedSerializer,
    CommentCreateSerializer,
    CommentSerializer,
    PostDetailSerializer,
    PostListSerializer,
)


class PostViewSet(ActionScopedThrottleMixin, ReadOnlyModelViewSet):
    throttle_scopes = {"add_comment": "comment_create"}
    permission_classes = [AllowAny]
    lookup_field = "slug"
    filterset_class = PostFilter
    search_fields = ["title", "excerpt", "body"]
    ordering_fields = ["published_at", "title"]
    ordering = ["-published_at", "-id"]

    def get_queryset(self):
        return Post.objects.published().select_related("author", "featured_stay")

    def get_serializer_class(self):
        return {
            "retrieve": PostDetailSerializer,
            "comments": CommentSerializer,
            "add_comment": CommentCreateSerializer,
        }.get(self.action, PostListSerializer)

    def get_permissions(self):
        if self.action == "add_comment":
            return [IsAuthenticated()]
        return super().get_permissions()

    def get_object(self):
        return get_object_or_404(self.get_queryset(), slug=self.kwargs["slug"])

    @extend_schema(summary="Approved comments", responses=CommentSerializer(many=True))
    @action(detail=True, methods=["get"], url_path="comments")
    def comments(self, request, slug=None):
        post = self.get_object()
        approved = post.comments.filter(is_approved=True).select_related("user")
        page = self.paginate_queryset(approved)
        return self.get_paginated_response(CommentSerializer(page, many=True).data)

    @extend_schema(
        summary="Add a comment (awaits approval)",
        request=CommentCreateSerializer,
        responses={201: CommentCreatedSerializer},
    )
    @comments.mapping.post
    def add_comment(self, request, slug=None):
        post = self.get_object()
        serializer = CommentCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        comment = Comment.objects.create(
            post=post, user=request.user, body=serializer.validated_data["body"]
        )
        data = {**CommentSerializer(comment).data, "detail": "Your comment is awaiting approval."}
        return Response(data, status=201)

class CategoryListView(APIView):
    """Distinct categories of public posts, for the blog's filter chips."""

    permission_classes = [AllowAny]

    @extend_schema(
        summary="Blog categories",
        tags=["posts"],
        responses=serializers.ListField(child=serializers.CharField()),
    )
    def get(self, request):
        names = Post.objects.published().order_by().values_list("category", flat=True).distinct()
        unique = {}  # the ?category= filter ignores case, so "Culture" and "culture" are one chip
        for name in sorted(names, key=lambda n: (n.lower(), n)):
            unique.setdefault(name.lower(), name)
        return Response(list(unique.values()))