const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { exec, execSync } = require('child_process');

const MAGICK = fs.existsSync('/usr/bin/magick') ? 'magick' : 'convert';

const app = express();
const PORT = 8080;
const FLAG = process.env.RCTF_FLAG || 'Securinets{PLACEHOLDER}';

const UPLOADS = '/tmp/uploads';
const PROCESSED = '/tmp/processed';

fs.mkdirSync(UPLOADS, { recursive: true });
fs.mkdirSync(PROCESSED, { recursive: true });
fs.writeFileSync('/tmp/flag.txt', FLAG);

const storage = multer.diskStorage({
  destination: UPLOADS,
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, crypto.randomBytes(8).toString('hex') + ext);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
    cb(null, allowed.includes(path.extname(file.originalname).toLowerCase()));
  }
});

const photos = [];
let nextId = 1;

function genId() { return nextId++; }

function generateSamples() {
  const samples = [
    { label: 'Architecture', w: 800, h: 600, bg: '#6366f1', fg: '#818cf8' },
    { label: 'Paysage', w: 900, h: 600, bg: '#059669', fg: '#34d399' },
    { label: 'Portrait', w: 600, h: 800, bg: '#d97706', fg: '#fbbf24' },
    { label: 'Abstrait', w: 800, h: 800, bg: '#dc2626', fg: '#f87171' },
  ];

  for (const s of samples) {
    const filename = s.label.toLowerCase() + '.jpg';
    const filepath = path.join(UPLOADS, filename);
    try {
      execSync(`${MAGICK} -size ${s.w}x${s.h} xc:"${s.bg}" -fill "${s.fg}" -draw "circle ${s.w/2},${s.h/2} ${s.w/2},${s.h*0.15}" -fill "rgba(255,255,255,0.15)" -draw "rectangle 0,${s.h*0.6} ${s.w},${s.h}" "${filepath}"`);
    } catch {
      execSync(`${MAGICK} -size ${s.w}x${s.h} xc:"${s.bg}" "${filepath}"`);
    }
    photos.push({ id: genId(), filename, title: s.label, width: s.w, height: s.h, uploadedAt: new Date().toISOString() });
  }
}

generateSamples();

app.use(express.json());
app.use('/uploads', express.static(UPLOADS));
app.use('/processed', express.static(PROCESSED));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/photos', (req, res) => {
  res.json({ photos: photos.map(p => ({ id: p.id, title: p.title, filename: p.filename, width: p.width, height: p.height, uploadedAt: p.uploadedAt })) });
});

app.get('/api/photos/:id', (req, res) => {
  const photo = photos.find(p => p.id === parseInt(req.params.id));
  if (!photo) return res.status(404).json({ error: 'Photo introuvable' });
  res.json({ photo });
});

app.post('/api/upload', upload.single('photo'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Fichier invalide' });

  const title = req.body.title || req.file.originalname;
  let width = 0, height = 0;
  try {
    const info = execSync(`${MAGICK} identify -format "%w %h" "${req.file.path}"`).toString().trim().split(' ');
    width = parseInt(info[0]);
    height = parseInt(info[1]);
  } catch {}

  const photo = { id: genId(), filename: req.file.filename, title, width, height, uploadedAt: new Date().toISOString() };
  photos.push(photo);
  res.json({ photo });
});

app.post('/api/photos/:id/crop', (req, res) => {
  const photo = photos.find(p => p.id === parseInt(req.params.id));
  if (!photo) return res.status(404).json({ error: 'Photo introuvable' });

  const { x, y, width, height } = req.body;
  const input = path.join(UPLOADS, photo.filename);
  const outName = 'crop_' + crypto.randomBytes(4).toString('hex') + '_' + photo.filename;
  const output = path.join(PROCESSED, outName);

  const cmd = `${MAGICK} "${input}" -crop ${width}x${height}+${x}+${y} +repage "${output}"`;
  exec(cmd, (err, stdout, stderr) => {
    if (err) {
      return res.status(500).json({ error: stderr });
    }
    res.json({ url: '/processed/' + outName });
  });
});

app.delete('/api/photos/:id', (req, res) => {
  const idx = photos.findIndex(p => p.id === parseInt(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'Photo introuvable' });
  const [photo] = photos.splice(idx, 1);
  try { fs.unlinkSync(path.join(UPLOADS, photo.filename)); } catch {}
  res.json({ ok: true });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0');
