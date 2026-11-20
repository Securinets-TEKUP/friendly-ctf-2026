const express = require('express');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const Database = require('better-sqlite3');

const app = express();
const PORT = 8080;
const FLAG = process.env.RCTF_FLAG || 'Securinets{PLACEHOLDER}';
const UPLOAD_DIR = '/tmp/uploads';

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.writeFileSync('/tmp/flag.txt', FLAG);

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (req, file, cb) => cb(null, Date.now() + '_' + file.originalname)
});
const upload = multer({ storage, limits: { fileSize: 2 * 1024 * 1024 } });

const db = new Database(':memory:');

db.exec(`
  CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT,
    full_name TEXT,
    role TEXT DEFAULT 'student',
    department TEXT
  );
  CREATE TABLE grades (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER,
    subject TEXT,
    grade REAL,
    coefficient INTEGER
  );
  CREATE TABLE documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    content TEXT,
    access_role TEXT,
    created_at TEXT
  );
  CREATE TABLE uploads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filename TEXT,
    original_name TEXT,
    uploaded_by INTEGER,
    created_at TEXT
  );
`);

const insertUser = db.prepare('INSERT INTO users (username, password, full_name, role, department) VALUES (?, ?, ?, ?, ?)');
insertUser.run('amartin', crypto.randomBytes(32).toString('hex'), 'Alex Martin', 'student', 'Genie Informatique');
insertUser.run('jlee', crypto.randomBytes(32).toString('hex'), 'Jordan Lee', 'student', 'Genie Electrique');
insertUser.run('srivera', crypto.randomBytes(32).toString('hex'), 'Sam Rivera', 'student', 'Genie Mecanique');
insertUser.run('dr.mansour', crypto.randomBytes(32).toString('hex'), 'Dr. Ahmed Mansour', 'teacher', 'Genie Informatique');

const insertGrade = db.prepare('INSERT INTO grades (student_id, subject, grade, coefficient) VALUES (?, ?, ?, ?)');
insertGrade.run(1, 'Algorithmique', 14, 3);
insertGrade.run(1, 'Bases de Donnees', 12, 2);
insertGrade.run(1, 'Reseaux', 11, 2);
insertGrade.run(1, 'Systemes', 13, 2);
insertGrade.run(1, 'Mathematiques', 10, 3);
insertGrade.run(2, 'Circuits Electriques', 15, 3);
insertGrade.run(2, 'Electronique', 13, 2);
insertGrade.run(2, 'Automatique', 11, 2);
insertGrade.run(3, 'Mecanique des Fluides', 12, 3);
insertGrade.run(3, 'Thermodynamique', 14, 2);
insertGrade.run(3, 'Resistance des Materiaux', 10, 2);

const insertDoc = db.prepare('INSERT INTO documents (title, content, access_role, created_at) VALUES (?, ?, ?, ?)');
insertDoc.run('Calendrier des examens S1', 'Les examens du premier semestre se derouleront du 15 au 26 janvier 2027. Consultez votre emploi du temps pour les details.', 'all', '2026-11-01');
insertDoc.run('Reglement interieur', 'Tout etudiant doit respecter les horaires et le code de conduite de l\'etablissement.', 'all', '2026-09-15');
insertDoc.run('Proces-verbal de deliberation', 'Resultats de la deliberation du conseil pedagogique. Les notes ont ete validees par le jury.', 'teacher', '2026-11-18');
insertDoc.run('Rapport confidentiel - Acces restreint', 'Les resultats de la commission disciplinaire du 15 novembre 2026 ont ete transmis au doyen. Trois dossiers sont en attente de decision finale.', 'teacher', '2026-11-20');

const sessions = new Map();

function authenticate(req, res, next) {
  const sid = req.headers.cookie?.split(';').map(c => c.trim()).find(c => c.startsWith('sid='))?.slice(4);
  if (!sid || !sessions.has(sid)) return res.status(401).json({ error: 'Non authentifie' });
  req.user = sessions.get(sid);
  next();
}

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE username = ? AND password = ?').get(username, password);
  if (!user) return res.status(401).json({ error: 'Identifiants invalides' });
  const sid = crypto.randomBytes(24).toString('hex');
  sessions.set(sid, { id: user.id, username: user.username, full_name: user.full_name, role: user.role, department: user.department });
  res.setHeader('Set-Cookie', `sid=${sid}; HttpOnly; SameSite=Lax; Path=/`);
  res.json({ user: { id: user.id, username: user.username, full_name: user.full_name, role: user.role, department: user.department } });
});

app.post('/api/logout', (req, res) => {
  const sid = req.headers.cookie?.split(';').map(c => c.trim()).find(c => c.startsWith('sid='))?.slice(4);
  if (sid) sessions.delete(sid);
  res.setHeader('Set-Cookie', 'sid=; HttpOnly; Max-Age=0; Path=/');
  res.json({ ok: true });
});

