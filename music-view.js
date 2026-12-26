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

  function songRow(song) {
    const name = el('div', { className: 'name' }, song.name);
    if (!song.link) name.append(el('small', { textContent: 'Mở kết quả tìm kiếm' }));
    return el('li', {},
      el('a', { className: 'play', href: Music.playUrl(song), target: '_blank', rel: 'noopener', textContent: 'Nghe', label: 'Nghe ' + song.name }),
      name,
      el('div', { className: 'actions' },
        el('button', { type: 'button', className: 'quiet', textContent: 'Sửa', label: 'Sửa ' + song.name, onclick: () => { editing = song.id; render(); $('edit-name').focus(); } }),
        el('button', { type: 'button', className: 'quiet', textContent: 'Xóa', label: 'Xóa ' + song.name, onclick: () => remove(song) })));
  }

  function editRow(song) {
    const name = el('input', { id: 'edit-name', value: song.name, maxLength: 200, autocomplete: 'off' });
    const link = el('input', { id: 'edit-link', value: song.link || '', inputMode: 'url', autocomplete: 'off', placeholder: 'Dán link đúng bài từ YouTube Music' });
    const form = el('form', {},
      el('label', {}, 'Tên bài', name),
      el('label', {}, 'Link bài hát (không bắt buộc)', link),
      el('div', { className: 'actions' },
        el('button', { className: 'primary', textContent: 'Lưu' }),
        el('button', { type: 'button', className: 'quiet', textContent: 'Hủy', onclick: () => { editing = null; say(''); render(); } })));
    form.onsubmit = (e) => {
      e.preventDefault();
      const title = name.value.trim();
      const url = link.value.trim() ? Music.parseLink(link.value) : null;
      if (!title) return say('Hãy nhập tên bài.');
      if (link.value.trim() && !url) return say('Link này không phải link bài hát của YouTube Music.');
      editing = null;
      update(songs.map((s) => (s.id === song.id ? { ...s, name: title, link: url } : s)));
    };
    return el('li', {}, form);
  }

  function render() {
    $('songs').replaceChildren(...songs.map((s) => (s.id === editing ? editRow(s) : songRow(s))));
    $('empty').hidden = songs.length > 0;
  }

  function remove(song) {
    const before = songs;
    update(songs.filter((s) => s.id !== song.id));
    Toast.show('Đã xóa “' + song.name + '”', () => update(before));
  }

  $('add-form').onsubmit = (e) => {
    e.preventDefault();
    const text = $('add-input').value.trim();
    if (!text) return say('Hãy nhập tên bài hoặc một câu trong bài.');
    const link = Music.parseLink(text);
    if (!link && Music.looksLikeLink(text)) return say('Link này không phải link bài hát của YouTube Music.');
    // Bài thêm bằng link chưa có tên, nên mở luôn ô sửa để đặt tên.
    const song = { id: newId(), name: link ? 'Bài mới' : text, link };
    $('add-input').value = '';
    Toast.hide();
    editing = link ? song.id : null;
    update([song, ...songs]);
    if (link) $('edit-name').select();
  };

  addEventListener('storage', () => { songs = Music.load(); render(); });
  render();
})();
