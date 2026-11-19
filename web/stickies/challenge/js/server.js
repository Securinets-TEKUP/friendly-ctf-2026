const express = require('express');
const session = require('express-session');
const fs = require('fs');
const path = require('path');
const db = require('./db');

const app = express();
const port = process.env.PORT || 8080;
const htmlDir = path.join(__dirname, '..', 'html');
const cssDir = path.join(__dirname, '..', 'css');
const sessionSecret = process.env.SESSION_SECRET || 'stickies-local-development-secret';

if (process.env.NODE_ENV === 'production' && !process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET is required in production');
}

function matchesValue(value, query) {
  if (query !== null && typeof query === 'object' && !Array.isArray(query)) {
    return Object.entries(query).every(([operator, argument]) => {
      if (operator === '$ne') return value !== argument;
      if (operator === '$regex') {
        try {
          return new RegExp(argument).test(String(value));
        } catch {
          return false;
        }
      }
      return false;
    });
  }
  return value === query;
}

function findOne(collection, query) {
  return collection.find((document) =>
    Object.entries(query).every(([field, value]) => matchesValue(document[field], value))
  ) || null;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function page(title, body) {
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<link rel="stylesheet" href="/css/style.css"></head><body>${body}</body></html>`;
}

function sendPage(res, title, body, status = 200) {
  res.status(status).send(page(title, body));
}

const loginTemplate = fs.readFileSync(path.join(htmlDir, 'login.html'), 'utf8');
const dashboardTemplate = fs.readFileSync(path.join(htmlDir, 'dashboard.html'), 'utf8');
const whoAreYouTemplate = fs.readFileSync(path.join(htmlDir, 'whoareyou.html'), 'utf8');

function renderTemplate(template, values) {
  return Object.entries(values).reduce(
    (html, [key, value]) => html.replaceAll(`{{${key}}}`, value),
    template
  );
}

app.use(express.json({ limit: '10kb' }));
app.use(session({
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' }
}));

app.get('/', (req, res) => res.sendFile(path.join(htmlDir, 'index.html')));
app.get('/css/style.css', (req, res) => res.sendFile(path.join(cssDir, 'style.css')));
app.get('/login', (req, res) => res.send(renderTemplate(loginTemplate, { ERROR: '' })));

app.post('/login', (req, res, next) => {
  if (!req.is('application/json')) {
    return res.status(415).send(renderTemplate(loginTemplate, {
      ERROR: 'Content-Type must be application/json'
    }));
  }

  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).send(renderTemplate(loginTemplate, {
      ERROR: 'Invalid JSON body'
    }));
  }

  delete req.session.matchedUserId;
  delete req.session.legit;

  const user = findOne(db.collections.users, { username: req.body.username, password: req.body.password });
  if (!user) {
    return res.status(200).send(renderTemplate(loginTemplate, {
      ERROR: 'Invalid credentials'
    }));
  }

  const usedOperator =
    typeof req.body.username !== 'string' ||
    typeof req.body.password !== 'string';

  req.session.regenerate((error) => {
    if (error) return next(error);

    req.session.matchedUserId = user.id;
    req.session.legit = !usedOperator;
    res.redirect(usedOperator ? '/whoareyou' : '/dashboard');
  });
});

app.get('/whoareyou', (req, res) => {
  if (!req.session.matchedUserId) return res.redirect('/login');
  if (req.session.legit) return res.redirect('/dashboard');
  res.send(whoAreYouTemplate);
});

app.get('/dashboard', (req, res) => {
  if (!req.session.matchedUserId) return res.redirect('/login');
  if (!req.session.legit) return res.redirect('/whoareyou');
  const user = findOne(db.collections.users, { id: req.session.matchedUserId });
  if (!user) {
    return req.session.destroy(() => res.redirect('/login'));
  }
  if (!process.env.RCTF_FLAG) {
    return res.status(500).send('Challenge configuration error: RCTF_FLAG is missing');
  }

  const userNotes = db.collections.notes.filter((note) => note.userId === user.id);
  const renderedNotes = userNotes.map((note) => `
    <article class="note">
      <h2>${escapeHtml(note.title)}</h2>
      <p>${escapeHtml(note.isFlag ? process.env.RCTF_FLAG : note.body)}</p>
    </article>
  `).join('');
  res.send(renderTemplate(dashboardTemplate, {
    USERNAME: escapeHtml(user.username),
    NOTES: renderedNotes
  }));
});

app.post('/reset', (req, res) => req.session.destroy(() => res.json({ ok: true })));
app.get('/logout', (req, res) => req.session.destroy(() => res.redirect('/')));

app.listen(port, () => console.log(`Stickies listening on port ${port}`));
