"""
WSGI config for config project.

It exposes the WSGI callable as a module-level variable named ``application``.

For more information on this file, see
https://docs.djangoproject.com/en/5.2/howto/deployment/wsgi/
"""

import os
from django.core.wsgi import get_wsgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

application = get_wsgi_application()

from django.conf import settings

media_products_dir = os.path.join(settings.MEDIA_ROOT, 'products')
if not os.path.exists(media_products_dir) or not os.listdir(media_products_dir):
    import seed_data