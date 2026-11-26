import { showError } from './api.js';

// data-act="ad" olan düymələr burada qeydiyyatdan keçmiş əməliyyatı çağırır
const ACTIONS = {};
export const registerActions = obj => Object.assign(ACTIONS, obj);

export function initActions() {
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled || !ACTIONS[b.dataset.act]) return;
    b.disabled = true;
    try { await ACTIONS[b.dataset.act](b); } catch (err) { showError(err); } finally { b.disabled = false; }
  });
  // klikləmə olan cədvəl sətirləri klaviaturadan da işləsin
  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('tr[data-act]')) { e.preventDefault(); e.target.click(); }
  });
}
