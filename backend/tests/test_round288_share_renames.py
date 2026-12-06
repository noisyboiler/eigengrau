# Round 288: share card (og/twitter meta + og-image.jpg) and renamed phrases in static pages
import io
import os
import re
import pytest
import requests
from PIL import Image

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
SLUGS = ["eigengrau", "eyelid-hallucinations", "insomnia", "sleep-paralysis", "hypnagogic-hallucinations",
         "exploding-head-syndrome", "nocturnal-pruritus", "parasomnia", "phosphenes", "sleep-apnoea",
         "rem-sleep-behaviour-disorder"]
OLD = ["sleep countdown", "paused mode", "rotate through modes", "full screen mode", "rotate pace"]
DESC = "A quiet place for nights when you can&#39;t sleep. You&#39;re not alone."


def meta(html, key):
    m = re.search(r'<meta (?:property|name)="' + re.escape(key) + r'" content="([^"]*)"', html)
    return m.group(1) if m else None


def test_og_image():
    r = requests.get(f"{BASE_URL}/og-image.jpg", timeout=20)
    assert r.status_code == 200
    assert "image/jpeg" in r.headers.get("content-type", "")
    im = Image.open(io.BytesIO(r.content))
    assert im.format == "JPEG" and im.size == (1200, 630)


def test_home_meta():
    html = requests.get(f"{BASE_URL}/", timeout=20).text
    assert meta(html, "og:image").endswith("/og-image.jpg")
    assert meta(html, "og:image:width") == "1200" and meta(html, "og:image:height") == "630"
    assert meta(html, "og:image:alt")
    assert meta(html, "twitter:card") == "summary_large_image"
    assert meta(html, "twitter:image").endswith("/og-image.jpg")
    assert meta(html, "og:description") == DESC and meta(html, "twitter:description") == DESC


def test_home_nojs_no_old_phrases():
    html = requests.get(f"{BASE_URL}/", timeout=20).text.lower()
    for p in OLD:
        assert p not in html, p


@pytest.mark.parametrize("slug", SLUGS)
def test_mode_page_share_meta(slug):
    html = requests.get(f"{BASE_URL}/modes/{slug}.html", timeout=20).text
    assert meta(html, "og:image") == "https://eigengrau.life/og-image.jpg"
    assert meta(html, "og:image:width") == "1200" and meta(html, "og:image:height") == "630"
    assert meta(html, "og:image:alt")
    assert meta(html, "twitter:card") == "summary_large_image"
    for k in ["twitter:title", "twitter:description", "twitter:image"]:
        assert meta(html, k), k
    assert meta(html, "twitter:image") == "https://eigengrau.life/og-image.jpg"
    low = html.lower()
    for p in OLD:
        assert p not in low, p
