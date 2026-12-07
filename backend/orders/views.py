from django.shortcuts import render

# Create your views here.
from decimal import Decimal
from django.db import transaction
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from store.models import Product, ProductVariant
from users.models import Address
from .models import CartItem, Coupon, Order, OrderItem
from .serializers import CartItemSerializer, OrderSerializer


class CartListView(generics.ListAPIView):
    serializer_class = CartItemSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return CartItem.objects.filter(user=self.request.user)


class CartAddOrUpdateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        product_id = request.data.get('product_id')
        variant_id = request.data.get('variant_id')
        quantity = int(request.data.get('quantity', 1))

        product = Product.objects.get(id=product_id)
        variant = ProductVariant.objects.get(
            id=variant_id) if variant_id else None
        available_stock = variant.stock if variant else product.stock

        if quantity > available_stock:
            return Response({'error': f'Only {available_stock} items available in stock.'}, status=status.HTTP_400_BAD_REQUEST)

        cart_item, created = CartItem.objects.get_or_create(
            user=request.user, product=product, variant=variant,
            defaults={'quantity': quantity}
        )
        if not created:
            if quantity <= 0:
                cart_item.delete()
                return Response({'message': 'Item removed'})
            cart_item.quantity = quantity
            cart_item.save()

        return Response(CartItemSerializer(cart_item).data, status=status.HTTP_200_OK)


class CartRemoveView(generics.DestroyAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return CartItem.objects.filter(user=self.request.user)


class CreateOrderView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        cart_items = CartItem.objects.select_for_update().filter(user=request.user)
        if not cart_items.exists():
            return Response({'error': 'Cart is empty.'}, status=status.HTTP_400_BAD_REQUEST)

        address_id = request.data.get('address_id')
        payment_method = request.data.get('payment_method', 'COD')
        coupon_code = request.data.get('coupon_code')

        address = Address.objects.get(id=address_id, user=request.user)
        subtotal = Decimal('0.00')

        # Stock check & subtotal calculation
        for item in cart_items:
            stock = item.variant.stock if item.variant else item.product.stock
            if item.quantity > stock:
                return Response({'error': f'{item.product.name} does not have enough stock.'}, status=status.HTTP_400_BAD_REQUEST)
            price = item.variant.price_override if (
                item.variant and item.variant.price_override) else item.product.effective_price
            subtotal += price * item.quantity

        discount_amount = Decimal('0.00')
        coupon = None
        if coupon_code:
            coupon = Coupon.objects.filter(
                code=coupon_code, is_active=True, expiry_date__gte=timezone.now()).first()
            if coupon and subtotal >= coupon.min_order_amount and coupon.used_count < coupon.usage_limit:
                if coupon.discount_type == 'PERCENTAGE':
                    discount_amount = (
                        subtotal * coupon.discount_value) / Decimal('100')
                else:
                    discount_amount = coupon.discount_value
                coupon.used_count += 1
                coupon.save()

        total_amount = max(subtotal - discount_amount, Decimal('0.00'))

        order = Order.objects.create(
            user=request.user,
            address=address,
            coupon=coupon,
            subtotal=subtotal,
            discount_amount=discount_amount,
            total_amount=total_amount,
            payment_method=payment_method
        )

        # Create OrderItems & deduct stock atomically
        for item in cart_items:
            price = item.variant.price_override if (
                item.variant and item.variant.price_override) else item.product.effective_price
            OrderItem.objects.create(
                order=order,
                product=item.product,
                variant=item.variant,
                quantity=item.quantity,
                price_at_purchase=price
            )
            if item.variant:
                item.variant.stock -= item.quantity
                item.variant.save()
            else:
                item.product.stock -= item.quantity
                item.product.save()

        cart_items.delete()
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class OrderListView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).order_by('-created_at')


class OrderDetailView(generics.RetrieveAPIView):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user)

class CancelOrderView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, pk):
        order = Order.objects.filter(id=pk, user=request.user).first()
        if not order:
            return Response({'error': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)
        if order.order_status in ['DELIVERED', 'CANCELLED']:
            return Response(
                {'error': f'Cannot cancel an order that is already {order.order_status}.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        for item in order.items.all():
            if item.variant:
                item.variant.stock += item.quantity
                item.variant.save()
            else:
                item.product.stock += item.quantity
                item.product.save()

        order.order_status = 'CANCELLED'
        order.save()
        return Response(OrderSerializer(order).data, status=status.HTTP_200_OK)
