import { api, showError } from '../../core/api.js';
import { table } from '../../ui/components.js';
import { BADGE } from '../../config.js';
import { $ } from '../../utils/dom.js';
import { esc, fmt } from '../../utils/format.js';

// ---------- hesabatlar ----------
const COL = {
  semester: 'Semestr', code: 'Kod', title: 'Ad', name: 'Ad', credits: 'Kredit', student_id: 'Tələbə ID', first_name: 'Ad',
  last_name: 'Soyad', email: 'Email', admission_year: 'Qəbul ili', student: 'Tələbə', current_courses: 'Cari kurs sayı',
  section_no: 'Section', instructor: 'Müəllim', capacity: 'Tutum', room: 'Otaq', enrolled: 'Yazılıb', free_seats: 'Boş yer',
  status: 'Status', students: 'Tələbə sayı', avg_grade: 'Orta bal', best: 'Ən yüksək', worst: 'Ən aşağı', credit_load: 'Kredit yükü',
  credits_completed: 'Tamamlanan kredit', weighted_avg: 'Çəkili orta bal', grade: 'Qiymət', course: 'Kurs',
  missing_prereq: 'Çatışmayan ön şərt', min_grade: 'Minimum bal', instructors: 'Müəllim sayı', courses: 'Kurs sayı',
  open_sections: 'Açıq section sayı', position: 'Sıra', created_at: 'Əlavə olunma tarixi',
};
const colLabel = f => COL[f] || (f.charAt(0).toUpperCase() + f.slice(1).replace(/_/g, ' '));
const cell = v => esc(BADGE[v] ? BADGE[v][0] : fmt(v));

export async function reports() {
  const list = await api('/reports');
  $('#main').innerHTML = `<h1>Hesabatlar</h1><p class="muted">Hesabatı seçin, nəticə dərhal göstərilir.</p>
    <div class="toolbar"><select id="rn" aria-label="Hesabat">${list.map(r => `<option value="${r.n}">${esc(r.title)}</option>`).join('')}</select></div>
    <div id="rep"></div>`;
  $('#rn').onchange = () => runReport().catch(showError);
  await runReport();
}


async function runReport() {
  const r = await api('/reports/' + Number($('#rn').value));
  $('#rep').innerHTML = `<div class="card"><h3>${esc(r.title)}</h3>${table(
    r.fields.map(f => [colLabel(f), row => cell(row[f])]), r.rows, 'Nəticə yoxdur')}</div>`;
}
