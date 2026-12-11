#!/usr/bin/env python3
"""Read-only browser smoke tests for the local website checkout.
Requires playwright and Chromium. External requests are blocked in tests.
Run: python .github/scripts/check_browser.py
"""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
import sys
import xml.etree.ElementTree as ET
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
errors = []

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

def require(condition, message):
    if not condition:
        raise AssertionError(message)

def main():
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT)))
    Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}"
    urls = [urlsplit(e.text).path for e in ET.parse(ROOT / "sitemap.xml").findall(".//{*}loc")]
    urls += ["/privacy/", "/terms/"]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width":1440,"height":900}, reduced_motion="reduce")
        context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(base + "/") else route.abort())
        page = context.new_page()
        current = [""]
        page.on("pageerror", lambda e: errors.append(f"{current[0]}: JS: {e}"))
        page.on("response", lambda r: errors.append(f"{current[0]}: HTTP {r.status}: {r.url}") if r.url.startswith(base+"/") and r.status >= 400 else None)
        def go(path):
            current[0] = path
            response = page.goto(base+path, wait_until="load")
            require(response and response.ok, f"page not available: {path}")
            consent = page.locator(".analytics-choice")
            if consent.is_visible():
                consent.locator("button").first.click()
        def check(label, action):
            try:
                action()
                print("PASS", label, flush=True)
            except Exception as e:
                errors.append(f"{label}: {e}")
                print("FAIL", label, str(e), flush=True)

        for width in (1440, 390):
            page.set_viewport_size({"width":width,"height":900})
            for path in urls:
                def inspect(path=path):
                    go(path)
                    require(page.locator("h1").count()==1, "expected one H1")
                    require(page.locator("h1").is_visible(), "H1 not visible")
                    require(page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 2"), "horizontal page overflow")
                    broken = page.locator("img").evaluate_all("(imgs) => imgs.filter(i => i.complete && !i.naturalWidth).map(i=>i.src)")
                    require(not broken, f"broken loaded images: {broken}")
                check(f"{width}px {path}", inspect)
        page.set_viewport_size({"width":1440,"height":900})
        def search():
            go("/legal-guides/all/?q=mediation")
            cards=page.locator("#guide-results .library-guide")
            visible=cards.filter(visible=True).count()
            require(0<visible<cards.count(),"English search does not narrow results")
            page.locator("#guide-search").fill("සමථකරණය")
            require(0<cards.filter(visible=True).count()<cards.count(),"Sinhala search does not narrow results")
            page.locator("#guide-search-clear").click()
            require(cards.filter(visible=True).count()==cards.count(),"clear search failed")
        check("Bilingual search and clear",search)
        for prefix in ("","/si"):
            def slides(prefix=prefix):
                go(prefix+"/mediation/sme/")
                slide=page.locator("[data-slide]")
                require(slide.count()==9 and slide.filter(visible=True).count()==1,"slideshow initial state")
                page.locator("#sme-next").click()
                require(slide.nth(1).is_visible(),"next slide failed")
                page.locator("#sme-prev").click()
                require(slide.first.is_visible(),"previous slide failed")
                page.locator(".sme-checklist input").first.check()
                require(page.locator(".sme-checklist input").first.is_checked(),"checklist failed")
            check(prefix+" SME slides and checklist",slides)
            def assessment(prefix=prefix):
                go(prefix+"/mediation/explore/")
                for i in range(6):
                    page.locator(f'#med-assessment input[name="q{i}"][value="no"]').check()
                page.locator('#med-assessment button[type="submit"]').click()
                require(page.locator("#assessment-result").is_visible(),"assessment result missing")
                page.locator('#med-assessment button[type="reset"]').click()
                require(not page.locator("#assessment-result").is_visible(),"assessment reset failed")
            check(prefix+" assessment",assessment)
        for section in ("profile","rules-and-ethics","sme","explore","process"):
            def languages(section=section):
                go("/mediation/"+section+"/")
                page.locator(f'main a[hreflang="si"][href="/si/mediation/{section}/"]').first.click()
                require(urlsplit(page.url).path=="/si/mediation/"+section+"/","Sinhala switch leaves section")
                page.locator(f'main a[hreflang="en"][href="/mediation/{section}/"]').first.click()
                require(urlsplit(page.url).path=="/mediation/"+section+"/","English switch leaves section")
            check("Language round trip "+section,languages)
        def dispute_parity():
            go("/dispute-resolution/")
            require(page.locator(".approaches-list > p").count()==4,"English approaches missing")
            clusters=page.locator(".resolution-cluster").evaluate_all("(els)=>els.map(e=>e.getAttribute('aria-labelledby'))")
            counts=page.locator(".resolution-cluster").evaluate_all("(els)=>els.map(e=>e.querySelectorAll('.resolution-card').length)")
            page.locator('main a[hreflang="si"][href="/si/dispute-resolution/"]').click()
            require(urlsplit(page.url).path=="/si/dispute-resolution/","Sinhala switch wrong destination")
            require(page.locator(".approaches-list").is_visible(),"Sinhala approaches missing")
            require(page.locator(".approaches-list > p").count()==4,"Sinhala approaches incomplete")
            require(page.locator(".resolution-cluster").evaluate_all("(els)=>els.map(e=>e.getAttribute('aria-labelledby'))")==clusters,"Sinhala article groups differ")
            require(page.locator(".resolution-cluster").evaluate_all("(els)=>els.map(e=>e.querySelectorAll('.resolution-card').length)")==counts,"Sinhala article coverage differs")
            page.locator('main a[hreflang="en"][href="/dispute-resolution/"]').click()
            require(urlsplit(page.url).path=="/dispute-resolution/","English switch wrong destination")
        check("Dispute Resolution bilingual structure and round trip",dispute_parity)
        def publications_order():
            go("/law-in-practice/")
            require(page.evaluate("document.querySelector('#current-articles-heading').compareDocumentPosition(document.querySelector('#selected-publications')) & Node.DOCUMENT_POSITION_FOLLOWING"),"Selected Publications precedes articles")
            require(page.evaluate("document.querySelector('#business-in-practice-heading').compareDocumentPosition(document.querySelector('#selected-publications')) & Node.DOCUMENT_POSITION_FOLLOWING"),"Selected Publications precedes Business in Practice")
        check("Law in Practice publication placement",publications_order)
        def mobile():
            page.set_viewport_size({"width":390,"height":844})
            go("/mediation/sme/")
            page.locator(".med-mobile").click()
            require(page.locator("#med-navigation").is_visible(),"mediation mobile menu did not open")
            page.locator(".med-mobile").click()
            require(not page.locator("#med-navigation").is_visible(),"mediation mobile menu did not close")
            page.locator(".menu-toggle").click()
            require(page.locator(".site-nav").is_visible(),"main mobile menu did not open")
        check("Mobile navigation",mobile)
        def article():
            go("/legal-guides/what-to-do-after-receiving-letter-of-demand/")
            require(page.locator(".v3-article-tools").is_visible(),"article tools missing")
            toc=page.locator(".v3-article-toc")
            require(toc.is_visible(),"contents missing")
            toc.locator("a").first.click()
            require(bool(urlsplit(page.url).fragment),"contents link failed")
        check("Article contents navigation",article)
        context.close()
        browser.close()
    server.shutdown()
    print(f"\n{len(urls)} pages, two viewports, {len(errors)} failures.")
    for err in dict.fromkeys(errors):
        print("ERROR:",err)
    return bool(errors)

if __name__=="__main__":
    sys.exit(main())
