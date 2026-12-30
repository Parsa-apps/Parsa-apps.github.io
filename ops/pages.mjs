import http from 'node:http'
import {readFileSync} from 'node:fs'
const font=readFileSync(new URL('../assets/fonts/Vazirmatn-Variable.woff2',import.meta.url))
const sites=['','blog/','apps/fandoqi/','apps/kartoniya/','apps/nichmarket/']
const repos=['Parsa-apps.github.io','Jazire-Fandoqi','Kartoniya','NichMarket']
let snapshot=null,checking
async function probe(url,git){
 try{
 const r=await fetch(url,{headers:{'User-Agent':'ParsaOps'},signal:AbortSignal.timeout(8000)})
 if(git&&r.ok){const j=await r.json();return {url:j.html_url,time:j.commit.committer.date,sha:j.sha.slice(0,7)}}
 await r.body?.cancel()
 return {url,status:r.status,ok:r.ok}
 }catch{return {url}}
}
async function latest(name){
 const base='https://github.com/Parsa-apps/'+name
 const data=await probe('https://api.github.com/repos/Parsa-apps/'+name+'/commits/main',true)
 if(data.sha)return data
 try{
 const r=await fetch(base+'/commits/main.atom',{signal:AbortSignal.timeout(6000)})
 const entry=(await r.text()).split('<entry>')[1]
 const sha=entry.match(/Commit\/([0-9a-f]{40})/)[1],time=entry.match(/<updated>([^<]+)/)[1]
 if(r.ok&&Number.isFinite(Date.parse(time)))return {sha,time,url:base+'/commit/'+sha}
 }catch{}
 return {url:base+'/commits/main/'}
}
async function scan(){
 const all=await Promise.all([...sites.map(p=>probe('https://parsa-apps.ir/'+p)),...repos.map(latest)])
 snapshot={at:Date.now(),pages:all.slice(0,5),git:all.slice(5)}
}
http.createServer(async(req,res)=>{
 function send(n,obj,type='application/json'){
 res.writeHead(n,{'Content-Type':type,'Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'",'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'})
 res.end(type==='application/json'?JSON.stringify(obj):obj)
 }
 try{
 const p=req.url
 if(p==='/healthz')return send(200,{ok:true})
 if(p==='/')return send(200,html,'text/html;charset=utf-8')
 if(p==='/font')return send(200,font,'font/woff2')
 if(p==='/api/pages'){
 if(!snapshot||Date.now()-snapshot.at>=300000)await(checking??=scan().finally(()=>checking=null))
 return send(200,snapshot)
 }
 send(404,{})
 }catch{send(400,{})}
}).listen(Number(process.env.PORT||10000),'0.0.0.0')
const html=`<!doctype html><html dir="rtl" lang="fa"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>پایش سایت و اپ‌های پارسا</title>
<style>
@font-face{font-family:v;src:url(/font)}*{box-sizing:border-box}body{margin:auto;max-width:1000px;padding:24px;color:#f5f4ed;background:radial-gradient(ellipse at 90% 0,#30281e,transparent 42%),#101115;font:15px v,Tahoma,sans-serif;min-height:100vh}
header,.row{display:flex;align-items:center;justify-content:space-between;gap:12px}header{padding-bottom:20px;border-bottom:1px solid #ffffff20}b,a,h2{color:#f3cc82;text-decoration:none}header b{font:700 15px Arial;letter-spacing:2px}h1{font-size:clamp(23px,4vw,36px);margin:28px 0 2px}h2{font-size:17px;margin:0 0 12px}small,p{color:#b4b5c1}p{margin:4px 0 18px;font-size:14px}button{font:inherit;border:1px solid #ffffff28;border-radius:12px;padding:10px 15px;background:#282932;color:inherit;min-width:0}button{cursor:pointer}button:disabled{opacity:.6}article{background:#1b1c22;border:1px solid #ffffff15;border-radius:21px;padding:22px;margin-top:16px}main{display:grid;grid-template-columns:1fr 1fr;gap:16px}.row{padding:14px 0;border-top:1px solid #ffffff10}.row:last-child{padding-bottom:0}.row span{font-size:13px;color:#b9bbc9}.row .ok{color:#76e3bf}.row .bad{color:#ffa48b}@media(max-width:680px){body{padding:15px}main{display:block}article{padding:16px}header b{font-size:12px}button{padding:9px 11px}}
</style>
<header><b dir="ltr">♛　PARSA APPS</b><button id="refresh">↻　به‌روزرسانی</button></header>
<h1>پایش سایت و اپ‌های پارسا</h1><p id="time">در حال بررسی صفحه‌ها…</p>
<main><article><h2>دسترسی به صفحه‌ها</h2><p>پاسخ سایت از محل میزبانی Render</p><div id="pages"></div></article>
<article><h2>آخرین تغییرات گیت‌هاب</h2><p>زمان ثبت کد یا لینک تاریخچهٔ شاخهٔ اصلی</p><div id="git"></div></article></main><article><h2>راهنمای گزارش</h2><p>پاسخ موفق یعنی صفحه از فرانکفورت باز شده است. برای بررسی دانلود یا اجرای برنامه، روی نام آن بزن. برای دیدن آخرین تغییر کد، روی نام پروژه در بخش گیت‌هاب بزن.</p></article>
<script>
const $=id=>document.getElementById(id),names=['خانه','مجله','جزیره فندقی','کارتونیا','نیچ مارکت'],fmt=t=>new Date(t).toLocaleString('fa-IR',{timeZone:'Asia/Tehran',dateStyle:'short',timeStyle:'short'})
function row(root,name,value,cls,url){
 const el=document.createElement('div'),label=document.createElement(url?'a':'div'),tag=document.createElement('span')
 el.className='row';label.textContent=name;tag.textContent=value;tag.className=cls
 if(url){label.href=url;label.target='_blank';label.rel='noopener'}
 el.append(label,tag);$(root).append(el)
}
async function pages(){
 $('refresh').disabled=true
 try{
 const r=await fetch('/api/pages');if(!r.ok)throw Error()
 const a=await r.json();$('pages').replaceChildren();$('git').replaceChildren()
 $('time').textContent='بررسی صفحات در '+fmt(a.at)+' به وقت تهران · هر ۵ دقیقه'
 a.pages.forEach((v,i)=>row('pages',names[i],v.ok?'در دسترس · '+v.status:v.status?'پاسخ '+v.status:'بی‌پاسخ',v.ok?'ok':'bad',v.url))
 a.git.forEach((v,i)=>row('git',[names[0]+' و مجله',...names.slice(2)][i],v.sha?fmt(v.time):'مشاهده در گیت‌هاب ↗','',v.url))
 }catch{$('time').textContent='بررسی صفحه‌ها انجام نشد. دوباره تلاش کن.'}finally{$('refresh').disabled=false}
}
function load(){pages()}
$('refresh').onclick=load;load();setInterval(()=>{if(!document.hidden)load()},300000)
</script></html>`
