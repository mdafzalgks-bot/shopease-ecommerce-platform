from django.urls import path
from .views import (
    CartListView,
    CartAddOrUpdateView,
    CartRemoveView,
    CreateOrderView,
    OrderListView,
    OrderDetailView,
    CancelOrderView,
)
from .admin_api import AdminDashboardStatsView, AdminOrderStatusUpdateView

urlpatterns = [
    path('cart/', CartListView.as_view(), name='cart-list'),
    path('cart/add/', CartAddOrUpdateView.as_view(), name='cart-add'),
    path('cart/remove/<int:pk>/', CartRemoveView.as_view(), name='cart-remove'),
    path('orders/create/', CreateOrderView.as_view(), name='order-create'),
    path('orders/', OrderListView.as_view(), name='order-list'),
    path('orders/<int:pk>/', OrderDetailView.as_view(), name='order-detail'),
    path('orders/<int:pk>/cancel/', CancelOrderView.as_view(), name='order-cancel'),
    path('admin-dashboard/', AdminDashboardStatsView.as_view(), name='admin-dashboard'),
    path('admin-dashboard/orders/<int:pk>/', AdminOrderStatusUpdateView.as_view(), name='admin-order-update'),
]