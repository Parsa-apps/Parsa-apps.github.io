#!/usr/bin/env python3
"""Build the static Persian family magazine; no remote dependencies."""
from pathlib import Path
from html import escape as e
from datetime import date
import json, re, math, xml.etree.ElementTree as ET

ROOT=Path(__file__).resolve().parents[1]
DOMAIN="https://parsa-apps.ir"
ARTICLES=json.loads((ROOT/"tools/magazine_content.json").read_text(encoding="utf-8"))
ARTICLES.sort(key=lambda a:a["date"],reverse=True)
HOME=(ROOT/"index.html").read_text(encoding="utf-8")
HEADER=re.search(r"<body>(.*?)</header>",HOME,re.S).group(1)+"</header>"
FOOTER=re.search(r"<footer\b.*?</footer>",HOME,re.S).group(0)
ORG={"@type":"Organization","name":"پارسا اپس","url":DOMAIN+"/","logo":DOMAIN+"/assets/brand/parsa-royal.webp"}
TITLE="مدرسه کوچک پارسا | کاربرگ رایگان کلاس اول و آموزش کودک"
DESC="کاربرگ رایگان کلاس اول، تمرین خواندن و نوشتن فارسی، آموزش الفبا، شمارش و بازی‌های خانوادگی؛ با پاسخ‌نامه والدین و امکان چاپ یا ذخیره PDF."
CATEGORIES=("الفبا و زبان","بازی و یادگیری","قصه و گفت‌وگو")
DIGITS=str.maketrans("0123456789","۰۱۲۳۴۵۶۷۸۹")
assert ARTICLES and len({a["slug"] for a in ARTICLES})==len(ARTICLES)
for a in ARTICLES:
    assert re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*",a["slug"])
    assert a["category"] in CATEGORIES
    date.fromisoformat(a["date"])
    assert len(a["sections"])>=3
    if "worksheet" in a:
        w=a["worksheet"]
        assert set(w)=={"title","instruction","items","answers"}
        assert 4<=len(w["items"])<=8
        assert all(isinstance(item["prompt"],str) and item["prompt"].strip() and item["lines"] in (1,2) for item in w["items"])
    for img in (a["image"],a["imageSmall"]):
        assert img.startswith("/assets/blog/covers/") and (ROOT/img.lstrip("/")).is_file()

def fa(n):
    return str(n).translate(DIGITS)

def url(a):
    return "/blog/"+a["slug"]+"/"

def minutes(a):
    body=" ".join([a["lead"]]+[p for s in a["sections"] for p in s["body"]])
    return max(2,math.ceil(len(body.split())/165))

def crumb(a=None):
    trail=[("خانه","/"),("مجله کودک و خانواده","/blog/")]
    if a: trail.append((a["title"],url(a)))
    items=[f'<a href="{path}">{e(name)}</a>' if i<len(trail)-1 else f'<span aria-current="page">{e(name)}</span>' for i,(name,path) in enumerate(trail)]
    markup='<nav class="mag-crumb" aria-label="مسیر صفحه">'+'<span aria-hidden="true">‹</span>'.join(items)+'</nav>'
    ld={"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":i+1,"name":name,"item":DOMAIN+path} for i,(name,path) in enumerate(trail)]}
    return markup,ld

def img(a, featured=False, hero=False):
    sizes="(max-width: 800px) 94vw, 650px" if featured or hero else "(max-width: 640px) 94vw, (max-width: 980px) 45vw, 380px"
    priority='fetchpriority="high"' if featured or hero else 'loading="lazy"'
    return f'<img src="{e(a["image"])}" srcset="{e(a["imageSmall"])} 480w, {e(a["image"])} 960w" sizes="{sizes}" alt="{e(a["imageAlt"])}" width="{int(a["imageWidth"])}" height="{int(a["imageHeight"])}" decoding="async" {priority}>'

