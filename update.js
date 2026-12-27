// Ứng dụng cài trên iPad thường mở lại đúng trang cũ mà không tải lại.
// Mỗi khi được mở lên, hỏi máy chủ có bản mới không rồi tự tải lại nếu đang rảnh.
(() => {
  if (window.claude || !/^https?:$/.test(location.protocol)) return;
  let mine = null;

  const busy = () => document.body.classList.contains('playing') || !$('learn-player').hidden || !$('fun-player').hidden || !$('award-form').hidden
    || document.querySelector('dialog[open]') || $('edit-name') || $('picker').hasChildNodes() || document.activeElement.matches('input, select');

  async function check() {
    let latest;
    try { latest = (await (await fetch('api/phien-ban')).json()).version; } catch { return; }
    if (!latest) return;
    if (!mine) mine = latest;
    if (latest === mine) return;
    if (busy()) $('update').hidden = false;
    else location.reload();
  }

  $('update-now').onclick = () => location.reload();
  addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  setInterval(() => { if (!document.hidden) check(); }, 10 * 60 * 1000);
  check();
})();
