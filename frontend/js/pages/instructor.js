import { store } from '../core/store.js';
import { api, toast } from '../core/api.js';
import { registerActions } from '../core/actions.js';
import { table, hero } from '../ui/components.js';
import { $ } from '../utils/dom.js';
import { esc, greeting } from '../utils/format.js';

// ---------- müəllim ----------
export async function sections() {
  const rows = await api(`/instructors/${store.session.user.id}/sections`);
  $('#main').innerHTML = hero(`${greeting()}, ${store.session.user.name.split(' ')[0]}`, ['Müəllim', `${rows.length} section`]) + `<div class="card"><h3>Section-larım</h3>${table([
    ['Kurs', r => `<b>${esc(r.course_code)}</b><br><small>${esc(r.title)}</small>`], ['Section', r => esc(r.section_no)],
    ['Otaq', r => esc(r.room || '-')], ['Tutum', r => esc(r.capacity)], ['Yazılıb', r => esc(r.enrolled)], ['Növbə', r => esc(r.waitlisted)],
    ['', r => `<a class="btn primary" href="#/roster/${r.section_id}">Roster və qiymətlər</a>`],
  ], rows, 'Bu semestrdə section yoxdur')}</div>`;
}
export async function roster(id) {
  const d = await api(`/sections/${Number(id)}/roster`);
  const g = d.roster.map(r => r.grade).filter(x => x !== null).map(Number);
  const avg = g.length ? (g.reduce((a, b) => a + b, 0) / g.length).toFixed(1) : '-';
  $('#main').innerHTML = `<a href="#/sections">← Section-larım</a>
    <h1>${esc(d.section.course_code)} ${esc(d.section.title)} (S${esc(d.section.section_no)})</h1>
    <div class="cards"><div class="card stat"><b>${d.roster.length}</b><span>Tələbə</span></div>
    <div class="card stat"><b>${avg}</b><span>Orta qiymət</span></div>
    <div class="card stat"><b>${g.length ? Math.min(...g) : '-'} / ${g.length ? Math.max(...g) : '-'}</b><span>Min / Maks</span></div></div>
    <div class="card"><h3>Tələbələr və qiymətlər</h3>${table([
      ['Tələbə', r => esc(r.student)], ['Email', r => esc(r.email)],
      ['Status', r => esc(r.status)],
      ['Qiymət (0-100)', r => `<input class="gi" type="number" min="0" max="100" step="0.01" value="${esc(r.grade ?? '')}" aria-label="Qiymət"> <button data-act="grade" data-id="${r.enrollment_id}">Saxla</button>`],
    ], d.roster, 'Bu section-da tələbə yoxdur')}</div>
    <div class="card"><h3>Gözləmə siyahısı</h3>${table([
      ['Sıra', r => `#${esc(r.position)}`], ['Tələbə', r => esc(r.student)],
    ], d.waitlist, 'Gözləmə siyahısı boşdur')}</div>`;
}


registerActions({
  async grade(b) {
    const v = b.closest('tr').querySelector('input').value;
    await api(`/enrollments/${Number(b.dataset.id)}/grade`, { method: 'PUT', body: { grade: v } });
    toast('Qiymət saxlanıldı');
  },
});
