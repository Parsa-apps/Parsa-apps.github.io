(() => {
  'use strict';
  const controls = document.getElementById('mag-controls');
  const search = document.getElementById('mag-search');
  const clear = document.getElementById('mag-clear');
  const grid = document.getElementById('mag-grid');
  if (controls && search && grid && clear) {
    const cards = Array.from(grid.querySelectorAll('.mag-card'));
    const filters = Array.from(controls.querySelectorAll('[data-filter]'));
    const total = document.getElementById('mag-total');
    const status = document.getElementById('mag-status');
    const empty = document.getElementById('mag-empty');
    const normalize = value => value.normalize('NFKC').replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c\u200d]/g,' ').replace(/[\u064b-\u065f]/g,'').replace(/\s+/g,' ').trim().toLocaleLowerCase('fa');
    let topic = 'all';
    const filter = () => {
      const terms = normalize(search.value).split(' ').filter(Boolean);
      let count = 0;
      cards.forEach(card => {
        const haystack = normalize(card.dataset.search || '');
        const visible = (topic === 'all' || card.dataset.topic === topic) && terms.every(term => haystack.includes(term));
        card.hidden = !visible;
        count += Number(visible);
      });
      const label = count.toLocaleString('fa-IR') + ' مطلب';
      total.textContent = label; status.textContent = label + ' پیدا شد';
      empty.hidden = count !== 0;
      clear.hidden = !search.value;
    };
    filters.forEach(button => button.addEventListener('click', () => {
      topic = button.dataset.filter;
      filters.forEach(item => item.setAttribute('aria-pressed',String(item === button)));
      filter();
    }));
    search.addEventListener('input',filter);
    clear.addEventListener('click',() => {search.value='';filter();search.focus();});
    controls.hidden = false;
  }
  const actions = document.getElementById('mag-actions');
  if (actions) {
    const share = document.getElementById('mag-share');
    const print = document.getElementById('mag-print');
    const status = document.getElementById('mag-share-status');
    const canonical = document.querySelector('link[rel="canonical"]').href;
    share.addEventListener('click', async () => {
      try {
        if (navigator.share) await navigator.share({title:document.title,url:canonical});
        else if (navigator.clipboard) {
          await navigator.clipboard.writeText(canonical);
          status.textContent = 'لینک کپی شد.';
        } else window.prompt('لینک مقاله را کپی کنید:',canonical);
      } catch (error) {
        if (error.name !== 'AbortError') window.prompt('لینک مقاله را کپی کنید:',canonical);
      }
    });
    print.addEventListener('click',() => window.print());
    actions.hidden = false;
  }
})();