app.get('/api/profile', authenticate, (req, res) => {
  res.json({ user: req.user });
});

app.get('/api/grades', authenticate, (req, res) => {
  const grades = db.prepare('SELECT id, subject, grade, coefficient FROM grades WHERE student_id = ?').all(req.user.id);
  const total = grades.reduce((s, g) => s + g.grade * g.coefficient, 0);
  const coefs = grades.reduce((s, g) => s + g.coefficient, 0);
  const average = coefs ? Math.round((total / coefs) * 100) / 100 : 0;
  res.json({ grades, average });
});

app.get('/api/documents', authenticate, (req, res) => {
  let docs;
  if (req.user.role === 'teacher') {
    docs = db.prepare('SELECT id, title, content, access_role, created_at FROM documents ORDER BY created_at DESC').all();
  } else {
    docs = db.prepare('SELECT id, title, content, access_role, created_at FROM documents WHERE access_role = ? ORDER BY created_at DESC').all('all');
  }
  res.json({ documents: docs });
});

app.get('/api/students', authenticate, (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: 'Acces refuse' });
  const students = db.prepare('SELECT id, username, full_name, department FROM users WHERE role = ?').all('student');
  res.json({ students });
});

app.get('/api/schedule', authenticate, (req, res) => {
  res.json({ slots: [
    { day: 'Lundi', time: '08:30 - 10:00', subject: 'Algorithmique', type: 'Cours', room: 'Amphi A' },
    { day: 'Lundi', time: '10:15 - 11:45', subject: 'Bases de Donnees', type: 'TD', room: 'Salle 204' },
    { day: 'Mardi', time: '08:30 - 10:00', subject: 'Reseaux', type: 'Cours', room: 'Amphi B' },
    { day: 'Mardi', time: '10:15 - 11:45', subject: 'Systemes', type: 'TP', room: 'Labo 3' },
    { day: 'Mercredi', time: '08:30 - 10:00', subject: 'Mathematiques', type: 'Cours', room: 'Amphi A' },
    { day: 'Mercredi', time: '14:00 - 15:30', subject: 'Algorithmique', type: 'TP', room: 'Labo 1' },
    { day: 'Jeudi', time: '08:30 - 10:00', subject: 'Bases de Donnees', type: 'Cours', room: 'Amphi C' },
    { day: 'Jeudi', time: '10:15 - 11:45', subject: 'Reseaux', type: 'TD', room: 'Salle 108' },
    { day: 'Vendredi', time: '08:30 - 10:00', subject: 'Mathematiques', type: 'TD', room: 'Salle 204' },
    { day: 'Vendredi', time: '10:15 - 11:45', subject: 'Systemes', type: 'Cours', room: 'Amphi A' },
  ]});
});

app.post('/api/documents/upload', authenticate, upload.single('file'), (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: 'Acces refuse' });
  if (!req.file) return res.status(400).json({ error: 'Aucun fichier' });
  const stmt = db.prepare('INSERT INTO uploads (filename, original_name, uploaded_by, created_at) VALUES (?, ?, ?, ?)');
  stmt.run(req.file.filename, req.file.originalname, req.user.id, new Date().toISOString().split('T')[0]);
  res.json({ ok: true, filename: req.file.filename, originalName: req.file.originalname });
});

app.get('/api/documents/uploads', authenticate, (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: 'Acces refuse' });
  const files = db.prepare('SELECT id, filename, original_name, created_at FROM uploads ORDER BY id DESC').all();
  res.json({ files });
});

app.get('/api/documents/preview/:filename', authenticate, (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: 'Acces refuse' });
  const filePath = path.join(UPLOAD_DIR, req.params.filename);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Fichier introuvable' });
  try {
    delete require.cache[require.resolve(filePath)];
  } catch {}
  try {
    const data = require(filePath);
    res.json({ content: typeof data === 'string' ? data : JSON.stringify(data, null, 2) });
  } catch {
    const raw = fs.readFileSync(filePath, 'utf-8');
    res.json({ content: raw });
  }
});

app.post('/api/admin/restore', (req, res) => {
  const data = req.body;
  if (!data || !data.users || !Array.isArray(data.users)) {
    return res.status(400).json({ error: 'Format invalide' });
  }
  const stmt = db.prepare('INSERT OR REPLACE INTO users (username, password, full_name, role, department) VALUES (?, ?, ?, ?, ?)');
  let count = 0;
  for (const u of data.users) {
    if (!u.username || !u.password) continue;
    stmt.run(u.username, u.password, u.full_name || u.username, u.role || 'student', u.department || '');
    count++;
  }
  res.json({ ok: true, imported: count });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0');
