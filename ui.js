// Hàm dùng chung cho các màn hình.
const $ = (id) => document.getElementById(id);

function el(tag, props = {}, ...children) {
  const { label, ...rest } = props;
  const node = Object.assign(document.createElement(tag), rest);
  if (label) node.setAttribute('aria-label', label);
  node.append(...children);
  return node;
}

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// Ngày theo giờ của máy, dạng 2026-12-27.
const dayKey = (d) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

// Hỏi trước khi xóa. Trả về true khi người dùng bấm Xóa, false khi bấm Không hoặc phím Esc.
function confirmDelete(name) {
  const dialog = $('confirm');
  $('confirm-text').textContent = 'Bạn có chắc muốn xóa “' + name + '” không?';
  dialog.returnValue = '';
  $('confirm-no').onclick = () => dialog.close();
  $('confirm-yes').onclick = () => dialog.close('yes');
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'yes'), { once: true });
  });
}

// Tìm không phân biệt dấu và hoa thường: gõ "te bao" vẫn thấy "Tế Bào". Trả về hàm kiểm tra một đoạn chữ.
function matcher(query) {
  const plain = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const words = plain(query).split(/\s+/).filter(Boolean);
  return (text) => words.every((w) => plain(text).includes(w));
}
