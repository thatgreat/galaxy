// Màn hình Học tập: video của từng môn, xem ngay trong ứng dụng với phụ đề tiếng Việt.
// Thêm môn mới: thêm kênh vào api/video-kenh.js và một mục cùng mã vào đây.
(() => {
  const SUBJECTS = [
    { id: 'sinh-hoc', name: 'Sinh học', channel: 'Amoeba Sisters', url: 'https://www.youtube.com/@AmoebaSisters/videos' },
  ];
  const subject = SUBJECTS[0];
  $('learn-subject').textContent = subject.name;
  $('learn-channel').append('Video của kênh ', el('a', { href: subject.url, target: '_blank', rel: 'noopener', textContent: subject.channel }), '. Tiếng nói là tiếng Anh, phụ đề tiếng Việt tự bật.');
  videoView({ prefix: 'learn', hash: '#hoc-tap', channel: subject.id });
})();
