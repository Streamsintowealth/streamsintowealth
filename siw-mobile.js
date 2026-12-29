/* Streams Into Wealth — mobile navigation and progressive disclosure, v2026-12-29.
   Additive UX layer: never changes data, finance calculations, searches or desktop layout. */
(() => {
  'use strict';
  function ready() {
    // The industry network is also loaded inside an iframe on Markets.
    // Keep the embedded tool free of duplicate site navigation.
    if (new URLSearchParams(location.search).get('embed') === '1' || window.self !== window.top) {
      document.body.classList.add('siw-embedded');
      return;
    }
    const header = document.querySelector('.site-header');
    const main = document.querySelector('main');
    if (!header || !main || document.getElementById('siw-mobile-dock')) return;
    const pageName = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    const pages = [
      { name: 'Home', href: 'index.html', icon: '⌂' },
      { name: 'Research', href: 'research.html', icon: '⌕' },
      { name: 'Opportunities', href: 'opportunities.html', icon: '◇' },
      { name: 'Econ Data', href: 'econ.html', icon: '▤' },
      { name: 'Political Leaders', href: 'leaders.html', icon: '♙' },
      { name: 'Markets & Sectors', href: 'markets.html', icon: '◈' },
      { name: 'News', href: 'news.html', icon: '▤' },
    ];
    // Lightweight inline vector icons (no icon-font downloads or dependencies).
    const iconPaths={
      'Home':'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
      'Research':'<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/>',
      'Opportunities':'<path d="M12 3 3 12l9 9 9-9-9-9z"/><path d="M3 12h18M12 3l-4 9 4 9 4-9z"/>',
      'Econ Data':'<path d="M4 4h16v16H4zM8 16v-5m4 5V7m4 9v-7"/>',
      'Political Leaders':'<path d="M4 21h16M7 21V10m5 11V10m5 11V10M3 10h18L12 3z"/>',
      'Markets & Sectors':'<path d="M3 19h18M5 16l5-6 4 3 6-8"/><path d="M16 5h4v4"/>',
      'News':'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
      'More':'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'
    };
    function iconSVG(name) { return '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+(iconPaths[name]||iconPaths.More)+'</svg>'; }
    // Keep one consistent five-item dock while exposing every existing page via More.
    const dock = document.createElement('nav');
    dock.id = 'siw-mobile-dock';
    dock.className = 'siw-mobile-dock';
    dock.setAttribute('aria-label', 'Mobile site navigation');
    const primary = [pages[0], pages[1], pages[5], pages[6]];
    for (const p of primary) {
      const a = document.createElement('a');
      a.href = p.href;
      a.className = 'siw-dock-link';
      if (pageName === p.href) {a.classList.add('is-active'); a.setAttribute('aria-current', 'page');}
      const ico = document.createElement('span'); ico.className = 'siw-dock-icon'; ico.setAttribute('aria-hidden', 'true'); ico.innerHTML = iconSVG(p.name);
      const title = document.createElement('span'); title.className = 'siw-dock-caption'; title.textContent = p.name === 'Markets & Sectors' ? 'Markets' : p.name;
      a.append(ico, title); dock.appendChild(a);
    }
    const moreBtn = document.createElement('button');
    moreBtn.type = 'button'; moreBtn.className = 'siw-dock-link siw-dock-more';
    moreBtn.setAttribute('aria-haspopup', 'dialog'); moreBtn.setAttribute('aria-expanded', 'false');
    moreBtn.innerHTML = '<span class="siw-dock-icon" aria-hidden="true">'+iconSVG('More')+'</span><span class="siw-dock-caption">More</span>';
    if (!primary.some(x => x.href === pageName) && pageName !== 'industry-web.html') moreBtn.classList.add('is-active');
    dock.appendChild(moreBtn);
    document.body.appendChild(dock);

    const shade = document.createElement('div'); shade.id = 'siw-mobile-menu'; shade.className = 'siw-mobile-menu'; shade.hidden = true;
    shade.innerHTML = '<div class="siw-mobile-menu-backdrop" data-siw-close="1"></div>' +
      '<div class="siw-mobile-menu-sheet" role="dialog" aria-modal="true" aria-labelledby="siw-menu-title" tabindex="-1">' +
      '<div class="siw-mobile-menu-heading"><div><strong id="siw-menu-title">Explore Streams Into Wealth</strong><p>All seven areas are still here.</p></div>' +
      '<button type="button" class="siw-mobile-close" aria-label="Close menu" data-siw-close="1">✕</button></div>' +
      '<div class="siw-mobile-menu-grid"></div></div>';
    const menuGrid = shade.querySelector('.siw-mobile-menu-grid');
    for (const p of pages) {
      const a = document.createElement('a'); a.href = p.href; a.className = 'siw-menu-page';
      if (p.href === pageName) {a.classList.add('is-active'); a.setAttribute('aria-current', 'page');}
      const icon = document.createElement('span'); icon.setAttribute('aria-hidden', 'true'); icon.className = 'siw-menu-page-icon'; icon.innerHTML = iconSVG(p.name);
      const label = document.createElement('span'); label.textContent = p.name;
      const arrow = document.createElement('span'); arrow.setAttribute('aria-hidden', 'true'); arrow.textContent = '›';
      a.append(icon, label, arrow); menuGrid.appendChild(a);
    }
    document.body.appendChild(shade);
    let priorFocus = null;
    function menuOpen(open) {
      if (open) {
        priorFocus = document.activeElement;
        shade.hidden = false;
        document.body.classList.add('siw-menu-open');
        moreBtn.setAttribute('aria-expanded','true');
        shade.querySelector('.siw-mobile-close').focus();
      } else {
        shade.hidden = true;
        document.body.classList.remove('siw-menu-open');
        moreBtn.setAttribute('aria-expanded','false');
        if (priorFocus && typeof priorFocus.focus === 'function') priorFocus.focus();
      }
    }
    moreBtn.addEventListener('click', () => menuOpen(shade.hidden));
    shade.addEventListener('click', e => {if (e.target.closest('[data-siw-close]')) menuOpen(false);});
    document.addEventListener('keydown', e => {
      if (shade.hidden) return;
      if (e.key === 'Escape') {e.preventDefault(); menuOpen(false);}
      if (e.key === 'Tab') {
        const focusables = [...shade.querySelectorAll('a[href],button:not([disabled])')];
        const first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {e.preventDefault();last.focus();}
        else if (!e.shiftKey && document.activeElement === last) {e.preventDefault();first.focus();}
      }
    });

    const mainKids = Array.from(main.children);
    const onPage = {
      'research.html': [
        [1, 'Find a company', false], [2, 'Company overview', false],
        [3, 'Price chart', true], [4, 'Analyst ratings', true],
        [5, 'Business & advantage', true], [6, 'SWOT analysis', true],
        [7, 'Government impact', true], [8, 'Financial sources', true]
      ],
      'econ.html': [[1,'Report dates',true],[2,'Importance rankings',true],[3,'Economic indicators',false]],
      'opportunities.html': [[1,'Company search',false],[2,'SWOT analysis',false],[3,'Government impact',true]],
      'leaders.html': [[3,'Featured leaders',false],[4,'U.S. Congress',false],[5,'Policy impacts',true]],
      'news.html': [],
    };
    const defined = onPage[pageName] || [];
    const targets = [];
    function setFoldOpen(el, open) {
      const btn = el.querySelector(':scope > .siw-fold-toggle');
      if (!btn) return;
      el.classList.toggle('siw-fold-closed', !open);
      btn.setAttribute('aria-expanded', String(open));
      const state = btn.querySelector('.siw-fold-state'); if (state) state.textContent = open ? 'Hide' : 'Show';
      const symbol = btn.querySelector('.siw-fold-chevron'); if (symbol) symbol.textContent = open ? '⌃' : '⌄';
      if (open) {
        // Many existing tools render responsive widgets; allow them to resize after reveal.
        requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
      }
    }
    function addFold(el,label,closedDefault) {
      if (!el || el.querySelector(':scope > .siw-fold-toggle')) return;
      el.classList.add('siw-fold');
      const b = document.createElement('button'); b.type='button'; b.className='siw-fold-toggle';
      b.setAttribute('aria-expanded', String(!closedDefault));
      const name = document.createElement('strong');name.textContent=label;
      const state = document.createElement('span'); state.className='siw-fold-state'; state.textContent=closedDefault?'Show':'Hide';
      const chevron = document.createElement('span');chevron.className='siw-fold-chevron'; chevron.setAttribute('aria-hidden','true'); chevron.textContent=closedDefault?'⌄':'⌃';
      b.append(name,state,chevron);
      el.insertBefore(b, el.firstChild);
      el.classList.toggle('siw-fold-closed', closedDefault);
      b.addEventListener('click', () => setFoldOpen(el, el.classList.contains('siw-fold-closed')));
    }
    for (const [index,label,folded] of defined) {
      const el = mainKids[index];
      if (!el) continue;
      if (!el.id) el.id = 'siw-section-' + index;
      if (folded) addFold(el,label,true);
      targets.push({el,label});
    }
    if (pageName === 'news.html') {
      const sources = main.querySelector('.news-shell > aside.news-panel');
      const headlines = main.querySelector('.news-shell > section.news-panel');
      if (sources) {if (!sources.id) sources.id='siw-news-sources';addFold(sources,'Trusted news sources',true);}
      if (headlines && !headlines.id) headlines.id='siw-news-headlines';
      targets.push({el:headlines,label:'Latest headlines'});
      targets.push({el:sources,label:'News sources'});
    }
    // Keep large generated grids complete in the DOM, but initially show a short,
    // browseable set on narrow screens. Existing category filters and search stay intact.
    const paginated = [];
    function paginateGrid(selector,limit,noun) {
      const grid = main.querySelector(selector);
      if (!grid || grid.dataset.siwPaged) return;
      grid.dataset.siwPaged = '1';
      if (!grid.id) grid.id = 'siw-grid-' + paginated.length;
      const more = document.createElement('button');
      more.className = 'siw-grid-more'; more.type='button';
      more.setAttribute('aria-controls',grid.id);
      grid.insertAdjacentElement('afterend',more);
      let expanded=false;
      function update() {
        const cards = [...grid.children];
        const remaining=Math.max(0,cards.length-limit);
        cards.forEach((card,i)=>card.classList.toggle('siw-mobile-trimmed',!expanded && i>=limit));
        more.hidden = remaining===0;
        more.setAttribute('aria-expanded',String(expanded));
        more.textContent=expanded?'Show fewer '+noun:'Show '+remaining+' more '+noun;
      }
      more.addEventListener('click',()=>{
        expanded=!expanded; update();
        if(!expanded) grid.scrollIntoView({behavior:'smooth',block:'start'});
      });
      const obs=new MutationObserver(()=>{expanded=false;update();});
      obs.observe(grid,{childList:true});
      update();
      paginated.push({expand:()=>{expanded=true;update();},compact:()=>{expanded=false;update();}});
    }
    if (pageName==='econ.html') paginateGrid('#econGrid',4,'indicators');
    if (pageName==='leaders.html') paginateGrid('#leaderResults',4,'leaders');
    const validTargets = targets.filter(x => x.el);
    if (validTargets.length) {
      const bar = document.createElement('div'); bar.className='siw-page-shortcuts'; bar.setAttribute('aria-label','Jump to a section');
      const topRow = document.createElement('div'); topRow.className='siw-shortcuts-title';
      const title = document.createElement('strong');title.textContent='Jump to a section';
      const showAll = document.createElement('button');showAll.type='button';showAll.className='siw-show-all';showAll.textContent='Show all';
      topRow.append(title,showAll);bar.appendChild(topRow);
      const chips = document.createElement('div');chips.className='siw-shortcut-chips';
      for (const x of validTargets) {
        const btn=document.createElement('button');btn.type='button';btn.className='siw-shortcut-chip';btn.textContent=x.label;
        btn.addEventListener('click', () => {
          if (pageName === 'leaders.html') {
            if (x.el.id === 'all-political-leaders') document.querySelector('[data-siw-leader-view="senate"]')?.click();
            else if (x.el.id === 'featured-leaders') document.querySelector('[data-siw-leader-view="featured"]')?.click();
          }
          setFoldOpen(x.el,true);
          requestAnimationFrame(() => x.el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'}));
        });chips.appendChild(btn);
      }
      bar.appendChild(chips);
      let allVisible=false;
      showAll.addEventListener('click',()=>{
        allVisible=!allVisible;
        for(const x of validTargets) if(x.el.classList.contains('siw-fold')) setFoldOpen(x.el,allVisible);
        for(const item of paginated) (allVisible?item.expand:item.compact)();
        showAll.textContent=allVisible?'Compact view':'Show all';
        showAll.setAttribute('aria-pressed',String(allVisible));
      });
      main.insertBefore(bar, mainKids[0]?.nextSibling || main.firstChild);
    }
    // Allow deep links to reach collapsed content (e.g. shared page URLs).
    function revealHash() {
      if (!location.hash || location.hash.length < 2) return;
      let el; try {el=document.querySelector(location.hash);} catch(e) {return;}
      let parent=el;
      while(parent && parent!==main) {if(parent.classList?.contains('siw-fold'))setFoldOpen(parent,true);parent=parent.parentElement;}
    }
    revealHash(); window.addEventListener('hashchange',revealHash);
    // Non-intrusive return-to-top control for long research pages.
    const topBtn=document.createElement('button');topBtn.type='button';topBtn.id='siw-back-to-top';
    topBtn.className='siw-back-to-top';topBtn.textContent='↑';topBtn.setAttribute('aria-label','Back to top');topBtn.title='Back to top';topBtn.hidden=true;
    topBtn.addEventListener('click',()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
    document.body.appendChild(topBtn);
    let ticking=false;
    function updateTop() {topBtn.hidden=window.scrollY<500; ticking=false;}
    window.addEventListener('scroll',()=>{if(!ticking){requestAnimationFrame(updateTop);ticking=true;}},{passive:true});
    updateTop();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',ready,{once:true}); else ready();
})();
