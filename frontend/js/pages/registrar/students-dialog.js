import { api } from '../../core/api.js';
import { registerActions } from '../../core/actions.js';
import { openDialog } from '../../ui/dialog.js';
import { table, badge } from '../../ui/components.js';
import { STU_STATUS } from '../../config.js';
import { esc, fmt } from '../../utils/format.js';

// Section-a yazılmış tələbələrin məlumatı (panelda sətrə və ya "Tələbələr" düyməsinə klikləyəndə)
export async function showStudents(id) {
  const d = await api(`/manage/sections/${Number(id)}/students`);
  const s = d.section;
  openDialog(`<div class="dlg-head">
      <div><h3>${esc(s.course_code)} · ${esc(s.title)} <small>(S${esc(s.section_no)})</small></h3>
      <p class="muted">${esc(s.semester)} · ${esc(s.instructor || 'Müəllim təyin olunmayıb')} · Otaq: ${esc(s.room || '-')}</p></div>
      <button class="ghost" data-close aria-label="Bağla">✕</button></div>
    <div class="cards mini">
      <div class="card stat"><b>${esc(s.enrolled)} / ${esc(s.capacity)}</b><span>Yazılıb / tutum</span></div>
      <div class="card stat"><b>${esc(s.free_seats)}</b><span>Boş yer</span></div>
      <div class="card stat"><b>${esc(s.waitlisted)}</b><span>Gözləyən</span></div>
      <div class="card stat"><b>${badge(s.status)}</b><span>Status</span></div>
    </div>
    <h4>Tələbələr (${d.students.length})</h4>${table([
      ['#', r => d.students.indexOf(r) + 1], ['Tələbə', r => `<b>${esc(r.name)}</b><br><small>ID: ${esc(r.student_id)}</small>`], ['Email', r => esc(r.email)],
      ['Kafedra', r => esc(r.dept)], ['Qəbul ili', r => esc(r.admission_year)],
      ['Status', r => esc(STU_STATUS[r.status] || r.status)], ['Qiymət', r => esc(r.grade ?? '-')],
      ['Yazılıb', r => esc(fmt(r.enrolled_at))],
    ], d.students, 'Bu section-a hələ tələbə yazılmayıb')}
    ${d.waitlist.length ? `<h4>Gözləmə siyahısı (${d.waitlist.length})</h4>${table([
      ['Sıra', r => `#${esc(r.position)}`], ['Tələbə', r => `<b>${esc(r.name)}</b>`], ['Email', r => esc(r.email)],
      ['Kafedra', r => esc(r.dept)], ['Qəbul ili', r => esc(r.admission_year)],
    ], d.waitlist)}` : ''}`);
}


registerActions({ students: b => showStudents(b.dataset.id) });
