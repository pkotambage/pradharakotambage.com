"""Build guide directories from guide-register.json and preserved page templates.

Use --output-dir PATH for an isolated review build, --check for stale-file checks,
or no flags to regenerate directories. Article files are never rewritten.
Only the Python standard library is required.
"""
import argparse
from datetime import date
from html import escape
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://pradharakotambage.com'


def article_metadata(path):
    text = path.read_text(encoding='utf-8')
    for raw in re.findall(r'<script\b[^>]*type=["\']application/ld\+json["\'][^>]*>(.*?)</script>', text, re.S):
        data = json.loads(raw)
        for item in data.get('@graph', [data]):
            if item.get('@type') == 'Article':
                return item
    return None


def local_file(root, url, article=False):
    parts = urlsplit(url)
    if parts.scheme or parts.netloc or parts.query or parts.fragment or not url.startswith('/'):
        raise ValueError(f'Expected a local URL: {url}')
    path = (root / parts.path.lstrip('/')).resolve()
    if not path.is_relative_to(root.resolve()):
        raise ValueError(f'URL escapes the project: {url}')
    if article:
        if not url.endswith('/'):
            raise ValueError(f'Article URL must end in /: {url}')
        path /= 'index.html'
    if not path.is_file():
        raise ValueError(f'Missing article or image: {url}')
    return path


def load_register(root):
    data = json.loads((root / 'scripts/guide-register.json').read_text(encoding='utf-8'))
    if data.get('schema_version') != 1:
        raise ValueError('Unsupported register schema')
    categories = [c['id'] for c in data['categories']]
    if len(set(categories)) != len(categories):
        raise ValueError('Duplicate category IDs')
    if not isinstance(data['recent_limit'], int) or data['recent_limit'] < 1:
        raise ValueError('recent_limit must be positive')
    ids, urls, english = set(), set(), set()
    for g in data['guides']:
        if g['id'] in ids or g['category'] not in categories:
            raise ValueError(f'Duplicate ID or unknown category: {g["id"]}')
        ids.add(g['id'])
        date.fromisoformat(g['published'])
        if not g['title'] or not g['description']:
            raise ValueError(f'Empty title or description: {g["id"]}')
        if 'en' not in g['editions'] or set(g['editions']) - {'en', 'si'}:
            raise ValueError(f'Invalid language editions: {g["id"]}')
        for language, e in g['editions'].items():
            if e['url'] in urls:
                raise ValueError(f'Duplicate URL: {e["url"]}')
            urls.add(e['url'])
            metadata = article_metadata(local_file(root, e['url'], article=True))
            if not metadata or not e['title'] or not e['description']:
                raise ValueError(f'Missing Article or search metadata: {e["url"]}')
            if language == 'en':
                english.add(e['url'])
                if metadata.get('datePublished') != g['published']:
                    raise ValueError(f'Publication date mismatch: {e["url"]}')
        if not isinstance(g['keywords'], list) or not all(isinstance(k, str) for k in g['keywords']):
            raise ValueError(f'Invalid keywords: {g["id"]}')
        local_file(root, g['image']['src'])
        if min(int(g['image']['width']), int(g['image']['height'])) < 1:
            raise ValueError(f'Invalid image dimensions: {g["id"]}')
    for section in ('legal-guides', 'dispute-resolution', 'si/legal-guides', 'si/dispute-resolution'):
        for path in (root / section).glob('*/index.html'):
            if article_metadata(path):
                url = '/' + path.parent.relative_to(root).as_posix() + '/'
                if url not in urls:
                    raise ValueError(f'Published article missing from register: {url}')
    return data


def render(root, name, values):
    text = (root / 'scripts/templates' / name).read_text(encoding='utf-8')
    def substitute(match):
        if match[1] not in values:
            raise ValueError(f'Missing template value {match[1]} in {name}')
        return str(values[match[1]])
    return re.sub(r'\{\{([^{}]+)\}\}', substitute, text)


