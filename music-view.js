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

  // Phát lần lượt từ một bài. songsInOrder được gọi lại mỗi lần chuyển bài, nên đổi thứ tự khi đang nghe vẫn đúng.
  function playFrom(id, songsInOrder) {
    let at = 0;
    const list = {
      target(step) {
        const items = songsInOrder().filter((s) => Player.canPlay(s.link));
        const found = items.findIndex((s) => s.id === id);
        if (found >= 0) at = found;
        // Bài đang nghe vừa bị bỏ khỏi danh sách: bài kế tiếp đã dồn lên đúng chỗ của nó.
        return items[found >= 0 || step < 0 ? at + step : at];
      },
      has: (step) => Boolean(list.target(step)),
      go(step) {
        const song = list.target(step);
        id = song.id;
        Player.play(song, list);
      },
    };
    const first = songsInOrder().find((s) => s.id === id);
    return Boolean(first) && Player.play(first, list);
  }

  // --- Chọn nhiều bài và xếp thứ tự nghe ---
  let queue = Music.loadQueue();
  const queued = () => queue.map((id) => songs.find((s) => s.id === id)).filter((s) => s && Player.canPlay(s.link));

  function setQueue(ids) {
    queue = ids;
    if (!Music.saveQueue(queue)) say('Máy không cho lưu thứ tự các bài đã chọn.');
    renderQueue();
  }

  const toggle = (id) => setQueue(queue.includes(id) ? queue.filter((x) => x !== id) : [...queue, id]);

  function hint(playable) {
    if (!Player.allowed) return ['Bản này không phát được nhiều bài. Hãy mở ', opener('https://galaxy-gia-dinh.vercel.app', 'ứng dụng chính thức'), '.'];
    if (!playable) return ['Chưa có bài nào nghe được. Hãy thêm bài trước.'];
    return ['Bấm vào từng bài theo thứ tự muốn nghe. Bấm lần nữa để bỏ chọn.'];
  }

  // Bảng chọn bài: số trên mỗi bài là thứ tự sẽ phát.
  function renderQueue() {
    const list = queued();
    const playable = songs.filter((s) => Player.canPlay(s.link));
    $('queue-hint').replaceChildren(...hint(playable.length));
    // Giữ nguyên các nút khi chỉ đổi lựa chọn, để không mất vị trí cuộn và con trỏ.
    const ids = playable.map((s) => s.id + s.name).join();
    if ($('queue').dataset.ids !== ids) {
      $('queue').dataset.ids = ids;
      $('queue').replaceChildren(...playable.map((song) => {
        const pick = el('button', { type: 'button', className: 'pick', onclick: () => toggle(song.id) }, el('span', { className: 'order' }), el('span', { textContent: song.name }));
        pick.dataset.id = song.id;
        return el('li', {}, pick);
      }));
    }
    for (const pick of $('queue').querySelectorAll('.pick')) {
      const at = list.findIndex((s) => s.id === pick.dataset.id);
      pick.firstChild.textContent = at < 0 ? '' : at + 1;
      pick.setAttribute('aria-pressed', at >= 0);
    }
    $('queue-play').textContent = list.length ? 'Nghe ' + list.length + ' bài' : 'Nghe';
    $('queue-play').disabled = !list.length;
    $('queue-all').hidden = !playable.length;
    $('queue-all').textContent = list.length === playable.length ? 'Bỏ chọn hết' : 'Chọn tất cả';
    $('list-tools').hidden = !songs.length;
    Player.refresh();
  }

  // Nghe toàn bộ theo danh sách, hoặc xáo trộn một lượt không lặp bài.
  function playAll(shuffle) {
    const order = songs.filter((s) => Player.canPlay(s.link)).map((s) => s.id);
    if (!order.length) return say(Player.allowed ? 'Chưa có bài nào nghe được. Hãy thêm bài trước.' : 'Bản xem trước không phát được nhạc.');
    say('');
    if (!shuffle) return playFrom(order[0], () => songs);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    playFrom(order[0], () => order.map((id) => songs.find((s) => s.id === id)).filter(Boolean));
  }

  $('play-all').onclick = () => playAll(false);
  $('play-shuffle').onclick = () => playAll(true);
  $('queue-open').onclick = () => $('queue-box').showModal();
  $('queue-close').onclick = () => $('queue-box').close();
  $('queue-play').onclick = () => { $('queue-box').close(); playFrom(queued()[0].id, queued); };
  $('queue-all').onclick = () => {
    const rest = songs.filter((s) => Player.canPlay(s.link) && !queue.includes(s.id));
    setQueue(rest.length ? [...queued(), ...rest].map((s) => s.id) : []);
  };

  // Sửa và Xóa ẩn sau nút “…”, mỗi lần chỉ mở ở một bài.
  function moreButtons(song) {
    const hidden = [
      button('quiet extra', 'Sửa', () => { editing = song.id; render(); $('edit-name').focus(); }, 'Sửa ' + song.name),
      button('quiet extra', 'Xóa', () => remove(song), 'Xóa ' + song.name),
    ];
    const more = button('quiet more', '…', () => {
      const open = more.getAttribute('aria-expanded') !== 'true';
      closeMore();
      more.setAttribute('aria-expanded', open);
      for (const b of hidden) b.hidden = !open;
    }, 'Sửa hoặc xóa ' + song.name);
    more.setAttribute('aria-expanded', 'false');
    for (const b of hidden) b.hidden = true;
    return [...hidden, more];
  }

  function closeMore() {
    for (const b of $('songs').querySelectorAll('.extra')) b.hidden = true;
    for (const b of $('songs').querySelectorAll('.more')) b.setAttribute('aria-expanded', 'false');
  }

  // Hình nhỏ của bài, lấy qua máy chủ của ứng dụng. Không tải được thì còn ô nốt nhạc.
  function cover(song) {
    const box = el('span', { className: 'cover' });
    const id = Player.allowed && song.link && new URL(song.link).searchParams.get('v');
    if (id) box.append(el('img', { src: 'anh-video/' + id, alt: '', loading: 'lazy', onerror: (e) => e.target.remove() }));
    return box;
  }

  function songRow(song) {
    const name = el('span', { className: 'name' }, song.name);
    name.append(el('small', { textContent: song.link ? song.channel || '' : 'Chưa có link, chạm để tìm bài' }));
    // Chạm vào cả dòng là nghe luôn. Bài chưa có link thì mở phần tìm bài.
    const open = song.link
      ? opener(song.link, '', { className: 'song', label: 'Nghe ' + song.name, onclick: (e) => { if (playFrom(song.id, () => songs)) e.preventDefault(); } })
      : button('song', '', () => search(song.name, song.id), 'Tìm bài ' + song.name);
    open.append(cover(song), name);
    if (song.link && Player.isPlaying(song.link)) open.setAttribute('aria-current', 'true');
    open.dataset.link = song.link || '';
    return el('li', {},
      open,
      el('div', { className: 'actions' },
        ...moreButtons(song)));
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
    showAdd(false);
    if (!old) $('find').value = '';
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
    return el('li', { className: 'result' }, el('div', { className: 'name' }, item.title, el('small', { textContent: item.channel })), listen, confirm);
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
    const body = el('div', {}, el('p', { textContent: MusicSearch.live ? 'Kết quả sẽ hiện ngay ở đây.' : 'Có thể mất tới một phút.' }));
    $('picker').append(title, body, button('quiet', 'Đóng', closePicker));
    if (!typing) title.focus({ preventScroll: !$('add-form').hidden });
    if (!$('add-form').hidden) toTop();
    let found = { youtube: [], music: [] }, problem = '';
    try { found = await MusicSearch.find(text, mine.signal); } catch (e) { problem = ERRORS[e && e.code] || 'Chưa tìm được. Hãy thử lại.'; }
    if (running !== mine) return;
    const group = (name, items) => (items.length ? [el('h3', { textContent: name }), el('ul', {}, ...items.map((i) => resultRow(i, replaceId)))] : []);
    const lists = [...group('YouTube', found.youtube), ...group('YouTube Music', found.music)];
    const byHand = el('p', {}, 'Không thấy đúng bài? ', opener('https://music.youtube.com/search?q=' + encodeURIComponent(text), 'Tìm trong YouTube Music'), ', rồi dán link vào đây.');
    title.textContent = lists.length ? 'Nghe thử, rồi lưu bài đúng' : problem ? 'Chưa tìm được bài' : 'Không thấy bài nào khớp';
    body.replaceChildren(...(lists.length
      ? lists
      : [el('p', { textContent: problem || 'Hãy thử thêm tên ca sĩ, hoặc ghi một câu khác trong bài.' })]), byHand, linkForm(replaceId));
  }

  function render() {
    const match = matcher($('find').value);
    const shown = songs.filter((s) => s.id === editing || match(s.name + ' ' + (s.channel || '')));
    $('songs').replaceChildren(...shown.map((s) => (s.id === editing ? editRow(s) : songRow(s))));
    $('empty').textContent = shown.length ? '' : songs.length
      ? 'Không có bài nào khớp trong danh sách đã lưu. Bấm dấu cộng để thêm bài mới.'
      : 'Danh sách đang trống. Bấm dấu cộng để thêm bài đầu tiên.';
    renderQueue();
  }

  async function remove(song) {
    if (!await confirmDelete(song.name)) return;
    if (Player.isPlaying(song.link)) Player.close();
    if (queue.includes(song.id)) toggle(song.id);
    update(songs.filter((s) => s.id !== song.id));
  }

  // Đưa ô gõ (hoặc đầu trang Nghe nhạc) lên sát mép trên màn hình.
  const toTop = () => ($('add-form').hidden ? $('view-nhac') : $('add-form')).scrollIntoView({ block: 'start' });

  // Ô thêm bài chỉ hiện sau khi bấm nút dấu cộng.
  function showAdd(open) {
    closePicker();
    $('add-input').value = '';
    $('add-form').hidden = !open;
    $('add-open').setAttribute('aria-expanded', open);
    $('view-nhac').classList.toggle('adding', open);
    if (open) $('add-input').focus({ preventScroll: true });
    toTop();
  }

  $('add-open').onclick = () => { say(''); showAdd(true); };
  $('add-close').onclick = () => { say(''); showAdd(false); $('add-open').focus({ preventScroll: true }); };

  $('find').oninput = render;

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

  // Đánh dấu bài đang phát trong danh sách.
  addEventListener('player-change', () => {
    for (const row of $('songs').querySelectorAll('.song')) {
      if (row.dataset.link && Player.isPlaying(row.dataset.link)) row.setAttribute('aria-current', 'true');
      else row.removeAttribute('aria-current');
    }
  });

  addEventListener('storage', () => { songs = Music.load(); queue = Music.loadQueue(); render(); });
  render();
})();
