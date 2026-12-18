  const projects = {
    jazire: {title:'جزیره فندقی',en:'JAZIREH FANDOQI', category:'آموزش و سرگرمی · اندروید', description:'دنیایی از یادگیری و بازی برای کودکان، با مجموعه‌ای از محتواهای آموزشی و سرگرم‌کننده.', features:['آموزش حروف و اعداد فارسی و انگلیسی','بازی، داستان، شعر و لالایی','پروفایل کودک و بخش والدین'], links:[['دریافت از مایکت','https://myket.ir/app/com.parsaapps.amoozesh_fandoghi'],['دریافت از کافه‌بازار','https://cafebazaar.ir/app/com.parsaapps.amoozesh_fandoghi'],['صفحه دریافت','https://parsa-apps.ir/fandoqi/']], screens:[['/assets/apps/jazire/sm/1_home.webp','/assets/apps/jazire/full/1_home.webp','خانه جزیره فندقی'],['/assets/apps/jazire/sm/2_learning.webp','/assets/apps/jazire/full/2_learning.webp','آموزش در جزیره فندقی'],['/assets/apps/jazire/sm/3_games.webp','/assets/apps/jazire/full/3_games.webp','بازی‌های جزیره فندقی']]},
    nichmarket: {title:'نیچ مارکت',en:'NICHMARKET',category:'آموزش و آزمون · اندروید',description:'بانک پرسش و آزمون‌های استخدامی برای مطالعه و تمرین، با ابزارهایی برای برنامه‌ریزی و مرور.',features:['آزمون‌ساز و شبیه‌ساز آزمون','پاسخ‌های تشریحی و کارنامه','مرور هوشمند و برنامه‌ریزی مطالعه'],links:[],screens:[]},
    kartoniya: {title:'کارتونیا',en:'KARTONIYA',category:'سرگرمی کودک · اپلیکیشن',description:'فضایی فارسی برای تماشای کارتون و تجربه دنیایی رنگارنگ برای کودکان.',features:['مجموعه کارتون‌ها با پخش‌کننده داخلی','جست‌وجو و دسته‌بندی محتوا','پروفایل کودک و کنترل والدین'],links:[],screens:[['/assets/apps/kartoniya/sm/1_home.webp','/assets/apps/kartoniya/full/1_home.webp','صفحه اصلی کارتونیا'],['/assets/apps/kartoniya/sm/2_categories.webp','/assets/apps/kartoniya/full/2_categories.webp','دسته‌بندی‌های کارتونیا']]},
    follnexa: {title:'فولنکسا',en:'FOLLNEXA',category:'خدمات دیجیتال · وب و اندروید',description:'پلتفرمی برای ارتباط خالقان محتوا، کسب‌وکارها و متخصصان خدمات دیجیتال.',features:['بازار خدمات و سفارش‌های دیجیتال','کمپین‌ها و ابزارهای تولید محتوا','رابط فارسی و انگلیسی'],links:[],screens:[]},
    naqashi: {title:'استودیو نقاشی فندوقی',en:'NAQASHI FANDOQI',category:'خلاقیت کودک · وب و اندروید',description:'استودیویی برای نقاشی و پرورش خلاقیت کودکان، با ابزارهای رنگارنگ و آموزش‌های نقاشی.',features:['قلم‌مو، شکل‌ها و ابزارهای جادویی','آموزش گام‌به‌گام نقاشی','آلبوم آثار و ذخیره تصویر'],links:[],screens:[['/assets/apps/naqashi/sm/1_studio.webp','/assets/apps/naqashi/full/1_studio.webp','استودیو نقاشی فندوقی'],['/assets/apps/naqashi/sm/2_tutorials.webp','/assets/apps/naqashi/full/2_tutorials.webp','آموزش نقاشی فندوقی']]},
    salon: {title:'سالن عروس',en:'SALON AROUS',category:'مدیریت و رزرو · اپلیکیشن',description:'پلتفرمی چندنقشی برای ارتباط مشتریان، هنرمندان و مدیران سالن‌های زیبایی.',features:['رزرو نوبت و مدیریت زمان‌ها','گالری نمونه‌کار و معرفی هنرمندان','گفتگو و قابلیت سفارشی‌سازی برند'],links:[],screens:[]}
  };
