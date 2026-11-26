import { store } from '../core/store.js';
import { icon } from '../core/icons.js';
import { BADGE } from '../config.js';
import { esc, dateAz, initials } from '../utils/format.js';

export const hero = (title, chips = []) => `<section class="hero"><div>
  <div class="hero-date">${esc(dateAz())}</div><h1>${esc(title)}</h1>
  ${chips.length ? `<div class="hero-chips">${chips.map(c => `<span>${esc(c)}</span>`).join('')}</div>` : ''}</div>
  <div class="hero-av" aria-hidden="true">${esc(initials(store.session?.user?.name))}</div></section>`;
export const statCard = (value, label, ic) => `<div class="card stat"><span class="stat-ic">${icon(ic)}</span><div><b>${value}</b><span>${esc(label)}</span></div></div>`;

export const table = (cols, rows, empty = 'Məlumat yoxdur', rowAttr = () => '') => rows.length
  ? `<div class="scroll"><table><thead><tr>${cols.map(c => `<th>${esc(c[0])}</th>`).join('')}</tr></thead><tbody>${
      rows.map(r => `<tr ${rowAttr(r)}>${cols.map(c => `<td data-label="${esc(c[0])}"><span class="cell">${c[1](r)}</span></td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  : `<div class="empty">${esc(empty)}</div>`;
export const badge = s => `<span class="badge ${BADGE[s][1]}">${BADGE[s][0]}</span>`;
