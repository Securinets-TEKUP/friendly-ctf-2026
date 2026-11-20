const express = require('express');
const jwt = require('jsonwebtoken');
const path = require('path');
const Database = require('better-sqlite3');

const app = express();
const PORT = 8080;
const SECRET = 'iloveyou';
const FLAG = process.env.RCTF_FLAG || 'Securinets{PLACEHOLDER_FLAG}';

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const db = new Database(':memory:');

db.exec(`
  CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'student',
    full_name TEXT NOT NULL
  );
  CREATE TABLE grades (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    subject TEXT NOT NULL,
    grade REAL NOT NULL,
    coefficient REAL NOT NULL DEFAULT 1,
    FOREIGN KEY (student_id) REFERENCES users(id)
  );
`);

db.prepare('INSERT INTO users (username, password, role, full_name) VALUES (?, ?, ?, ?)').run(
  'rayan.mejri', 'banga132', 'student', 'Rayan Mejri'
);

const student = db.prepare('SELECT id FROM users WHERE username = ?').get('rayan.mejri');
const insertGrade = db.prepare('INSERT INTO grades (student_id, subject, grade, coefficient) VALUES (?, ?, ?, ?)');

const subjects = [
  ['Mathematics',        7,   2],
  ['Physics',            5,   1],
  ['Computer Science',   8,   2],
  ['Electronics',        4,   1],
  ['Signal Processing',  9,   2],
  ['Networks',           6,   2],
];

for (const [name, grade, coeff] of subjects) {
  insertGrade.run(student.id, name, grade, coeff);
}

function authenticate(req, res, next) {
  let token = null;
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    token = header.slice(7);
  } else if (req.headers.cookie) {
    const match = req.headers.cookie.match(/(?:^|;\s*)token=([^\s;]+)/);
    if (match) token = match[1];
  }
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }
  const user = db.prepare('SELECT id, username, role, full_name FROM users WHERE username = ? AND password = ?').get(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }
  const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, SECRET);
  res.cookie('token', token, { httpOnly: false, sameSite: 'Lax' });
  res.json({
    token,
    user: { id: user.id, username: user.username, role: user.role, full_name: user.full_name }
  });
});

app.get('/api/profile', authenticate, (req, res) => {
  const user = db.prepare('SELECT id, username, full_name FROM users WHERE id = ?').get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user: { ...user, role: req.user.role } });
});

app.get('/api/grades', authenticate, (req, res) => {
  let grades;
  if (req.user.role === 'admin') {
    grades = db.prepare(`
      SELECT g.id, g.subject, g.grade, g.coefficient, u.full_name, u.username, u.id as student_id
      FROM grades g JOIN users u ON g.student_id = u.id
      ORDER BY u.full_name, g.id
    `).all();
  } else {
    grades = db.prepare(
      'SELECT id, subject, grade, coefficient FROM grades WHERE student_id = ? ORDER BY id'
    ).all(req.user.id);
  }

  let totalWeighted = 0;
  let totalCoeff = 0;
  for (const g of grades) {
    totalWeighted += g.grade * g.coefficient;
    totalCoeff += g.coefficient;
  }
  const average = totalCoeff > 0 ? totalWeighted / totalCoeff : 0;

  res.json({
    grades,
    average: Math.round(average * 100) / 100,
    passed: average >= 10
  });
});

app.put('/api/grades/:id', authenticate, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Insufficient privileges' });
  }

  const gradeId = parseInt(req.params.id, 10);
  if (isNaN(gradeId)) {
    return res.status(400).json({ error: 'Invalid grade ID' });
  }

  const { grade } = req.body;
  if (typeof grade !== 'number' || grade < 0 || grade > 20) {
    return res.status(400).json({ error: 'Grade must be a number between 0 and 20' });
  }

  const existing = db.prepare('SELECT student_id FROM grades WHERE id = ?').get(gradeId);
  if (!existing) {
    return res.status(404).json({ error: 'Grade entry not found' });
  }

  db.prepare('UPDATE grades SET grade = ? WHERE id = ?').run(grade, gradeId);

  const allGrades = db.prepare('SELECT grade, coefficient FROM grades WHERE student_id = ?').all(existing.student_id);
  let totalWeighted = 0;
  let totalCoeff = 0;
  for (const g of allGrades) {
    totalWeighted += g.grade * g.coefficient;
    totalCoeff += g.coefficient;
  }
  const average = totalCoeff > 0 ? totalWeighted / totalCoeff : 0;
  const roundedAvg = Math.round(average * 100) / 100;

  res.json({ success: true, average: roundedAvg, passed: average >= 10 });
});

