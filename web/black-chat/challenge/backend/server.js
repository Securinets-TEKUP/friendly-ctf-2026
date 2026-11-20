

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const path = require('path');

const db = require('./db');
const { generateToken, authMiddleware, adminMiddleware } = require('./auth');
const { getBotReply } = require('./Chatbot');

const app = express();
const PORT = process.env.PORT || 20023;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());

const COOKIE_NAME = 'token';
const COOKIE_OPTIONS = {
  httpOnly: true,      
  sameSite: 'lax',      
  secure: false,        
  maxAge: 2 * 60 * 60 * 1000 
};


app.use(express.static(path.join(__dirname, '..', 'frontend')));



app.post('/api/register', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  if (db.findUserByEmail(email)) {
    return res.status(400).json({ error: 'This email is already registered' });
  }

  const newUser = {
    id: Date.now(),
    email,
    password: bcrypt.hashSync(password, 8),
    role: 'user'
  };

  db.addUser(newUser);

  const token = generateToken(newUser);
  res.cookie(COOKIE_NAME, token, COOKIE_OPTIONS);
  res.json({ role: newUser.role });
});

// Login an existing user
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;

  const user = db.findUserByEmail(email);
  if (!user) {
    return res.status(400).json({ error: 'Invalid email or password' });
  }

  const passwordMatches = bcrypt.compareSync(password, user.password);
  if (!passwordMatches) {
    return res.status(400).json({ error: 'Invalid email or password' });
  }

  const token = generateToken(user);
  res.cookie(COOKIE_NAME, token, COOKIE_OPTIONS);
  res.json({ role: user.role });
});

app.post('/api/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME, COOKIE_OPTIONS);
  res.json({ ok: true });
});

app.get('/api/me', authMiddleware, (req, res) => {
  res.json({ email: req.user.email, role: req.user.role });
});


app.post('/api/chat', authMiddleware, (req, res) => {
  const { message } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  const reply = getBotReply(message);

  res.json({ reply });
});


app.get('/api/admin/check', authMiddleware, adminMiddleware, (req, res) => {
  res.json({ ok: true, message: process.env.RCTF_FLAG || 'Securinets{7H3_5M4LL357_L13_C4N_H1D3_7H3_B1GG357_7RU7H}' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});