def shell(title,desc,path,body,schema,a=None):
    canonical=DOMAIN+path
    image=DOMAIN+(a["image"] if a else "/assets/blog/covers/alphabet.webp")
    typ="article" if a else "website"
    dim=(a["imageWidth"],a["imageHeight"]) if a else (960,357)
    ld=json.dumps({"@context":"https://schema.org","@graph":schema},ensure_ascii=False,separators=(",",":")).replace("</","<\\/")
    header=HEADER if a else HEADER.replace('<a href="/blog/">مجله</a>','<a href="/blog/" aria-current="page">مجله</a>')
    article_meta=f'<meta property="article:published_time" content="{a["date"]}">' if a else ""
    return f'''<!doctype html>
<html lang="fa" dir="rtl"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#08111f">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{canonical}">
<meta property="og:type" content="{typ}"><meta property="og:site_name" content="پارسا اپس">
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}">
<meta property="og:locale" content="fa_IR"><meta property="og:url" content="{canonical}">
<meta property="og:image" content="{image}"><meta property="og:image:type" content="image/webp">
<meta property="og:image:width" content="{dim[0]}"><meta property="og:image:height" content="{dim[1]}">{article_meta}
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{e(title)}">
<meta name="twitter:description" content="{e(desc)}"><meta name="twitter:image" content="{image}">
<link rel="icon" href="/assets/brand/parsa-royal.webp" type="image/webp">
<link rel="preload" href="/assets/fonts/Vazirmatn-Variable.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/catalogue.css?v=5">
<link rel="stylesheet" href="/assets/css/magazine.css?v=4">
<script type="application/ld+json">{ld}</script>
</head><body>{header}<main class="shell magazine-page" id="main">
{body}
</main>{FOOTER}<script src="/assets/js/catalogue.js?v=4" defer></script><script src="/assets/js/magazine.js?v=1" defer></script></body></html>
'''

def sheet_url(a):
    return url(a)+"worksheet/"

def worksheet_link(a):
    if not a.get("worksheet"): return ""
    return f'<aside class="mag-worksheet-promo"><div><h2>برگه تمرین رایگان</h2><p>{e(a["worksheet"]["title"])}؛ آماده چاپ و ذخیره PDF، بدون ثبت‌نام.</p></div><a class="button primary" href="{sheet_url(a)}">مشاهده برگه تمرین</a></aside>'

def worksheet_page(a):
    w=a["worksheet"]
    trail,schema=crumb(a)
    trail=trail.replace(f'<span aria-current="page">{e(a["title"])}</span>', f'<a href="{url(a)}">{e(a["title"])}</a><span aria-hidden="true">‹</span><span aria-current="page">{e(w["title"])}</span>')
    schema["itemListElement"].append({"@type":"ListItem","position":len(schema["itemListElement"])+1,"name":w["title"],"item":DOMAIN+sheet_url(a)})
    questions=[]
    for i,item in enumerate(w["items"],1):
        lines="<span aria-hidden='true' class='mag-work-line'></span>"*item["lines"]
        questions.append(f'<li><span class="mag-work-number">{fa(i)}</span><div><p>{e(item["prompt"])}</p>{lines}</div></li>')
    body=f'''{trail}
<div class="mag-sheet-nav"><a class="mag-back" href="{url(a)}">بازگشت به مقاله</a><div class="mag-actions" id="mag-actions" hidden><button type="button" id="mag-share">اشتراک‌گذاری</button><button type="button" id="mag-print">چاپ / ذخیره PDF</button><span class="mag-share-status" id="mag-share-status" role="status"></span></div></div>
<article class="mag-worksheet"><header><span>پارسا اپس | مجله کودک و خانواده</span><h1>{e(w["title"])}</h1><p>{e(w["instruction"])}</p><p class="mag-work-name">نام (اختیاری): ........................... تاریخ: .......................</p></header>
<ol>{''.join(questions)}</ol><footer>برگه رایگان فعالیت خانوادگی • parsa-apps.ir/blog/</footer></article>
<details class="mag-sheet-answers"><summary>راهنمای پاسخ والدین</summary><p>{e(w["answers"])}</p></details>
<aside class="mag-promo mag-sheet-nav"><div><h2>بازی و یادگیری در جزیره فندقی</h2><p>۱۲ قصه کودکانه رایگان و آفلاین، بازی‌های فارسی و تمرین‌های یادگیری؛ کاربرگ‌های سایت بدون نصب هم قابل استفاده‌اند.</p></div><a class="button primary" href="/apps/fandoqi/">دانلود جزیره فندقی</a></aside>'''
    web={"@type":"WebPage","name":w["title"],"description":w["instruction"],"inLanguage":"fa","url":DOMAIN+sheet_url(a),"isPartOf":{"@id":DOMAIN+url(a)}}
    sheet_title=w["title"]+" | کاربرگ رایگان قابل چاپ – پارسا اپس"
    sheet_desc=w["instruction"]+" برگه تمرین رایگان با پاسخ والدین؛ آماده چاپ و ذخیره PDF."
    web["description"]=sheet_desc
    save(sheet_url(a),shell(sheet_title,sheet_desc,sheet_url(a),body,[web,schema]))

