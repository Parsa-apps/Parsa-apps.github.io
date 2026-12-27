/* First-party, optional marketing-page analytics. No account or in-app tracking. */
(() => {
  "use strict";
  if (location.hostname !== "parsa-apps.ir") return;
  const pages = {"/":"home","/apps/fandoqi/":"fandoqi","/apps/nichmarket/":"nichmarket","/apps/kartoniya/":"kartoniya"};
  const path = location.pathname.endsWith("/index.html") ? location.pathname.slice(0,-10) : location.pathname;
  const project = pages[path];
  const storageKey = "parsa-analytics-opt-in";
  const blocked = () => navigator.globalPrivacyControl === true || navigator.doNotTrack === "1" || window.doNotTrack === "1";
  const enabled = () => { try { return !blocked() && localStorage.getItem(storageKey) === "yes"; } catch { return false; } };
  const sources = new Set(["instagram","youtube","telegram","rubika","aparat","bale","eitaa","google","bazaar","myket"]);
  const source = new URLSearchParams(location.search).get("utm_source")?.toLowerCase();
  const url = path + (sources.has(source) ? "?utm_source="+source : "");
  let referrer = "";
  try {
    const r = new URL(document.referrer);
    if (r.origin === location.origin) {
      if (pages[r.pathname]) referrer = r.origin + r.pathname;
    } else if (/(^|\.)(instagram\.com|youtube\.com|youtu\.be|t\.me|google\.com|aparat\.com|cafebazaar\.ir|myket\.ir)$/.test(r.hostname)) {
      referrer = r.origin;
    }
  } catch {}
  let viewed = false;
  function send(name) {
    if (!project || !enabled()) return;
    const payload = {website:"a36165f0-57a0-4536-9a7b-bfb7b96cae91",hostname:"parsa-apps.ir",url,title:project,referrer};
    if (name) payload.name = name;
    fetch("/parsa-analytics/collect",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"event",payload}),credentials:"omit",keepalive:true,referrerPolicy:"no-referrer"}).catch(()=>{});
  }
  function pageview() { if (project && !viewed && enabled()) { viewed=true; send(); } }
  const control = document.createElement("button");
  control.type="button"; control.className="button small outline";
  control.style.marginTop="8px";
  function label() {
    control.textContent=blocked() ? "آمار ناشناس: غیرفعال (تنظیم مرورگر)" : enabled() ? "آمار ناشناس: غیرفعال‌سازی" : "آمار ناشناس: فعال‌سازی اختیاری";
    control.setAttribute("aria-pressed",String(enabled()));control.disabled=blocked();
  }
  control.addEventListener("click",()=>{
    if (blocked()) return;
    try { localStorage.setItem(storageKey,enabled()?"no":"yes"); } catch { return; }
    label();pageview();
  });
  const footer = document.querySelector(".footer .copyright");
  if (footer) { footer.append(control); label(); }
  pageview();
  function clicked(e) {
    if (!e.isTrusted || !enabled() || !project || (e.type==="auxclick" && e.button!==1)) return;
    const a=e.target.closest?.("a[href]");if (!a || a.hidden) return;
    let u;try {u=new URL(a.href);}catch{return;}
    let name="";
    if (u.origin===location.origin && /^\/downloads\/(Jazire-Fandoqi|NichMarket)-[0-9.]+-(BAZAAR|MYKET)\.apk$/i.test(u.pathname)) {
      name=(/^\/downloads\/Jazire/i.test(u.pathname)?"fandoqi":"nichmarket")+"-direct-"+(u.pathname.toLowerCase().includes("myket")?"myket":"bazaar");
    } else if (["cafebazaar.ir","myket.ir"].includes(u.hostname)) {
      const match = {"/app/com.parsaapps.amoozesh_fandoghi":"fandoqi","/app/com.parsaapps.nichmarket.bazaar":"nichmarket","/app/com.parsaapps.nichmarket":"nichmarket","/app/ir.parsaapps.kartoniya":"kartoniya"}[u.pathname];
      if (match) name=match+"-store-"+(u.hostname==="myket.ir"?"myket":"bazaar");
    }
    if(name)send(name);
  }
  document.addEventListener("click",clicked,true);
  document.addEventListener("auxclick",clicked,true);
})();
