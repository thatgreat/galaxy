// Phát nhạc ngay trong ứng dụng bằng trình phát nhúng của YouTube.
// YouTube yêu cầu trình phát phải hiện rõ, tối thiểu 200 x 200 px, nên không ẩn khung hình.
const Player = (() => {
  // Trang xem trước trong Claude và tệp mở trực tiếp không nhúng được YouTube: link sẽ mở YouTube Music như thường.
  const allowed = !window.claude && /^https?:$/.test(location.protocol);
  const videoId = (link) => new URL(link).searchParams.get('v');
  let api = false, failed = !allowed, player = null, ready = false, current = null, onEnd = null;

  if (allowed) {
    // Bấm nghe trước khi trình phát tải xong thì bài sẽ phát ngay khi tải xong.
    window.onYouTubeIframeAPIReady = () => { api = true; if (current && !player) create(videoId(current.link)); };
    document.head.append(el('script', { src: 'https://www.youtube.com/iframe_api', onerror: () => { failed = true; if (current) showError(); } }));
  }

  // Trả về false khi không phát được ở đây, để link tự mở ra ngoài.
  function play(song, ended = null) {
    const id = videoId(song.link);
    if (failed || !id) return false;
    current = song;
    onEnd = ended;
    $('player-title').textContent = song.name;
    $('player-error').replaceChildren();
    $('player').hidden = false;
    document.body.classList.add('playing');
    if (ready) player.loadVideoById(id);
    else if (api && !player) create(id);
    return true;
  }

  function showError() {
    $('player-error').replaceChildren('Bài này không phát được ở đây. ', el('a', { href: current.link, target: '_blank', rel: 'noopener', textContent: 'Mở trong YouTube Music' }));
  }

  function create(id) {
    player = new YT.Player('player-frame', {
      width: '100%', height: '100%', videoId: id,
      playerVars: { autoplay: 1, playsinline: 1, rel: 0 },
      events: {
        onReady: () => {
          ready = true;
          if (!current) return player.stopVideo();
          if (videoId(current.link) !== id) player.loadVideoById(videoId(current.link));
          else player.playVideo();
        },
        onStateChange: (e) => { if (e.data === YT.PlayerState.ENDED && current && onEnd) onEnd(); },
        onError: () => { if (current) showError(); },
      },
    });
  }

  function close() {
    if (ready) player.stopVideo();
    current = onEnd = null;
    $('player').hidden = true;
    document.body.classList.remove('playing');
  }

  $('player-close').onclick = close;
  return { play, close, isPlaying: (link) => Boolean(current) && current.link === link };
})();
