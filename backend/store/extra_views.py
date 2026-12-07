from rest_framework import permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from django.db.models import Avg, Count
from .models import Product, Review, Wishlist
from .serializers import ProductSerializer


class WishlistListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        items = Wishlist.objects.filter(
            user=request.user).select_related('product')
        products = [item.product for item in items]
        serializer = ProductSerializer(
            products, many=True, context={'request': request})
        return Response({
            'product_ids': [p.id for p in products],
            'products': serializer.data
        })


class WishlistToggleView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        product_id = request.data.get('product_id')
        product = Product.objects.filter(id=product_id).first()
        if not product:
            return Response({'error': 'Product not found'}, status=status.HTTP_404_NOT_FOUND)

        item = Wishlist.objects.filter(
            user=request.user, product=product).first()
        if item:
            item.delete()
            wishlisted = False
        else:
            Wishlist.objects.create(user=request.user, product=product)
            wishlisted = True

        ids = list(Wishlist.objects.filter(
            user=request.user).values_list('product_id', flat=True))
        return Response({'wishlisted': wishlisted, 'product_ids': ids})


class ProductReviewsView(APIView):
    def get_permissions(self):
        if self.request.method == 'POST':
            return [permissions.IsAuthenticated()]
        return [permissions.AllowAny()]

    def get(self, request, product_id):
        reviews = Review.objects.filter(product_id=product_id, is_approved=True).select_related(
            'user').order_by('-created_at')
        stats = reviews.aggregate(avg_rating=Avg('rating'), count=Count('id'))
        data = [
            {
                'id': r.id,
                'user_name': getattr(r.user, 'name', None) or r.user.email.split('@')[0],
                'rating': r.rating,
                'comment': r.comment,
                'created_at': r.created_at.strftime('%d %b %Y'),
            }
            for r in reviews
        ]
        return Response({
            'avg_rating': round(stats['avg_rating'] or 0, 1),
            'count': stats['count'],
            'reviews': data,
        })

    def post(self, request, product_id):
        product = Product.objects.filter(id=product_id).first()
        if not product:
            return Response({'error': 'Product not found'}, status=status.HTTP_404_NOT_FOUND)

        rating = int(request.data.get('rating', 5))
        comment = request.data.get('comment', '').strip()
        if rating < 1 or rating > 5 or not comment:
            return Response({'error': 'Provide a rating (1-5) and comment.'}, status=status.HTTP_400_BAD_REQUEST)

        review, created = Review.objects.update_or_create(
            user=request.user,
            product=product,
            defaults={'rating': rating,
                      'comment': comment, 'is_approved': True}
        )
        return Response({'message': 'Review submitted!', 'id': review.id}, status=status.HTTP_201_CREATED)
