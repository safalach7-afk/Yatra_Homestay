import django_filters

from .models import Post


class PostFilter(django_filters.FilterSet):
    category = django_filters.CharFilter(lookup_expr="iexact")

    class Meta:
        model = Post
        fields = []