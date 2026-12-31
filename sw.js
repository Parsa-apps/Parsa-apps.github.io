/* Parsa catalogue: safe, network-first shell. Never intercept accounts, API, APKs or media. */
const CACHE='parsa-apps-catalogue-v7';
const CORE=['/','/assets/css/catalogue.css?v=4','/assets/css/catalogue.css?v=5','/assets/css/fandoqi-home.css?v=1','/assets/js/catalogue.js?v=4','/assets/brand/parsa-royal.webp','/assets/fonts/Vazirmatn-Variable.woff2'];
const PAGES=['/privacy/','/privacy/index.html','/','/index.html','/apps/fandoqi/','/apps/kartoniya/','/apps/fandoqi/index.html','/apps/kartoniya/index.html'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE&&(k.startsWith('parsa-apps-')||k.startsWith('parsa-obsidian-'))).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||!((r.mode==='navigate'&&PAGES.includes(u.pathname))||CORE.includes(u.pathname+u.search)))return;e.respondWith(fetch(r).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(r,copy))}return res}).catch(async()=>await caches.match(r)||Response.error()))});
