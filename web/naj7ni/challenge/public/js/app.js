const API = '';
let token = null;
let currentUser = null;

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function showView(id) {
  $$('.view').forEach(v => v.classList.add('hidden'));
  $(`#${id}`).classList.remove('hidden');
}

function showPage(name) {
  $$('.page-content').forEach(p => p.classList.add('hidden'));
  $(`#page-${name}`).classList.remove('hidden');
  $$('.nav-item').forEach(n => n.classList.remove('active'));
  $(`.nav-item[data-page="${name}"]`).classList.add('active');

  if (name === 'grades') loadGrades();
  if (name === 'transcript') loadTranscript();
  if (name === 'schedule') loadSchedule();
  if (name === 'dashboard') loadDashboardStats();
}

function showError(el, msg) {
  el.textContent = msg;
  el.classList.remove('hidden');
}

function hideError(el) {
  el.classList.add('hidden');
}

async function api(method, path, body) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' }
  };
  if (token) opts.headers['Authorization'] = 'Bearer ' + token;
  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(API + path, opts);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function esc(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

async function loadDashboardStats() {
  try {
    const data = await api('GET', '/api/grades');
    $('#dash-average').textContent = data.average;
    $('#dash-average').className = 'stat-value ' + (data.passed ? 'passed' : 'failed');
    $('#dash-subjects').textContent = data.grades.length;
    $('#dash-status').textContent = data.passed ? 'Admis' : 'Ajourné';
    $('#dash-status').className = 'stat-value ' + (data.passed ? 'passed' : 'failed');
    $('#dash-status-sub').textContent = data.passed ? 'Semestre validé' : 'Moyenne insuffisante';
  } catch {}
}

async function loadGrades() {
  try {
    const data = await api('GET', '/api/grades');
    renderGrades(data);
  } catch (err) {
    if (err.message.includes('Authentication') || err.message.includes('token')) {
      logout();
    }
  }
}

function renderGrades(data) {
  const isAdmin = currentUser && currentUser.role === 'admin';
  const tbody = $('#grades-body');

  $$('.admin-col').forEach(el => {
    if (isAdmin) el.classList.remove('hidden');
    else el.classList.add('hidden');
  });

  if (isAdmin) {
    $('#admin-badge').classList.remove('hidden');
    $('#grades-title').textContent = 'Administration des notes';
    $('#grades-subtitle').textContent = 'Gestion des notes etudiants';
  } else {
    $('#admin-badge').classList.add('hidden');
    $('#grades-title').textContent = 'Notes du semestre';
    $('#grades-subtitle').textContent = 'S1 2026-2027';
  }

  $('#grades-avg').textContent = data.average;
  $('#grades-avg').className = data.passed ? 'passing' : 'failing';
  $('#grades-result').textContent = data.passed ? 'Admis' : 'Ajourné';
  $('#grades-result').className = 'status-badge ' + (data.passed ? 'pass' : 'fail');

  let rows = '';
  for (const g of data.grades) {
    const passing = g.grade >= 10;
    rows += `<tr>
      <td>${esc(g.subject)}</td>
      ${isAdmin ? `<td>${esc(g.full_name || '')}</td>` : ''}
      <td>${g.coefficient}</td>
      <td><span class="grade-value ${passing ? 'passing' : 'failing'}">${g.grade}</span> / 20</td>
      <td><span class="status-badge ${passing ? 'pass' : 'fail'}">${passing ? 'Validé' : 'Non validé'}</span></td>
      ${isAdmin ? `<td><button class="btn-edit" data-id="${g.id}" data-subject="${esc(g.subject)}" data-student="${esc(g.full_name || '')}">Modifier</button></td>` : ''}
    </tr>`;
  }
  tbody.innerHTML = rows;

  if (isAdmin) {
    tbody.querySelectorAll('.btn-edit').forEach(btn => {
      btn.addEventListener('click', () => openEditModal(btn.dataset));
    });
  }
}

function openEditModal(dataset) {
  $('#edit-subject').textContent = dataset.subject;
  $('#edit-student').textContent = dataset.student;
  $('#edit-grade').value = '';
  hideError($('#edit-error'));
  $('#edit-modal').classList.remove('hidden');
  $('#edit-grade').focus();

  $('#save-grade-btn').onclick = async () => {
    const grade = parseFloat($('#edit-grade').value);
    if (isNaN(grade) || grade < 0 || grade > 20) {
      showError($('#edit-error'), 'Note invalide (0-20)');
      return;
    }
    try {
      await api('PUT', `/api/grades/${dataset.id}`, { grade });
      $('#edit-modal').classList.add('hidden');
      await loadGrades();
    } catch (err) {
      showError($('#edit-error'), err.message);
    }
  };
}

async function loadTranscript() {
  try {
    const data = await api('GET', '/api/transcript');

    $('#tr-name').textContent = data.student;
    $('#tr-id').textContent = data.student_id;
    $('#tr-dept').textContent = data.department;
    $('#tr-sem').textContent = data.semester;
    $('#tr-avg').textContent = data.average + ' / 20';
    $('#tr-result').textContent = data.result;
    $('#tr-result').style.color = data.result === 'Admis' ? 'var(--success)' : 'var(--danger)';

    if (data.validation_code) {
      $('#tr-code').textContent = data.validation_code;
      $('#tr-validation').classList.remove('hidden');
    } else {
      $('#tr-validation').classList.add('hidden');
    }

    let rows = '';
    for (const g of data.grades) {
      rows += `<tr>
        <td>${esc(g.subject)}</td>
        <td>${g.coefficient}</td>
        <td>${g.grade}</td>
      </tr>`;
    }
    $('#tr-grades').innerHTML = rows;
  } catch {}
}

let scheduleLoaded = false;
async function loadSchedule() {
  if (scheduleLoaded) return;
  try {
    const data = await api('GET', '/api/schedule');
    let rows = '';
    let lastDay = '';
    for (const s of data.slots) {
      const dayCell = s.day !== lastDay ? `<td rowspan="1" class="day-cell">${esc(s.day)}</td>` : '';
      if (s.day !== lastDay) lastDay = s.day;
      const typeClass = s.type === 'TP' ? 'type-tp' : s.type === 'TD' ? 'type-td' : 'type-cours';
      rows += `<tr>
        ${dayCell}
        <td>${esc(s.time)}</td>
        <td>${esc(s.subject)}</td>
        <td><span class="type-badge ${typeClass}">${esc(s.type)}</span></td>
        <td>${esc(s.room)}</td>
      </tr>`;
    }
    $('#schedule-body').innerHTML = rows;
    fixRowspans();
    scheduleLoaded = true;
  } catch {}
}

function fixRowspans() {
  const rows = $('#schedule-body').querySelectorAll('tr');
  const dayCells = {};
  rows.forEach(row => {
    const cell = row.querySelector('.day-cell');
    if (cell) {
      const day = cell.textContent;
      if (dayCells[day]) {
        dayCells[day].rowSpan++;
        cell.remove();
      } else {
        dayCells[day] = cell;
      }
    }
  });
}

async function setupDashboard() {
  try {
    const data = await api('GET', '/api/profile');
    currentUser = data.user;
  } catch {
    logout();
    return;
  }
  $('#user-name').textContent = currentUser.full_name || currentUser.username;
  $('#user-role').textContent = currentUser.role;
  $('#user-avatar').textContent = (currentUser.full_name || currentUser.username).charAt(0).toUpperCase();
  $('#welcome-name').textContent = currentUser.full_name || currentUser.username;
  scheduleLoaded = false;
  showView('dashboard-view');
  showPage('dashboard');
}

function logout() {
  token = null;
  currentUser = null;
  localStorage.removeItem('token');
  document.cookie = 'token=; Max-Age=0; path=/';
  showView('login-view');
}

$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  hideError($('#login-error'));
  const username = $('#username').value.trim();
  const password = $('#password').value;
  try {
    const data = await api('POST', '/api/login', { username, password });
    token = data.token;
    localStorage.setItem('token', token);
    await setupDashboard();
  } catch (err) {
    showError($('#login-error'), err.message);
  }
});

$('#logout-btn').addEventListener('click', logout);

$$('.nav-item').forEach(item => {
  item.addEventListener('click', (e) => {
    e.preventDefault();
    showPage(item.dataset.page);
  });
});

$$('.modal-close').forEach(btn => {
  btn.addEventListener('click', () => $('#edit-modal').classList.add('hidden'));
});
$('.modal-overlay').addEventListener('click', () => $('#edit-modal').classList.add('hidden'));

(async function init() {
  try {
    const savedToken = localStorage.getItem('token');
    if (savedToken) {
      token = savedToken;
      await setupDashboard();
      return;
    }
  } catch {}
  showView('login-view');
})();
