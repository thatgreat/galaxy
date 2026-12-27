// Vercel function: tìm video trên YouTube. Cần biến môi trường YOUTUBE_API_KEY.
const unescape = (text) => text.replace(/&(amp|lt|gt|quot|#39);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[e]);

module.exports = async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 200);
  if (!q) return res.status(400).json({ error: 'empty' });
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return res.status(503).json({ error: 'no_key' });
  const params = new URLSearchParams({
    part: 'snippet', type: 'video', maxResults: '6', safeSearch: 'strict',
    regionCode: 'VN', relevanceLanguage: 'vi', q, key,
  });
  try {
    const reply = await fetch('https://www.googleapis.com/youtube/v3/search?' + params);
    if (reply.status === 403 || reply.status === 429) return res.status(429).json({ error: 'quota' });
    if (!reply.ok) return res.status(502).json({ error: 'youtube' });
    const data = await reply.json();
    // Cùng một câu tìm trong ngày thì dùng lại kết quả, vì YouTube chỉ cho 100 lượt tìm mỗi ngày.
    res.setHeader('Cache-Control', 's-maxage=86400');
    res.status(200).json(data.items.map((item) => ({
      id: item.id.videoId,
      title: unescape(item.snippet.title),
      channel: unescape(item.snippet.channelTitle),
    })));
  } catch {
    res.status(502).json({ error: 'youtube' });
  }
};
