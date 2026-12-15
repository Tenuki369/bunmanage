'use strict';
(() => {
  const menus = document.querySelectorAll('.clear-mobile');
  menus.forEach(menu => {
    menu.addEventListener('click', e => { if (e.target.closest('a')) menu.open = false; });
    menu.addEventListener('keydown', e => {
      if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
    });
    document.addEventListener('click', event => { if (!menu.contains(event.target)) menu.open = false; });
  });
  for (const record of document.querySelectorAll('[data-record]')) {
    const button = record.querySelector('[data-toggle]');
    const missing = record.querySelector('[data-state="missing"]');
    const ready = record.querySelector('[data-state="ready"]');
    button.hidden = false;
    for (const jump of document.querySelectorAll('[data-sample-jump]')) {
      jump.addEventListener('click', event => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        if (location.hash !== '#example') history.pushState(null, '', '#example');
        button.focus();
      });
    }
    button.addEventListener('click', () => {
      const isReady = ready.hidden;
      ready.hidden = !isReady;
      missing.hidden = isReady;
      button.textContent = isReady ? button.dataset.reset : button.dataset.add;
    });
  }
  const share = document.querySelector('[data-share]');
  if (share) {
    share.hidden = false;
    share.addEventListener('click', async () => {
      const url = new URL(location.pathname, location.origin).href;
      const status = document.querySelector('[data-share-status]');
      const fallback = document.querySelector('[data-share-fallback]');
      status.textContent = '';
      try {
        if (navigator.share) { await navigator.share({ title: document.title, url }); return; }
        await navigator.clipboard.writeText(url);
        status.textContent = 'Example link copied.';
      } catch (err) {
        if (err?.name === 'AbortError') return;
        fallback.hidden = false;
        const input = fallback.querySelector('input');
        input.value = url;
        input.focus();
        input.select();
        status.textContent = 'Select and copy this link.';
      }
    });
  }
})();
