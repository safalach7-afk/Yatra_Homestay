from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from stays.models import Homestay

from .models import Comment, Post


class FeaturedStaySerializer(serializers.ModelSerializer):
    cover_image = serializers.SerializerMethodField()

    class Meta:
        model = Homestay
        fields = ("slug", "title", "district", "village", "price_per_night", "cover_image")
        read_only_fields = fields

    @extend_schema_field(OpenApiTypes.URI)
    def get_cover_image(self, obj):
        image = obj.cover_image
        if image is None:
            return None
        url = image.image.url
        request = self.context.get("request")
        return request.build_absolute_uri(url) if request else url


class PostListSerializer(serializers.ModelSerializer):
    cover_image = serializers.ImageField(read_only=True)
    author_name = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = (
            "id", "title", "slug", "excerpt", "cover_image",
            "category", "author_name", "published_at",
        )
        read_only_fields = fields

    def get_author_name(self, obj) -> str:
        return obj.author.get_full_name() or obj.author.username


class PostDetailSerializer(PostListSerializer):
    featured_stay = serializers.SerializerMethodField()

    class Meta(PostListSerializer.Meta):
        fields = PostListSerializer.Meta.fields + ("body", "featured_stay")
        read_only_fields = fields

    @extend_schema_field(FeaturedStaySerializer(allow_null=True))
    def get_featured_stay(self, obj):
        stay = obj.featured_stay
        if stay is None or not stay.is_active:
            return None
        return FeaturedStaySerializer(stay, context=self.context).data


class CommentSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = ("id", "body", "user_name", "created_at")
        read_only_fields = fields

    def get_user_name(self, obj) -> str:
        return obj.user.first_name or obj.user.username


class CommentCreateSerializer(serializers.Serializer):
    body = serializers.CharField(max_length=2000)


class CommentCreatedSerializer(CommentSerializer):
    detail = serializers.CharField(read_only=True)

    class Meta(CommentSerializer.Meta):
        fields = CommentSerializer.Meta.fields + ("detail",)
        read_only_fields = fields