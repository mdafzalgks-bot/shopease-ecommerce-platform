import os
import urllib.request
from io import BytesIO
import django
from django.core.files.base import ContentFile
from PIL import Image, ImageDraw

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from store.models import Product

IMAGE_URLS = {
    'Wireless Headphones': 'https://rukminim3.flixcart.com/image/480/640/xif0q/headphone/e/w/c/ux-elite-9-white-unix-original-imahgum5w77dhsaw.jpeg?q=90',
    'Apple iPhone 16 Pro Max (256GB)': 'https://smpl-prod-app-v2.gumlet.io/product_img/6aad29bfe1876.png',
    'Apple iPhone 16 (128GB)': 'https://m.media-amazon.com/images/I/61zwK7mmLtL._SX522_.jpg',
    'Apple iPhone 15 (128GB)': 'https://backend.paiinternational.in/media/images/2_xHC8blg.jpg',
    'Apple iPhone 14 (128GB)': 'https://refitglobal.com/cdn/shop/files/AppleiPhone14StarlightC.jpg?v=1782912369&width=990',
    'Samsung Galaxy S24 Ultra 5G (256GB)': 'https://cdn.shopify.com/s/files/1/0746/9930/9281/files/7114RlvzXnL._SX679.jpg?v=1795088805&width=1920',
    'Samsung Galaxy S24 5G (256GB)': 'https://rukminim2.flixcart.com/image/1536/1536/xif0q/mobile/r/8/1/-original-imahfz2tenzpsd3p.jpeg?q=90',
    'Samsung Galaxy A55 5G (128GB)': 'https://www.rezoni.com/cdn/shop/files/A55_f190218a-7572-454f-904b-92ec2cf47701_1024x1024.jpg?v=1763985868',
    'OnePlus 12 5G (256GB)': 'https://rukminim2.flixcart.com/image/1536/1536/xif0q/mobile/7/z/j/12-cph2573-oneplus-original-imahjngudb3jjkew.jpeg?q=90',
    'OnePlus Nord 4 5G (256GB)': 'https://oasis.opstatics.com/content/dam/oasis/page/2024/global/product/avalon/black.png',
    'Google Pixel 9 Pro (256GB)': 'https://rukminim3.flixcart.com/image/480/640/xif0q/mobile/r/1/r/-original-imahggetvqe4aydn.jpeg?q=90',
    'Google Pixel 8a (128GB)': 'https://rukminim2.flixcart.com/image/1536/1536/xif0q/mobile/f/h/n/pixel-8a-ga05570-in-google-resized-original-imahyn3ncc6gcfnc.jpeg?q=90',
    'Xiaomi 14 Civi (256GB)': 'https://m.media-amazon.com/images/I/71x5XVC9UlL._SL1500_.jpg',
    'Apple MacBook Air M3 (13-inch, 16GB/512GB)': 'https://www.imagineonline.store/cdn/shop/files/IMG-19250257_m_jpeg_1_c3810baf-4af1-4730-a31d-5090bdc9695f.jpg?v=1772558441&width=1680',
    'ASUS ROG Strix G16 Gaming Laptop': 'https://vsprod.vijaysales.com/media/catalog/product/2/5/251653_1_.jpg?optimize=medium&fit=bounds&height=500&width=500',
    'Samsung Galaxy Tab S9 FE (128GB Wi-Fi)': 'https://media-ik.croma.com/Croma%20Assets/Computers%20Peripherals/Tablets%20And%20iPads%20/Images/319403_0_8dfccDS3X.png?updatedAt=1763980038878&tr=w-640',
    'Sony WH-1000XM5 ANC Headphones': 'https://media-ik.croma.com/Croma%20Assets/Entertainment/Headphones%20and%20Earphones/Images/315744_0_WKEVUzyve.png?updatedAt=1760545220859&tr=w-640',
    'Apple Watch Series 10 GPS (46mm)': 'https://s3ng.cashify.in/cashify/store/product/86a0207055ea419cb7884121977cbe5b.png?w=576&dpr=1.3',
    'Oversized Heavyweight Cotton Hoodie': 'https://cdn.shopify.com/s/files/1/0955/5394/5881/files/wreckage-utility-hoodie-1.jpg?v=1794994648&width=750&quality=80',
    'Nike Air Zoom Pegasus Running Shoes': 'https://encrypted-tbn0.gstatic.com/shopping?q=tbn:ANd9GcSm2kQFe-b9O2Q35n5v4aDMNhvf6D6na_0muylccsAGNMzy1Mqxkqnp8xEBXiERnX6oTKcBOzqZqiSJQBVde-0dKZrLnZeQp5lLzrp39lZKE4CnutwFPIo5okBjdc2LXxXk_5rRng&usqp=CAc',
    'Philips Digital Air Fryer (4.1L)': 'https://encrypted-tbn1.gstatic.com/shopping?q=tbn:ANd9GcQcXCrFrAZWeiTnyvQC2tGnApC0JemnsbvBFVCuWA5AFVVTIUOc-qpg6OgeTIBSlAUyRyyH-m8kRsLqgw5oxY6dltbsCPRKGG2jYAg21D7tfMU3dx2fsXLkOoiaIX1d3sEbPZrn5Yg&usqp=CAc',
    'Espresso Cappuccino Coffee Maker (15 Bar)': 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQzR8O-oQLFENWbkyTOLhki1nsIQAQ5jIHskYTJKMKEHQ&s=10',
    'System Design Interview – An Insider Guide': 'https://encrypted-tbn1.gstatic.com/shopping?q=tbn:ANd9GcTR2qzjyVLrwwYqgDJj7U0OIoN_tjsN6hX9UMwUrkoDAzHgV1JwrkMd51b4s8qDxpdJBm9zH1ZaN4f_w1eRIrBG-IEN3prKN7ABgU8CmKXyhFKVpo_ELY1_fDtnjV73-2hBRou-yydveFw&usqp=CAc',
    'Atomic Habits by James Clear': 'https://encrypted-tbn1.gstatic.com/shopping?q=tbn:ANd9GcTej893buLHAc9j6AoH6uFu-5JcEzRp-SP853sw3kpfeXVzzKZ1tFZNIBJwObOBKHUKUKF40QoBGc9iy_FZ3IVtpB9CPWMich6Uq3k794WyUdEE6hytua944k2Gvc-X3NLiSmNtNA&usqp=CAc',
    'Adjustable Cast Iron Dumbbell Set (20kg)': 'https://encrypted-tbn0.gstatic.com/shopping?q=tbn:ANd9GcQJOpcD-lRbLqSs7L0lP5_RrkBMQ6UdGCiNFg3bri90LcjdGCwfDbgmylPjaQQMY3ipomiV1A3fsGOTMuR0vdlc39Oa5vBnJx25G2jUxcPjqNuxAAFXGT6M77FnvMwRRFVKa6eevg&usqp=CAc',
    'Logitech G502 HERO Wired Gaming Mouse': 'https://encrypted-tbn0.gstatic.com/shopping?q=tbn:ANd9GcSegLUFjsDZfBgFr7ZRtdF7hERbeWjnug14TRA1GedbGwuNEh0Vda0IdjiQfVw4jmNXm7QJLjxzvh_xVGSg0hznDh3Un8jzZs7pIqSPVxcvmm6mVehwzKTMT-5CuTMc-bmNV7FZ8rph&usqp=CAc',
}

HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
    'Accept': 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
}

def download_and_convert(url, filename):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=15) as resp:
        raw = resp.read()
    img = Image.open(BytesIO(raw)).convert('RGBA')
    # Place on crisp white background so transparent PNGs look clean
    bg = Image.new('RGB', img.size, (255, 255, 255))
    bg.paste(img, mask=img.split()[3])
    buf = BytesIO()
    bg.save(buf, format='PNG')
    return ContentFile(buf.getvalue(), name=filename)

updated = 0
failed = []

for idx, (product_name, url) in enumerate(IMAGE_URLS.items(), start=1):
    product = Product.objects.filter(name=product_name).first()
    if not product:
        print(f"[SKIP] Product not found in DB: {product_name}")
        continue

    try:
        filename = f"real_product_{idx}.png"
        img_content = download_and_convert(url, filename)
        product.image.save(filename, img_content, save=True)
        updated += 1
        print(f"[OK {idx}/26] {product_name}")
    except Exception as e:
        failed.append((product_name, str(e)))
        print(f"[FAIL {idx}/26] {product_name} -> {e}")

print(f"\nDONE! Updated {updated}/26 products with real images.")
if failed:
    print("Failed URLs (kept previous image):")
    for name, err in failed:
        print(f" - {name}: {err}")