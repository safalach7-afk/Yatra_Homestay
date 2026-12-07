from django.contrib import admin
from django.utils import timezone
from django.utils.text import Truncator

from .models import Comment, Post


# Register your models here.
@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "status", "author", "published_at")
    list_filter = ("status", "category")
    search_fields = ("title", "body", "category")
    readonly_fields = ("slug",)
    autocomplete_fields = ("featured_stay",)
    date_hierarchy = "published_at"
    list_select_related = ("author",)
    actions = ["publish_posts", "unpublish_posts"]

    def get_changeform_initial_data(self, request):
        initial = super().get_changeform_initial_data(request)
        initial.setdefault("author", request.user.pk)
        return initial

    @admin.action(description="Publish selected posts")
    def publish_posts(self, request, queryset):
        queryset.filter(published_at__isnull=True).update(published_at=timezone.now())
        count = queryset.update(status=Post.Status.PUBLISHED)
        self.message_user(request, f"{count} post(s) published.")

    @admin.action(description="Unpublish selected posts (back to draft)")
    def unpublish_posts(self, request, queryset):
        count = queryset.update(status=Post.Status.DRAFT)
        self.message_user(request, f"{count} post(s) moved to draft.")


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ("short_body", "post", "user", "is_approved", "created_at")
    list_editable = ("is_approved",)
    list_filter = ("is_approved", "created_at")
    search_fields = ("body", "user__username", "post__title")
    list_select_related = ("post", "user")
    actions = ["approve_comments", "unapprove_comments"]

    @admin.display(description="Comment")
    def short_body(self, obj):
        return Truncator(obj.body).chars(60)

    @admin.action(description="Approve selected comments")
    def approve_comments(self, request, queryset):
        count = queryset.update(is_approved=True)
        self.message_user(request, f"{count} comment(s) approved.")

    @admin.action(description="Unapprove selected comments")
    def unapprove_comments(self, request, queryset):
        count = queryset.update(is_approved=False)
        self.message_user(request, f"{count} comment(s) unapproved.")