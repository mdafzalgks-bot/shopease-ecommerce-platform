from rest_framework import serializers
from .models import CartItem, Coupon, Order, OrderItem


class CartItemSerializer(serializers.ModelSerializer):
    product_name = serializers.ReadOnlyField(source='product.name')
    product_image = serializers.ImageField(
        source='product.image', read_only=True)
    unit_price = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = ('id', 'product', 'product_name', 'product_image',
                  'variant', 'quantity', 'unit_price')

    def get_unit_price(self, obj):
        if obj.variant and getattr(obj.variant, 'price_override', None):
            return obj.variant.price_override
        return obj.product.effective_price


class CouponSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coupon
        fields = ('id', 'code', 'discount_type', 'discount_value',
                  'min_order_amount', 'expiry_date')


class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.ReadOnlyField(source='product.name')
    product_image = serializers.ImageField(
        source='product.image', read_only=True)

    class Meta:
        model = OrderItem
        fields = ('id', 'product', 'product_name', 'product_image',
                  'variant', 'quantity', 'price_at_purchase')


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    customer_name = serializers.ReadOnlyField(source='user.name')
    customer_email = serializers.ReadOnlyField(source='user.email')
    customer_phone = serializers.ReadOnlyField(source='user.phone')
    shipping_address = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = '__all__'

    def get_shipping_address(self, obj):
        if not obj.address:
            return None
        return {
            'full_name': obj.address.full_name,
            'phone': obj.address.phone,
            'street_address': obj.address.street_address,
            'city': obj.address.city,
            'state': obj.address.state,
            'pincode': obj.address.pincode,
        }