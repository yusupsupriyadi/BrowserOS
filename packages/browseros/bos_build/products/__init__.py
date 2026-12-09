"""Product registry — one package per product.

Adding a product: create products/<id>/product.py with a
ProductDescriptor.define() call (plus its ServerBundle definitions),
import it below, and run `browseros product doctor` until green.
"""

from typing import Dict

from ..core.products import ProductDescriptor
from .browseros.product import BROWSEROS_PRODUCT, BROWSEROS_SERVER_BUNDLE
from .browserclaw.product import BROWSERCLAW_PRODUCT, BROWSERCLAW_SERVER_BUNDLE
from .goatbrowser.product import GOATBROWSER_PRODUCT

DEFAULT_PRODUCT_ID = BROWSEROS_PRODUCT.id

# Products published to R2 and the update feeds. GoatBrowser is built locally
# from this fork and never released, so release tooling skips it.
RELEASED_PRODUCT_IDS = (BROWSEROS_PRODUCT.id, BROWSERCLAW_PRODUCT.id)

PRODUCTS: Dict[str, ProductDescriptor] = {}
for _product in (BROWSEROS_PRODUCT, BROWSERCLAW_PRODUCT, GOATBROWSER_PRODUCT):
    if _product.id in PRODUCTS:
        raise ValueError(f"Duplicate product id: {_product.id}")
    PRODUCTS[_product.id] = _product

SERVER_BUNDLES = (BROWSEROS_SERVER_BUNDLE, BROWSERCLAW_SERVER_BUNDLE)

__all__ = [
    "DEFAULT_PRODUCT_ID",
    "RELEASED_PRODUCT_IDS",
    "PRODUCTS",
    "SERVER_BUNDLES",
    "BROWSEROS_PRODUCT",
    "BROWSERCLAW_PRODUCT",
    "BROWSERCLAW_SERVER_BUNDLE",
    "GOATBROWSER_PRODUCT",
]
