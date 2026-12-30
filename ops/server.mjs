import http from 'node:http'
import {timingSafeEqual} from 'node:crypto'
import {readFileSync} from 'node:fs'
const {OPS_KEY,REPORT_KEY,INSTALL,BOARD}=process.env
if(!OPS_KEY || OPS_KEY.length<32 || !REPORT_KEY || REPORT_KEY.length<32 || REPORT_KEY===OPS_KEY) throw Error('Configure separate credentials')
const font=readFileSync(new URL('../assets/fonts/Vazirmatn-Variable.woff2',import.meta.url))
const sites=['','blog/','apps/fandoqi/','apps/kartoniya/','apps/nichmarket/']
const repos=['Parsa-apps.github.io','Jazire-Fandoqi','Kartoniya','NichMarket']
let snapshot=null,checking,report
async function probe(url,git){
 try{
 const r=await fetch(url,{headers:{'User-Agent':'ParsaOps'},signal:AbortSignal.timeout(8000)})
 if(git&&r.ok){const j=await r.json();return {url:j.html_url,time:j.commit.committer.date,sha:j.sha.slice(0,7)}}
 await r.body?.cancel()
 return {url,status:r.status,ok:r.ok}
 }catch{return {url}}
}
async function scan(){
 const all=await Promise.all([...sites.map(p=>probe('https://parsa-apps.ir/'+p)),...repos.map(p=>probe('https://api.github.com/repos/Parsa-apps/'+p+'/commits/main',true))])
 snapshot={at:Date.now(),pages:all.slice(0,5),git:all.slice(5)}
}
function auth(req,key){
 const a=Buffer.from(req.headers.authorization||''),b=Buffer.from('Bearer '+key)
 return a.length===b.length&&timingSafeEqual(a,b)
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
 if(p==='/api/report'&&req.method==='POST'){
 if(!auth(req,REPORT_KEY))return send(401,{})
 let body=''
 for await(const chunk of req){body+=chunk;if(body.length>2048)return send(413,{})}
 const {disk,ram,uptime,stamp,units}=JSON.parse(body)
 if(![disk,ram].every(n=>Number.isFinite(n)&&n>=0&&n<=100)||!Number.isSafeInteger(uptime)||uptime<0||!Number.isSafeInteger(stamp)||Math.abs(Date.now()/1000-stamp)>900||!Array.isArray(units)||units.length!==6||!units.every(x=>['active','inactive','failed','activating','deactivating','reloading','unknown'].includes(x)))return send(400,{})
 if(report&&stamp<=report.stamp)return send(409,{})
 report={disk,ram,uptime,stamp,units}
 return send(200,{ok:true})
 }
 if(p==='/api/status'||p==='/api/install'){
 if(!auth(req,OPS_KEY))return send(401,{})
 if(p==='/api/install')return send(200,{install:INSTALL.replaceAll('ORIGIN','https://'+process.env.RENDER_EXTERNAL_HOSTNAME),key:REPORT_KEY})
 return send(200,{report,board:BOARD})
 }
 if(p==='/api/pages'){
 if(!snapshot||Date.now()-snapshot.at>=300000)await(checking??=scan().finally(()=>checking=null))
 return send(200,snapshot)
 }
 send(404,{})
 }catch{send(400,{})}
}).listen(Number(process.env.PORT||10000),'0.0.0.0')
const html=`<!doctype html><html dir="rtl" lang="fa"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>مرکز پایش پارسا اپس</title>
<style>
@font-face{font-family:v;src:url(/font)}*{box-sizing:border-box}body{margin:auto;max-width:1000px;padding:24px;color:#f5f4ed;background:radial-gradient(ellipse at 90% 0,#30281e,transparent 42%),#101115;font:15px v,Tahoma,sans-serif;min-height:100vh}
header,section,.row,.line,form{display:flex;align-items:center;justify-content:space-between;gap:12px}header{padding-bottom:20px;border-bottom:1px solid #ffffff20}b,a,h2{color:#f3cc82;text-decoration:none}header b{font:700 15px Arial;letter-spacing:2px}h1{font-size:clamp(23px,4vw,36px);margin:28px 0 2px}h2{font-size:17px;margin:0 0 12px}small,p{color:#b4b5c1}p{margin:4px 0 18px;font-size:14px}button,input{font:inherit;border:1px solid #ffffff28;border-radius:12px;padding:10px 15px;background:#282932;color:inherit;min-width:0}button{cursor:pointer}button:disabled{opacity:.6}input{flex:1;background:#121318}form button{background:#efc57b;color:#171614;font-weight:bold}
article{background:#1b1c22;border:1px solid #ffffff15;border-radius:21px;padding:22px;margin-top:16px}main{display:grid;grid-template-columns:1fr 1fr;gap:16px}.row{padding:14px 0;border-top:1px solid #ffffff10}.row:last-child{padding-bottom:0}.row span{font-size:13px;color:#b9bbc9}.row .ok{color:#76e3bf}.row .bad,#error{color:#ffa48b}section{flex-wrap:wrap}details{margin-top:16px}summary{cursor:pointer;color:#f3cc82}pre{white-space:pre-wrap;overflow-wrap:anywhere;direction:ltr;max-height:160px;overflow:auto;background:#111217;padding:12px}#meters{display:grid;grid-template-columns:1fr 1fr;gap:16px}progress{width:100%;accent-color:#eac47f}.line{flex-wrap:wrap}a:hover{text-decoration:underline}
@media(max-width:680px){body{padding:15px}main{display:block}article{padding:16px}header b{font-size:12px}button{padding:9px 11px}input{width:100px}}
</style>
<header><b dir="ltr">♛　PARSA APPS</b><button id="refresh">↻　به‌روزرسانی</button></header>
<h1>مرکز پایش پارسا اپس</h1><p id="time">در حال بررسی صفحه‌ها…</p>
<article><section><h2>سرور و ربات‌ها</h2><a id="board" hidden target="_blank" rel="noopener">تابلوی مدیریت کارها ↗</a></section>
<p id="note">برای دیدن گزارش خصوصی، کلید OPS_KEY را از بخش Environment در Render وارد کن.</p>
<form id="login"><input type="password" dir="ltr" aria-label="کلید ورود" placeholder="OPS_KEY" required autocomplete="current-password"><button>ورود به پنل</button></form>
<div id="error" role="alert"></div><div id="private" hidden><div id="meters"></div><div id="units"></div>
<details><summary>اتصال فردوسی</summary><p>این دستور را در ترمینال کاربر ubuntu روی فردوسی اجرا کن. وقتی کلید خواست، کلید ارسال را جداگانه وارد کن. گزارش هر پنج دقیقه به‌روز می‌شود.</p><button id="copy">کپی دستور نصب</button> <button id="key">کپی کلید ارسال</button><pre id="script"></pre></details><br><button id="out">خروج</button></div></article>
<main><article><h2>دسترسی به صفحه‌ها</h2><p>پاسخ سایت از محل میزبانی Render</p><div id="pages"></div></article>
<article><h2>آخرین تغییرات گیت‌هاب</h2><p>زمان آخرین ثبت کد در شاخه اصلی</p><div id="git"></div></article></main>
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
 a.git.forEach((v,i)=>row('git',[names[0]+' و مجله',...names.slice(2)][i],v.sha?fmt(v.time):'دریافت نشد',v.sha?'':'bad',v.sha?v.url:null))
 }catch{$('time').textContent='بررسی صفحه‌ها انجام نشد. دوباره تلاش کن.'}finally{$('refresh').disabled=false}
}
let token=sessionStorage.getItem('ops'),busy=false
async function api(p){
 const r=await fetch('/api/'+p,{headers:{Authorization:'Bearer '+token}})
 if(!r.ok)throw Error(r.status===401?'کلید ورود معتبر نیست.':'ارتباط برقرار نشد.')
 return r.json()
}
async function statusCheck(){
 if(!token||busy)return
 busy=true
 try{
 const {report:d,board}=await api('status')
 sessionStorage.setItem('ops',token);$('error').textContent='';$('login').hidden=true;$('login').style.display='none';$('private').hidden=false
 if(board){$('board').href=board;$('board').hidden=false}
 $('units').replaceChildren();$('meters').replaceChildren()
 $('note').textContent=!d?'هنوز گزارشی دریافت نشده. راهنمای اتصال فردوسی را باز کن.':(Date.now()-d.stamp*1000>900000?'گزارش قدیمی است · ':'آخرین گزارش · ')+fmt(d.stamp*1000)+' · زمان روشن بودن سرور '+Math.floor(d.uptime/3600).toLocaleString('fa-IR')+' ساعت'
 if(!d)return
 for(const [name,value] of [['دیسک اصلی',d.disk],['رم',d.ram]]){
 const el=document.createElement('div'),m=document.createElement('progress');m.max=100;m.value=value;el.textContent=name+' · '+value.toLocaleString('fa-IR')+'٪'+(value>=90?' ⚠':'');el.append(m);$('meters').append(el)}
 const labels=['تیم ربات‌ها','زمان‌بندی شورا','زمان‌بندی تلگرام','زمان‌بندی مجله','استودیوی سه‌بعدی','سرویس تلگرام سینما']
 d.units.forEach((v,i)=>row('units',labels[i],({active:'فعال',inactive:'غیرفعال',unknown:'نامشخص',failed:'خطا',activating:'در حال شروع',deactivating:'در حال توقف',reloading:'بارگذاری'})[v],v==='active'?'ok':v==='unknown'?'':'bad'))
 }catch(e){$('error').textContent=e.message;sessionStorage.removeItem('ops')}finally{busy=false}
}
$('login').onsubmit=e=>{e.preventDefault();token=e.target[0].value.trim();e.target.reset();statusCheck()}
$('out').onclick=()=>{sessionStorage.removeItem('ops');location.reload()}
for(const id of ['copy','key'])$(id).onclick=async()=>{try{const a=await api('install');$('script').textContent=a.install;await navigator.clipboard.writeText(id==='copy'?a.install:a.key);$(id).textContent='کپی شد ✓'}catch{$('error').textContent='دسترسی به کلیپ‌بورد را بررسی کن.'}}
function load(){pages();statusCheck()}
$('refresh').onclick=load;load();setInterval(()=>{if(!document.hidden)load()},300000)
</script></html>`