const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)];
const covers=['/assets/images/cinema/card-jazire-800.webp','/assets/images/cinema/card-nichmarket-800.webp','/assets/apps/kartoniya/card-800.webp','/assets/apps/follnexa/card.svg','/assets/images/cinema/card-naqashi-800.webp','/assets/apps/salonarous/card.svg'];
const detail=$('#detail'), photo=$('#photo');
Object.values(projects).forEach((p,i)=>{
 const b=document.createElement('button');b.className='card';
 b.innerHTML='<div class="cover"><img loading="lazy" src="'+covers[i]+'" alt=""></div><h3>'+p.title+'</h3><small>'+p.category+'</small>';
 $('.cards').append(b);
 b.onclick=()=>{
 $('article').innerHTML='<img src="'+covers[i]+'" alt=""><div class="info"><span>'+p.category+'</span><h2 id="name">'+p.title+'</h2><p>'+p.description+'</p><ul>'+p.features.map(f=>'<li>'+f+'</li>').join('')+'</ul><div class="shots">'+p.screens.map(s=>'<button><img src="'+s[0]+'" alt="'+s[2]+'"></button>').join('')+'</div><div class="actions">'+p.links.map(l=>'<a class="btn" target="_blank" rel="noopener" href="'+l[1]+'">'+l[0]+'</a>').join('')+'</div></div>';
 all('.shots button').forEach((s,j)=>s.onclick=()=>{const im=$('#photo img');im.src=p.screens[j][1];im.alt=p.screens[j][2];photo.showModal()});
 detail.showModal();detail.scrollTop=0;
 };
});
all('dialog').forEach(d=>{d.querySelector('.close').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()}});
all('.filters button').forEach((b,j)=>b.onclick=()=>{
 all('.filters button').forEach(x=>x.setAttribute('aria-pressed',x===b));
 all('.card').forEach((c,i)=>c.hidden=j>0&&i%2!==j-1);
});
const menu=$('#menu'),nav=$('nav');
function toggle(open){nav.classList.toggle('open',open);menu.setAttribute('aria-expanded',open)}
menu.onclick=()=>toggle(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)});
function updateNav(){
 let id=innerHeight+scrollY>=document.documentElement.scrollHeight-3?'contact':all('main section').filter(s=>s.getBoundingClientRect().top<=innerHeight*.32).pop()?.id||'home';
 if(id==="experience")id="projects"; all('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+id))
}
addEventListener('scroll',updateNav,{passive:true});updateNav();
const stories=[
 ['jazire','جزیره <em>فندقی</em>','ماجراجویی در دنیای بازی و قصه، برای یادگیری حروف و اعداد فارسی و انگلیسی.',['ورود به جزیره','آموزش حروف','بازی‌های جزیره']],
 ['kartoniya','<em>کارتونیا</em>','کارتون‌های محبوب بچه‌ها را در یک محیط فارسی پیدا کنید و از تماشای آن‌ها کنار هم لذت ببرید.',['صفحه اصلی','دسته‌بندی کارتون‌ها']],
 ['naqashi','استودیو <em>نقاشی</em>','با قلم‌مو و رنگ‌ها بازی کنید و با آموزش‌های گام‌به‌گام، اولین نقاشی‌تان را بکشید.',['دفتر نقاشی','آموزش گام‌به‌گام']]]
let current=0,frame=0;
const lands=all('.land img'),phone=$('.phone'), art=phone.querySelector('img');
function displayFrame(n){
 const screens=projects[stories[current][0]].screens;
 frame=(n+screens.length)%screens.length;
 const [,src,title]=screens[frame];
 art.src=src;art.alt=title;
 phone.classList.toggle('tall',current===1);
 all('#steps button').forEach((b,j)=>b.setAttribute('aria-pressed',j===frame));
 art.animate([{opacity:.3,transform:'scale(.97)'},{opacity:1,transform:'none'}],{duration:280})
}
phone.onclick=()=>{$('#photo img').src=art.src;$('#photo img').alt=art.alt;photo.showModal()};
function show(i){
 current=(i+3)%3;
 const [key,title,desc,steps]=stories[current],p=projects[key];
 lands.forEach((im,j)=>im.classList.toggle('visible',j===current));
 all('.thumbs button').forEach((b,j)=>b.setAttribute('aria-pressed',j===current));
 $('#home').dataset.slide=current;
 $('#copy').innerHTML='<h1>'+title+'</h1><p>'+desc+'</p>';
 $('#copy').animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:380});
 $('#showcase strong').textContent=current?'معرفی برنامه':'دریافت برنامه';
 $('#showcase svg').style.display=current?'none':'block';
 $('#tour').textContent=p.title;
 $('#steps').replaceChildren();
 steps.forEach((s,j)=>{const b=document.createElement('button');b.innerHTML='<i></i>'+s;b.onclick=()=>displayFrame(j);$('#steps').append(b)});
 displayFrame(0);
}
stories.forEach(([key],j)=>{const b=document.createElement('button');b.innerHTML='<img alt="" src="'+lands[j].getAttribute('src')+'"><b>'+['جزیره فندقی','کارتونیا','نقاشی'][j]+'</b>';b.onclick=()=>show(j);$('.thumbs').append(b)});
show(0);
$('#showcase').onclick=$('#details').onclick=(event)=>{all('.card')[current*2].click();detail.scrollTop=0;if(!current&&event.currentTarget!==$("#details"))detail.scrollTop=detail.scrollHeight};
function swipe(el,cb){let x,y;el.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});el.addEventListener('touchend',e=>{let dx=e.changedTouches[0].clientX-x;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-y)*1.5)cb(Math.sign(dx))})}
swipe($('#home'),d=>show(current+d));swipe(phone,d=>displayFrame(frame+d));
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!reduced){
for(let i=0;i<34;i++){let f=document.createElement('i');f.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*100+'%;animation-delay:-'+Math.random()*12+'s;animation-duration:'+(5+Math.random()*7)+'s';$('.dust').append(f)}
addEventListener('scroll',()=>{if(scrollY<innerHeight*2){$('.land').style.transform='translateY('+scrollY*.18+'px)';$('.stage').style.setProperty('--tilt',Math.min(11,Math.max(-8,($('.stage').getBoundingClientRect().top-innerHeight*.2)/45))+'deg')}},{passive:true})
}
const sound=$('.sound');let audio,timer,step=0;
sound.onclick=()=>{
 if(timer){clearInterval(timer);timer=null;audio.close();sound.setAttribute('aria-pressed',false);sound.setAttribute('aria-label','فعال کردن موسیقی');return}
 audio=new AudioContext();sound.setAttribute('aria-pressed',true);sound.setAttribute('aria-label','قطع موسیقی');
 function tone(freq,vol,length){let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.frequency.value=freq;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.12);g.gain.exponentialRampToValueAtTime(.0001,t+length);o.connect(g).connect(audio.destination);o.start();o.stop(t+length)}
 function play(){let base=[196,146.83,164.81,130.81][Math.floor(step/4)%4];if(step%4===0){tone(base,.035,4);tone(base*1.5,.018,3)}tone(base*[2,3,4,3,2,4,3,2.25][step%8],.023,2.4);step++}
 play();timer=setInterval(play,680)
};
const shade=()=>document.querySelector('header').classList.toggle('solid',scrollY>45);shade();addEventListener('scroll',shade,{passive:true})

if ('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(console.warn));
