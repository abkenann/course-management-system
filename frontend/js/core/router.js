import { store } from './store.js';
import { NAV } from '../config.js';
import { $ } from '../utils/dom.js';
import { esc } from '../utils/format.js';

let views = {};
export const setViews = v => { views = v; };

// URL hash-inə (#/səhifə/arg) görə rola aid səhifəni göstərir
export function route() {
  if (!store.session) return;
  const [page, arg] = location.hash.replace(/^#\//, '').split('/');
  const role = store.session.user.role;
  const name = views[role][page] ? page : NAV[role][0][0];
  const active = name === 'roster' ? 'sections' : name;
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.k === active));
  document.body.classList.remove('menu-open');
  $('#main').innerHTML = '<div class="empty">Yüklənir…</div>';
  window.scrollTo(0, 0);
  views[role][name](arg).catch(e => { if (store.session) $('#main').innerHTML = `<div class="card err">${esc(e.message || 'Xəta')}</div>`; });
}
