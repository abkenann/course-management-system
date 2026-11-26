// Mühit dəyişənləri: əvvəl backend/.env, sonra (köhnə quruluş üçün) layihə kökündəki .env
const path = require('path');
const dotenv = require('dotenv');

const ROOT = path.resolve(__dirname, '..', '..', '..');       // layihə kökü
const BACKEND = path.resolve(__dirname, '..', '..');

dotenv.config({ path: path.join(BACKEND, '.env'), quiet: true });
dotenv.config({ path: path.join(ROOT, '.env'), quiet: true });   // dəyişənləri üzərinə yazmır

module.exports = {
  PORT: process.env.PORT || 3000,
  SESSION_TTL_MS: 8 * 3600 * 1000,
  MAX_CREDITS: 21,
  FRONTEND_DIR: process.env.FRONTEND_DIR || path.join(ROOT, 'frontend'),
  DATABASE_DIR: path.join(ROOT, 'database'),
};
