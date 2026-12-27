// Màn hình Thành tích nổi bật.
(() => {
  let awards = [];
  let current = null; // thành tích đang sửa, null khi thêm mới
  const say = (text) => { $('award-message').textContent = text; };
  const FAIL = 'Máy không lưu được. Có thể bộ nhớ đã đầy hoặc đang duyệt web riêng tư.';

  const isoDate = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const sortDate = (award) => award.date || isoDate(new Date(award.created));
  // Mục ghi trước đây chưa có ngày thì hiện năm học.
  const when = (award) => (award.date ? award.date.split('-').reverse().join('/') : award.year ? 'Năm học ' + award.year : '');

  function row(award) {
    return el('li', {},
      el('div', { className: 'name' }, award.title, el('small', { textContent: [award.name, when(award)].filter(Boolean).join(' · ') })),
      el('div', { className: 'actions' },
        el('button', { type: 'button', className: 'quiet', textContent: 'Sửa', label: 'Sửa ' + award.title, onclick: () => openForm(award) }),
        el('button', { type: 'button', className: 'quiet', textContent: 'Xóa', label: 'Xóa ' + award.title, onclick: () => remove(award) })));
  }

  async function refresh() {
    try { awards = await Awards.all(); } catch { say(FAIL); }
    awards.sort((a, b) => sortDate(b).localeCompare(sortDate(a)) || b.created - a.created);
    $('award-list').replaceChildren(...awards.map(row));
    $('award-empty').hidden = awards.length > 0;
  }

  function openForm(award) {
    current = award || null;
    // Thêm mới thì điền sẵn tên của lần ghi gần nhất và ngày hôm nay.
    const latest = awards.filter((a) => a.name).sort((a, b) => b.created - a.created)[0];
    $('award-name').value = award ? award.name || '' : latest ? latest.name : '';
    $('award-title').value = award ? award.title : '';
    $('award-date').value = award ? award.date || '' : isoDate(new Date());
    $('award-form').hidden = false;
    say('');
    $($('award-name').value ? 'award-title' : 'award-name').focus();
  }

  async function remove(award) {
    if (!await confirmDelete(award.title)) return;
    try { await Awards.remove(award.id); } catch { return say(FAIL); }
    if (current && current.id === award.id) $('award-form').hidden = true;
    refresh();
  }

  $('award-add').onclick = () => openForm();
  $('award-cancel').onclick = () => { $('award-form').hidden = true; say(''); };
  $('award-form').onsubmit = async (e) => {
    e.preventDefault();
    const name = $('award-name').value.trim(), title = $('award-title').value.trim(), date = $('award-date').value;
    if (!name) return say('Hãy nhập tên.');
    if (!title) return say('Hãy nhập thành tích.');
    if (!date) return say('Hãy chọn ngày.');
    $('award-save').disabled = true;
    try {
      await Awards.put({ id: newId(), created: Date.now(), ...current, name, title, date });
      $('award-form').hidden = true;
      say('');
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
      await refresh();
    } catch { say(FAIL); } finally { $('award-save').disabled = false; }
  };
  addEventListener('mehao-restored', refresh);
  refresh();
})();