def card(g, context):
    texts = [g['title'], g['description'], *g['keywords']]
    for e in g['editions'].values():
        texts += [e['title'], e['description']]
    search = escape(' '.join(texts).lower(), quote=True)
    illustrated = context in g['illustrated_in']
    im = g['image']
    imagebase = im["src"].removesuffix("-1600.webp")
    srcset = ", ".join(f"{imagebase}-{w}.webp {w}w" for w in (640, 960, 1280, 1600))
    sizes = "(max-width: 700px) min(360px, calc(100vw - 28px)), 204px"
    art = (f'<img class="guide-art" src="{escape(im["src"], quote=True)}" srcset="{escape(srcset, quote=True)}" sizes="{escape(sizes, quote=True)}" alt="{escape(im["alt"], quote=True)}" width="{im["width"]}" height="{im["height"]}" loading="lazy" decoding="async">' if illustrated else '')
    url = escape(g['editions']['en']['url'], quote=True)
    label = (g.get('recent_sinhala_label') if context == 'recent' else None) or g.get('sinhala_label')
    si = f'<span class="topic-sinhala" lang="si">{escape(label)}</span>' if label else ''
    description = g.get('topic_description', g['description']) if context == 'topic' else g['description']
    languages = f'<a href="{url}">English</a>'
    if 'si' in g['editions']:
        languages += f'<a href="{escape(g["editions"]["si"]["url"], quote=True)}" lang="si">සිංහල</a>'
    published = ''
    if context == 'recent':
        d = date.fromisoformat(g['published'])
        published = f'<p class="guide-published">Published <time datetime="{d.isoformat()}">{d.day} {d.strftime("%B %Y")}</time></p>'
    cls = 'library-guide illustrated-guide' if illustrated else 'library-guide'
    heading = 'h2' if context == 'directory' or (context == 'topic' and g['category'] == 'family-personal-law') else 'h3'
    return f'<article class="{cls}" data-search="{search}">{art}<div class="guide-copy"><{heading}><a href="{url}">{escape(g["title"])}</a></{heading}>{si}<p>{escape(description)}</p>{published}<div class="language-links">{languages}</div></div></article>'


