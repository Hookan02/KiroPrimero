/* Avisos breves: IT.toast('Guardado'), IT.toast('Error...', 'error') */
IT.toast = function (msg, type) {
  const box = document.getElementById('toasts');
  if (!box) return;
  const el = document.createElement('div');
  el.className = 'toast ' + (type || 'success');
  el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  el.innerHTML = '<span>' + IT.icon(type === 'error' ? 'x' : 'check', 18) + '</span><span>' + IT.esc(msg) + '</span>';
  box.appendChild(el);
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 260);
  }, type === 'error' ? 5000 : 2800);
};
