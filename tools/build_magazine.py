#!/usr/bin/env python3
"""Regenerate the magazine from magazine_content.json and the existing site shell."""
from pathlib import Path
from html import escape as e
import json, re
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
DOMAIN = "https://parsa-apps.ir"
ARTICLES = json.loads((ROOT / "tools/magazine_content.json").read_text(encoding="utf-8"))
HOME = (ROOT / "index.html").read_text(encoding="utf-8")
HEADER = re.search(r"<body>(.*?)</header>", HOME, re.S).group(1)+"</header>"
FOOTER = re.search(r"<footer\b.*?</footer>", HOME, re.S).group(0)
ORG = {"@type":"Organization", "name":"پارسا اپس", "url":DOMAIN+"/", "logo":DOMAIN+"/assets/brand/parsa-royal.webp"}
TITLE = "مجله کودک و خانواده پارسا اپس"
DESC = "بازی‌ها و فعالیت‌های ساده و کاربردی برای والدین؛ آموزش الفبای فارسی، رنگ‌ها، شکل‌ها و قصه‌خوانی همراه کودک در خانه."
assert len({a["slug"] for a in ARTICLES}) == len(ARTICLES) > 0
assert all(re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", a["slug"]) for a in ARTICLES)

def url(a):
    return "/blog/"+a["slug"]+"/"

def crumbs(a=None):
    trail=[("خانه","/"),("مجله کودک و خانواده","/blog/")]
    if a:
        trail.append((a["title"],url(a)))
    pieces=[f'<a href="{path}">{e(name)}</a>' if i<len(trail)-1 else f'<span aria-current="page">{e(name)}</span>' for i,(name,path) in enumerate(trail)]
    markup='<nav class="mag-crumb" aria-label="مسیر صفحه">'+'<span aria-hidden="true">‹</span>'.join(pieces)+'</nav>'
    schema={"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":i+1,"name":name,"item":DOMAIN+path} for i,(name,path) in enumerate(trail)]}
    return markup,schema

def shell(title,desc,path,body,schema,article=False):
    canonical=DOMAIN+path
    image=DOMAIN+("/assets/social/fandoqi.jpg" if article else "/assets/social/home.jpg")
    typ="article" if article else "website"
    ld=json.dumps({"@context":"https://schema.org","@graph":schema},ensure_ascii=False,separators=(",",":")).replace("</","<\\/")
    header=HEADER if article else HEADER.replace('<a href="/blog/">مجله</a>','<a href="/blog/" aria-current="page">مجله</a>')
    return f'''<!doctype html>
<html lang="fa" dir="rtl"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#08111f">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{canonical}">
<meta property="og:type" content="{typ}">
<meta property="og:site_name" content="پارسا اپس">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:locale" content="fa_IR">
<meta property="og:url" content="{canonical}">
<meta property="og:image" content="{image}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{e(title)}">
<meta name="twitter:description" content="{e(desc)}">
<meta name="twitter:image" content="{image}">
<link rel="icon" href="/assets/brand/parsa-royal.webp" type="image/webp">
<link rel="preload" href="/assets/fonts/Vazirmatn-Variable.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/catalogue.css?v=5">
<link rel="stylesheet" href="/assets/css/magazine.css?v=1">
<script type="application/ld+json">{ld}</script>
</head><body>{header}
<main id="main" class="shell magazine-page">
{body}
</main>
{FOOTER}
<script src="/assets/js/catalogue.js?v=4" defer></script>
</body></html>
'''

def card(a,featured=False):
    cls="mag-card featured" if featured else "mag-card"
    loading="eager" if featured else "lazy"
    return f'''<article class="{cls}"><a href="{url(a)}">
<div class="mag-cover"><img src="{e(a["image"])}" alt="{e(a["imageAlt"])}" width="340" height="604" decoding="async" loading="{loading}"></div>
<div class="mag-card-copy"><span class="mag-topic">{e(a["category"])}</span><h3>{e(a["title"])}</h3><p>{e(a["description"])}</p><span class="mag-read">خواندن مطلب <span aria-hidden="true">‹</span></span></div>
</a></article>'''

def save(path,content):
    target=ROOT/path.strip("/")/"index.html"
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_text(content,encoding="utf-8")

