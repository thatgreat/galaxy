// Phát nhạc ngay trong ứng dụng bằng trình phát nhúng của YouTube.
// YouTube yêu cầu trình phát phải hiện rõ, tối thiểu 200 x 200 px, nên không ẩn khung hình.
const Player = (() => {
  // Trang xem trước trong Claude và tệp mở trực tiếp không nhúng được YouTube: link sẽ mở YouTube Music như thường.
  const allowed = !window.claude && /^https?:$/.test(location.protocol);
  const videoId = (link) => new URL(link).searchParams.get('v');
  let seeking = false, player = null, ready = false, current = null, list = null, skip = null;

  const canPlay = (link) => allowed && Boolean(link && videoId(link));

  // Trả về false khi không phát được trong trang, để link tự mở ra ngoài.
  // songList (nếu có) cho biết bài trước, bài sau: has(-1 hoặc 1) và go(-1 hoặc 1).
  function play(song, songList = null) {
    if (!canPlay(song.link)) return false;
    const id = videoId(song.link);
    clearTimeout(skip);
    current = song;
    list = songList;
    $('player-title').textContent = song.name;
    $('player-error').replaceChildren();
    $('player').hidden = false;
    document.body.classList.add('playing');
    showTime(0, 0);
    showPlaying(false);
    if (ready) player.load(id);
    else if (!player) create(id);
    changed();
    return true;
  }

  // Bật hoặc tắt nút Bài trước, Bài sau theo danh sách đang phát.
  function refresh() {
    $('player-prev').hidden = $('player-next').hidden = !list;
    $('player-prev').disabled = !list || !list.has(-1);
    $('player-next').disabled = !list || !list.has(1);
  }

  function changed() {
    refresh();
    dispatchEvent(new Event('player-change'));
  }

  $('player-prev').onclick = () => { if (list && list.has(-1)) list.go(-1); };
  $('player-next').onclick = () => { if (list && list.has(1)) list.go(1); };

  const clock = (seconds) => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');

  function showTime(at, total) {
    $('player-seek').max = Math.max(1, Math.floor(total));
    $('player-seek').value = at;
    $('player-seek').disabled = !total;
    $('player-seek').setAttribute('aria-valuetext', clock(at) + ' trên ' + clock(total));
    $('player-time').textContent = clock(at) + ' / ' + clock(total);
  }

  let playing = false;
  function showPlaying(on) {
    playing = on;
    $('player-toggle').textContent = on ? 'Dừng' : 'Phát';
    $('player-toggle').classList.toggle('on', on);
  }

  setInterval(() => {
    if (ready && current && !seeking) showTime(player.time(), player.duration());
  }, 500);

  $('player-toggle').onclick = () => { if (ready) playing ? player.pause() : player.play(); };
  $('player-seek').oninput = () => { seeking = true; $('player-time').textContent = clock($('player-seek').value) + ' / ' + clock($('player-seek').max); };
  $('player-seek').onchange = () => { seeking = false; if (ready) player.seek(Number($('player-seek').value)); };

  function showError() {
    $('player-error').replaceChildren('Bài này không phát được ở đây. ', el('a', { href: current.link, target: '_blank', rel: 'noopener', textContent: 'Mở trong YouTube Music' }));
  }

  function create(id) {
    player = Embed.create($('player-frame'), id, { autoplay: 1, playsinline: 1, rel: 0, controls: 0 }, {
      onReady: () => {
        ready = true;
        if (!current) return player.stop();
        if (videoId(current.link) !== id) player.load(videoId(current.link));
        else player.play();
      },
      onStateChange: (state) => {
        showPlaying(state === Embed.State.PLAYING || state === Embed.State.BUFFERING);
        if (state === Embed.State.ENDED && current && list && list.has(1)) list.go(1);
      },
      // Bài bị chặn nhúng: báo lỗi rồi tự sang bài kế tiếp sau 5 giây.
      onError: () => {
        if (!current) return;
        showError();
        clearTimeout(skip);
        skip = setTimeout(() => { if (list && list.has(1)) list.go(1); }, 5000);
      },
      // Bỏ khung hỏng để lần bấm sau thử lại từ đầu.
      onBlocked: () => {
        player = null;
        if (current) $('player-error').replaceChildren(Embed.blockedText() + ' ', el('button', { type: 'button', className: 'quiet', textContent: 'Thử lại', onclick: () => { if (current) play(current, list); } }));
      },
    });
  }

  function close() {
    if (!current) return;
    if (ready) player.stop();
    clearTimeout(skip);
    current = list = null;
    $('player').hidden = true;
    document.body.classList.remove('playing');
    changed();
  }

  $('player-close').onclick = close;
  return { allowed, canPlay, play, refresh, close, isPlaying: (link) => Boolean(current) && current.link === link };
})();
