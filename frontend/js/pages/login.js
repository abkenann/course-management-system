import { setSession } from '../core/store.js';
import { api } from '../core/api.js';
import { HINT } from '../config.js';
import { $ } from '../utils/dom.js';
import { esc } from '../utils/format.js';

// ---------- giriş səhifəsi ----------
export function renderLogin(msg, onLogin) {
  document.body.classList.add('nologin');
  $('#main').innerHTML = `
  <div class="login-wrap">
    <section class="login-side">
      <h1>Kurs Qeydiyyat Sistemi</h1><div class="rule"></div>
      <p>Azərbaycan Dövlət Neft və Sənaye Universiteti</p>
      <ul>
        <li><b>Tələbə:</b> kurs seçimi, gözləmə siyahısı, transkript</li>
        <li><b>Müəllim:</b> tələbə siyahısı və qiymət daxil etmə</li>
        <li><b>Registrar:</b> kurs, section və semestr idarəsi, panel və hesabatlar</li>
      </ul>
    </section>
    <form id="loginForm" class="card login">
      <h2>Daxil ol</h2>
      <label>E-poçt<input id="email" type="email" autocomplete="email" placeholder="ad.soyad@adnsu.edu.az" required></label>
      <label>Parol
        <span class="pw"><input id="password" type="password" autocomplete="current-password" required>
        <button type="button" id="showPw" aria-label="Parolu göstər / gizlət">Göstər</button></span>
      </label>
      <div id="loginErr" class="form-err" role="alert" ${msg ? '' : 'hidden'}>${esc(msg || '')}</div>
      <button class="primary wide" id="loginBtn">Daxil ol</button>
      <p class="hint" id="hint"></p>
    </form>
  </div>`;
  $('#hint').innerHTML = '<b>Nümunə hesablar:</b><br>' + Object.values(HINT).map(esc).join('<br>');
  $('#showPw').onclick = () => {
    const p = $('#password'); const show = p.type === 'password';
    p.type = show ? 'text' : 'password'; $('#showPw').textContent = show ? 'Gizlət' : 'Göstər';
  };
  $('#loginForm').onsubmit = async e => {
    e.preventDefault();
    const btn = $('#loginBtn'); btn.disabled = true;
    try {
      const r = await api('/login', { method: 'POST', body: { email: $('#email').value, password: $('#password').value } });
      setSession({ token: r.token, user: r.user });
      location.hash = '';
      onLogin();
    } catch (err) {
      const el = $('#loginErr'); el.textContent = err.message; el.hidden = false;
      $('#password').value = ''; btn.disabled = false; $('#password').focus();
    }
  };
}