crumb,schema=crumbs()
listing=f'''{crumb}
<section class="mag-masthead"><h1>مجله کودک و خانواده <em>پارسا اپس</em></h1><p>با چند وسیله ساده و بدون آماده‌سازی پیچیده، لحظه‌های بازی و یادگیری را با کودکتان تجربه کنید. اینجا ایده‌های قابل اجرا در خانه برای والدین را گردآوری می‌کنیم.</p></section>
<section class="mag-stories" aria-labelledby="stories"><h2 id="stories">مطالب مجله</h2><div class="mag-grid">{''.join(card(a,i==0) for i,a in enumerate(ARTICLES))}</div></section>'''
collection={"@type":"CollectionPage","name":TITLE,"description":DESC,"url":DOMAIN+"/blog/","inLanguage":"fa","publisher":ORG,"mainEntity":{"@type":"ItemList","itemListElement":[{"@type":"ListItem","position":i+1,"url":DOMAIN+url(a),"name":a["title"]} for i,a in enumerate(ARTICLES)]}}
save("/blog/",shell(TITLE,DESC,"/blog/",listing,[collection,schema]))
for a in ARTICLES:
    crumb,schema=crumbs(a)
    toc="".join(f'<li><a href="#activity-{i+1}">{e(s["title"])}</a></li>' for i,s in enumerate(a["sections"]))
    sections=[]
    for i,s in enumerate(a["sections"]):
        paragraphs="".join(f"<p>{e(p)}</p>" for p in s["body"])
        sections.append(f'<section id="activity-{i+1}"><h2>{e(s["title"])}</h2>{paragraphs}</section>')
    related=[x for x in ARTICLES if x["slug"]!=a["slug"]][:2]
    body=f'''{crumb}
<div class="mag-article-top"><div><span class="mag-topic">{e(a["category"])}</span><h1>{e(a["title"])}</h1><p class="mag-lead">{e(a["lead"])}</p><div class="mag-meta"><span>تحریریه پارسا اپس</span><time datetime="{a["date"]}">{e(a["displayDate"])}</time></div></div>
<figure class="mag-article-cover"><img src="{e(a["image"])}" alt="{e(a["imageAlt"])}" width="340" height="604" fetchpriority="high" decoding="async"><figcaption>{e(a["imageCaption"])}</figcaption></figure></div>
<div class="mag-read-grid"><nav class="mag-toc" aria-label="فهرست مطلب"><h2>در این مطلب</h2><ol>{toc}</ol></nav>
<article class="mag-article">{''.join(sections)}
<aside class="mag-article-cta"><img src="/assets/apps/jazire/icon-official.webp" alt="" width="100" height="100" loading="lazy" decoding="async"><div><h2>جزیره فندقی</h2><p>{e(a["cta"])}</p><a class="button primary" href="/apps/fandoqi/">معرفی و دانلود جزیره فندقی</a></div></aside>
</article></div><section class="mag-related" aria-labelledby="related"><h2 id="related">مطالب دیگر مجله</h2><div class="mag-grid">{''.join(card(x) for x in related)}</div></section>'''
    ld={"@type":"Article","headline":a["title"],"description":a["description"],"image":DOMAIN+a["image"],"datePublished":a["date"],"dateModified":a["date"],"inLanguage":"fa","author":ORG,"publisher":ORG,"mainEntityOfPage":{"@type":"WebPage","@id":DOMAIN+url(a)}}
    save(url(a),shell(a["title"]+" | پارسا اپس",a["description"],url(a),body,[ld,schema],article=True))

# Update only magazine entries, preserving all existing non-magazine entries.
sitemap=ROOT/"sitemap.xml"
old=sitemap.read_text(encoding="utf-8")
old=re.sub(r'\s*<url>\s*<loc>https://parsa-apps\.ir/blog(?:/[^<]*)?</loc>[\s\S]*?</url>','',old)
entries=[("/blog/",max(a["date"] for a in ARTICLES))]+[(url(a),a["date"]) for a in ARTICLES]
old=old.replace("</urlset>","".join(f'  <url><loc>{DOMAIN}{path}</loc><lastmod>{d}</lastmod></url>\n' for path,d in entries)+"</urlset>")
ET.fromstring(old)
sitemap.write_text(old,encoding="utf-8")
print(f"Generated {len(ARTICLES)} articles plus magazine index.")
