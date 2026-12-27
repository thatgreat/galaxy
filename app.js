// Chuyển giữa các màn hình và cài chế độ dùng khi mất mạng.
(() => {
  const VIEWS = ['nhac', 'hoc-tap', 'danh-gia', 'thanh-tich', 'giai-tri', 'sao-luu'];
  function route() {
    const id = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'nhac';
    for (const v of VIEWS) $('view-' + v).hidden = v !== id;
    for (const a of document.querySelectorAll('nav a')) {
      if (a.hash === '#' + id) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    scrollTo(0, 0);
  }
  addEventListener('hashchange', route);
  route();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js');
})();
