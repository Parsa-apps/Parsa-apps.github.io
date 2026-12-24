(() => {
'use strict';
const q=(s,root=document)=>root.querySelector(s), qa=(s,root=document)=>[...root.querySelectorAll(s)];
const menu=q('.menu-toggle'), nav=q('#navigation');
function closeMenu(){nav?.classList.remove('open'); menu?.setAttribute('aria-expanded','false');}
menu?.addEventListener('click',()=>{let open=!nav.classList.contains('open');nav.classList.toggle('open',open);menu.setAttribute('aria-expanded',String(open));});
nav?.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
const search=q('#app-search'), cards=qa('.catalogue .app-card'), filters=qa('.filter'),empty=q('.empty'),output=q('#filter-state');
let filter='all';
const norm=t=>(t||'').toLowerCase().replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[\u200c\u200d\s_-]/g,'');
function apply(){const term=norm(search?.value);let count=0;cards.forEach(card=>{let show=(filter==='all'||card.dataset.category===filter)&&norm(card.dataset.search).includes(term);card.hidden=!show;count+=Number(show);});if(empty)empty.hidden=count!==0;if(output)output.textContent=`${count.toLocaleString('fa-IR')} اپلیکیشن نمایش داده شد`;}
filters.forEach(btn=>btn.addEventListener('click',()=>{filter=btn.dataset.filter;filters.forEach(b=>{b.classList.toggle('active',b===btn);b.setAttribute('aria-pressed',String(b===btn))});apply()}));search?.addEventListener('input',apply);q('#reset-filter')?.addEventListener('click',()=>{search.value='';q('[data-filter=all]').click();search.focus()});
const gallery=qa('[data-gallery]'),dialog=q('#gallery-dialog');let current=0,last=null;
function view(i){current=(i+gallery.length)%gallery.length;const link=gallery[current],img=link.querySelector('img');q('figure img',dialog).src=link.href;q('figure img',dialog).alt=img.alt;q('#gallery-caption',dialog).textContent=img.alt;}
if(dialog&&gallery.length&&typeof dialog.showModal==='function'){gallery.forEach((a,i)=>a.addEventListener('click',e=>{e.preventDefault();last=a;view(i);dialog.showModal();q('.close-dialog',dialog).focus();}));q('.close-dialog',dialog).onclick=()=>dialog.close();q('.gallery-prev',dialog).onclick=()=>view(current-1);q('.gallery-next',dialog).onclick=()=>view(current+1);dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});dialog.addEventListener('close',()=>last?.focus());dialog.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();view(current-1)}else if(e.key==='ArrowLeft'){e.preventDefault();view(current+1)}})}
// Never show a false download link: enable only actual same-origin APK responses.
qa('.direct-option[data-file]').forEach(async row=>{const state=q('.download-state',row),link=q('.direct-link',row);try{const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),8000);let r;try{r=await fetch(row.dataset.file,{method:'HEAD',cache:'no-store',signal:controller.signal})}finally{clearTimeout(timeout)}const type=(r.headers.get('content-type')||'').toLowerCase(),length=Number(r.headers.get('content-length'));if(!r.ok||!(/application\/(vnd\.android\.package-archive|octet-stream|zip)/.test(type))||length<100000||new URL(r.url).origin!==location.origin)throw Error('not available');state.hidden=true;link.hidden=false;}catch{state.textContent='در حال آماده‌سازی';}});
if('serviceWorker'in navigator&&location.protocol==='https:')window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(()=>{}));
})();
