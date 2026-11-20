const express = require('express');
const crypto = require('crypto');
const path = require('path');
const Database = require('better-sqlite3');

const app = express();
const PORT = 8080;
const FLAG = process.env.RCTF_FLAG || 'Securinets{PLACEHOLDER_FLAG}';

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const db = new Database(':memory:');
const sessions = new Map();

db.exec(`
  CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    full_name TEXT NOT NULL,
    department TEXT NOT NULL
  );
  CREATE TABLE grades (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    subject TEXT NOT NULL,
    grade REAL NOT NULL,
    coefficient REAL NOT NULL DEFAULT 1,
    FOREIGN KEY (student_id) REFERENCES users(id)
  );
  CREATE TABLE scholarship (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    code TEXT NOT NULL
  );
`);

const insertUser = db.prepare('INSERT INTO users (username, password, full_name, department) VALUES (?, ?, ?, ?)');
insertUser.run('guest', 'guest', 'Alex Martin', 'Genie Informatique');
insertUser.run('user2', 'user2', 'Jordan Lee', 'Genie Electrique');
insertUser.run('user3', 'user3', 'Sam Rivera', 'Genie Mecanique');
insertUser.run('user4', 'user4', 'Morgan Chen', 'Genie Civil');

db.prepare('INSERT INTO scholarship (title, code) VALUES (?, ?)').run('Bourse Excellence 2026', FLAG);

const insertGrade = db.prepare('INSERT INTO grades (student_id, subject, grade, coefficient) VALUES (?, ?, ?, ?)');

insertGrade.run(1, 'Algorithmique', 14, 3);
insertGrade.run(1, 'Bases de Donnees', 12, 2);
insertGrade.run(1, 'Reseaux', 11, 2);
insertGrade.run(1, 'Systemes', 13, 2);
insertGrade.run(1, 'Mathematiques', 10, 3);

insertGrade.run(2, 'Circuits Electriques', 15, 3);
insertGrade.run(2, 'Electronique', 13, 2);
insertGrade.run(2, 'Automatique', 14, 2);
insertGrade.run(2, 'Mathematiques', 12, 2);
insertGrade.run(2, 'Physique', 11, 3);

insertGrade.run(3, 'Mecanique des Fluides', 16, 3);
insertGrade.run(3, 'Thermodynamique', 14, 2);
insertGrade.run(3, 'Materiaux', 13, 2);
insertGrade.run(3, 'Mathematiques', 11, 2);
insertGrade.run(3, 'Dessin Technique', 15, 3);

insertGrade.run(4, 'Structures', 12, 3);
insertGrade.run(4, 'Geotechnique', 14, 2);
insertGrade.run(4, 'Hydraulique', 13, 2);
insertGrade.run(4, 'Mathematiques', 10, 2);
insertGrade.run(4, 'Topographie', 11, 3);

function authenticate(req, res, next) {
  let token = null;
  if (req.headers.cookie) {
    const match = req.headers.cookie.match(/(?:^|;\s*)session=([^\s;]+)/);
    if (match) token = match[1];
  }
  if (!token || !sessions.has(token)) {
    return res.status(401).json({ error: 'Session invalide' });
  }
  req.user = sessions.get(token);
  next();
}

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Identifiants requis' });
  }
  const user = db.prepare('SELECT id, username, full_name, department FROM users WHERE username = ? AND password = ?').get(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Identifiants invalides' });
  }
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, user);
  res.setHeader('Set-Cookie', `session=${token}; Path=/; HttpOnly; SameSite=Lax`);
  res.json({ user });
});

app.post('/api/logout', (req, res) => {
  if (req.headers.cookie) {
    const match = req.headers.cookie.match(/(?:^|;\s*)session=([^\s;]+)/);
    if (match) sessions.delete(match[1]);
  }
  res.setHeader('Set-Cookie', 'session=; Path=/; Max-Age=0');
  res.json({ success: true });
});

app.get('/api/profile', authenticate, (req, res) => {
  res.json({ user: req.user });
});

app.get('/api/students', authenticate, (req, res) => {
  const students = db.prepare('SELECT id, full_name, department FROM users ORDER BY id').all();
  res.json({ students });
});

app.get('/api/grades', authenticate, (req, res) => {
  const studentId = req.query.student_id;
  if (!studentId) {
    return res.status(400).json({ error: 'Parametre student_id requis' });
  }
  try {
    const grades = db.prepare(`SELECT id, subject, grade, coefficient FROM grades WHERE student_id = ${studentId}`).all();
    let totalWeighted = 0;
    let totalCoeff = 0;
    for (const g of grades) {
      totalWeighted += g.grade * g.coefficient;
      totalCoeff += g.coefficient;
    }
    const average = totalCoeff > 0 ? totalWeighted / totalCoeff : 0;
    res.json({
      grades,
      average: Math.round(average * 100) / 100
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/schedule', authenticate, (req, res) => {
  res.json({
    semester: 'S1 2026-2027',
    slots: [
      { day: 'Lundi',    time: '08:30-10:00', subject: 'Algorithmique',        type: 'Cours', room: 'Amphi A' },
      { day: 'Lundi',    time: '10:15-11:45', subject: 'Bases de Donnees',     type: 'Cours', room: 'Salle 201' },
      { day: 'Lundi',    time: '13:00-14:30', subject: 'TP Reseaux',           type: 'TP',    room: 'Lab 1' },
      { day: 'Mardi',    time: '08:30-10:00', subject: 'Systemes',             type: 'Cours', room: 'Salle 102' },
      { day: 'Mardi',    time: '10:15-11:45', subject: 'Mathematiques',        type: 'Cours', room: 'Amphi B' },
      { day: 'Mardi',    time: '14:00-15:30', subject: 'TD Algorithmique',     type: 'TD',    room: 'Salle 103' },
      { day: 'Mercredi', time: '08:30-10:00', subject: 'Reseaux',              type: 'Cours', room: 'Salle 204' },
      { day: 'Mercredi', time: '10:15-11:45', subject: 'TD Mathematiques',     type: 'TD',    room: 'Salle 105' },
      { day: 'Mercredi', time: '13:00-16:00', subject: 'TP Bases de Donnees',  type: 'TP',    room: 'Lab 2' },
      { day: 'Jeudi',    time: '08:30-10:00', subject: 'TD Systemes',          type: 'TD',    room: 'Salle 102' },
      { day: 'Jeudi',    time: '10:15-11:45', subject: 'TD Reseaux',           type: 'TD',    room: 'Salle 204' },
      { day: 'Jeudi',    time: '14:00-15:30', subject: 'TP Algorithmique',     type: 'TP',    room: 'Lab 1' },
      { day: 'Vendredi', time: '08:30-10:00', subject: 'TD Bases de Donnees',  type: 'TD',    room: 'Salle 201' },
      { day: 'Vendredi', time: '10:15-11:45', subject: 'TP Systemes',          type: 'TP',    room: 'Lab 3' },
    ]
  });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0');
