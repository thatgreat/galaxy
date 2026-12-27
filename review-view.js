// Màn hình Đánh giá.
(() => {
  const WEEK = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  let days = Review.load();
  let shown = dayKey(new Date());
  const toDate = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };

  function put(id, value) {
    const day = { ...days[shown] };
    if (value === undefined) delete day[id]; else day[id] = value;
    days = { ...days, [shown]: day };
    $('review-message').textContent = Review.save(days) ? '' : 'Máy không cho lưu. Hãy tắt chế độ duyệt web riêng tư rồi thử lại.';
    render();
  }

  function control(item, value) {
    if (item.options) {
      return el('div', { className: 'choices' }, ...item.options.map(([text, v]) => {
        const b = el('button', { type: 'button', textContent: text, id: `${item.id}-${v}`, onclick: () => put(item.id, value === v ? undefined : v) });
        b.setAttribute('aria-pressed', value === v);
        return b;
      }));
    }
    const step = (n) => () => put(item.id, Math.min(1440, Math.max(0, (value || 0) + n)));
    // Số lấy từ Cài đặt của iPad thường lẻ, nên cho gõ thẳng.
    if (item.typed) {
      const input = el('input', { type: 'number', id: item.id + '-minutes', min: 0, max: 1440, inputMode: 'numeric', placeholder: 'Số phút', value: value === undefined ? '' : value, label: 'Số phút, ' + item.name });
      if (value !== undefined && !Review.met(item, value)) input.className = 'over';
      input.onchange = () => put(item.id, input.value === '' ? undefined : Math.min(1440, Math.max(0, Math.round(Number(input.value)))));
      return el('div', { className: 'minutes' }, input, 'phút');
    }
    const text = el('strong', { textContent: value === undefined ? 'Chưa ghi' : value + ' phút' });
    if (value !== undefined && !Review.met(item, value)) text.className = 'over';
    return el('div', { className: 'minutes' },
      el('button', { type: 'button', className: 'quiet', id: item.id + '-less', textContent: '−15', label: 'Bớt 15 phút, ' + item.name, onclick: step(-15) }),
      text,
      el('button', { type: 'button', className: 'quiet', id: item.id + '-more', textContent: '+15', label: 'Thêm 15 phút, ' + item.name, onclick: step(15) }));
  }

  // Chỉ là thời gian mở ứng dụng này. Trang web không đọc được tổng thời gian của cả iPad.
  function showUsage() {
    const minutes = Math.floor(Usage.seconds(shown) / 60);
    $('usage').textContent = 'Tự đếm: riêng Galaxy đã mở ' + minutes + ' phút trên máy này.';
  }

  function render() {
    const focused = document.activeElement && document.activeElement.id;
    const today = dayKey(new Date());
    const date = toDate(shown);
    const day = days[shown] || {};
    $('review-title').textContent = shown === today ? 'Đánh giá hôm nay' : 'Đánh giá';
    $('review-date').textContent = date.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric', year: 'numeric' });
    $('review-next').disabled = shown >= today;
    $('review-score').textContent = `Đã đạt ${Review.score(day)} trên ${Review.ITEMS.length} mục.`;
    $('review-items').replaceChildren(...Review.ITEMS.map((item) => el('li', {},
      el('div', { className: 'name' }, item.name, el('small', { textContent: item.note }), ...(item.id === 'screen' ? [el('small', { id: 'usage' })] : [])), control(item, day[item.id]))));
    showUsage();
    const monday = addDays(date, -((date.getDay() + 6) % 7));
    $('review-week').replaceChildren(...WEEK.map((name, i) => {
      const key = dayKey(addDays(monday, i));
      const logged = days[key] && Object.keys(days[key]).length > 0;
      const n = logged ? Review.score(days[key]) : 0;
      const bar = el('span', { className: 'bar' });
      bar.style.height = 8 + n * 20 + 'px';
      const b = el('button', { type: 'button', id: 'day-' + i, disabled: key > today, label: `${name}: ${logged ? n + ' mục đạt' : 'chưa ghi'}`, onclick: () => { shown = key; render(); } },
        el('strong', { textContent: logged ? n : '–' }), bar, el('span', { textContent: name }));
      if (logged) b.classList.add('logged');
      if (key === shown) b.setAttribute('aria-current', 'date');
      return b;
    }));
    if (focused && $(focused)) $(focused).focus();
  }

  const move = (n) => () => { shown = dayKey(addDays(toDate(shown), n)); render(); };
  $('review-prev').onclick = move(-1);
  $('review-next').onclick = move(1);
  // Ứng dụng có thể mở qua đêm: khi quay lại vào ngày mới thì chuyển sang ngày mới.
  let lastToday = shown;
  addEventListener('visibilitychange', () => {
    const today = dayKey(new Date());
    if (!document.hidden && today !== lastToday) { lastToday = today; shown = today; render(); }
  });
  addEventListener('usage', showUsage);
  addEventListener('storage', () => { days = Review.load(); render(); });
  render();
})();
