// Màn hình Học tập: video của từng môn, xem ngay trong ứng dụng với phụ đề tiếng Việt.
// Thêm môn mới: thêm kênh vào api/video-kenh.js và một mục cùng mã vào đây.
(() => {
  const SUBJECTS = [
    { id: 'sinh-hoc', name: 'Sinh học', channel: 'Amoeba Sisters', url: 'https://www.youtube.com/@AmoebaSisters/videos' },
  ];
  const subject = SUBJECTS[0];
  const say = (...content) => $('learn-message').replaceChildren(...content);
  const outside = (href, textContent) => el('a', { href, target: '_blank', rel: 'noopener', textContent });
  const clock = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  // Bỏ dấu để gõ "te bao" vẫn thấy "Tế Bào".
  const plain = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

  let videos = null, player = null, ready = false, current = null;

  // --- Xem video ---
  function watch(video) {
    current = video;
    Player.close();
    $('learn-player').hidden = false;
    $('learn-title').textContent = video.title;
    $('learn-player').scrollIntoView({ block: 'start' });
    say();
    if (ready) player.load(video.id);
    else if (!player) create(video.id);
    render();
  }

  function create(first) {
    player = Embed.create($('learn-frame'), first, { autoplay: 1, playsinline: 1, rel: 0, hl: 'vi', cc_load_policy: 1, cc_lang_pref: 'vi' }, {
      onReady: () => {
        ready = true;
        if (!current) player.stop();
        else if (current.id !== first) player.load(current.id);
      },
      onStateChange: (state) => { if (state === Embed.State.PLAYING) Player.close(); },
      onCaptions: translate,
      onError: () => { if (current) say('Video này không xem được ở đây. ', outside('https://www.youtube.com/watch?v=' + current.id, 'Xem trên YouTube')); },
      // Bỏ khung hỏng để lần bấm sau thử lại từ đầu.
      onBlocked: () => {
        player = null;
        if (current) say(Embed.blockedText() + ' ', el('button', { type: 'button', className: 'quiet', textContent: 'Thử lại', onclick: () => { if (current) watch(current); } }));
      },
    });
  }

  // Video không có phụ đề tiếng Việt thì nhờ YouTube dịch tự động từ tiếng Anh.
  // YouTube không ghi tùy chọn này trong tài liệu, nên nếu hỏng thì chỉ mất phần dịch.
  function translate() {
    const tracks = player.tracks();
    const english = tracks.find((t) => t.languageCode.startsWith('en'));
    if (!english || tracks.some((t) => t.languageCode === 'vi')) return;
    player.setTrack({ languageCode: english.languageCode, translationLanguage: { languageCode: 'vi', languageName: 'Vietnamese' } });
  }

  function close() {
    current = null;
    if (ready) player.stop();
    $('learn-player').hidden = true;
    render();
  }

  // --- Danh sách video ---
  function card(video) {
    const open = el('button', { type: 'button', className: 'video', onclick: () => watch(video) },
      el('img', { src: 'anh-video/' + video.id, alt: '', loading: 'lazy', width: 320, height: 180 }),
      el('span', { textContent: video.title }), el('small', { textContent: clock(video.seconds) }));
    if (current && current.id === video.id) open.setAttribute('aria-current', 'true');
    return open;
  }

  function render() {
    if (!videos) return;
    const words = plain($('learn-search').value).split(/\s+/).filter(Boolean);
    const found = videos.filter((v) => words.every((w) => plain(v.title + ' ' + v.original).includes(w)));
    const group = (name, items) => (items.length ? [el('h3', { textContent: name + ' (' + items.length + ')' }), el('div', { className: 'cards' }, ...items.map(card))] : []);
    $('learn-list').replaceChildren(
      ...group('Có tên tiếng Việt', found.filter((v) => v.vietnamese)),
      ...group('Tên tiếng Anh', found.filter((v) => !v.vietnamese)));
    if (!found.length) $('learn-list').append(el('p', { textContent: 'Không thấy video nào khớp. Hãy thử từ khác, hoặc gõ bằng tiếng Anh.' }));
  }

  let loading = false;
  async function load() {
    if (videos || loading) return;
    if (!Player.allowed) return say('Bản này không xem được video. Hãy mở ', outside('https://galaxy-gia-dinh.vercel.app/#hoc-tap', 'ứng dụng chính thức'), '.');
    loading = true;
    say('Đang tải danh sách video…');
    try {
      const reply = await fetch('api/video-kenh?mon=' + subject.id);
      if (!reply.ok) throw new Error(reply.status);
      videos = await reply.json();
      say();
      $('learn-search').hidden = false;
      render();
    } catch {
      say(navigator.onLine ? 'Chưa tải được danh sách video. ' : 'Không có mạng nên chưa tải được video. ',
        el('button', { type: 'button', className: 'quiet', textContent: 'Thử lại', onclick: load }));
    }
    loading = false;
  }

  function route() {
    if (location.hash === '#hoc-tap') load();
    else if (current) close();
  }

  $('learn-subject').textContent = subject.name;
  $('learn-channel').append('Video của kênh ', outside(subject.url, subject.channel), '. Tiếng nói là tiếng Anh, phụ đề tiếng Việt tự bật.');
  $('learn-search').oninput = render;
  $('learn-close').onclick = close;
  addEventListener('hashchange', route);
  route();
})();
