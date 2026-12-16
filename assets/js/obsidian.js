(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const intro = $('#intro');
  let seen = false;
  try { seen = sessionStorage.getItem('parsa-intro-seen') === '1'; } catch (_) {}
  if (!seen && !reduced) {
    intro.hidden = false;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      try { sessionStorage.setItem('parsa-intro-seen', '1'); } catch (_) {}
      intro.classList.add('done');
      setTimeout(() => { intro.hidden = true; }, 650);
    };
    $('#skip-intro').addEventListener('click', finish);
    setTimeout(finish, 3000);
  }
  const toggle = $('.menu-toggle');
  const nav = $('#navigation');
  const closeMenu = () => { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'باز کردن منو'); };
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'بستن منو' : 'باز کردن منو');
  });
  $$('#navigation a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('visible'); if (entry.target.id === 'founder-scene') entry.target.classList.add('play'); observer.unobserve(entry.target); }
    }), { threshold: 0.12 });
    $$('.reveal').forEach(el => observer.observe(el));
  } else { $$('.reveal').forEach(el => el.classList.add('visible')); $('#founder-scene').classList.add('play'); }
  $$('.filters button').forEach(button => button.addEventListener('click', () => {
    $$('.filters button').forEach(item => { const selected = item === button; item.classList.toggle('active', selected); item.setAttribute('aria-pressed', String(selected)); });
    $$('.project-card').forEach(card => { card.hidden = button.dataset.filter !== 'all' && card.dataset.category !== button.dataset.filter; });
  }));
  const projects = {
    jazire: {title:'جزیره فندقی',en:'JAZIREH FANDOQI', category:'آموزش و سرگرمی · اندروید', description:'دنیایی از یادگیری و بازی برای کودکان، با مجموعه‌ای از محتواهای آموزشی و سرگرم‌کننده.', features:['آموزش حروف و اعداد فارسی و انگلیسی','بازی، داستان، شعر و لالایی','پروفایل کودک و بخش والدین'], links:[['دریافت از مایکت','https://myket.ir/app/com.parsaapps.amoozesh_fandoghi'],['دریافت از کافه‌بازار','https://cafebazaar.ir/app/com.parsaapps.amoozesh_fandoghi'],['صفحه دریافت','/fandoqi/']], screens:[['/assets/apps/jazire/sm/1_home.webp','/assets/apps/jazire/full/1_home.webp','خانه جزیره فندقی'],['/assets/apps/jazire/sm/2_learning.webp','/assets/apps/jazire/full/2_learning.webp','آموزش در جزیره فندقی'],['/assets/apps/jazire/sm/3_games.webp','/assets/apps/jazire/full/3_games.webp','بازی‌های جزیره فندقی']]},
    nichmarket: {title:'نیچ مارکت',en:'NICHMARKET',category:'آموزش و آزمون · اندروید',description:'بانک پرسش و آزمون‌های استخدامی برای مطالعه و تمرین، با ابزارهایی برای برنامه‌ریزی و مرور.',features:['آزمون‌ساز و شبیه‌ساز آزمون','پاسخ‌های تشریحی و کارنامه','مرور هوشمند و برنامه‌ریزی مطالعه'],links:[['مشاهده مخزن پروژه','https://github.com/Parsa-apps/NichMarket']],screens:[]},
    kartoniya: {title:'کارتونیا',en:'KARTONIYA',category:'سرگرمی کودک · اپلیکیشن',description:'فضایی فارسی برای تماشای کارتون و تجربه دنیایی رنگارنگ برای کودکان.',features:['مجموعه کارتون‌ها با پخش‌کننده داخلی','جست‌وجو و دسته‌بندی محتوا','پروفایل کودک و کنترل والدین'],links:[['مشاهده مخزن پروژه','https://github.com/Parsa-apps/Kartoniya']],screens:[['/assets/apps/kartoniya/sm/1_home.webp','/assets/apps/kartoniya/full/1_home.webp','صفحه اصلی کارتونیا'],['/assets/apps/kartoniya/sm/2_categories.webp','/assets/apps/kartoniya/full/2_categories.webp','دسته‌بندی‌های کارتونیا']]},
    follnexa: {title:'فولنکسا',en:'FOLLNEXA',category:'خدمات دیجیتال · وب و اندروید',description:'پلتفرمی برای ارتباط خالقان محتوا، کسب‌وکارها و متخصصان خدمات دیجیتال.',features:['بازار خدمات و سفارش‌های دیجیتال','کمپین‌ها و ابزارهای تولید محتوا','رابط فارسی و انگلیسی'],links:[['مشاهده مخزن پروژه','https://github.com/Parsa-apps/Follnexa']],screens:[]},
    naqashi: {title:'استودیو نقاشی فندوقی',en:'NAQASHI FANDOQI',category:'خلاقیت کودک · وب و اندروید',description:'استودیویی برای نقاشی و پرورش خلاقیت کودکان، با ابزارهای رنگارنگ و آموزش‌های نقاشی.',features:['قلم‌مو، شکل‌ها و ابزارهای جادویی','آموزش گام‌به‌گام نقاشی','آلبوم آثار و ذخیره تصویر'],links:[['مشاهده مخزن پروژه','https://github.com/Parsa-apps/Naqashi-Fandoqi']],screens:[['/assets/apps/naqashi/sm/1_studio.webp','/assets/apps/naqashi/full/1_studio.webp','استودیو نقاشی فندوقی'],['/assets/apps/naqashi/sm/2_tutorials.webp','/assets/apps/naqashi/full/2_tutorials.webp','آموزش نقاشی فندوقی']]},
    salon: {title:'سالن عروس',en:'SALON AROUS',category:'مدیریت و رزرو · اپلیکیشن',description:'پلتفرمی چندنقشی برای ارتباط مشتریان، هنرمندان و مدیران سالن‌های زیبایی.',features:['رزرو نوبت و مدیریت زمان‌ها','گالری نمونه‌کار و معرفی هنرمندان','گفتگو و قابلیت سفارشی‌سازی برند'],links:[['مشاهده مخزن پروژه','https://github.com/Parsa-apps/salon-arous'],['نسخه منتشرشده در گیت‌هاب','https://github.com/Parsa-apps/salon-arous/releases/tag/v0.1.1']],screens:[]}
  };
  const dialog = $('#project-dialog');
  const content = $('#dialog-content');
  const lightbox = $('#lightbox');
  let opener;
  $$('.project-open').forEach(button => button.addEventListener('click', () => {
    const p = projects[button.dataset.project]; if (!p) return;
    opener = button;
    content.innerHTML = `<div class="dialog-en en" dir="ltr">${p.en}</div><h2 id="dialog-title">${p.title}</h2><div class="eyebrow">${p.category}</div><p>${p.description}</p><h3>قابلیت‌ها</h3><ul>${p.features.map(f => `<li>${f}</li>`).join('')}</ul>${p.screens.length ? `<h3>تصاویر پروژه</h3><div class="screens">${p.screens.map(s => `<button type="button" data-full="${s[1]}" aria-label="نمایش بزرگ ${s[2]}"><img src="${s[0]}" alt="${s[2]}" loading="lazy"></button>`).join('')}</div>` : ''}<div class="dialog-links">${p.links.map(l => `<a href="${l[1]}" ${l[1].startsWith('https:') ? 'target="_blank" rel="noopener noreferrer"' : ''}>${l[0]} ↗</a>`).join('')}</div>`;
    dialog.showModal();
    $$('.screens button', content).forEach(screen => screen.addEventListener('click', () => { const image = $('img', lightbox); image.src = screen.dataset.full; image.alt = $('img', screen).alt; lightbox.showModal(); }));
  }));
  $('.dialog-close').addEventListener('click', () => dialog.close());
  $('.lightbox-close').addEventListener('click', () => lightbox.close());
  dialog.addEventListener('close', () => { if (opener) opener.focus(); });
  [dialog, lightbox].forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
  if ('serviceWorker' in navigator && location.protocol !== 'file:') window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
})();
