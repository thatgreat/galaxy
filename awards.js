// Dữ liệu Thành tích, lưu trong IndexedDB vì có kèm ảnh.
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

  // Năm học Việt Nam bắt đầu từ tháng 8.
  function schoolYear(date) {
    const y = date.getMonth() >= 7 ? date.getFullYear() : date.getFullYear() - 1;
    return `${y}–${y + 1}`;
  }

  // Ảnh chụp được thu nhỏ còn tối đa 2000 px và chuyển sang JPEG. PDF giữ nguyên. Trả về { type, bytes }.
  async function prepare(file) {
    if (file.type === 'application/pdf') {
      if (file.size > 15e6) throw new Error('Tệp PDF lớn quá 15 MB.');
      return { type: file.type, bytes: await file.arrayBuffer() };
    }
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode().catch(() => { throw new Error('Không mở được tệp này. Hãy chọn ảnh hoặc PDF.'); });
      const scale = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      const g = canvas.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, canvas.width, canvas.height);
      g.drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.85));
      if (!blob) throw new Error('Không đọc được ảnh này.');
      return { type: blob.type, bytes: await blob.arrayBuffer() };
    } finally { URL.revokeObjectURL(url); }
  }

  return { TYPES, all, put, putAll, remove, schoolYear, prepare };
})();
