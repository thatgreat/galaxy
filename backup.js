// Sao lưu mọi dữ liệu ra một tệp, và khôi phục từ tệp đó.
(() => {
  const say = (text) => { $('backup-message').textContent = text; };
  const encode = async (file) => file && { type: file.type, data: await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result.split(',')[1]);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(new Blob([file.bytes]));
  }) };
  const decode = (file) => file && { type: file.type, bytes: Uint8Array.from(atob(file.data), (c) => c.charCodeAt(0)).buffer };

  $('backup-save').onclick = async () => {
    try {
      const awards = await Promise.all((await Awards.all()).map(async (a) => ({ ...a, file: await encode(a.file) })));
      const json = JSON.stringify({ app: 'mehao', version: 1, songs: Music.load(), review: Review.load(), awards });
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      el('a', { href: url, download: `galaxy-${dayKey(new Date())}.json` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      say('Đã tạo tệp sao lưu. Hãy cất tệp ở nơi khác ngoài máy này.');
    } catch { say('Không tạo được tệp sao lưu.'); }
  };

  // Tệp có thể bị sửa hoặc không phải của ứng dụng, nên chỉ nhận đúng những trường đã biết.
  function read(text) {
    const d = JSON.parse(text);
    if (d.app !== 'mehao' || d.version !== 1) throw new Error('not a backup');
    const str = (v) => { if (typeof v !== 'string') throw new Error('bad text'); return v; };
    return {
      songs: d.songs.map((s) => ({ id: str(s.id), name: str(s.name), link: s.link ? Music.parseLink(str(s.link)) : null })),
      review: Object.fromEntries(Object.entries(d.review).filter(([k]) => /^\d{4}-\d\d-\d\d$/.test(k)).map(([k, day]) =>
        [k, Object.fromEntries(Review.ITEMS.filter((i) => Number.isFinite(day[i.id])).map((i) => [i.id, day[i.id]]))])),
      awards: d.awards.map((a) => {
        if (a.file && !Awards.TYPES.includes(a.file.type)) throw new Error('bad file');
        const award = { id: str(a.id), created: Number(a.created) || 0, title: str(a.title), file: a.file ? decode(a.file) : null };
        for (const field of ['name', 'date', 'year', 'kind', 'note']) if (a[field]) award[field] = str(a[field]);
        return award;
      }),
    };
  }

  $('backup-file').onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    let data;
    try { data = read(await file.text()); } catch { return say('Tệp này không phải bản sao lưu của Galaxy.'); }
    try {
      // Gộp vào dữ liệu đang có. Khi trùng thì lấy bản trong tệp.
      await Awards.putAll(data.awards);
      const ids = new Set(data.songs.map((s) => s.id));
      const ok = Music.save([...data.songs, ...Music.load().filter((s) => !ids.has(s.id))]) && Review.save({ ...Review.load(), ...data.review });
      if (!ok) throw new Error('full');
      dispatchEvent(new Event('storage'));
      dispatchEvent(new Event('mehao-restored'));
      say(`Đã khôi phục ${data.songs.length} bài hát, ${Object.keys(data.review).length} ngày đánh giá và ${data.awards.length} thành tích.`);
    } catch { say('Khôi phục chưa xong vì máy không lưu được hết dữ liệu.'); }
  };
})();
