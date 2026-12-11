#!/usr/bin/env python3
"""Offline website regression audit. Run from any directory with Python 3.
Checks files, internal URL/fragment targets, IDs, canonical URLs and hreflang.
Does not test CSS rendering, external URLs or browser behavior.
"""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote
import sys
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
ORIGIN = "https://pradharakotambage.com"
HOST = urlsplit(ORIGIN).netloc
errors = []
warnings = []
pages = {}

class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path = path
        self.ids = []
        self.targets = set()
        self.links = []
        self.canonical = []
        self.alternates = []
        self.h1 = 0
        self.lang = ""
        self.noindex = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "html":
            self.lang = a.get("lang") or ""
        if tag == "h1":
            self.h1 += 1
        if a.get("id"):
            self.ids.append(a["id"])
            self.targets.add(a["id"])
        if tag == "a" and a.get("name"):
            self.targets.add(a["name"])
        if tag == "meta" and (a.get("name") or "").lower() == "robots":
            self.noindex |= "noindex" in (a.get("content") or "").lower()
        if tag == "link":
            rel = (a.get("rel") or "").lower().split()
            if "canonical" in rel:
                self.canonical.append(a.get("href") or "")
            if "alternate" in rel and a.get("hreflang"):
                self.alternates.append((a["hreflang"], a.get("href") or ""))
        for attr in ("href", "src", "poster", "action"):
            if a.get(attr):
                self.links.append(a[attr])
        if a.get("srcset"):
            for item in a["srcset"].split(","):
                item = item.strip().split()
                if item and not item[0].startswith("data:"):
                    self.links.append(item[0])

def relative(path):
    return path.relative_to(ROOT).as_posix()

def parse(path):
    if path not in pages:
        page = Page(path)
        page.feed(path.read_text(encoding="utf-8"))
        pages[path] = page
    return pages[path]

def resolve(source, href):
    base = ORIGIN + "/" + relative(source)
    u = urlsplit(urljoin(base, href))
    if u.scheme not in ("http", "https") or u.netloc.lower() != HOST:
        return None, ""
    target = (ROOT / unquote(u.path).lstrip("/")).resolve()
    if not target.is_relative_to(ROOT):
        raise ValueError("path escapes repository")
    if target.is_dir():
        target = target / "index.html"
    return target, unquote(u.fragment)

def check_link(path, href):
    try:
        target, anchor = resolve(path, href)
        if target is None:
            return
        if not target.is_file():
            errors.append(f"{relative(path)}: missing target {href}")
        elif anchor and target.suffix.lower() in (".html", ".htm"):
            if anchor not in parse(target).targets:
                errors.append(f"{relative(path)}: missing fragment {href}")
    except (OSError, UnicodeError, ValueError) as exc:
        errors.append(f"{relative(path)}: {href}: {exc}")

def main():
    tree = ET.parse(ROOT / "sitemap.xml")
    urls = [e.text.strip() for e in tree.findall(".//{*}loc") if e.text]
    for url, count in Counter(urls).items():
        if count != 1:
            errors.append(f"Duplicate sitemap URL: {url}")
    for url in urls:
        target, _ = resolve(ROOT / "index.html", url)
        if target is None or not target.is_file():
            errors.append(f"Missing sitemap page: {url}")
            continue
        page = parse(target)
        if page.canonical != [url]:
            errors.append(f"{relative(target)}: canonical does not equal sitemap URL")
        if page.noindex:
            errors.append(f"{relative(target)}: sitemap page marked noindex")
    for filename in ("privacy/index.html", "terms/index.html"):
        path = ROOT / filename
        if path.is_file():
            parse(path)
    initial = list(pages.items())
    for path, page in initial:
        name = relative(path)
        if page.h1 != 1:
            errors.append(f"{name}: expected one H1, found {page.h1}")
        for id_, count in Counter(page.ids).items():
            if count > 1:
                errors.append(f"{name}: duplicate ID {id_}")
        expected_lang = "si" if name.startswith("si/") else "en"
        if not page.lang.lower().startswith(expected_lang):
            errors.append(f"{name}: expected html lang={expected_lang}")
        for href in set(page.links):
            check_link(path, href)
        for lang, href in page.alternates:
            if lang not in ("en", "si"):
                continue
            target, _ = resolve(path, href)
            if target is None or not target.is_file():
                continue
            other = parse(target)
            if not other.lang.lower().startswith(lang):
                errors.append(f"{name}: alternate {lang} points to wrong language")
            if target != path and not any(
                resolve(target, other_href)[0] == path
                for other_lang, other_href in other.alternates
                if other_lang == expected_lang
            ):
                warnings.append(f"{name}: missing reciprocal alternate on {relative(target)}")
    print(f"Checked {len(initial)} pages; {len(urls)} sitemap URLs.")
    for warning in sorted(set(warnings)):
        print("WARNING:", warning)
    for error in sorted(set(errors)):
        print("ERROR:", error)
    print(f"{len(set(errors))} errors; {len(set(warnings))} warnings.")
    return bool(errors)

if __name__ == "__main__":
    sys.exit(main())
