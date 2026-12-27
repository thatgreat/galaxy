// Dữ liệu Thành tích nổi bật: name (tên), title (thành tích), date (ngày, dạng 2026-12-27).
// Mục ghi trước đây còn có năm học, loại, ghi chú và ảnh. Màn hình không hiện nữa nhưng vẫn giữ lại.
// Lưu trong IndexedDB vì các mục cũ có kèm ảnh.
const Awards = (() => {
  const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  const open = new Promise((resolve, reject) => {
    const req = indexedDB.open('mehao', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('awards', { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  open.catch(() => {});

  async function run(mode, work) {
    const db = await open;
    return new Promise((resolve, reject) => {
      const tx = db.transaction('awards', mode);
      const req = work(tx.objectStore('awards'));
      tx.oncomplete = () => resolve(req && req.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  }
  const all = () => run('readonly', (s) => s.getAll());
  const put = (award) => run('readwrite', (s) => { s.put(award); });
  const putAll = (list) => run('readwrite', (s) => { list.forEach((a) => s.put(a)); });
  const remove = (id) => run('readwrite', (s) => { s.delete(id); });

  return { TYPES, all, put, putAll, remove };
})();
