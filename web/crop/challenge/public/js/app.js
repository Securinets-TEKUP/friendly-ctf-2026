let currentPhoto = null;
let selectedFile = null;

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function showPage(name) {
  $$('.page').forEach(p => p.classList.add('hidden'));
  $(`#page-${name}`).classList.remove('hidden');
  $$('.nav-link').forEach(n => n.classList.remove('active'));
  document.querySelector(`.nav-link[data-page="${name}"]`)?.classList.add('active');
  if (name === 'gallery') loadGallery();
  if (name === 'upload') resetUpload();
}

function showError(el, msg) { el.textContent = msg; el.classList.remove('hidden'); }
function hideError(el) { el.classList.add('hidden'); }

function toast(msg, type = 'success') {
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = msg;
  $('#toast-container').appendChild(el);
  setTimeout(() => {
    el.style.animation = 'toast-out 0.3s ease forwards';
    setTimeout(() => el.remove(), 300);
  }, 3000);
}

async function api(method, path, body) {
  const opts = { method };
  if (body && !(body instanceof FormData)) {
    opts.headers = { 'Content-Type': 'application/json' };
    opts.body = JSON.stringify(body);
  } else if (body) {
    opts.body = body;
  }
  const res = await fetch(path, opts);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Erreur');
  return data;
}

function esc(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}

const FILTERS = [
  { name: 'Normal', css: 'none' },
  { name: 'N&B', css: 'grayscale(100%)' },
  { name: 'Sepia', css: 'sepia(80%)' },
  { name: 'Vif', css: 'saturate(1.6) contrast(1.1)' },
  { name: 'Froid', css: 'saturate(0.8) hue-rotate(15deg)' },
  { name: 'Chaud', css: 'saturate(1.2) hue-rotate(-10deg) brightness(1.05)' },
  { name: 'Doux', css: 'brightness(1.1) contrast(0.9) saturate(0.9)' },
  { name: 'Sombre', css: 'brightness(0.75) contrast(1.2)' },
  { name: 'Retro', css: 'sepia(30%) contrast(1.1) brightness(0.95)' },
];

async function loadGallery() {
  try {
    const data = await api('GET', '/api/photos');
    const grid = $('#gallery-grid');
    const empty = $('#empty-state');

    if (data.photos.length === 0) {
      grid.classList.add('hidden');
      empty.classList.remove('hidden');
      $('#photo-count-header').textContent = '';
      return;
    }

    grid.classList.remove('hidden');
    empty.classList.add('hidden');
    $('#photo-count-header').textContent = data.photos.length + ' photo' + (data.photos.length > 1 ? 's' : '');

    grid.innerHTML = data.photos.map(p => `
      <div class="gallery-card" data-id="${p.id}">
        <div class="card-img" style="padding-bottom: ${Math.min((p.height / p.width * 100) || 75, 120)}%">
          <img src="/uploads/${esc(p.filename)}" alt="${esc(p.title)}" loading="lazy">
        </div>
        <div class="card-overlay">
          <div class="card-overlay-text">
            <div class="card-overlay-title">${esc(p.title)}</div>
            <div class="card-overlay-meta">${p.width}x${p.height}</div>
          </div>
        </div>
      </div>
    `).join('');

    grid.querySelectorAll('.gallery-card').forEach(card => {
      card.addEventListener('click', () => openPhoto(parseInt(card.dataset.id)));
    });
  } catch {}
}

async function openPhoto(id) {
  try {
    const data = await api('GET', `/api/photos/${id}`);
    currentPhoto = data.photo;

    $('#photo-img').src = '/uploads/' + currentPhoto.filename;
    $('#photo-img').style.filter = 'none';
    $('#photo-title-display').textContent = currentPhoto.title;

    $('#info-dimensions').textContent = currentPhoto.width + ' x ' + currentPhoto.height + ' px';
    $('#info-date').textContent = formatDate(currentPhoto.uploadedAt);
    $('#info-filename').textContent = currentPhoto.filename;

    $('#crop-x').value = 0;
    $('#crop-y').value = 0;
    $('#crop-w').value = Math.min(200, currentPhoto.width);
    $('#crop-h').value = Math.min(200, currentPhoto.height);
    hideError($('#crop-error'));
    $('#crop-result').classList.add('hidden');

    switchTab('info');
    buildFilters();
    showPage('photo');
  } catch {}
}

