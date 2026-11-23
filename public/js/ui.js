import { t } from './i18n.js';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function toast(msg, raw, err) {
  const d = document.createElement('div'); d.className = 'toast' + (err ? ' err' : '');
  d.textContent = msg; if (raw) { const s = document.createElement('small'); s.className = 'raw'; s.textContent = raw; d.append(s); }
  document.getElementById('toasts').append(d); setTimeout(() => d.remove(), 6000);
}
export const errToast = e => toast(t(e.tag) !== e.tag ? t(e.tag) : (t('e' + e.code) !== 'e' + e.code ? t('e' + e.code) : e.message), e.message, true);
export function confirmModal(text) {
  return new Promise(res => {
    const d = document.createElement('dialog');
    d.innerHTML = `<p>${esc(text)}</p><button class="btn" value="y">${t('yes')}</button> <button class="btn danger" value="n">${t('no')}</button>`;
    d.addEventListener('click', e => { if (e.target.value) { d.close(); res(e.target.value === 'y'); } });
    d.addEventListener('cancel', () => res(false)); d.addEventListener('close', () => d.remove());
    document.body.append(d); d.showModal();
  });
}
// run button action once, disabled while pending
export async function busy(btn, fn) {
  if (btn.disabled) return; btn.disabled = true; btn.classList.add('busy');
  try { await fn(); } catch (e) { errToast(e); } finally { btn.disabled = false; btn.classList.remove('busy'); }
}
export const skeleton = el => el.innerHTML = '<div class="skel"></div>'.repeat(5);