def card(a,featured=False):
    cls="mag-card featured" if featured else "mag-card"
    search=" ".join([a["title"],a["description"],a["category"]]+[s["title"] for s in a["sections"]]+(["برگه تمرین رایگان چاپ PDF",a["worksheet"]["title"]] if a.get("worksheet") else []))
    return f'''<article class="{cls}" data-topic="{e(a["category"])}" data-search="{e(search)}"><a href="{url(a)}">
<div class="mag-cover">{img(a,featured)}</div><div class="mag-card-copy">
<div class="mag-card-kicker"><span class="mag-topic">{e(a["category"])}</span><span>{fa(minutes(a))} دقیقه مطالعه</span></div>
<h3>{e(a["title"])}</h3><p>{e(a["description"])}</p>{'<span class="mag-work-badge">برگه تمرین رایگان</span>' if a.get("worksheet") else ""}
<div class="mag-card-end"><time datetime="{a["date"]}">{e(a["displayDate"])}</time><span class="mag-read">خواندن مقاله <span aria-hidden="true">←</span></span></div>
</div></a></article>'''

def save(path,content):
    target=ROOT/path.strip("/")/"index.html"
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_text(content,encoding="utf-8")

trail,ld=crumb()
chips=''.join(f'<button type="button" class="mag-filter" data-filter="{e(c)}" aria-pressed="false">{e(c)}</button>' for c in CATEGORIES)
worksheet_cards=''.join(f'<a class="mag-hub" href="{sheet_url(a)}"><span class="mag-hub-icon" aria-hidden="true">▤</span><span class="mag-hub-title">{e(a["worksheet"]["title"])}</span><span class="mag-hub-desc">تمرین کودک و پاسخ‌نامه والدین</span><span class="mag-hub-link">برگه تمرین ←</span></a>' for a in ARTICLES if a.get("worksheet"))
listing=f'''{trail}
<section class="mag-masthead">
<div class="mag-intro"><h1>مجله کودک و خانواده <em>پارسا اپس</em></h1><p>فعالیت‌های ساده، قصه‌های شیرین، آموزش کلاس اول و برگه‌های تمرین رایگان؛ ایده‌های کاربردی برای لحظه‌های مشترک شما و کودکتان.</p></div>
<a class="mag-intro-link" href="#hubs-title">ورود به مدرسه کوچک پارسا <span aria-hidden="true">↓</span></a>
</section>
<section class="mag-hubs" aria-labelledby="hubs-title">
<div class="mag-hubs-head"><span class="mag-eyebrow">مدرسه کوچک پارسا</span><h2 id="hubs-title">یادگیری، تمرین و بازی در یک‌جا</h2><p>کتابخانه‌ای برای همراهی والدین با یادگیری کودک؛ از تمرین‌های پایه کلاس اول تا فعالیت‌های ساده خانوادگی.</p></div>
<div class="mag-hub-grid">
<a class="mag-hub" href="/blog/first-grade-home-practice/"><span class="mag-hub-icon" aria-hidden="true">ا‌ب</span><span class="mag-hub-title">فارسی و کلاس اول</span><span class="mag-hub-desc">آشنایی با نشانه‌ها، صداها، واژه‌ها و تمرین خواندن.</span><span class="mag-hub-link">شروع تمرین کلاس اول ←</span></a>
<a class="mag-hub" href="#worksheets"><span class="mag-hub-icon" aria-hidden="true">▤</span><span class="mag-hub-title">کاربرگ‌های قابل چاپ</span><span class="mag-hub-desc">تمرین‌های A4، راهنمای والدین و پاسخ‌نامه؛ رایگان و بدون ثبت‌نام.</span><span class="mag-hub-link">مشاهده کاربرگ‌ها ←</span></a>
<a class="mag-hub" href="/blog/colors-shapes-games/"><span class="mag-hub-icon" aria-hidden="true">△○</span><span class="mag-hub-title">بازی و یادگیری</span><span class="mag-hub-desc">رنگ‌ها، شکل‌ها، شمارش و فعالیت‌های امن در خانه.</span><span class="mag-hub-link">دیدن بازی‌ها ←</span></a>
<a class="mag-hub" href="/blog/storytime-conversation-games/"><span class="mag-hub-icon" aria-hidden="true">✦</span><span class="mag-hub-title">قصه و بازی خانوادگی</span><span class="mag-hub-desc">قصه‌خوانی، گفت‌وگو و سرگرمی‌های مشترک والد و کودک.</span><span class="mag-hub-link">کشف ایده‌ها ←</span></a>
</div></section>
<section class="mag-hubs" aria-labelledby="worksheets"><div class="mag-hubs-head"><h2 id="worksheets">کاربرگ‌های رایگان و آماده چاپ</h2><p>تمرین را باز کنید و چاپ یا به صورت PDF ذخیره کنید.</p></div><div class="mag-hub-grid">{worksheet_cards}</div></section>
<section class="mag-stories" aria-labelledby="stories">
<div class="mag-section-head"><h2 id="stories">مطالب مجله</h2><span class="mag-total" id="mag-total">{fa(len(ARTICLES))} مطلب</span></div>
<div class="mag-controls" id="mag-controls" hidden><div class="mag-search"><label class="mag-sr" for="mag-search">جستجو در مطالب</label><input id="mag-search" type="search" placeholder="جستجو در مجله…" autocomplete="off"><button type="button" id="mag-clear" aria-label="پاک کردن جستجو" hidden>×</button></div>
<div class="mag-filters" role="group" aria-label="موضوع مقاله"><button type="button" class="mag-filter" data-filter="all" aria-pressed="true">همه مطالب</button>{chips}</div></div>
<p class="mag-empty" id="mag-empty" hidden>مطلبی پیدا نشد. موضوع دیگری انتخاب کنید یا عبارت کوتاه‌تری بنویسید.</p>
<div class="mag-grid" id="mag-grid">{''.join(card(a,i==0) for i,a in enumerate(ARTICLES))}</div>
<p class="mag-sr" aria-live="polite" id="mag-status"></p>
</section>
<aside class="mag-promo"><img src="/assets/apps/jazire/icon-official.webp" alt="" width="96" height="96" loading="lazy" decoding="async"><div><h2>یادگیری و بازی در جزیره فندقی</h2><p>۱۲ قصه رایگان و آفلاین و بازی‌های آموزشی فارسی را در جزیره فندقی برای اندروید کشف کنید.</p></div><a class="button primary" href="/apps/fandoqi/">دانلود جزیره فندقی</a></aside>'''
collection={"@type":"CollectionPage","name":TITLE,"description":DESC,"url":DOMAIN+"/blog/","inLanguage":"fa","publisher":ORG,"mainEntity":{"@type":"ItemList","itemListElement":[{"@type":"ListItem","position":i+1,"url":DOMAIN+url(a),"name":a["title"]} for i,a in enumerate(ARTICLES)]}}
save("/blog/",shell(TITLE,DESC,"/blog/",listing,[collection,ld]))

