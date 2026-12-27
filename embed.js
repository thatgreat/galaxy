// Trình phát nhúng của YouTube, chỉ dùng địa chỉ youtube-nocookie.com để chạy được trên máy đã chặn youtube.com.
// Thư viện IFrame API của YouTube phải tải từ youtube.com, nên ở đây nhắn thẳng cho khung phát bằng đúng loại tin
// mà thư viện đó dùng. YouTube không ghi cách nhắn tin này trong tài liệu, nên có thể phải sửa nếu họ thay đổi.
const Embed = (() => {
  const HOST = 'https://www.youtube-nocookie.com';
  const State = { ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3 };
  const WAIT = 15000;
  let count = 0;

  // Thay phần tử holder bằng khung phát. events: onReady, onStateChange(state), onCaptions, onError, onBlocked.
  function create(holder, videoId, params, events) {
    const id = 'khung-' + (++count);
    const captions = { tracklist: [] };
    let time = 0, duration = 0, connected = false;
    const frame = el('iframe', {
      id: holder.id, title: 'Trình phát YouTube', allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture', allowFullscreen: true,
      referrerPolicy: 'strict-origin-when-cross-origin',
      src: HOST + '/embed/' + videoId + '?' + new URLSearchParams({ ...params, enablejsapi: 1, origin: location.origin }),
    });
    frame.width = frame.height = '100%';

    const send = (message) => frame.contentWindow && frame.contentWindow.postMessage(JSON.stringify({ ...message, id, channel: 'widget' }), HOST);
    const command = (func, ...args) => send({ event: 'command', func, args });

    function receive(e) {
      if (e.origin !== HOST || e.source !== frame.contentWindow) return;
      let data;
      try { data = JSON.parse(e.data); } catch { return; }
      const info = data.info;
      if (!connected) {
        connected = true;
        clearInterval(hello);
        clearTimeout(limit);
        for (const name of ['onStateChange', 'onError', 'onApiChange']) command('addEventListener', name);
      }
      if ((data.event === 'initialDelivery' || data.event === 'infoDelivery') && info) {
        if (typeof info.currentTime === 'number') time = info.currentTime;
        if (typeof info.duration === 'number') duration = info.duration;
      } else if (data.event === 'apiInfoDelivery' && info && info.captions) Object.assign(captions, info.captions);
      else if (data.event === 'onReady') events.onReady();
      else if (data.event === 'onStateChange') events.onStateChange(info);
      else if (data.event === 'onApiChange' && events.onCaptions) events.onCaptions();
      else if (data.event === 'onError') events.onError(info);
    }

    function destroy() {
      clearInterval(hello);
      clearTimeout(limit);
      removeEventListener('message', receive);
      frame.replaceWith(el('div', { id: holder.id }));
    }

    addEventListener('message', receive);
    holder.replaceWith(frame);
    // Khung phát chỉ trả lời sau khi tải xong. Chờ quá lâu nghĩa là địa chỉ này bị chặn hoặc mất mạng.
    const hello = setInterval(() => send({ event: 'listening' }), 250);
    const limit = setTimeout(() => { destroy(); events.onBlocked(); }, WAIT);

    return {
      destroy,
      load: (video) => { time = duration = 0; captions.tracklist = []; command('loadVideoById', video); },
      play: () => command('playVideo'),
      pause: () => command('pauseVideo'),
      stop: () => command('stopVideo'),
      seek: (seconds) => { time = seconds; command('seekTo', seconds, true); },
      time: () => time,
      duration: () => duration,
      tracks: () => captions.tracklist || [],
      setTrack: (track) => command('setOption', 'captions', 'track', track),
    };
  }

  const blockedText = () => (navigator.onLine
    ? 'Chưa kết nối được với trình phát. Có thể máy này đang chặn YouTube: bố mẹ hãy cho phép địa chỉ youtube-nocookie.com và googlevideo.com, rồi thử lại.'
    : 'Không có mạng nên chưa phát được.');

  return { create, State, blockedText };
})();