app.get('/api/transcript', authenticate, (req, res) => {
  const studentId = req.user.role === 'admin' && req.query.student_id
    ? parseInt(req.query.student_id, 10)
    : req.user.id;

  const user = db.prepare('SELECT id, username, full_name FROM users WHERE id = ?').get(studentId);
  if (!user) return res.status(404).json({ error: 'Student not found' });

  const grades = db.prepare(
    'SELECT subject, grade, coefficient FROM grades WHERE student_id = ? ORDER BY id'
  ).all(studentId);

  let totalWeighted = 0;
  let totalCoeff = 0;
  for (const g of grades) {
    totalWeighted += g.grade * g.coefficient;
    totalCoeff += g.coefficient;
  }
  const average = totalCoeff > 0 ? totalWeighted / totalCoeff : 0;
  const roundedAvg = Math.round(average * 100) / 100;

  const passed = average >= 10;
  const response = {
    student: user.full_name,
    student_id: 'ETU-2026-04817',
    department: 'Genie Informatique',
    semester: 'S1 2026-2027',
    grades,
    average: roundedAvg,
    result: passed ? 'Admis' : 'Non admis'
  };
  if (passed) response.validation_code = FLAG;
  res.json(response);
});

app.get('/api/schedule', authenticate, (req, res) => {
  res.json({
    semester: 'S1 2026-2027',
    slots: [
      { day: 'Lundi',    time: '08:30-10:00', subject: 'Mathematiques',       type: 'Cours',  room: 'Amphi A' },
      { day: 'Lundi',    time: '10:15-11:45', subject: 'Physique',            type: 'Cours',  room: 'Salle 102' },
      { day: 'Lundi',    time: '13:00-14:30', subject: 'TP Electronique',     type: 'TP',     room: 'Lab 3' },
      { day: 'Mardi',    time: '08:30-10:00', subject: 'Informatique',        type: 'Cours',  room: 'Salle 201' },
      { day: 'Mardi',    time: '10:15-11:45', subject: 'Traitement du Signal',type: 'Cours',  room: 'Amphi B' },
      { day: 'Mardi',    time: '14:00-15:30', subject: 'TD Mathematiques',    type: 'TD',     room: 'Salle 103' },
      { day: 'Mercredi', time: '08:30-10:00', subject: 'Reseaux',            type: 'Cours',  room: 'Salle 204' },
      { day: 'Mercredi', time: '10:15-11:45', subject: 'TD Physique',        type: 'TD',     room: 'Salle 102' },
      { day: 'Mercredi', time: '13:00-16:00', subject: 'TP Informatique',    type: 'TP',     room: 'Lab 1' },
      { day: 'Jeudi',    time: '08:30-10:00', subject: 'Electronique',       type: 'Cours',  room: 'Amphi A' },
      { day: 'Jeudi',    time: '10:15-11:45', subject: 'TD Signal',          type: 'TD',     room: 'Salle 105' },
      { day: 'Jeudi',    time: '14:00-15:30', subject: 'TD Reseaux',         type: 'TD',     room: 'Salle 204' },
      { day: 'Vendredi', time: '08:30-10:00', subject: 'TD Informatique',    type: 'TD',     room: 'Salle 201' },
      { day: 'Vendredi', time: '10:15-11:45', subject: 'TD Electronique',    type: 'TD',     room: 'Salle 106' },
      { day: 'Samedi',   time: '08:30-10:00', subject: 'TP Reseaux',         type: 'TP',     room: 'Lab 2' },
    ]
  });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0');
