// Màn hình Nghe nhạc.
(() => {
  let songs = Music.load();
  let editing = null;
  const say = (text) => { $('message').textContent = text; };

  function update(next) {
    songs = next;
    say(Music.save(songs) ? '' : 'Máy không cho lưu danh sách. Hãy tắt chế độ duyệt web riêng tư rồi thử lại.');
    render();
  }

  const button = (className, textContent, onclick, label) => el('button', { type: 'button', className, textContent, onclick, ...(label && { label }) });
  const opener = (link, text, props) => el('a', { href: link, target: '_blank', rel: 'noopener', textContent: text, ...props });

  // Phát một bài trong danh sách, hết bài thì tự sang bài có link kế tiếp.
  function playFrom(id) {
    const song = songs.find((s) => s.id === id);
    return Boolean(song) && Player.play(song, () => {
      const next = songs.slice(songs.findIndex((s) => s.id === id) + 1).find((s) => s.link);
      if (next) playFrom(next.id);
    });
  }

  function songRow(song) {
    const name = el('div', { className: 'name' }, song.name);
    name.append(el('small', { textContent: song.link ? song.channel || '' : 'Chưa chọn đúng bài' }));
    return el('li', {},
      song.link
        ? opener(song.link, 'Nghe', { className: 'play', label: 'Nghe ' + song.name, onclick: (e) => { if (playFrom(song.id)) e.preventDefault(); } })
        : button('primary', 'Chọn bài', () => search(song.name, song.id), 'Chọn bài cho ' + song.name),
      name,
      el('div', { className: 'actions' },
        button('quiet', 'Sửa', () => { editing = song.id; render(); $('edit-name').focus(); }, 'Sửa ' + song.name),
        button('quiet', 'Xóa', () => remove(song), 'Xóa ' + song.name)));
  }

  function editRow(song) {
    const name = el('input', { id: 'edit-name', value: song.name, maxLength: 200, autocomplete: 'off' });
    const form = el('form', {},
      el('label', {}, 'Tên bài', name),
      el('div', { className: 'actions' },
        el('button', { className: 'primary', textContent: 'Lưu tên' }),
        button('quiet', 'Tìm bài khác', () => { editing = null; render(); search(name.value.trim() || song.name, song.id); }),
        button('quiet', 'Hủy', () => { editing = null; say(''); render(); })));
    form.onsubmit = (e) => {
      e.preventDefault();
      const title = name.value.trim();
      if (!title) return say('Hãy nhập tên bài.');
      editing = null;
      update(songs.map((s) => (s.id === song.id ? { ...s, name: title } : s)));
    };
    return el('li', {}, form);
  }

  // --- Tìm bài, nghe thử, xác nhận rồi mới lưu ---
  let running = null;

  const ERRORS = {
    unavailable: 'Khóa YouTube chưa có hoặc chưa đúng nên chưa tìm bài được. Bố mẹ cần kiểm tra lại khóa.',
    offline: 'Không có mạng nên chưa tìm được.',
    not_granted: 'Cần cho phép trang này dùng Claude thì mới tìm được.',
    rate_limited: 'Đã hết lượt tìm. Hãy thử lại sau.',
  };

  let timer = null, searched = '';

  function closePicker() {
    clearTimeout(timer);
    searched = '';
    if (running) running.abort();
    running = null;
    $('picker').replaceChildren();
  }

  function store(song, replaceId) {
    const old = songs.find((s) => s.id === replaceId);
    const same = songs.find((s) => s.link === song.link && s.id !== replaceId);
    if (same) return say('Bài này đã có trong danh sách: “' + same.name + '”.');
    closePicker();
    $('add-input').value = '';
    update(old ? songs.map((s) => (s.id === replaceId ? { ...s, ...song } : s)) : [{ id: newId(), ...song }, ...songs]);
  }

  // Một kết quả. Nút lưu chỉ bật sau khi đã mở nghe thử.
  function resultRow(item, replaceId) {
    const confirm = button('primary', 'Đúng bài này, lưu', () => store({ name: item.title, channel: item.channel, link: item.link }, replaceId), 'Đúng bài này, lưu ' + item.title);
    confirm.disabled = true;
    const listen = opener(item.link, 'Nghe thử', { className: 'play', label: 'Nghe thử ' + item.title, onclick: (e) => {
      confirm.disabled = false;
      if (Player.play({ name: item.title, link: item.link })) e.preventDefault();
    } });
    return el('li', {}, listen, el('div', { className: 'name' }, item.title, el('small', { textContent: item.channel })), confirm);
  }

  // Dán link: người dùng tự ghi tên, vẫn phải nghe thử trước khi lưu.
  function linkForm(replaceId, link = '') {
    const url = el('input', { id: 'link-url', value: link, inputMode: 'url', autocomplete: 'off', maxLength: 500 });
    const name = el('input', { id: 'link-name', autocomplete: 'off', maxLength: 200 });
    const row = el('ul');
    const form = el('form', { id: 'link-form' },
      el('label', {}, 'Link YouTube của bài', url), el('label', {}, 'Tên bài', name),
      el('div', { className: 'actions' }, el('button', { className: 'primary', textContent: 'Kiểm tra bài' })));
    form.onsubmit = (e) => {
      e.preventDefault();
      const good = Music.parseLink(url.value);
      const title = name.value.trim();
      row.replaceChildren();
      if (!good) return say('Link này không phải link bài hát của YouTube.');
      if (!title) return say('Hãy nhập tên bài.');
      say('');
      row.append(resultRow({ title, channel: '', link: good }, replaceId));
    };
    return el('div', {}, form, row);
  }

  async function search(text, replaceId = null, typing = false) {
    closePicker();
    searched = text;
    say('');
    const mine = running = new AbortController();
    const title = el('h2', { textContent: 'Đang tìm “' + text + '”…', tabIndex: -1 });
    const body = el('div', {}, el('p', { textContent: 'Có thể mất tới một phút.' }));
    $('picker').append(title, body, button('quiet', 'Đóng', closePicker));
    if (!typing) title.focus();
    let found = { youtube: [], music: [] }, problem = '';
    try { found = await MusicSearch.find(text, mine.signal); } catch (e) { problem = ERRORS[e && e.code] || 'Chưa tìm được. Hãy thử lại.'; }
    if (running !== mine) return;
    const group = (name, items) => (items.length ? [el('h3', { textContent: name }), el('ul', {}, ...items.map((i) => resultRow(i, replaceId)))] : []);
    const lists = [...group('YouTube', found.youtube), ...group('YouTube Music', found.music)];
    const byHand = el('p', {}, 'Không thấy đúng bài? ', opener('https://music.youtube.com/search?q=' + encodeURIComponent(text), 'Tìm trong YouTube Music'), ', rồi dán link vào đây.');
    title.textContent = lists.length ? 'Chọn đúng bài' : problem ? 'Chưa tìm được bài' : 'Không thấy bài nào khớp';
    body.replaceChildren(...(lists.length
      ? [el('p', { textContent: 'Bấm “Nghe thử” để kiểm tra, rồi lưu bài đúng.' }), ...lists]
      : [el('p', { textContent: problem || 'Hãy thử thêm tên ca sĩ, hoặc ghi một câu khác trong bài.' })]), byHand, linkForm(replaceId));
  }

  function render() {
    $('songs').replaceChildren(...songs.map((s) => (s.id === editing ? editRow(s) : songRow(s))));
    $('empty').hidden = songs.length > 0;
  }

  async function remove(song) {
    if (!await confirmDelete(song.name)) return;
    if (Player.isPlaying(song.link)) Player.close();
    update(songs.filter((s) => s.id !== song.id));
  }

  // Tự tìm khi ngừng gõ một giây, để không tốn lượt tìm cho từng chữ.
  $('add-input').oninput = () => {
    if (!MusicSearch.live) return;
    clearTimeout(timer);
    const text = $('add-input').value.trim();
    if (!text) return closePicker();
    if (text.length < 3 || Music.looksLikeLink(text) || text === searched) return;
    timer = setTimeout(() => search(text, null, true), 1000);
  };

  $('add-form').onsubmit = (e) => {
    e.preventDefault();
    const text = $('add-input').value.trim();
    if (!text) return say('Hãy nhập tên bài hoặc một câu trong bài.');
    if (!Music.looksLikeLink(text)) return void search(text);
    const link = Music.parseLink(text);
    if (!link) return say('Link này không phải link bài hát của YouTube.');
    closePicker();
    say('');
    $('picker').append(el('h2', { textContent: 'Kiểm tra link' }), linkForm(null, link), button('quiet', 'Đóng', closePicker));
    $('link-name').focus();
  };

  addEventListener('storage', () => { songs = Music.load(); render(); });
  render();
})();
