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
  if (name === 'directory') loadDirectory();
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
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin'
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(path, opts);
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
  if (!currentUser) return;
  try {
    const data = await api('GET', `/api/grades?student_id=${currentUser.id}`);
    $('#dash-average').textContent = data.average;
    $('#dash-subjects').textContent = data.grades.length;
  } catch {}
}

async function loadGrades() {
  if (!currentUser) return;
  try {
    const data = await api('GET', `/api/grades?student_id=${currentUser.id}`);
    const tbody = $('#grades-body');
    let rows = '';
    for (const g of data.grades) {
      const passing = g.grade >= 10;
      rows += `<tr>
        <td>${esc(g.subject)}</td>
        <td>${g.coefficient}</td>
        <td><span class="grade-value ${passing ? 'passing' : 'failing'}">${g.grade}</span> / 20</td>
        <td><span class="status-badge ${passing ? 'pass' : 'fail'}">${passing ? 'Validé' : 'Non validé'}</span></td>
      </tr>`;
    }
    tbody.innerHTML = rows;
    $('#grades-avg').textContent = data.average;
  } catch (err) {
    if (err.message.includes('Session')) logout();
  }
}

let directoryLoaded = false;
async function loadDirectory() {
  if (directoryLoaded) return;
  try {
    const data = await api('GET', '/api/students');
    const tbody = $('#directory-body');
    let rows = '';
    for (const s of data.students) {
      const isSelf = currentUser && s.id === currentUser.id;
      rows += `<tr${isSelf ? ' class="highlight-row"' : ''}>
        <td>${s.id}</td>
        <td>${esc(s.full_name)}${isSelf ? ' <span class="you-badge">vous</span>' : ''}</td>
        <td>${esc(s.department)}</td>
      </tr>`;
    }
    tbody.innerHTML = rows;
    directoryLoaded = true;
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

async function setupDashboard(user) {
  currentUser = user;
  $('#user-name').textContent = user.full_name;
  $('#user-dept').textContent = user.department;
  $('#user-avatar').textContent = user.full_name.charAt(0).toUpperCase();
  $('#welcome-name').textContent = user.full_name;
  $('#dash-dept').textContent = user.department.replace('Genie ', '');
  directoryLoaded = false;
  scheduleLoaded = false;
  showView('dashboard-view');
  showPage('dashboard');
}

function logout() {
  api('POST', '/api/logout').catch(() => {});
  currentUser = null;
  showView('login-view');
}

$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  hideError($('#login-error'));
  const username = $('#username').value.trim();
  const password = $('#password').value;
  try {
    const data = await api('POST', '/api/login', { username, password });
    await setupDashboard(data.user);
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

(async function init() {
  try {
    const data = await api('GET', '/api/profile');
    await setupDashboard(data.user);
  } catch {
    showView('login-view');
  }
})();
