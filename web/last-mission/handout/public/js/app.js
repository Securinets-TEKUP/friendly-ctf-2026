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
  $(`.nav-item[data-page="${name}"]`)?.classList.add('active');

  if (name === 'grades') loadGrades();
  if (name === 'documents') loadDocuments();
  if (name === 'students') loadStudents();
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

const studentNav = [
  { page: 'dashboard', icon: '<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M3 3h6v6H3V3zm0 8h6v6H3v-6zm8-8h6v6h-6V3zm0 8h6v6h-6v-6z"/></svg>', label: 'Tableau de bord' },
  { page: 'grades', icon: '<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M4 4h12v2H4V4zm0 4h12v2H4V8zm0 4h8v2H4v-2z"/></svg>', label: 'Notes' },
  { page: 'documents', icon: '<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M6 2h8l4 4v12H6V2zm7 1v4h4"/></svg>', label: 'Documents' },
  { page: 'schedule', icon: '<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M10 2C5.58 2 2 5.58 2 10s3.58 8 8 8 8-3.58 8-8-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6s2.69-6 6-6 6 2.69 6 6-2.69 6-6 6zm1-6.41V5H9v5.41l3.29 3.3 1.42-1.42L11 9.59z"/></svg>', label: 'Emploi' }
];

const teacherNav = [
  { page: 'dashboard', icon: '<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M3 3h6v6H3V3zm0 8h6v6H3v-6zm8-8h6v6h-6V3zm0 8h6v6h-6v-6z"/></svg>', label: 'Tableau de bord' },
  { page: 'documents', icon: '<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M6 2h8l4 4v12H6V2zm7 1v4h4"/></svg>', label: 'Documents' },
  { page: 'students', icon: '<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M10 10a3 3 0 100-6 3 3 0 000 6zm0 2c-4 0-7 2-7 4v1h14v-1c0-2-3-4-7-4z"/></svg>', label: 'Etudiants' },
  { page: 'schedule', icon: '<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M10 2C5.58 2 2 5.58 2 10s3.58 8 8 8 8-3.58 8-8-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6s2.69-6 6-6 6 2.69 6 6-2.69 6-6 6zm1-6.41V5H9v5.41l3.29 3.3 1.42-1.42L11 9.59z"/></svg>', label: 'Emploi' }
];

function buildNav(role) {
  const items = role === 'teacher' ? teacherNav : studentNav;
  const nav = $('#sidebar-nav');
  nav.innerHTML = items.map((item, i) =>
    `<a href="#" class="nav-item${i === 0 ? ' active' : ''}" data-page="${item.page}">${item.icon}<span>${item.label}</span></a>`
  ).join('');
  nav.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      showPage(item.dataset.page);
    });
  });
}

function buildStats(user) {
  const row = $('#stats-row');
  if (user.role === 'teacher') {
    row.innerHTML = `
      <div class="stat-card">
        <div class="stat-label">Role</div>
        <div class="stat-value stat-text">Enseignant</div>
        <div class="stat-sub">&nbsp;</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Departement</div>
        <div class="stat-value stat-text" id="dash-dept">-</div>
        <div class="stat-sub">&nbsp;</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Documents</div>
        <div class="stat-value" id="dash-docs">-</div>
        <div class="stat-sub">disponibles</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Semestre</div>
        <div class="stat-value stat-text">S1</div>
        <div class="stat-sub">2026-2027</div>
      </div>`;
  } else {
    row.innerHTML = `
      <div class="stat-card">
        <div class="stat-label">Moyenne</div>
        <div class="stat-value" id="dash-average">-</div>
        <div class="stat-sub">/20</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Matieres</div>
        <div class="stat-value" id="dash-subjects">-</div>
        <div class="stat-sub">inscrit</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Departement</div>
        <div class="stat-value stat-text" id="dash-dept">-</div>
        <div class="stat-sub">&nbsp;</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Semestre</div>
        <div class="stat-value stat-text">S1</div>
        <div class="stat-sub">2026-2027</div>
      </div>`;
  }
}

async function loadDashboardStats() {
  if (!currentUser) return;
  if (currentUser.role === 'student') {
    try {
      const data = await api('GET', '/api/grades');
      if ($('#dash-average')) $('#dash-average').textContent = data.average;
      if ($('#dash-subjects')) $('#dash-subjects').textContent = data.grades.length;
    } catch {}
  }
  if (currentUser.role === 'teacher') {
    try {
      const data = await api('GET', '/api/documents');
      if ($('#dash-docs')) $('#dash-docs').textContent = data.documents.length;
    } catch {}
  }
}

async function loadGrades() {
  if (!currentUser) return;
  try {
    const data = await api('GET', '/api/grades');
    const tbody = $('#grades-body');
    let rows = '';
    for (const g of data.grades) {
      const passing = g.grade >= 10;
      rows += `<tr>
        <td>${esc(g.subject)}</td>
        <td>${g.coefficient}</td>
        <td><span class="grade-value ${passing ? 'passing' : 'failing'}">${g.grade}</span> / 20</td>
        <td><span class="status-badge ${passing ? 'pass' : 'fail'}">${passing ? 'Valide' : 'Non valide'}</span></td>
      </tr>`;
    }
    tbody.innerHTML = rows;
    $('#grades-avg').textContent = data.average;
  } catch {}
}

