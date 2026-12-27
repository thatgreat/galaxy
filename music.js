// Danh sách bài hát: dữ liệu và link, không đụng tới giao diện.
const Music = (() => {
  const KEY = 'mehao.songs';
  const QUEUE = 'mehao.queue';
  const HOSTS = ['music.youtube.com', 'www.youtube.com', 'youtube.com', 'm.youtube.com', 'youtu.be'];

  // Trả về link YouTube Music nếu text là link YouTube tới một bài hoặc danh sách phát, không thì null.
  function parseLink(text) {
    let url;
    try { url = new URL(text.trim()); } catch { return null; }
    if (!/^https?:$/.test(url.protocol) || !HOSTS.includes(url.hostname)) return null;
    const short = url.hostname === 'youtu.be' ? url.pathname.slice(1) : (url.pathname.match(/^\/shorts\/([^/]+)/) || [])[1];
    const video = short || url.searchParams.get('v');
    if (video && /^[\w-]{11}$/.test(video)) return 'https://music.youtube.com/watch?v=' + video;
    const list = url.searchParams.get('list');
    if (list && /^[\w-]+$/.test(list)) return 'https://music.youtube.com/playlist?list=' + list;
    return null;
  }

  const looksLikeLink = (text) => /^https?:\/\//i.test(text.trim());

  function read(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return Array.isArray(value) ? value : [];
    } catch { return []; }
  }

  // false khi máy không cho lưu (bộ nhớ đầy hoặc duyệt web riêng tư).
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
  }

  return {
    parseLink, looksLikeLink,
    load: () => read(KEY), save: (songs) => write(KEY, songs),
    // Mã các bài đã chọn, theo thứ tự muốn nghe.
    loadQueue: () => read(QUEUE), saveQueue: (ids) => write(QUEUE, ids),
  };
})();
