from django.contrib import admin
from .models import Coupon, CartItem, Order, OrderItem, AuditLog


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ('product', 'variant', 'quantity', 'price_at_purchase')


@admin.register(Coupon)
class CouponAdmin(admin.ModelAdmin):
    list_display = ('id', 'code', 'discount_type', 'discount_value',
                    'min_order_amount', 'used_count', 'usage_limit', 'expiry_date', 'is_active')
    list_filter = ('discount_type', 'is_active')
    search_fields = ('code',)


@admin.register(CartItem)
class CartItemAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'product', 'variant', 'quantity', 'added_at')


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'total_amount', 'payment_method', 'payment_status',
                    'order_status', 'courier_name', 'tracking_id', 'created_at')
    list_filter = ('order_status', 'payment_status', 'payment_method')
    search_fields = ('id', 'user__email', 'tracking_id')
    inlines = [OrderItemInline]


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ('id', 'admin_user', 'action',
                    'target_model', 'target_id', 'timestamp')
    readonly_fields = ('admin_user', 'action',
                       'target_model', 'target_id', 'timestamp')
