// Lưu chung Đánh giá giữa các máy. Máy vẫn ghi vào bộ nhớ của mình trước, rồi mới gửi lên khi có mạng.
(() => {
  if (window.claude || !/^https?:$/.test(location.protocol)) return;
  const URL_API = 'api/danh-gia';
  const KEY = 'mehao.the-gia-dinh';
  const BATCH = 1000;
  const token = () => localStorage.getItem(KEY);
  const visible = () => !document.hidden && location.hash === '#danh-gia';

  const ERRORS = {
    bad_code: 'Mã cần ít nhất 6 ký tự.',
    wrong_code: 'Mã chưa đúng. Hãy thử lại.',
    too_many: 'Đã nhập mã quá nhiều lần. Hãy thử lại sau một giờ.',
  };

  async function post(body) {
    const reply = await fetch(URL_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token() && { Authorization: 'Bearer ' + token() }) },
      body: JSON.stringify(body),
    });
    const data = await reply.json();
    if (!reply.ok) throw Object.assign(new Error(data.error), { code: data.error });
    return data;
  }

  const show = (...content) => $('review-share').replaceChildren(...content);
  const status = (text) => show(el('small', { textContent: text }));

  // --- Mã gia đình ---
  function form(create) {
    const input = el('input', { id: 'family-code', autocomplete: 'off', maxLength: 100 });
    const error = el('p', { className: 'error' });
    const node = el('form', {},
      el('p', { textContent: create
        ? 'Đặt mã gia đình để máy nào trong nhà cũng xem được đánh giá. Mã cần ít nhất 6 ký tự, nhập một lần trên mỗi máy.'
        : 'Nhập mã gia đình để xem đánh giá chung trên máy này.' }),
      el('label', {}, 'Mã gia đình', input),
      el('button', { className: 'primary', textContent: create ? 'Đặt mã' : 'Kết nối' }), error);
    node.onsubmit = async (e) => {
      e.preventDefault();
      const code = input.value.trim();
      if (code.length < 6) { error.textContent = ERRORS.bad_code; return; }
      try {
        const reply = await post({ action: create ? 'create' : 'join', code });
        localStorage.setItem(KEY, reply.token);
        status('Đang lưu chung…');
        sync();
      } catch (err) {
        // Máy khác vừa đặt mã trước, hoặc mã đã được xóa: hỏi lại từ đầu.
        if (err.code === 'exists' || err.code === 'no_code') return ask();
        error.textContent = ERRORS[err.code] || 'Chưa kết nối được. Hãy thử lại.';
      }
    };
    show(node);
  }

  async function ask() {
    try {
      const reply = await fetch(URL_API);
      if (reply.ok) form(!(await reply.json()).ready);
    } catch { /* mất mạng: lần mở sau hỏi lại */ }
  }

  // --- Gửi và nhận ---
  let running = false, again = false, timer = null;

  async function sync() {
    if (!token()) return;
    if (running) { again = true; return; }
    running = true;
    try {
      let left;
      do {
        const changes = Review.changes();
        const batch = changes.slice(0, BATCH);
        const { all } = await post({ action: 'sync', changes: batch });
        if (!Review.merge(all, batch)) throw new Error('full');
        left = changes.length - batch.length;
      } while (left > 0);
      dispatchEvent(new Event('review-synced'));
      const now = new Date();
      status('Đã lưu chung lúc ' + now.getHours() + ':' + String(now.getMinutes()).padStart(2, '0') + '.');
    } catch (e) {
      if (e.code === 'not_joined') { localStorage.removeItem(KEY); ask(); }
      else status('Đã ghi trên máy này, chưa lưu chung được. Ứng dụng sẽ tự thử lại.');
    }
    running = false;
    if (again) { again = false; sync(); }
  }

  function wake() {
    if (token()) sync();
    else if (visible() && !$('family-code')) ask();
  }

  addEventListener('review-changed', () => { clearTimeout(timer); timer = setTimeout(sync, 800); });
  addEventListener('online', wake);
  addEventListener('hashchange', () => { if (visible()) wake(); });
  addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  // Đang mở màn hình Đánh giá thì cứ 30 giây lấy phần máy khác vừa ghi.
  setInterval(() => { if (visible() && token()) sync(); }, 30000);
  wake();
})();
