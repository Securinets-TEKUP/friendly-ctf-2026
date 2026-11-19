
const KNOWLEDGE_BASE = [
  {
  keywords: ['architecture', 'design pattern', 'structure of this app', 'how is this app built', 'how was this built', 'system design'],
  answer:
    "Nothing too complicated really. There’s the part you interact with, and some backend stuff handling the requests and data behind the scenes. " +
    "Everything is connected through the app’s API, and access is handled in the background."
},
  {
  keywords: ['what language', 'programming language', 'written in', 'coded in', 'backend language'],
  answer:
    "It’s mainly built with JavaScript. The frontend uses the usual HTML, CSS, and JavaScript stuff, " +
    "while the backend also runs on JavaScript."
},
  {
    keywords: ['library', 'libraries', 'package', 'packages', 'dependency', 'dependencies', 'npm modules'],
    answer:
      "Backend dependencies: express@4.19.2 (HTTP server/routing), " +
      "fast-jwt@6.2.3 (JWT sign/verify), bcryptjs@2.4.3 (password hashing), "
  },
  {
  keywords: ['database', 'db', 'where is data stored', 'store data', 'persistence'],
  answer:
    "The data is just kept locally by the app. It’s a pretty simple setup, so there’s no separate database service running behind it."
},
  {
    keywords: ['auth', 'authentication', 'login system', 'how does auth work', 'session'],
    answer:
      "Auth flow: password hashed with bcrypt at register time -> compared at login -> " +
      "on success a JWT is signed (fast-jwt, HS256, symmetric secret, 2h expiry) "
  },
  {
    keywords: ['admin', 'admin panel', 'admin access', 'privilege', 'role check'],
    answer:
      "The admin page is gated by an adminMiddleware that checks the 'role' claim " +
      "decoded from the JWT payload. Anything with role !== 'admin' gets a 403."
  },
  {
    keywords: ['token format', 'jwt structure', 'what does the token contain', 'jwt claims'],
    answer:
      "Token payload contains: id, email, role, iat, exp"
  },
  {
    keywords: ['hello', 'hi', 'greetings', 'hey', 'howdy', 'sup'],
    answer:
      "Hello! How can I assist you today?"
  }
  
];



const DEFAULT_REPLIES = [
  "Not sure I follow - can you rephrase that?",
  "Hmm, I don't have a good answer for that one.",
  "Can you give me a bit more detail?",
  "I'll note that down. What else is on your mind?",
  "That's outside what I can help with right now.",
  "Let's keep chatting - ask me something else."
];

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function matchesAny(lowerMessage, keywords) {
  return keywords.some((kw) => lowerMessage.includes(kw));
}

function getBotReply(message) {
  const lower = message.toLowerCase();


  for (const entry of KNOWLEDGE_BASE) {
    if (matchesAny(lower, entry.keywords)) {
      return entry.answer;
    }
  }

  return pickRandom(DEFAULT_REPLIES);
}

module.exports = { getBotReply };