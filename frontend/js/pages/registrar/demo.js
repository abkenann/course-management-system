import { api } from '../../core/api.js';
import { registerActions } from '../../core/actions.js';
import { FRIENDLY } from '../../config.js';
import { $ } from '../../utils/dom.js';
import { esc } from '../../utils/format.js';

// ---------- biznes qaydaları demosu ----------
const PRESETS = [
  ['Tələbə 8 → section 7 (ENROLLED)', 8, 7], ['Tələbə 14 → section 9 (WAITLISTED)', 14, 9],
  ['Tələbə 4 → section 8 (BR2)', 4, 8], ['Tələbə 1 → section 1 (BR1)', 1, 1],
  ['Tələbə 1 → section 10 (BR5)', 1, 10], ['Tələbə 1 → section 13 (BR9)', 1, 13],
];
export async function demo() {
  const [p, secs] = await Promise.all([api('/people'), api('/sections')]);
  $('#main').innerHTML = `<h1>Biznes qaydaları demosu</h1>
    <p class="muted">Diqqət: bu əməliyyatlar real data dəyişir. Sıfırlamaq üçün: <code>npm run db:reset</code></p>
    <div class="card"><h3>Əl ilə</h3><div class="toolbar">
      <select id="ds" aria-label="Tələbə">${p.students.map(s => `<option value="${s.id}">${esc(s.name)} (#${s.id})</option>`).join('')}</select>
      <select id="dsec" aria-label="Section">${secs.map(s => `<option value="${s.section_id}">${esc(s.course_code)} S${esc(s.section_no)} · ${esc(s.status)} (#${s.section_id})</option>`).join('')}</select>
      <button class="primary" data-act="demo" data-fn="register">Qeydiyyat</button>
      <button data-act="demo" data-fn="drop">Drop</button></div></div>
    <div class="card"><h3>Hazır ssenarilər</h3><div class="presets">${PRESETS.map(([l, s, c]) =>
      `<button data-act="demo" data-fn="register" data-student="${s}" data-section="${c}">${esc(l)}</button>`).join('')}</div></div>
    <div id="demoOut"></div>`;
}

registerActions({
  async demo(b) {
    const fn = b.dataset.fn;
    const studentId = Number(b.dataset.student || $('#ds').value), sectionId = Number(b.dataset.section || $('#dsec').value);
    let html;
    try {
      const r = await api('/' + fn, { method: 'POST', body: { studentId, sectionId } });
      html = `<div class="res ok"><b>${esc(r.result)}</b><br><small>${fn}(${studentId}, ${sectionId})</small></div>`;
    } catch (e) {
      html = `<div class="res err"><b>${esc(e.tag ? '[' + e.tag + ']' : 'Xəta')}</b> ${esc(FRIENDLY[e.tag] || '')}<br><small>${esc(e.message)}</small></div>`;
    }
    $('#demoOut').innerHTML = html;
  },
});
