// Vercel function: tìm video trên YouTube. Cần biến môi trường YOUTUBE_API_KEY.
const unescape = (text) => text.replace(/&(amp|lt|gt|quot|#39);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[e]);

module.exports = async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 200);
  if (!q) return res.status(400).json({ error: 'empty' });
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return res.status(503).json({ error: 'no_key' });

  // YouTube Music không có API riêng. Nhóm thứ hai tìm trong mục Âm nhạc của YouTube
  // và ưu tiên kênh "- Topic", là kênh YouTube tự tạo cho các bài có trên YouTube Music.
  const search = async (extra) => {
    const params = new URLSearchParams({
      part: 'snippet', type: 'video', videoEmbeddable: 'true', safeSearch: 'strict',
      regionCode: 'VN', relevanceLanguage: 'vi', q, key, ...extra,
    });
    const reply = await fetch('https://www.googleapis.com/youtube/v3/search?' + params);
    if (!reply.ok) {
      const { error } = await reply.json().catch(() => ({}));
      const detail = ((error && error.details) || []).find((d) => d.reason);
      throw Object.assign(new Error('youtube'), { status: reply.status, reason: (detail && detail.reason) || (error && error.errors && error.errors[0].reason) || '' });
    }
    return (await reply.json()).items.map((item) => ({
      id: item.id.videoId,
      title: unescape(item.snippet.title),
      channel: unescape(item.snippet.channelTitle),
    }));
  };

  try {
    const [videos, tracks] = await Promise.all([
      search({ maxResults: '5' }),
      search({ maxResults: '20', videoCategoryId: '10' }).catch(() => []),
    ]);
    const shown = new Set(videos.map((v) => v.id));
    const isTrack = (v) => v.channel.endsWith(' - Topic');
    const music = tracks.filter((v) => !shown.has(v.id)).sort((a, b) => isTrack(b) - isTrack(a)).slice(0, 3)
      .map((v) => ({ ...v, channel: v.channel.replace(/ - Topic$/, '') }));
    // Dùng lại kết quả của cùng một câu tìm trong ngày: mỗi lần tìm tốn 2 trong 100 lượt YouTube cho mỗi ngày.
    res.setHeader('Cache-Control', 's-maxage=86400');
    res.status(200).json([...videos.map((v) => ({ ...v, source: 'youtube' })), ...music.map((v) => ({ ...v, source: 'music' }))]);
  } catch (e) {
    if (e.status === 429 || /quota|rateLimit/i.test(e.reason)) return res.status(429).json({ error: 'quota' });
    // Khóa sai, bị giới hạn, hoặc chưa bật YouTube Data API v3. reason cho biết là lỗi nào.
    if (e.status === 400 || e.status === 403) return res.status(503).json({ error: 'bad_key', reason: e.reason });
    res.status(502).json({ error: 'youtube' });
  }
};