let documentsLoaded = false;
async function loadDocuments() {
  if (documentsLoaded) return;
  try {
    const data = await api('GET', '/api/documents');
    const list = $('#documents-list');
    let html = '';
    for (const doc of data.documents) {
      const restricted = doc.access_role === 'teacher';
      html += `<div class="card doc-card">
        <div class="doc-header">
          <h4>${esc(doc.title)}</h4>
          <div class="doc-meta">
            <span class="doc-date">${esc(doc.created_at)}</span>
            ${restricted ? '<span class="status-badge restricted">Confidentiel</span>' : '<span class="status-badge public">Public</span>'}
          </div>
        </div>
        <p class="doc-content">${esc(doc.content)}</p>
      </div>`;
    }
    list.innerHTML = html;

    if (currentUser && currentUser.role === 'teacher') {
      $('#upload-section').classList.remove('hidden');
      loadUploads();
      setupUpload();
    }

    documentsLoaded = true;
  } catch {}
}

let uploadSetup = false;
function setupUpload() {
  if (uploadSetup) return;
  uploadSetup = true;

  const zone = $('#upload-zone');
  const fileInput = $('#doc-file');
  const status = $('#upload-status');

  zone.addEventListener('click', (e) => {
    if (e.target.tagName !== 'LABEL') fileInput.click();
  });

  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.classList.add('drag-over');
  });
  zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('drag-over');
    if (e.dataTransfer.files.length) uploadFile(e.dataTransfer.files[0]);
  });

  fileInput.addEventListener('change', () => {
    if (fileInput.files.length) uploadFile(fileInput.files[0]);
    fileInput.value = '';
  });

  async function uploadFile(file) {
    status.classList.remove('hidden');
    status.className = 'upload-status-msg pending';
    status.textContent = 'Envoi en cours...';
    const form = new FormData();
    form.append('file', file);
    try {
      const res = await fetch('/api/documents/upload', { method: 'POST', body: form, credentials: 'same-origin' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      status.className = 'upload-status-msg success';
      status.textContent = 'Fichier importe : ' + data.originalName;
      loadUploads();
    } catch (err) {
      status.className = 'upload-status-msg error';
      status.textContent = err.message;
    }
  }
}

async function loadUploads() {
  try {
    const data = await api('GET', '/api/documents/uploads');
    const list = $('#uploads-list');
    if (!data.files.length) {
      list.innerHTML = '';
      return;
    }
    let html = '<div class="card" style="margin-top:16px"><div class="table-wrapper"><table><thead><tr><th>Fichier</th><th>Date</th><th>Actions</th></tr></thead><tbody>';
    for (const f of data.files) {
      html += `<tr>
        <td>${esc(f.original_name)}</td>
        <td>${esc(f.created_at)}</td>
        <td><button class="btn-edit" onclick="previewFile('${esc(f.filename)}')">Apercu</button></td>
      </tr>`;
    }
    html += '</tbody></table></div></div>';
    list.innerHTML = html;
  } catch {}
}

window.previewFile = async function(filename) {
  try {
    const data = await api('GET', '/api/documents/preview/' + encodeURIComponent(filename));
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `<div class="modal-overlay"></div>
      <div class="modal-content">
        <div class="modal-header"><h3>Apercu du document</h3><button class="btn-icon modal-close" style="color:var(--text)"><svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor"><path d="M14.53 4.53l-1.06-1.06L9 7.94 4.53 3.47 3.47 4.53 7.94 9l-4.47 4.47 1.06 1.06L9 10.06l4.47 4.47 1.06-1.06L10.06 9z"/></svg></button></div>
        <div class="modal-body"><pre class="preview-content">${esc(data.content)}</pre></div>
      </div>`;
    document.body.appendChild(modal);
    modal.querySelector('.modal-overlay').addEventListener('click', () => modal.remove());
    modal.querySelector('.modal-close').addEventListener('click', () => modal.remove());
  } catch (err) {
    window.alert(err.message);
  }
};

let studentsLoaded = false;
async function loadStudents() {
  if (studentsLoaded) return;
  try {
    const data = await api('GET', '/api/students');
    const tbody = $('#students-body');
    let rows = '';
    for (const s of data.students) {
      rows += `<tr>
        <td>${s.id}</td>
        <td>${esc(s.full_name)}</td>
        <td>${esc(s.department)}</td>
      </tr>`;
    }
    tbody.innerHTML = rows;
    studentsLoaded = true;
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
  $('#user-dept').textContent = user.role === 'teacher' ? 'Enseignant' : user.department;
  $('#user-avatar').textContent = user.full_name.charAt(0).toUpperCase();
  $('#welcome-name').textContent = user.full_name;
  buildNav(user.role);
  buildStats(user);
  if ($('#dash-dept')) $('#dash-dept').textContent = user.department.replace('Genie ', '');
  documentsLoaded = false;
  studentsLoaded = false;
  scheduleLoaded = false;
  uploadSetup = false;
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

(async function init() {
  try {
    const data = await api('GET', '/api/profile');
    await setupDashboard(data.user);
  } catch {
    showView('login-view');
  }
})();
