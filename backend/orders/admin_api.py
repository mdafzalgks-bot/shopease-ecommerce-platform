from django.db.models import Sum
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from store.models import Product
from store.serializers import ProductSerializer
from .models import Order, AuditLog
from .serializers import OrderSerializer


class AdminDashboardStatsView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        orders = Order.objects.select_related('user', 'address').prefetch_related('items__product').order_by('-created_at')
        products = Product.objects.select_related('category').order_by('-created_at')

        total_revenue = orders.exclude(order_status='CANCELLED').aggregate(
            total=Sum('total_amount')
        )['total'] or 0

        pending_deliveries = orders.exclude(
            order_status__in=['DELIVERED', 'CANCELLED']
        ).count()

        low_stock_products = products.filter(stock__lte=10).count()

        return Response({
            'stats': {
                'total_revenue': total_revenue,
                'total_orders': orders.count(),
                'total_products': products.count(),
                'pending_deliveries': pending_deliveries,
                'low_stock_count': low_stock_products,
            },
            'orders': OrderSerializer(orders, many=True, context={'request': request}).data,
            'products': ProductSerializer(products, many=True, context={'request': request}).data,
        })


class AdminOrderStatusUpdateView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def patch(self, request, pk):
        order = Order.objects.filter(id=pk).first()
        if not order:
            return Response({'error': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)

        new_status = request.data.get('order_status')
        valid_statuses = dict(Order.ORDER_STATUS_CHOICES).keys()
        if new_status not in valid_statuses:
            return Response({'error': 'Invalid order status.'}, status=status.HTTP_400_BAD_REQUEST)

        old_status = order.order_status
        order.order_status = new_status
        if 'courier_name' in request.data:
            order.courier_name = request.data['courier_name']
        if 'tracking_id' in request.data:
            order.tracking_id = request.data['tracking_id']
        if new_status == 'DELIVERED' and order.payment_method == 'COD':
            order.payment_status = 'PAID'
        order.save()

        AuditLog.objects.create(
            admin_user=request.user,
            action=f"Changed Order #{order.id} status from {old_status} to {new_status}",
            target_model="Order",
            target_id=str(order.id),
        )

        return Response(OrderSerializer(order, context={'request': request}).data)