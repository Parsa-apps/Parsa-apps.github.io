#!/usr/bin/env python3
"""Offline validation for magazine content, navigation, images and sitemap."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse
import json, re, xml.etree.ElementTree as ET

ROOT=Path(__file__).resolve().parents[1]
DOMAIN="https://parsa-apps.ir"
DATA=json.loads((ROOT/"tools/magazine_content.json").read_text(encoding="utf-8"))
TOPICS=json.loads((ROOT/"tools/magazine_topics.json").read_text(encoding="utf-8"))
assert len({t["slug"] for t in TOPICS})==len(TOPICS)
assert len({a["slug"] for a in DATA})==len(DATA)
SHEETS={"/blog/"+a["slug"]+"/worksheet/" for a in DATA if a.get("worksheet")}
EXPECTED={"/blog/"}|{"/blog/"+a["slug"]+"/" for a in DATA}|SHEETS
SITEMAP=ET.parse(ROOT/"sitemap.xml")
ns={"s":"http://www.sitemaps.org/schemas/sitemap/0.9"}
locs=[n.text for n in SITEMAP.findall("s:url/s:loc",ns)]
assert len(locs)==len(set(locs))
assert {DOMAIN+p for p in EXPECTED}<={x for x in locs}
assert {x for x in locs if x.startswith(DOMAIN+"/blog/")}=={DOMAIN+p for p in EXPECTED}

class Doc(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.tags=[]; self.ld=[]; self.json=False
    def handle_starttag(self,tag,attrs):
        attrs=dict(attrs); self.tags.append((tag,attrs))
        if tag=="script" and attrs.get("type")=="application/ld+json": self.json=True
    def handle_endtag(self,tag):
        if tag=="script": self.json=False
    def handle_data(self,data):
        if self.json: self.ld.append(data)

for path in sorted(EXPECTED):
    target=ROOT/path.strip("/")/"index.html"
    p=Doc();p.feed(target.read_text(encoding="utf-8"));p.close()
    assert sum(tag=="h1" for tag,_ in p.tags)==1,path
    assert [a.get("href") for t,a in p.tags if t=="link" and a.get("rel")=="canonical"]==[DOMAIN+path],path
    assert any(t=="html" and a.get("lang")=="fa" and a.get("dir")=="rtl" for t,a in p.tags),path
    assert len(json.loads("".join(p.ld))["@graph"])==2,path
    ids=[a["id"] for t,a in p.tags if "id" in a];assert len(ids)==len(set(ids)),path
    for tag,attr in p.tags:
        href=attr.get("href","")
        if tag=="a" and href.startswith("#"): assert href[1:] in ids,(path,href)
        if tag=="a" and href.startswith("/blog/"): assert href in EXPECTED,(path,href)
        if tag=="img" and attr.get("src","").startswith("/assets/blog/"):
            assert "alt" in attr
            assert (ROOT/attr["src"].lstrip("/")).is_file()
            assert all((ROOT/x.strip().split()[0].lstrip("/")).is_file() for x in attr["srcset"].split(","))
    assert any(t=="a" and a.get("href")=="/apps/fandoqi/" for t,a in p.tags)
    assert not any(t=="a" and ("/apps/nichmarket/" in a.get("href","") or "instagram.com/parsa_apps" in a.get("href","")) for t,a in p.tags),path
    if path in SHEETS:
        assert any(t=="button" and a.get("id")=="mag-print" for t,a in p.tags)
        assert any(t=="details" and a.get("class")=="mag-sheet-answers" for t,a in p.tags)
        assert len([1 for t,a in p.tags if "mag-work-line"==a.get("class")])>=4
    elif path!="/blog/":
        assert any(t=="time" and a.get("datetime") for t,a in p.tags)
        assert any(t=="button" and a.get("id")=="mag-share" for t,a in p.tags)
    print("PASS",path)
for a in DATA:
    if a.get("worksheet"):
        base="/blog/"+a["slug"]+"/"
        assert base+"worksheet/" in (ROOT/base.strip("/")/"index.html").read_text()
print("PASS sitemap,",len(EXPECTED),"magazine URLs,",len(locs),"total; unique.")
