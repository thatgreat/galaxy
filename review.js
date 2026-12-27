// Dữ liệu Đánh giá: mỗi ngày một bản ghi { mã mục: giá trị }.
const Review = (() => {
  const KEY = 'mehao.review';
  const THREE = [['Đủ', 2], ['Một phần', 1], ['Chưa', 0]];
  const ITEMS = [
    { id: 'homework', name: 'Làm bài tập', note: 'Bài trên lớp và bài về nhà', options: THREE },
    { id: 'screen', name: 'Tổng thời gian dùng iPad', note: 'Mức đã thống nhất: tối đa 90 phút', max: 90 },
    { id: 'sleep', name: 'Dậy đi học đúng giờ', note: 'Ghi vào buổi sáng', options: [['Có', 2], ['Không', 0]] },
    { id: 'chores', name: 'Việc nhà được giao', note: 'Rửa bát, gấp quần áo', options: THREE },
    { id: 'active', name: 'Đọc sách hoặc vận động', note: 'Mục tiêu: ít nhất 30 phút', min: 30 },
  ];

  // Mục chưa ghi thì chưa tính là đạt.
  function met(item, value) {
    if (value === undefined) return false;
    if (item.options) return value === 2;
    return item.max !== undefined ? value <= item.max : value >= item.min;
  }
  const score = (day) => ITEMS.filter((i) => met(i, (day || {})[i.id])).length;

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
  }
  // Sổ lưu chung. Mỗi ô là 'ngày:mục'; at: lúc ghi ô đó; waiting: các ô chưa gửi lên máy chủ.
  const LOG = 'mehao.review.log';
  function loadLog() {
    try { return { at: {}, waiting: {}, ...JSON.parse(localStorage.getItem(LOG)) }; } catch { return { at: {}, waiting: {} }; }
  }
  function store(days, log) {
    try {
      localStorage.setItem(KEY, JSON.stringify(days));
      localStorage.setItem(LOG, JSON.stringify(log));
      return true;
    } catch { return false; }
  }
  const cells = (days) => Object.entries(days).flatMap(([date, day]) => Object.entries(day).map(([id, value]) => [date + ':' + id, value]));

  function save(days) {
    const before = Object.fromEntries(cells(load())), after = Object.fromEntries(cells(days));
    const log = loadLog();
    for (const cell of new Set([...Object.keys(before), ...Object.keys(after)])) {
      if (before[cell] === after[cell]) continue;
      // Luôn muộn hơn bản đang có, kể cả khi đồng hồ của máy chạy chậm.
      log.at[cell] = Math.max(Date.now(), (log.at[cell] || 0) + 1);
      log.waiting[cell] = true;
    }
    if (!store(days, log)) return false;
    dispatchEvent(new Event('review-changed'));
    return true;
  }

  // Các ô cần gửi: [ô, lúc ghi, giá trị]. Ô ghi từ trước khi có lưu chung coi như cũ nhất.
  function changes() {
    const now = Object.fromEntries(cells(load()));
    const { at, waiting } = loadLog();
    const list = new Set([...Object.keys(waiting), ...Object.keys(now).filter((cell) => !at[cell])]);
    return [...list].map((cell) => [cell, at[cell] || 1, now[cell] === undefined ? null : now[cell]]);
  }

  // Nhận bản chung: { ô: [lúc ghi, giá trị] }. sent là những ô vừa gửi.
  function merge(all, sent) {
    const days = load(), log = loadLog();
    for (const [cell, at] of sent) if ((log.at[cell] || 1) === at) delete log.waiting[cell];
    for (const [cell, [at, value]] of Object.entries(all)) {
      if (log.waiting[cell]) continue; // vừa ghi thêm trong lúc gửi, lần sau sẽ gửi tiếp
      const [date, id] = cell.split(':');
      log.at[cell] = at;
      if (value === null) { if (days[date]) delete days[date][id]; }
      else days[date] = { ...days[date], [id]: value };
    }
    return store(days, log);
  }
  return { ITEMS, met, score, load, save, changes, merge };
})();