for a in ARTICLES:
    trail,schema=crumb(a)
    toc="".join(f'<li><a href="#activity-{i+1}">{e(s["title"])}</a></li>' for i,s in enumerate(a["sections"]))
    sections=[]
    for i,s in enumerate(a["sections"]):
        paragraphs="".join(f"<p>{e(p)}</p>" for p in s["body"])
        sections.append(f'<section id="activity-{i+1}"><h2>{e(s["title"])}</h2>{paragraphs}</section>')
    related=sorted([x for x in ARTICLES if x["slug"]!=a["slug"]],key=lambda x:x["category"]!=a["category"])[:3]
    credit=e(a.get("imageCaption","تصویرسازی مجله پارسا اپس"))
    body=f'''{trail}
<header class="mag-article-top"><div class="mag-article-intro"><span class="mag-topic">{e(a["category"])}</span><h1>{e(a["title"])}</h1><p class="mag-lead">{e(a["lead"])}</p><div class="mag-meta"><span>تحریریه پارسا اپس</span><time datetime="{a["date"]}">{e(a["displayDate"])}</time><span>{fa(minutes(a))} دقیقه مطالعه</span></div><div class="mag-actions" id="mag-actions" hidden><button type="button" id="mag-share">اشتراک‌گذاری</button><button type="button" id="mag-print">چاپ / PDF</button><span class="mag-share-status" id="mag-share-status" role="status"></span></div></div>
<figure class="mag-article-cover">{img(a,hero=True)}<figcaption>{credit}</figcaption></figure></header>
<div class="mag-read-grid"><nav class="mag-toc" aria-label="فهرست مطلب"><h2>در این مطلب</h2><ol>{toc}</ol></nav><article class="mag-article">
{''.join(sections)}
{worksheet_link(a)}
<aside class="mag-article-cta"><img src="/assets/apps/jazire/icon-official.webp" alt="" width="96" height="96" loading="lazy" decoding="async"><div><h2>بازی و یادگیری با جزیره فندقی</h2><p>{e(a["cta"])}</p><a class="button primary" href="/apps/fandoqi/">معرفی و دانلود جزیره فندقی</a></div></aside>
</article></div><section class="mag-related" aria-labelledby="related"><h2 id="related">بیشتر بخوانید</h2><div class="mag-grid">{''.join(card(x) for x in related)}</div><a class="mag-back" href="/blog/">بازگشت به همه مطالب <span aria-hidden="true">←</span></a></section>'''
    article={"@type":"Article","headline":a["title"],"description":a["description"],"image":DOMAIN+a["image"],"datePublished":a["date"],"dateModified":a.get("modified",a["date"]),"inLanguage":"fa","author":ORG,"publisher":ORG,"mainEntityOfPage":{"@type":"WebPage","@id":DOMAIN+url(a)}}
    save(url(a),shell(a["title"]+" | پارسا اپس",a["description"],url(a),body,[article,schema],a))
    if a.get("worksheet"): worksheet_page(a)

# Keep existing product pages and lastmod values; replace only magazine entries.
sitemap=ROOT/"sitemap.xml"
old=sitemap.read_text(encoding="utf-8")
old=re.sub(r'\s*<url>\s*<loc>https://parsa-apps\.ir/blog(?:/[^<]*)?</loc>[\s\S]*?</url>','',old)
entries=[("/blog/",max(a.get("modified",a["date"]) for a in ARTICLES))]+[(url(a),a.get("modified",a["date"])) for a in ARTICLES]+[(sheet_url(a),a.get("modified",a["date"])) for a in ARTICLES if a.get("worksheet")]
old=old.replace("</urlset>","".join(f'  <url><loc>{DOMAIN}{path}</loc><lastmod>{d}</lastmod></url>\n' for path,d in entries)+"</urlset>")
ET.fromstring(old)
sitemap.write_text(old,encoding="utf-8")
print(f"Magazine: {len(ARTICLES)} articles.")
