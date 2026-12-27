// Danh sách video của một kênh và khung xem ngay trong ứng dụng, dùng chung cho Học tập và Giải trí.
// prefix: phần đầu id của các phần tử trên trang; channel: mã kênh trong api/video-kenh.js.
// mayWatch trả về false thì không mở video; onState báo trạng thái phát.
function videoView({ prefix, hash, channel, linkOut = true, mayWatch = () => true, onState = () => {} }) {
  const part = (name) => $(prefix + '-' + name);
  const say = (...content) => part('message').replaceChildren(...content);
  const outside = (href, textContent) => el('a', { href, target: '_blank', rel: 'noopener', textContent });
  const clock = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

  let videos = null, player = null, ready = false, current = null;

  // --- Xem video ---
  function watch(video) {
    if (!mayWatch()) return;
    current = video;
    Player.close();
    part('player').hidden = false;
    part('title').textContent = video.title;
    part('player').scrollIntoView({ block: 'start' });
    say();
    if (ready) player.load(video.id);
    else if (!player) create(video.id);
    render();
  }

  function create(first) {
    player = Embed.create(part('frame'), first, { autoplay: 1, playsinline: 1, rel: 0, hl: 'vi', cc_load_policy: 1, cc_lang_pref: 'vi' }, {
      onReady: () => {
        ready = true;
        if (!current) player.stop();
        else if (current.id !== first) player.load(current.id);
      },
      onStateChange: (state) => { if (state === Embed.State.PLAYING) Player.close(); onState(state); },
      onCaptions: translate,
      onError: () => { if (current) say('Video này không xem được ở đây. ', linkOut ? outside('https://www.youtube.com/watch?v=' + current.id, 'Xem trên YouTube') : 'Hãy chọn video khác.'); },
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
    onState(Embed.State.PAUSED);
    if (ready) player.stop();
    part('player').hidden = true;
    render();
  }

  // Gỡ hẳn khung phát, kể cả khi đang xem toàn màn hình.
  function shut() {
    if (player) player.destroy();
    player = null;
    ready = false;
    close();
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
    const match = matcher(part('search').value);
    const found = videos.filter((v) => match(v.title + ' ' + v.original));
    const cards = (items) => el('div', { className: 'cards' }, ...items.map(card));
    const vietnamese = (v) => v.vietnamese || v.original === v.title && /[ăâđêôơưạ-ỹ]/i.test(v.title);
    const group = (name, items) => (items.length ? [el('h3', { textContent: name + ' (' + items.length + ')' }), cards(items)] : []);
    // Kênh tiếng Việt thì không cần chia nhóm theo tiếng.
    part('list').replaceChildren(...(videos.every(vietnamese)
      ? [cards(found)]
      : [...group('Có tên tiếng Việt', found.filter(vietnamese)), ...group('Tên tiếng Anh', found.filter((v) => !vietnamese(v)))]));
    if (!found.length) part('list').append(el('p', { textContent: 'Không thấy video nào khớp. Hãy thử từ khác, hoặc gõ bằng tiếng Anh.' }));
  }

  let loading = false;
  async function load() {
    if (videos || loading) return;
    if (!Player.allowed) return say('Bản này không xem được video. Hãy mở ', outside('https://galaxy-gia-dinh.vercel.app/' + hash, 'ứng dụng chính thức'), '.');
    loading = true;
    say('Đang tải danh sách video…');
    try {
      const reply = await fetch('api/video-kenh?mon=' + channel);
      if (!reply.ok) throw new Error(reply.status);
      videos = await reply.json();
      say();
      part('search').hidden = false;
      render();
    } catch {
      say(navigator.onLine ? 'Chưa tải được danh sách video. ' : 'Không có mạng nên chưa tải được video. ',
        el('button', { type: 'button', className: 'quiet', textContent: 'Thử lại', onclick: load }));
    }
    loading = false;
  }

  function route() {
    if (location.hash === hash) load();
    else if (current) close();
  }

  part('search').oninput = render;
  part('close').onclick = close;
  addEventListener('hashchange', route);
  route();
  return { shut };
}
