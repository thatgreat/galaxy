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

const Toast = (() => {
  let timer, undo;
  function hide() { $('toast').hidden = true; }
  function show(text, onUndo) {
    undo = onUndo;
    $('toast-text').textContent = text;
    $('toast').hidden = false;
    clearTimeout(timer);
    timer = setTimeout(hide, 6000);
  }
  $('undo').onclick = () => { hide(); undo(); };
  return { show, hide };
})();
