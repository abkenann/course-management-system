# Course Registration System (ADNSU)

## İşə salma
```
npm install
npm run db:reset
npm start        # və ya: npm run dev
```
Sonra http://localhost:3000 ünvanını açın.

## Demo giriş
Rol seçin (Tələbə / Müəllim / Registrar), tələbə və müəllim üçün siyahıdan şəxs seçin.
Seçim `sessionStorage`-də saxlanır və hər sorğuda `X-Role` / `X-User-Id` başlıqları ilə göndərilir. Parol yoxdur (demo).

## Qovluqlar
- `sql/` – DB (dəyişdirilməyib)
- `server/index.js`, `middleware/` (auth, errors), `routes/` (auth, student, instructor, registrar, reports)
- `public/` – index.html, style.css, js/ (api, i18n, ui, app)

## API (/api)
GET /demo-users · GET /sections?studentId= · POST /register · POST /drop ·
GET /students/:id/dashboard|enrollments|transcript · GET /instructors/:id/sections ·
GET /sections/:id/roster · PUT /enrollments/:id/grade · POST /sections/:id/finalize ·
GET /stats · GET /reports · GET /reports/:n (1-18, sql/03_queries.sql-dən)

## Hələ yazılmayıb
Hamısı hazırdır: registrar CRUD, monitor, hesabatlar. Reset demo data yoxdur.
