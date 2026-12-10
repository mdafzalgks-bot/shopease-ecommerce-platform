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
        ('OP12-EMR-256', 'Flowy Emerald', '256GB', 8),
        ('OP12-BLK-256', 'Silky Black', '256GB', 7),
    ]),
    ('OnePlus Nord 4 5G (256GB)', 'smartphones', 'All-metal unibody, Snapdragon 7+ Gen 3, 5500mAh battery.', 32999, 29999, 28, [
        ('OPN4-SLV-256', 'Mercurial Silver', '256GB', 14),
        ('OPN4-GRN-256', 'Oasis Green', '256GB', 14),
    ]),
    ('Google Pixel 9 Pro (256GB)', 'smartphones', 'Google Tensor G4, Super Actua display, Pro triple rear camera system.', 109999, 99999, 10, [
        ('PX9P-PRC-256', 'Porcelain', '256GB', 5),
        ('PX9P-OBS-256', 'Obsidian', '256GB', 5),
    ]),
    ('Google Pixel 8a (128GB)', 'smartphones', 'Google Tensor G3, 120Hz Actua display, Best Take & Magic Editor.', 52999, 43999, 19, [
        ('PX8A-BAY-128', 'Bay Blue', '128GB', 10),
        ('PX8A-ALO-128', 'Aloe Green', '128GB', 9),
    ]),
    ('Xiaomi 14 Civi (256GB)', 'smartphones', 'Leica Summilux optical lens, Floating Quad-Curve AMOLED display.', 42999, 38999, 20, [
        ('XM14C-MTC-256', 'Matcha Green', '256GB', 10),
        ('XM14C-BLK-256', 'Shadow Black', '256GB', 10),
    ]),
    ('Apple MacBook Air M3 (13-inch, 16GB/512GB)', 'laptops-tablets', 'Supercharged by M3 chip, up to 18 hours battery, Liquid Retina display.', 134900, 124900, 10, [
        ('MBA-M3-MDN', 'Midnight', '16GB/512GB', 5),
        ('MBA-M3-SLV', 'Silver', '16GB/512GB', 5),
    ]),
    ('ASUS ROG Strix G16 Gaming Laptop', 'laptops-tablets', 'Intel Core i7-13650HX, RTX 4060 8GB, 165Hz FHD+ display.', 119990, 104990, 8, []),
    ('Samsung Galaxy Tab S9 FE (128GB Wi-Fi)', 'laptops-tablets', '10.9-inch 90Hz display, S Pen included in box, IP68 water resistant.', 36999, 31999, 16, []),
    ('Sony WH-1000XM5 ANC Headphones', 'audio-wearables', 'Industry-leading noise cancellation, 8 microphones, 30-hour battery.', 29990, 24990, 15, [
        ('XM5-BLK-01', 'Black', '', 8),
        ('XM5-SLV-02', 'Silver', '', 7),
    ]),
    ('Apple Watch Series 10 GPS (46mm)', 'audio-wearables', 'Thinnest Apple Watch ever, biggest display, sleep apnea notifications.', 49900, 45900, 12, []),
    ('Oversized Heavyweight Cotton Hoodie', 'fashion', '380 GSM fleece-lined 100% cotton winter pullover hoodie.', 2499, 1499, 35, [
        ('HD-BLK-L', 'Black', 'L', 15),
        ('HD-OLV-XL', 'Olive', 'XL', 20),
    ]),
    ('Nike Air Zoom Pegasus Running Shoes', 'fashion', 'Responsive ReactX foam cushioning for everyday road running.', 11895, 9495, 18, [
        ('NK-PEG-9', 'White/Blue', '9', 9),
        ('NK-PEG-10', 'Black/White', '10', 9),
    ]),
    ('Philips Digital Air Fryer (4.1L)', 'home-kitchen', 'Rapid Air technology for healthy frying with up to 90% less fat.', 9995, 6999, 22, []),
    ('Espresso Cappuccino Coffee Maker (15 Bar)', 'home-kitchen', 'Stainless steel steam wand frother for cafe-style espresso & latte.', 12999, 8999, 12, []),
    ('System Design Interview - An Insider Guide', 'books', 'By Alex Xu - Essential architectures for software engineering interviews.', 1499, 1099, 40, []),
    ('Atomic Habits by James Clear', 'books', 'An Easy & Proven Way to Build Good Habits & Break Bad Ones.', 799, 499, 50, []),
    ('Adjustable Cast Iron Dumbbell Set (20kg)', 'sports-fitness', '2-in-1 dumbbell & barbell home gym weight training kit.', 3499, 2399, 20, []),
    ('Logitech G502 HERO Wired Gaming Mouse', 'gaming-accessories', 'HERO 25K DPI sensor, 11 programmable buttons, adjustable weights.', 5495, 3995, 25, []),
]

for idx, (name, cat_slug, desc, price, disc_price, stock, variants) in enumerate(products_data, start=1):
    prod_slug = slugify(name)
    product, _ = Product.objects.update_or_create(
        slug=prod_slug,
        defaults={
            'name': name,
            'category': cats[cat_slug],
            'description': desc,
            'price': price,
            'discount_price': disc_price,
            'stock': stock,
            'is_active': True,
        }
    )
    if product.image:
        product.image.delete(save=False)
    img_file = make_product_image(name, cat_slug, f"product_{idx}.png")
    product.image.save(f"product_{idx}.png", img_file, save=True)

    for sku, color, size, v_stock in variants:
        ProductVariant.objects.update_or_create(
            product=product,
            size=size or "Standard",
            color=color or "Default",
            defaults={"stock": v_stock},
        )

Coupon.objects.update_or_create(
    code='SAVE10',
    defaults={
        'discount_type': 'PERCENTAGE',
        'discount_value': 10,
        'min_order_amount': 500,
        'expiry_date': timezone.now() + timedelta(days=60),
        'usage_limit': 100
    }
)
Coupon.objects.update_or_create(
    code='FLAT200',
    defaults={
        'discount_type': 'FIXED',
        'discount_value': 200,
        'min_order_amount': 1000,
        'expiry_date': timezone.now() + timedelta(days=60),
        'usage_limit': 50
    }
)

if not User.objects.filter(email="admin@shopease.com").exists():
    User.objects.create_superuser(
        email="admin@shopease.com",
        name="ShopEase Admin",
        password="AdminPassword@123"
    )
    print("Admin user created: admin@shopease.com")

print(f"SUCCESS! Categories: {Category.objects.count()}, Products with Images: {Product.objects.count()}")
