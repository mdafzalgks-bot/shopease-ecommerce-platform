import os
import django
from io import BytesIO
from datetime import timedelta
from django.utils import timezone
from django.utils.text import slugify
from django.core.files.base import ContentFile
from PIL import Image, ImageDraw

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
if not django.apps.apps.ready:
    django.setup()

from store.models import Category, Product, ProductVariant
from orders.models import Coupon
from users.models import User

CATEGORY_COLORS = {
    'smartphones': (30, 58, 138),
    'laptops-tablets': (15, 118, 110),
    'audio-wearables': (109, 40, 217),
    'fashion': (190, 24, 93),
    'home-kitchen': (180, 83, 9),
    'books': (21, 128, 61),
    'sports-fitness': (185, 28, 28),
    'gaming-accessories': (31, 41, 55),
}

def make_product_image(title, category_slug, filename):
    bg_color = CATEGORY_COLORS.get(category_slug, (37, 99, 235))
    img = Image.new('RGB', (600, 420), color=bg_color)
    draw = ImageDraw.Draw(img)
    draw.rectangle([25, 25, 575, 395], outline=(255, 255, 255), width=3)

    words = title.split()
    lines, current = [], ""
    for w in words:
        if len(current + " " + w) <= 22:
            current = (current + " " + w).strip()
        else:
            lines.append(current)
            current = w
    if current:
        lines.append(current)

    y = 140
    for line in lines[:4]:
        draw.text((60, y), line, fill=(255, 255, 255))
        y += 32

    draw.text((60, 330), f"Category: {category_slug.upper()}", fill=(209, 213, 219))

    buf = BytesIO()
    img.save(buf, format='PNG')
    return ContentFile(buf.getvalue(), name=filename)

categories_data = [
    ('Smartphones', 'smartphones'),
    ('Laptops & Tablets', 'laptops-tablets'),
    ('Audio & Wearables', 'audio-wearables'),
    ('Men & Women Fashion', 'fashion'),
    ('Home & Kitchen', 'home-kitchen'),
    ('Books & Learning', 'books'),
    ('Sports & Fitness', 'sports-fitness'),
    ('Gaming & Accessories', 'gaming-accessories'),
]

cats = {}
for name, slug in categories_data:
    obj, _ = Category.objects.update_or_create(slug=slug, defaults={'name': name})
    cats[slug] = obj

products_data = [
    ('Apple iPhone 16 Pro Max (256GB)', 'smartphones', '6.9-inch Super Retina XDR, A18 Pro chip, 48MP Fusion camera, Titanium finish.', 144900, 138900, 12, [
        ('IP16PM-DT-256', 'Desert Titanium', '256GB', 6),
        ('IP16PM-BT-256', 'Black Titanium', '256GB', 6),
    ]),
    ('Apple iPhone 16 (128GB)', 'smartphones', 'A18 chip, Camera Control button, 48MP 2-in-1 camera system.', 79900, 74900, 20, [
        ('IP16-ULT-128', 'Ultramarine', '128GB', 10),
        ('IP16-PNK-128', 'Pink', '128GB', 10),
    ]),
    ('Apple iPhone 15 (128GB)', 'smartphones', 'Dynamic Island, 48MP Main camera, A16 Bionic chip, USB-C.', 69900, 61999, 25, [
        ('IP15-BLU-128', 'Blue', '128GB', 12),
        ('IP15-BLK-128', 'Black', '128GB', 13),
    ]),
    ('Apple iPhone 14 (128GB)', 'smartphones', '6.1-inch Super Retina XDR display, A15 Bionic, Dual-camera system.', 59900, 52999, 18, [
        ('IP14-STR-128', 'Starlight', '128GB', 9),
        ('IP14-MID-128', 'Midnight', '128GB', 9),
    ]),
    ('Samsung Galaxy S24 Ultra 5G (256GB)', 'smartphones', 'Snapdragon 8 Gen 3, 200MP Quad Telephoto, built-in S Pen, Galaxy AI.', 129999, 118999, 14, [
        ('S24U-GRY-256', 'Titanium Grey', '256GB', 7),
        ('S24U-BLK-256', 'Titanium Black', '256GB', 7),
    ]),
    ('Samsung Galaxy S24 5G (256GB)', 'smartphones', '6.2-inch Dynamic AMOLED 2X 120Hz display, ProVisual Engine.', 79999, 68999, 16, [
        ('S24-YLW-256', 'Amber Yellow', '256GB', 8),
        ('S24-VLT-256', 'Cobalt Violet', '256GB', 8),
    ]),
    ('Samsung Galaxy A55 5G (128GB)', 'smartphones', 'Metal frame, Gorilla Glass Victus+, 50MP OIS Nightography camera.', 39999, 34999, 22, [
        ('A55-ICE-128', 'Awesome Iceblue', '128GB', 12),
        ('A55-NVY-128', 'Awesome Navy', '128GB', 10),
    ]),
    ('OnePlus 12 5G (256GB)', 'smartphones', 'Snapdragon 8 Gen 3, 4th-Gen Hasselblad Camera, 100W SUPERVOOC charging.', 64999, 59999, 15, [
        ('OP12-EMR-256', 'Flowy Emerald',