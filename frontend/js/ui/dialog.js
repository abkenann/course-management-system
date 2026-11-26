import { FRIENDLY } from '../config.js';
import { esc } from '../utils/format.js';
import { route } from '../core/router.js';

// ---------- dialoqlar ----------
export function openDialog(html) {
  document.querySelector('dialog.dlg')?.close();
  const d = document.createElement('dialog');
  d.className = 'dlg';
  d.innerHTML = `<div class="dlg-in">${html}</div>`;
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
  return d;
}
export function fieldHtml(f, v) {
  const val = v ?? f.value ?? '';
  const id = 'f_' + f.name;
  let input;
  if (f.type === 'select') {
    input = `<select id="${id}" name="${f.name}" ${f.required ? 'required' : ''}>${
      f.required ? '<option value="" disabled' + (val === '' ? ' selected' : '') + '>Seçin…</option>' : `<option value="">${esc(f.empty || '— Seçilməyib —')}</option>`}${
      f.options.map(o => `<option value="${esc(o.id)}" ${String(o.id) === String(val) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`;
  } else {
    input = `<input id="${id}" name="${f.name}" type="${f.type || 'text'}" value="${esc(val)}" ${f.required ? 'required' : ''}
      ${f.min != null ? `min="${f.min}"` : ''} ${f.max != null ? `max="${f.max}"` : ''} ${f.maxlength ? `maxlength="${f.maxlength}"` : ''}
      ${f.placeholder ? `placeholder="${esc(f.placeholder)}"` : ''} autocomplete="off">`;
  }
  return `<label>${esc(f.label)}${f.required ? ' <span class="req">*</span>' : ''}${input}</label>`;
}
export function formDialog({ title, fields, values = {}, onSave }) {
  const d = openDialog(`<form class="dform" novalidate>
    <h3>${esc(title)}</h3>
    <div class="fgrid">${fields.map(f => fieldHtml(f, values[f.name])).join('')}</div>
    <div class="form-err" role="alert" hidden></div>
    <div class="dlg-actions"><button type="button" class="ghost" data-close>Ləğv et</button><button class="primary">Saxla</button></div>
  </form>`);
  const form = d.querySelector('form'), err = d.querySelector('.form-err');
  form.onsubmit = async e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const btn = form.querySelector('.primary'); btn.disabled = true; err.hidden = true;
    try {
      const body = {};
      fields.forEach(f => { body[f.name] = form.elements[f.name].value; });
      await onSave(body);
      d.close();
      route();
    } catch (ex) {
      err.textContent = FRIENDLY[ex.tag] || ex.message || 'Xəta baş verdi'; err.hidden = false; btn.disabled = false;
    }
  };
  form.querySelector('input,select')?.focus();
}
