// Chuyển giữa các màn hình và cài chế độ dùng khi mất mạng.
(() => {
  const VIEWS = ['nhac', 'hoc-tap', 'danh-gia', 'thanh-tich', 'sao-luu'];
  function route() {
    const id = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'nhac';
    for (const v of VIEWS) $('view-' + v).hidden = v !== id;
    for (const a of document.querySelectorAll('nav a')) {
      if (a.hash === '#' + id) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    scrollTo(0, 0);
  }
  // Hỏi AI chạy bằng tài khoản Claude của bố mẹ nên phải nằm trên trang Claude. Trên máy tính thì mở thành cửa sổ nhỏ.
  $('ask').onclick = (e) => {
    if (window.claude || !matchMedia('(pointer: fine)').matches) return;
    e.preventDefault();
    open($('ask').href, '_blank', 'popup,noopener,width=720,height=820');
  };

  addEventListener('hashchange', route);
  route();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js');
})();
