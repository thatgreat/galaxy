// Dữ liệu Đánh giá: mỗi ngày một bản ghi { mã mục: giá trị }.
const Review = (() => {
  const KEY = 'mehao.review';
  const THREE = [['Đủ', 2], ['Một phần', 1], ['Chưa', 0]];
  const ITEMS = [
    { id: 'homework', name: 'Làm bài tập', note: 'Bài trên lớp và bài về nhà', options: THREE },
    { id: 'screen', name: 'Xem tivi, dùng điện thoại, iPad', note: 'Mức đã thống nhất: tối đa 90 phút', max: 90 },
    { id: 'sleep', name: 'Ngủ đúng giờ, không để máy trong phòng', note: 'Ghi vào buổi tối', options: [['Có', 2], ['Không', 0]] },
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
  function save(days) {
    try { localStorage.setItem(KEY, JSON.stringify(days)); return true; } catch { return false; }
  }
  return { ITEMS, met, score, load, save };
})();
