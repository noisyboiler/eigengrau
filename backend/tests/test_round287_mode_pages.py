# Round 287: static mode search pages + sitemap (served by frontend public/)
import os
import re
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
SLUGS = ["eigengrau", "eyelid-hallucinations", "insomnia", "sleep-paralysis", "hypnagogic-hallucinations",
         "exploding-head-syndrome", "nocturnal-pruritus", "parasomnia", "phosphenes", "sleep-apnoea",
         "rem-sleep-behaviour-disorder"]
CHARITIES = ["The Sleep Charity", "Mind", "Sleep Action", "The Sleep Society"]
_cache = {}


def page(slug):
    if slug not in _cache:
        _cache[slug] = requests.get(f"{BASE_URL}/modes/{slug}.html", timeout=20)
    return _cache[slug]


@pytest.mark.parametrize("slug", SLUGS)
def test_mode_page(slug):
    r = page(slug)
    assert r.status_code == 200
    html = r.text
    assert 'data-testid="mode-page-' + slug + '"' in html, "not the static page (SPA fallback?)"
    assert f'<link rel="canonical" href="https://eigengrau.life/modes/{slug}.html" />' in html
    assert re.search(r"<h1>[^<]+</h1>", html)
    support = html.split('class="support"')[1].split("</section>")[0]
    assert re.search(r'href="https://www\.nhs\.uk/[^"]*"[^>]*data-testid="mode-page-nhs-link"', support)
    for c in CHARITIES:
        assert f">{c}</a>" in support, c
    assert "999" in support and "111" in support
    assert html.index('class="support"') < html.index("<h2>What it is</h2>")
    assert re.search(r'href="/\?mode=[a-z]+" data-testid="mode-page-open-link"', html)
    others = re.findall(r'<li><a href="/modes/([a-z-]+)\.html">', html.split("Other sleep modes")[1])
    assert sorted(others) == sorted(s for s in SLUGS if s != slug)
    low = html.lower()
    assert "modes/sleepwalking" not in low and "sleepwalking mode" not in low and "dreaming mode" not in low


def test_unique_titles_descriptions():
    titles = [re.search(r"<title>(.*?)</title>", page(s).text).group(1) for s in SLUGS]
    descs = [re.search(r'<meta name="description" content="(.*?)"', page(s).text).group(1) for s in SLUGS]
    assert len(set(titles)) == 11 and len(set(descs)) == 11


def test_sitemap():
    r = requests.get(f"{BASE_URL}/sitemap.xml", timeout=20)
    assert r.status_code == 200
    locs = re.findall(r"<loc>(.*?)</loc>", r.text)
    assert locs[0] == "https://eigengrau.life/"
    assert sorted(locs[1:]) == sorted(f"https://eigengrau.life/modes/{s}.html" for s in SLUGS)


def test_nojs_links():
    r = requests.get(f"{BASE_URL}/", timeout=20)
    for s in SLUGS:
        assert f'<h3><a href="/modes/{s}.html">' in r.text, s