def build_outputs(root):
    data = load_register(root)
    guides, categories = data['guides'], data['categories']
    outputs = {}
    def page(route, title, description, body, directory=False):
        # Website 3.0: split the generated body into its navy hero and content.
        # Keep the landing search in the hero; the directory filter stays below it.
        match = re.match(r'(.*?<h1>.*?</h1><p class="library-intro">.*?</p>)', body, re.S)
        if not match:
            raise ValueError(f'Missing guide hero in {route}')
        hero, remainder = match[1], body[match.end():]
        if route == '/legal-guides/':
            search = re.match(r'<form class="article-search-panel".*?</form>', remainder, re.S)
            if not search:
                raise ValueError('Missing landing search form')
            hero += search[0]
            remainder = remainder[search.end():]
        body = '<section class="v3-library-hero v3-dark"><div class="container">' + hero + '</div></section><div class="container">' + remainder
        outputs[route.strip('/') + '/index.html'] = render(root, 'guides-page.html.tpl', {
            'COLLECTION_JSON': json.dumps({
                '@context': 'https://schema.org', '@type': 'CollectionPage',
                '@id': BASE + route + '#webpage', 'url': BASE + route,
                'name': title, 'inLanguage': 'en',
                'isPartOf': {'@id': BASE + '/#website'},
            }, separators=(',', ':'), ensure_ascii=False).replace('<', r'\u003c'),
            'TITLE': escape(title), 'DESCRIPTION': escape(description, quote=True),
            'CANONICAL': BASE + route, 'BODY': body,
            'EXTRA_SCRIPTS': '<script src="/assets/js/article-search.js" defer></script>' if directory else '',
        })
        if directory or route == '/legal-guides/topics/family-personal-law/':
            path = route.strip('/') + '/index.html'
            outputs[path] = outputs[path].replace('.library-guide h3', '.library-guide h2')
    recent = sorted(guides, key=lambda g: g['published'], reverse=True)[:data['recent_limit']]
    values = {'RECENT_CARDS': ''.join(card(g, 'recent') for g in recent)}
    for c in categories:
        count = sum(g['category'] == c['id'] for g in guides)
        values['COUNT_' + c['id']] = f'{count} published {"guide" if count == 1 else "guides"}'
    page('/legal-guides/', 'Legal Guides | Pradhara Kotambage', 'Browse practical Sri Lankan legal guides in English and Sinhala on civil litigation, property, employment, family law, inheritance and disputes.', render(root, 'guides-landing.html.tpl', values))
    body = render(root, 'guides-directory.html.tpl', {'ALL_CARDS': ''.join(card(g, 'directory') for g in guides), 'ARTICLE_COUNT': len(guides)})
    page('/legal-guides/all/', 'All Legal Guides | Pradhara Kotambage', 'Search Sri Lankan legal guides in English and Sinhala by topic, article title or keyword, with links to available language editions.', body, True)
    topic_intros = {"employment-labour":"<p class=\"library-intro\">Employment and labour law in Sri Lanka: termination, workplace rights and Labour Tribunal proceedings.</p><div class=\"library-intro\"><p>When employment ends unexpectedly, the reasons for termination, the process followed and the available records can all matter. The guides below explain what to consider after an allegedly unfair termination and the difference between reinstatement and compensation.</p><p>Keep appointment letters, payslips, correspondence and any termination notice. The appropriate procedure and applicable time limits depend on the circumstances, so seek timely independent legal advice where necessary. Both guides are available in English and Sinhala.</p><p lang=\"si\">සේවය අවසන් කිරීම, කම්කරු විනිශ්චය සභා ක්‍රියාපටිපාටිය, නැවත සේවයේ පිහිටුවීම සහ වන්දි පිළිබඳ පහත මාර්ගෝපදේශ සිංහලෙන් සහ ඉංග්‍රීසියෙන් කියවිය හැකිය. අදාළ ලියකියවිලි සුරක්ෂිතව තබා ගැනීම සහ නියමිත කාලසීමා පිළිබඳව සැලකිලිමත් වීම වැදගත් වේ.</p></div>","land-property":"<p class=\"library-intro\">Land and property law in Sri Lanka: ownership, agreements and land disputes.</p><div class=\"library-intro\"><p>Property transactions and disputes often raise questions about title, the documents supporting ownership and the legal effect of promises or agreements. The guide below explains why relying on oral promises or informal documents can create difficulties when land is involved.</p><p>Before making a property-related decision, identify the land concerned and preserve relevant deeds, plans, payment records and communications. If ownership or an agreement is disputed, the appropriate steps depend on the facts and applicable law. For questions about inherited property, see the <a href=\"/legal-guides/topics/inheritance-succession/\">Inheritance &amp; Succession guides</a>.</p><p lang=\"si\">ඉඩම් හා දේපළ සම්බන්ධ වාචික පොරොන්දු සහ ගිවිසුම්වල අවදානම් පිළිබඳ පහත මාර්ගෝපදේශය සිංහලෙන් සහ ඉංග්‍රීසියෙන් කියවිය හැකිය. අදාළ ඔප්පු, පිඹුරුපත් සහ අනෙකුත් ලියකියවිලි සුරක්ෂිතව තබා ගැනීම වැදගත් වේ.</p></div>"}
    for c in categories:
        group = sorted((g for g in guides if g['category'] == c['id']), key=lambda g: g['topic_order'])
        cards = ''.join(card(g, 'topic') for g in group) or '<p>Guides on this topic are being prepared. <a href="/legal-guides/all/">Browse the published guides</a>.</p>'
        body = render(root, c.get('topic_template', 'guides-topic.html.tpl'), {
            'TOPIC_NAME': escape(c['name']), 'TOPIC_DESCRIPTION': escape(c['description']), 'TOPIC_CARDS': cards,
            'TOPIC_NOTE': '<p class="library-note">Explore the <a href="/dispute-resolution/">Dispute Resolution section</a> for more context on these approaches.</p>' if c['id'] == 'dispute-resolution' else '',
        })
        if c['id'] in topic_intros:
            body = body.replace(f'<p class="library-intro">{escape(c["description"])}</p>', topic_intros[c['id']])
        page(f'/legal-guides/topics/{c["id"]}/', f'{c["name"]} Guides | Pradhara Kotambage', c['description'] + ' Practical guides to Sri Lankan law.', body)
    xml = (root / 'sitemap.xml').read_text(encoding='utf-8')
    routes = ['/' + p.removesuffix('index.html') for p in outputs]
    routes += [e['url'] for g in guides for e in g['editions'].values()]
    for route in routes:
        loc = escape(BASE + route)
        if f'<loc>{loc}</loc>' not in xml:
            xml = xml.replace('</urlset>', f'  <url><loc>{loc}</loc></url>\n</urlset>')
    outputs['sitemap.xml'] = xml
    return outputs, len(guides)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--check', action='store_true', help='Report stale files without writing')
    mode.add_argument('--output-dir', type=Path, help='Build an isolated review copy')
    args = parser.parse_args()
    try:
        outputs, count = build_outputs(ROOT)
    except (KeyError, ValueError, OSError) as error:
        parser.exit(2, f'Build stopped before writing: {error}\n')
    destination = args.output_dir.resolve() if args.output_dir else ROOT
    changed = [p for p, text in outputs.items() if not (destination / p).is_file() or (destination / p).read_text(encoding='utf-8') != text]
    if args.check:
        print('Stale generated files:\n' + '\n'.join(changed) if changed else f'Generated directories are current: {count} articles.')
        return int(bool(changed))
    for p in changed:
        target = destination / p
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(outputs[p], encoding='utf-8')
    print(f'Built {count} articles in 6 topic directories; {len(changed)} files updated.')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
