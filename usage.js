// Tự đếm thời gian Galaxy hiện trên màn hình trong từng ngày, lưu trên máy: { ngày: số giây }.
const Usage = (() => {
  const KEY = 'mehao.usage';
  const KEEP = 60; // số ngày giữ lại
  let since = document.hidden ? 0 : Date.now();

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
  }

  function count() {
    if (since) {
      // Máy ngủ giữa chừng thì không tính cả thời gian ngủ.
      const seconds = Math.min(Math.max((Date.now() - since) / 1000, 0), 60);
      const days = load();
      const today = dayKey(new Date());
      days[today] = (days[today] || 0) + seconds;
      const kept = Object.keys(days).sort().slice(-KEEP);
      try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(kept.map((k) => [k, days[k]])))); } catch { /* máy không cho lưu thì bỏ qua */ }
    }
    since = document.hidden ? 0 : Date.now();
    dispatchEvent(new Event('usage'));
  }

  setInterval(count, 15000);
  addEventListener('visibilitychange', count);
  addEventListener('pagehide', count);
  return { seconds: (day) => load()[day] || 0 };
})();