function buildFilters() {
  const grid = $('#filters-grid');
  grid.innerHTML = FILTERS.map((f, i) => `
    <div class="filter-item ${i === 0 ? 'active' : ''}" data-filter="${f.css}" data-index="${i}">
      <img src="/uploads/${esc(currentPhoto.filename)}" alt="${esc(f.name)}" style="filter: ${f.css}">
      <span class="filter-name">${esc(f.name)}</span>
    </div>
  `).join('');

  grid.querySelectorAll('.filter-item').forEach(item => {
    item.addEventListener('click', () => {
      grid.querySelectorAll('.filter-item').forEach(f => f.classList.remove('active'));
      item.classList.add('active');
      const filter = item.dataset.filter;
      $('#photo-img').style.filter = filter === 'none' ? '' : filter;
    });
  });
}

function switchTab(name) {
  $$('.tab').forEach(t => t.classList.remove('active'));
  $$('.tab-panel').forEach(p => p.classList.remove('active'));
  $(`.tab[data-tab="${name}"]`).classList.add('active');
  $(`#tab-${name}`).classList.add('active');
}

$$('.tab').forEach(t => {
  t.addEventListener('click', () => switchTab(t.dataset.tab));
});

$('#crop-btn').addEventListener('click', async () => {
  if (!currentPhoto) return;
  hideError($('#crop-error'));
  $('#crop-result').classList.add('hidden');

  const x = $('#crop-x').value;
  const y = $('#crop-y').value;
  const width = $('#crop-w').value;
  const height = $('#crop-h').value;

  try {
    const data = await api('POST', `/api/photos/${currentPhoto.id}/crop`, { x, y, width, height });
    $('#crop-img').src = data.url;
    $('#download-crop').href = data.url;
    $('#crop-result').classList.remove('hidden');
    toast('Image recadree');
  } catch (err) {
    showError($('#crop-error'), err.message);
  }
});

$('#delete-btn').addEventListener('click', async () => {
  if (!currentPhoto) return;
  try {
    await api('DELETE', `/api/photos/${currentPhoto.id}`);
    toast('Photo supprimee');
    currentPhoto = null;
    showPage('gallery');
  } catch {}
});

$('#back-btn').addEventListener('click', () => showPage('gallery'));

$('#reset-filter').addEventListener('click', () => {
  $('#photo-img').style.filter = '';
  $$('.filter-item').forEach((f, i) => f.classList.toggle('active', i === 0));
});

function resetUpload() {
  selectedFile = null;
  $('#file-input').value = '';
  $('#photo-title').value = '';
  $('#upload-preview').classList.add('hidden');
  $('#upload-zone').classList.remove('hidden');
  hideError($('#upload-error'));
}

function handleFile(file) {
  if (!file || !file.type.startsWith('image/')) return;
  selectedFile = file;
  const reader = new FileReader();
  reader.onload = () => {
    $('#preview-img').src = reader.result;
    $('#photo-title').value = file.name.replace(/\.[^.]+$/, '');
    const size = file.size < 1024 * 1024
      ? (file.size / 1024).toFixed(1) + ' Ko'
      : (file.size / (1024 * 1024)).toFixed(1) + ' Mo';
    $('#preview-file-info').textContent = file.name + ' — ' + size;
    $('#upload-zone').classList.add('hidden');
    $('#upload-preview').classList.remove('hidden');
  };
  reader.readAsDataURL(file);
}

$('#file-input').addEventListener('change', (e) => handleFile(e.target.files[0]));

$('#upload-zone').addEventListener('click', (e) => {
  if (e.target.tagName !== 'LABEL') $('#file-input').click();
});

$('#upload-zone').addEventListener('dragover', (e) => {
  e.preventDefault();
  $('#upload-zone').classList.add('dragover');
});
$('#upload-zone').addEventListener('dragleave', () => {
  $('#upload-zone').classList.remove('dragover');
});
$('#upload-zone').addEventListener('drop', (e) => {
  e.preventDefault();
  $('#upload-zone').classList.remove('dragover');
  handleFile(e.dataTransfer.files[0]);
});

$('#cancel-upload').addEventListener('click', resetUpload);

$('#submit-upload').addEventListener('click', async () => {
  if (!selectedFile) return;
  hideError($('#upload-error'));
  const form = new FormData();
  form.append('photo', selectedFile);
  form.append('title', $('#photo-title').value || 'Sans titre');
  try {
    const data = await api('POST', '/api/upload', form);
    toast('Photo importee');
    openPhoto(data.photo.id);
  } catch (err) {
    showError($('#upload-error'), err.message);
  }
});

$$('.nav-link').forEach(link => {
  link.addEventListener('click', (e) => { e.preventDefault(); showPage(link.dataset.page); });
});

$$('[data-page]').forEach(el => {
  if (!el.classList.contains('nav-link')) {
    el.addEventListener('click', (e) => { e.preventDefault(); showPage(el.dataset.page); });
  }
});

$('#logo-link').addEventListener('click', (e) => { e.preventDefault(); showPage('gallery'); });

showPage('gallery');
