// Phát nhạc ngay trong ứng dụng bằng trình phát nhúng của YouTube.
// YouTube yêu cầu trình phát phải hiện rõ, tối thiểu 200 x 200 px, nên không ẩn khung hình.
const Player = (() => {
  // Trang xem trước trong Claude và tệp mở trực tiếp không nhúng được YouTube: link sẽ mở YouTube Music như thường.
  const allowed = !window.claude && /^https?:$/.test(location.protocol);
  const videoId = (link) => new URL(link).searchParams.get('v');
  let api = false, failed = false, seeking = false, player = null, ready = false, current = null, list = null, skip = null;
  const waiting = [];

  if (allowed) {
    // Bấm nghe trước khi trình phát tải xong thì bài sẽ phát ngay khi tải xong.
    window.onYouTubeIframeAPIReady = () => { api = true; if (current && !player) create(videoId(current.link)); for (const w of waiting) w.done(); };
    document.head.append(el('script', { src: 'https://www.youtube.com/iframe_api', onerror: () => { failed = true; if (current) showError(); for (const w of waiting) w.error(); } }));
  }

  // Cho màn hình khác dùng chung thư viện trình phát của YouTube.
  function whenReady(done, error) {
    if (api) done();
    else if (failed || !allowed) error();
    else waiting.push({ done, error });
  }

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
    if (failed) showError();
    else if (ready) player.loadVideoById(id);
    else if (api && !player) create(id);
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
  }

  setInterval(() => {
    if (ready && current && !seeking) showTime(player.getCurrentTime() || 0, player.getDuration() || 0);
  }, 500);

  $('player-toggle').onclick = () => { if (ready) playing ? player.pauseVideo() : player.playVideo(); };
  $('player-seek').oninput = () => { seeking = true; $('player-time').textContent = clock($('player-seek').value) + ' / ' + clock($('player-seek').max); };
  $('player-seek').onchange = () => { seeking = false; if (ready) player.seekTo(Number($('player-seek').value), true); };

  function showError() {
    $('player-error').replaceChildren('Bài này không phát được ở đây. ', el('a', { href: current.link, target: '_blank', rel: 'noopener', textContent: 'Mở trong YouTube Music' }));
  }

  function create(id) {
    player = new YT.Player('player-frame', {
      width: '100%', height: '100%', videoId: id,
      playerVars: { autoplay: 1, playsinline: 1, rel: 0, controls: 0 },
      events: {
        onReady: () => {
          ready = true;
          if (!current) return player.stopVideo();
          if (videoId(current.link) !== id) player.loadVideoById(videoId(current.link));
          else player.playVideo();
        },
        onStateChange: (e) => {
          showPlaying(e.data === YT.PlayerState.PLAYING || e.data === YT.PlayerState.BUFFERING);
          if (e.data === YT.PlayerState.ENDED && current && list && list.has(1)) list.go(1);
        },
        // Bài bị chặn nhúng: báo lỗi rồi tự sang bài kế tiếp sau 5 giây.
        onError: () => {
          if (!current) return;
          showError();
          clearTimeout(skip);
          skip = setTimeout(() => { if (list && list.has(1)) list.go(1); }, 5000);
        },
      },
    });
  }

  function close() {
    if (!current) return;
    if (ready) player.stopVideo();
    clearTimeout(skip);
    current = list = null;
    $('player').hidden = true;
    document.body.classList.remove('playing');
    changed();
  }

  $('player-close').onclick = close;
  return { allowed, whenReady, canPlay, play, refresh, close, isPlaying: (link) => Boolean(current) && current.link === link };
})();
