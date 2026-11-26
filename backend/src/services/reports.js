// Hesabat sorğuları database/03_queries.sql faylından oxunur (istifadəçi SQL göndərə bilmir).
// SQL mətni klientə heç vaxt göndərilmir, yalnız ad və nəticə.
const fs = require('fs');
const path = require('path');
const { DATABASE_DIR } = require('../config/env');

const NAMES = {
  1: 'CS kafedrasının 3 və daha çox kreditli kursları',
  2: '2024–2025-ci illərdə qəbul olunmuş CS tələbələri',
  3: 'Açıq semestrdə keçirilən section-lar',
  4: 'Tələbələrin cari kurs sayı',
  5: 'Hələ tələbəsi olmayan section-lar',
  6: 'Müəllimlərin açıq semestrdəki section sayı',
  7: 'Section doluluğu və boş yerlər',
  8: 'Kurslar üzrə qiymət statistikası',
  9: 'Orta balı aşağı olan kurslar',
  10: 'Ən azı 6 kredit tamamlayan tələbələrin orta balı',
  11: 'Ümumi ortadan yüksək qiymətlər',
  12: 'Hələ heç bir kursu tamamlamamış tələbələr',
  13: 'Digər kurslara ön şərt olan kurslar',
  14: 'Hazırda dolu olan section-lar',
  15: 'Tələbənin çatışmayan ön şərtləri (nümunə)',
  16: 'Gözləmə siyahıları',
  17: 'Tələbələrin cari kredit yükü',
  18: 'Kafedralar üzrə tələbə, müəllim və kurs sayı',
};

function load() {
  const text = fs.readFileSync(path.join(DATABASE_DIR, '03_queries.sql'), 'utf8');
  const out = {};
  text.split(/^-- Q(?=\d+\.)/m).slice(1).forEach(chunk => {
    const lines = chunk.split('\n');
    const n = parseInt(lines[0], 10);
    const sql = [];
    for (const l of lines.slice(1)) {
      if (!sql.length && (l.startsWith('--') || !l.trim())) continue;
      sql.push(l);
      if (l.trim().endsWith(';')) break;
    }
    out[n] = { n, title: NAMES[n] || lines[0].replace(/^\d+\.\s*/, '').trim(), sql: sql.join('\n') };
  });
  return out;
}

module.exports = { reports: load() };
