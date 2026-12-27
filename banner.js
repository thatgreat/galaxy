// Banner đón năm mới Dương lịch: đếm ngược tới ngày 1/1, chúc mừng tới hết ngày 7/1, rồi tự ẩn.
(() => {
  const YEAR = 2027;
  function show() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const days = Math.round((new Date(YEAR, 0, 1) - today) / 86400000);
    $('banner').hidden = days < -6;
    $('banner-title').textContent = days > 0 ? 'Đón chào năm mới ' + YEAR : 'Chúc mừng năm mới ' + YEAR;
    $('banner-text').textContent = days > 1 ? 'Còn ' + days + ' ngày nữa là đến năm mới!'
      : days === 1 ? 'Ngày mai là năm mới rồi!' : 'Chúc cả nhà mạnh khỏe, vui vẻ và học thật giỏi!';
  }
  // Ứng dụng có thể mở sẵn qua nửa đêm.
  addEventListener('visibilitychange', show);
  setInterval(show, 60000);
  show();
})();
