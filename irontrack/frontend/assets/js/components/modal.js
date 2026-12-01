/* Ventanas modales y confirmaciones */
IT.modal = {
  // Abre una ventana. Devuelve { el, body, close }.
  open(opts) {
    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    ov.innerHTML =
      '<div class="modal ' + (opts.wide ? 'wide' : '') + '" role="dialog" aria-modal="true" aria-label="' + IT.esc(opts.title) + '">' +
      '<header class="modal-head"><h2>' + IT.esc(opts.title) + '</h2>' +
      '<button class="icon-btn" data-close aria-label="Cerrar">' + IT.icon('x') + '</button></header>' +
      '<div class="modal-body">' + opts.html + '</div></div>';
    document.body.appendChild(ov);
    document.body.classList.add('no-scroll');
    requestAnimationFrame(() => ov.classList.add('show'));

    let closed = false;
    const onKey = e => { if (e.key === 'Escape') close(); };
    function close() {
      if (closed) return;
      closed = true;
      document.removeEventListener('keydown', onKey);
      ov.classList.remove('show');
      setTimeout(() => {
        ov.remove();
        if (!document.querySelector('.modal-overlay')) document.body.classList.remove('no-scroll');
      }, 200);
      if (opts.onClose) opts.onClose();
    }
    ov.addEventListener('click', e => {
      if (e.target === ov || e.target.closest('[data-close]')) close();
    });
    document.addEventListener('keydown', onKey);

    const api = { el: ov, body: ov.querySelector('.modal-body'), close: close };
    const first = ov.querySelector('input:not([type=hidden]), select, textarea');
    if (first && window.matchMedia('(min-width: 901px)').matches) first.focus();
    return api;
  },

  // Pregunta de confirmación. Devuelve una promesa: true si acepta.
  confirm(message, okLabel) {
    return new Promise(resolve => {
      let answered = false;
      const m = IT.modal.open({
        title: 'Confirmar',
        html: '<p style="margin-bottom:20px">' + IT.esc(message) + '</p>' +
          '<div class="form-actions"><button class="btn btn-ghost" data-no>Cancelar</button>' +
          '<button class="btn btn-danger" data-yes>' + IT.esc(okLabel || 'Eliminar') + '</button></div>',
        onClose() { if (!answered) { answered = true; resolve(false); } }
      });
      m.body.querySelector('[data-no]').onclick = () => m.close();
      m.body.querySelector('[data-yes]').onclick = () => { answered = true; resolve(true); m.close(); };
    });
  }
};
