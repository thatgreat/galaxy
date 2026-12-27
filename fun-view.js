// Màn hình Giải trí: xem video của một kênh, mỗi lượt có hạn giờ rồi phải nghỉ.
(() => {
  const WATCH = 10 * 60; // số giây được xem trong một lượt
  const REST = 60 * 60; // số giây phải nghỉ trước lượt sau
  const KEY = 'mehao.fun';
  const now = () => Date.now() / 1000;
  const clock = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

  // used: số giây đã xem trong lượt này; last: lần xem gần nhất. Lưu trên máy nên đóng mở lại không được đếm lại từ đầu.
  function load() {
    let turn;
    try { turn = JSON.parse(localStorage.getItem(KEY)); } catch { /* dữ liệu hỏng thì bắt đầu lượt mới */ }
    return turn && turn.used >= 0 && now() - turn.last < REST ? turn : { used: 0, last: now() };
  }

  let turn = load();
  const over = () => turn.used >= WATCH;
  let since = 0; // lúc bắt đầu tính giây đang xem, 0 là không xem

  function count() {
    if (!since) return;
    // Máy ngủ giữa chừng thì không tính cả thời gian ngủ.
    const seconds = Math.min(Math.max(now() - since, 0), 65);
    since = now();
    turn = load();
    turn = { used: turn.used + seconds, last: now() };
    try { localStorage.setItem(KEY, JSON.stringify(turn)); } catch { /* máy không cho lưu thì vẫn đếm tới khi đóng trang */ }
    if (over()) finish();
  }

  function finish() {
    since = 0;
    view.shut();
    show();
    $('fun-over').showModal();
  }

  function show() {
    const locked = over();
    $('fun-open').hidden = locked;
    $('fun-locked').hidden = !locked;
    $('fun-left').textContent = 'Còn ' + clock(Math.max(0, Math.ceil(WATCH - turn.used))) + ' để xem';
    const again = new Date((turn.last + REST) * 1000);
    for (const text of document.querySelectorAll('.fun-again')) text.textContent = 'Nghỉ một lát nhé, ' + again.getHours() + ':' + String(again.getMinutes()).padStart(2, '0') + ' xem tiếp được.';
  }

  const view = videoView({
    prefix: 'fun', hash: '#giai-tri', channel: 'giai-tri', linkOut: false,
    mayWatch: () => { turn = load(); show(); return !over(); },
    onState: (state) => {
      count();
      since = state === Embed.State.PLAYING && !over() ? now() : 0;
    },
  });

  $('fun-study').onclick = () => { $('fun-over').close(); location.hash = '#hoc-tap'; };
  setInterval(() => {
    count();
    if (!since) turn = load();
    show();
  }, 1000);
  show();
})();
