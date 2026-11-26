import { store } from './store.js';
import { FRIENDLY } from '../config.js';
import { $ } from '../utils/dom.js';
import { esc } from '../utils/format.js';

// ---------- şəbəkə və bildirişlər ----------
export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(store.session ? { Authorization: 'Bearer ' + store.session.token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && store.session && path !== '/login') store.onUnauthorized?.('Sessiya bitib, yenidən daxil olun');
    throw data.error || { message: 'Xəta baş verdi' };
  }
  return data;
}
export function toast(msg, kind = 'ok', small = '') {
  const t = document.createElement('div');
  t.className = 'toast ' + kind;
  t.innerHTML = `<div>${esc(msg)}</div>${small ? `<small>${esc(small)}</small>` : ''}`;
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), 6000);
}
export const showError = e => toast(FRIENDLY[e.tag] || e.message || 'Xəta baş verdi', 'err', e.tag ? e.message : '');
