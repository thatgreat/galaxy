// Màn hình Thành tích.
(() => {
  let awards = [];
  let current = null; // thành tích đang sửa, null khi thêm mới
  let urls = [];
  const say = (text) => { $('award-message').textContent = text; };
  const FAIL = 'Máy không lưu được. Có thể bộ nhớ đã đầy hoặc đang duyệt web riêng tư.';

  function fileUrl(file) {
    const url = URL.createObjectURL(new Blob([file.bytes], { type: file.type }));
    urls.push(url);
    return url;
  }

  function picture(award) {
    if (!award.file) return el('div', { className: 'no-file', textContent: 'Chưa có ảnh' });
    const url = fileUrl(award.file);
    const link = el('a', { className: 'file', href: url, target: '_blank', label: 'Mở giấy khen: ' + award.title });
    link.append(award.file.type === 'application/pdf' ? el('span', { textContent: 'Mở tệp PDF' }) : el('img', { src: url, alt: '' }));
    return link;
  }

  function card(award) {
    return el('article', {},
      picture(award),
      el('div', {}, el('strong', { textContent: award.title }), el('small', { textContent: award.kind }), ...(award.note ? [el('p', { textContent: award.note })] : [])),
      el('div', { className: 'actions' },
        el('button', { type: 'button', className: 'quiet', textContent: 'Sửa', label: 'Sửa ' + award.title, onclick: () => openForm(award) }),
        el('button', { type: 'button', className: 'quiet', textContent: 'Xóa', label: 'Xóa ' + award.title, onclick: () => remove(award) })));
  }

  async function refresh() {
    try { awards = await Awards.all(); } catch { say(FAIL); }
    urls.forEach((u) => URL.revokeObjectURL(u));
    urls = [];
    const years = [...new Set(awards.map((a) => a.year))].sort().reverse();
    $('award-list').replaceChildren(...years.map((year) => el('section', {},
      el('h2', { textContent: 'Năm học ' + year }),
      el('div', { className: 'cards' }, ...awards.filter((a) => a.year === year).sort((a, b) => b.created - a.created).map(card)))));
    $('award-empty').hidden = awards.length > 0;
  }

  function openForm(award) {
    current = award || null;
    const now = new Date();
    const years = [];
    for (let i = 0; i < 12; i++) years.push(Awards.schoolYear(new Date(now.getFullYear() - i, now.getMonth(), 1)));
    if (award && !years.includes(award.year)) years.push(award.year);
    $('award-year').replaceChildren(...years.map((y) => el('option', { value: y, textContent: y })));
    $('award-form').reset();
    $('award-title').value = award ? award.title : '';
    $('award-year').value = award ? award.year : years[0];
    if (award) $('award-kind').value = award.kind;
    $('award-note').value = award ? award.note : '';
    $('award-file-label').textContent = award && award.file ? 'Thay ảnh hoặc PDF' : 'Ảnh hoặc PDF giấy khen';
    $('award-form').hidden = false;
    say('');
    $('award-title').focus();
  }

  async function remove(award) {
    try { await Awards.remove(award.id); } catch { return say(FAIL); }
    if (current && current.id === award.id) $('award-form').hidden = true;
    await refresh();
    Toast.show('Đã xóa “' + award.title + '”', async () => { await Awards.put(award).catch(() => say(FAIL)); refresh(); });
  }

  $('award-add').onclick = () => openForm();
  $('award-cancel').onclick = () => { $('award-form').hidden = true; say(''); };
  $('award-form').onsubmit = async (e) => {
    e.preventDefault();
    const title = $('award-title').value.trim();
    if (!title) return say('Hãy nhập tên thành tích.');
    $('award-save').disabled = true;
    try {
      const picked = $('award-file').files[0];
      let file = current ? current.file : null;
      if (picked) {
        try { file = await Awards.prepare(picked); } catch (err) { return say(err.message); }
      }
      await Awards.put({
        id: current ? current.id : newId(), created: current ? current.created : Date.now(),
        title, year: $('award-year').value, kind: $('award-kind').value, note: $('award-note').value.trim(), file,
      });
      $('award-form').hidden = true;
      say('');
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
      await refresh();
    } catch { say(FAIL); } finally { $('award-save').disabled = false; }
  };
  addEventListener('mehao-restored', refresh);
  refresh();
})();
