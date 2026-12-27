// Vercel function: danh sách video của kênh học tập và giải trí. Cần biến môi trường YOUTUBE_API_KEY.
// Chỉ nhận các mã có trong bảng này, để người ngoài không dùng khóa cho kênh khác.
const CHANNELS = { 'sinh-hoc': '@AmoebaSisters', 'giai-tri': '@drbinocs' };

module.exports = async (req, res) => {
  const handle = Object.hasOwn(CHANNELS, req.query.mon) && CHANNELS[req.query.mon];
  if (!handle) return res.status(404).json({ error: 'unknown_subject' });
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return res.status(503).json({ error: 'no_key' });

  const get = async (path, params) => {
    const reply = await fetch('https://www.googleapis.com/youtube/v3/' + path + '?' + new URLSearchParams({ ...params, key }));
    if (!reply.ok) throw Object.assign(new Error('youtube'), { status: reply.status });
    return reply.json();
  };

  // Danh sách phát của kênh, mỗi trang 50 video, mới nhất trước.
  const playlist = async (playlistId) => {
    const ids = [];
    let pageToken = '';
    do {
      const page = await get('playlistItems', { part: 'contentDetails', maxResults: '50', playlistId, ...(pageToken && { pageToken }) });
      ids.push(...page.items.map((item) => item.contentDetails.videoId));
      pageToken = page.nextPageToken;
    } while (pageToken && ids.length < 1000);
    return ids;
  };

  try {
    const { items: [channel] = [] } = await get('channels', { part: 'contentDetails', forHandle: handle });
    const uploads = channel.contentDetails.relatedPlaylists.uploads;
    // UULF là danh sách video dài, giống thẻ Video của kênh. Không có thì lấy mọi video, gồm cả Shorts.
    const ids = await playlist(uploads.replace(/^UU/, 'UULF')).catch(() => playlist(uploads));
    const pages = [];
    for (let i = 0; i < ids.length; i += 50) pages.push(ids.slice(i, i + 50));
    const details = await Promise.all(pages.map((page) => get('videos', { part: 'snippet,contentDetails,status,localizations', hl: 'vi', id: page.join(',') })));
    const videos = details.flatMap((d) => d.items).filter((v) => v.status.embeddable && v.snippet.liveBroadcastContent === 'none').map((v) => {
      const [, h = 0, m = 0, s = 0] = v.contentDetails.duration.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/) || [];
      return { id: v.id, title: v.snippet.localized.title, original: v.snippet.title, vietnamese: Boolean(v.localizations && v.localizations.vi), seconds: h * 3600 + m * 60 + Number(s) };
    });
    // Kênh ít khi có video mới, nên dùng lại danh sách trong một ngày.
    res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=604800');
    res.status(200).json(videos);
  } catch (e) {
    if (e.status === 429 || e.status === 403) return res.status(429).json({ error: 'quota' });
    res.status(502).json({ error: 'youtube' });
  }
};
