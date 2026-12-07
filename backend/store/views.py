from django.shortcuts import render

# Create your views here.
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db.models import Q
from .models import Category, Product, Wishlist, Review
from .serializers import CategorySerializer, ProductSerializer, WishlistSerializer, ReviewSerializer
from django.utils.text import slugify
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
import uuid


class AdminProductListCreateView(generics.ListCreateAPIView):
    queryset = Product.objects.all().order_by('-created_at')
    serializer_class = ProductSerializer
    permission_classes = [permissions.IsAdminUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def perform_create(self, serializer):
        name = self.request.data.get('name', 'product')
        base_slug = slugify(name) or 'product'
        unique_slug = f"{base_slug}-{uuid.uuid4().hex[:6]}"
        serializer.save(slug=unique_slug)


class AdminProductDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Product.objects.all()
    serializer_class = ProductSerializer
    permission_classes = [permissions.IsAdminUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]


class CategoryListView(generics.ListCreateAPIView):
    queryset = Category.objects.filter(is_active=True)
    serializer_class = CategorySerializer

    def get_permissions(self):
        if self.request.method == 'POST':
            return [permissions.IsAdminUser()]
        return [permissions.AllowAny()]

    def perform_create(self, serializer):
        name = self.request.data.get('name', 'category')
        base_slug = slugify(name) or 'category'
        unique_slug = f"{base_slug}-{uuid.uuid4().hex[:4]}"
        serializer.save(slug=unique_slug, is_active=True)

class ProductListView(generics.ListAPIView):
    serializer_class = ProductSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        queryset = Product.objects.filter(is_active=True)
        search = self.request.query_params.get('search')
        category = self.request.query_params.get('category')
        ordering = self.request.query_params.get('ordering')

        if search:
            queryset = queryset.filter(
                Q(name__icontains=search) | Q(description__icontains=search))
        if category:
            queryset = queryset.filter(category__slug=category)
        if ordering in ['price', '-price', 'created_at', '-created_at']:
            queryset = queryset.order_by(ordering)
        return queryset


class ProductDetailView(generics.RetrieveAPIView):
    queryset = Product.objects.filter(is_active=True)
    serializer_class = ProductSerializer
    permission_classes = [permissions.AllowAny]


class WishlistToggleView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        items = Wishlist.objects.filter(user=request.user)
        return Response(WishlistSerializer(items, many=True).data)

    def post(self, request):
        product_id = request.data.get('product_id')
        item, created = Wishlist.objects.get_or_create(
            user=request.user, product_id=product_id)
        if not created:
            item.delete()
            return Response({'message': 'Removed from wishlist'}, status=status.HTTP_200_OK)
        return Response({'message': 'Added to wishlist'}, status=status.HTTP_201_CREATED)


class ProductReviewCreateView(generics.CreateAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        product = Product.objects.get(id=self.kwargs['pk'])
        serializer.save(user=self.request.user, product=product)
