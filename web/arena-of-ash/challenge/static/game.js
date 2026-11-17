// ---------- palettes ----------
const PALETTES = {
  hero:   { o:"#1a1024", s:"#e8b98a", h:"#4a3b63", b:"#3a4a8a", w:"#dfe6ff" },
  knight: { o:"#2a1a0a", s:"#d9a876", h:"#ffcf4d", b:"#8a6d1f", g:"#ffe68a", w:"#fff6d8", r:"#ff3b6e" },
  enemy:  { o:"#000000", s:"#3a2040", h:"#120018", b:"#6e1030", r:"#ff2b4a", w:"#2a0012" }
};

const HERO_GRID = [
  "........","...hhh..","..hsssh.","..swsss.","..sssss.","...sss..",
  "..bbbb..",".bbbbbb.",".bbbbbb.","..bb.bb.","..bb.bb.","..oo.oo.","........"
];
const KNIGHT_GRID = [
  "...rr...","..rggr..",".ggwwgg.",".gwrwrg.",".ggwwgg.","..gbbg..",
  ".bbbbbb.","bbbbbbbb","bbbhbbbb","bbbhbbbb","..bb.bb.","..oo.oo.","........"
];
const ENEMY_GRID = [
  "...oo...","..orro..",".orrrro.",".orwrwo.",".orrrro.","..bbbb..",
  ".bbhbbh.","bbbhbbbh","bbbbbbbb","..b..b..","..o..o..","........","........"
];

function mirrorGrid(half) { return half.map(r => r + r.split("").reverse().join("")); }

function drawSprite(canvas, grid, palette, cell, flip) {
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const full = mirrorGrid(grid);
  const w = full[0].length, h = full.length;
  const offX = Math.floor((canvas.width / cell - w) / 2);
  const offY = Math.floor((canvas.height / cell - h) / 2);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = flip ? full[y][w - 1 - x] : full[y][x];
      if (ch === ".") continue;
      ctx.fillStyle = palette[ch] || "#fff";
      ctx.fillRect((offX + x) * cell, (offY + y) * cell, cell, cell);
    }
  }
}

// ---------- screens ----------
function showScreen(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById(id).classList.add("active");
}
function getToken() { return localStorage.getItem("arena_token"); }
function setToken(t) { localStorage.setItem("arena_token", t); }
async function api(path, opts = {}) {
  const headers = opts.headers || {};
  const token = getToken();
  if (token) headers["Authorization"] = "Bearer " + token;
  if (opts.body) headers["Content-Type"] = "application/json";
  const res = await fetch(path, { ...opts, headers });
  return res.json();
}

// ---------- login (name only) ----------
document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("in-name").value.trim();
  const errEl = document.getElementById("login-error");
  errEl.textContent = "";
  if (!name) { errEl.textContent = "NAME REQUIRED"; return; }
  const data = await api("/api/register", { method: "POST", body: JSON.stringify({ name }) });
  if (data.error) { errEl.textContent = data.error.toUpperCase(); return; }
  setToken(data.token);
  await enterMenu();
});

// ---------- menu ----------
async function enterMenu() {
  const state = await api("/api/state");
  if (state.error) { showScreen("screen-login"); return; }

  document.getElementById("menu-name").textContent = state.character.toUpperCase();
  document.getElementById("menu-power").textContent = "POWER: " + state.power;

  const isKnight = state.character === "Colossal Knight";
  drawSprite(document.getElementById("menu-sprite"),
             isKnight ? KNIGHT_GRID : HERO_GRID,
             isKnight ? PALETTES.knight : PALETTES.hero, 6, false);

  const board = await api("/api/leaderboard");
  const list = document.getElementById("leaderboard");
  list.innerHTML = "";
  board.forEach((row, i) => {
    const li = document.createElement("li");
    if (i === 0) li.classList.add("top");
    li.innerHTML = `<span>#${i + 1} ${row.name}</span><span>${row.power}</span>`;
    list.appendChild(li);
  });

  window.__state = state;
  showScreen("screen-menu");
}

document.getElementById("btn-arena").addEventListener("click", () => startArena(window.__state));
document.getElementById("btn-retry").addEventListener("click", enterMenu);

// ---------- arena ----------
let arena = null;
let frame = 0;
let lastAttackPress = false;

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function startArena(state) {
  const isKnight = state.character === "Colossal Knight";
  arena = {
    player: {
      x: 60, y: 150, targetX: 60, targetY: 150,
      hp: 100, maxHp: 100,
      grid: isKnight ? KNIGHT_GRID : HERO_GRID,
      palette: isKnight ? PALETTES.knight : PALETTES.hero,
      flip: false, scale: 1,
      hurtFlash: 0, deathProgress: 0,
      power: state.power, name: state.character,
    },
    enemy: {
      x: 520, y: 150, targetX: 520, targetY: 150,
      hp: 100, maxHp: 100,
      grid: ENEMY_GRID, palette: PALETTES.enemy,
      flip: true, scale: 1.4,
      hurtFlash: 0, deathProgress: 0,
      power: state.enemy_power, name: state.enemy_name,
    },
    shake: 0, damageNumbers: [], particles: [],
    locked: false, keys: {},
  };
  lastAttackPress = false;
  frame = 0;

  document.getElementById("hud-player-name").textContent = state.character.toUpperCase();
  document.getElementById("hud-enemy-name").textContent = state.enemy_name.toUpperCase();
  document.getElementById("hud-player-power").textContent = "POWER: " + state.power;
  document.getElementById("hud-enemy-power").textContent = "POWER: " + state.enemy_power;
  document.getElementById("hp-player").style.width = "100%";
  document.getElementById("hp-enemy").style.width = "100%";
  document.getElementById("arena-msg").textContent = "";

  showScreen("screen-arena");
  requestAnimationFrame(arenaLoop);
}

window.addEventListener("keydown", (e) => { if (arena) arena.keys[e.key.toLowerCase()] = true; });
window.addEventListener("keyup",   (e) => { if (arena) arena.keys[e.key.toLowerCase()] = false; });

function arenaLoop() {
  if (!arena || !document.getElementById("screen-arena").classList.contains("active")) return;
  frame++;
  const p = arena.player, e = arena.enemy;

  if (!arena.locked && p.deathProgress === 0) {
    const sp = 3.5;
    if (arena.keys["arrowleft"])  p.targetX -= sp;
    if (arena.keys["arrowright"]) p.targetX += sp;
    if (arena.keys["arrowup"])    p.targetY -= sp;
    if (arena.keys["arrowdown"])  p.targetY += sp;
    p.targetX = Math.max(20, Math.min(620, p.targetX));
    p.targetY = Math.max(40, Math.min(280, p.targetY));
  }

  p.x += (p.targetX - p.x) * 0.20;
  p.y += (p.targetY - p.y) * 0.20;
  e.x += (e.targetX - e.x) * 0.25;
  e.y += (e.targetY - e.y) * 0.25;

  p.hurtFlash = Math.max(0, p.hurtFlash - 0.04);
  e.hurtFlash = Math.max(0, e.hurtFlash - 0.04);
  arena.shake *= 0.88;
  if (arena.shake < 0.5) arena.shake = 0;

  for (let i = arena.particles.length - 1; i >= 0; i--) {
    const pt = arena.particles[i];
    pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.35; pt.vx *= 0.98; pt.life--;
    if (pt.life <= 0) arena.particles.splice(i, 1);
  }
  for (let i = arena.damageNumbers.length - 1; i >= 0; i--) {
    const dn = arena.damageNumbers[i];
    dn.y -= 1; dn.life--;
    if (dn.life <= 0) arena.damageNumbers.splice(i, 1);
  }

  const dist = Math.hypot(p.x - e.x, p.y - e.y);
  const inRange = dist < 110;

  if (arena.keys["f"] && !lastAttackPress && inRange && !arena.locked && p.deathProgress === 0) {
    doAttack();
  }
  lastAttackPress = arena.keys["f"];

  drawArena();

  if (!arena.locked) {
    document.getElementById("arena-msg").textContent =
      inRange ? "\u25B6 PRESS F TO ATTACK" : "MOVE CLOSER TO THE REAPER";
  }
  requestAnimationFrame(arenaLoop);
}

function drawArena() {
  const ctx = document.getElementById("game-canvas").getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  if (arena.shake > 0) {
    ctx.translate((Math.random()-0.5)*arena.shake, (Math.random()-0.5)*arena.shake);
  }
  ctx.fillStyle = "#140f22";
  ctx.fillRect(-30, -30, 700, 380);
  ctx.strokeStyle = "#241c3a";
  for (let x = 0; x < 640; x += 32) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 320); ctx.stroke();
  }

  const e = arena.enemy;
  if (e.deathProgress === 0) {
    const pulse = 0.5 + 0.5 * Math.sin(frame / 12);
    const g = ctx.createRadialGradient(e.x, e.y, 10, e.x, e.y, 90);
    g.addColorStop(0,   `rgba(255, 43, 74, ${0.30 + 0.20 * pulse})`);
    g.addColorStop(0.5, `rgba(180, 20, 60, ${0.15 + 0.10 * pulse})`);
    g.addColorStop(1,   "rgba(140, 10, 40, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(e.x - 90, e.y - 90, 180, 180);
  }

  drawActor(ctx, e);
  drawActor(ctx, arena.player);

  for (const dn of arena.damageNumbers) {
    const a = Math.min(1, dn.life / 25);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `bold ${dn.fontSize || 22}px "Courier New", monospace`;
    ctx.textAlign = "center";
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 4;
    ctx.strokeText(dn.text, dn.x, dn.y);
    ctx.fillStyle = dn.color;
    ctx.fillText(dn.text, dn.x, dn.y);
    ctx.restore();
  }

  for (const pt of arena.particles) {
    ctx.globalAlpha = Math.min(1, pt.life / 20);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawActor(ctx, actor) {
  if (actor.deathProgress >= 1) return;
  const bob = Math.sin(frame / 10 + (actor === arena.enemy ? 1.5 : 0)) * 3;

  const tmp = document.createElement("canvas");
  tmp.width = 64; tmp.height = 64;
  drawSprite(tmp, actor.grid, actor.palette, 4, actor.flip);

  if (actor.hurtFlash > 0) {
    const t = tmp.getContext("2d");
    t.globalCompositeOperation = "source-atop";
    t.fillStyle = "#ff3050";
    t.globalAlpha = actor.hurtFlash;
    t.fillRect(0, 0, 64, 64);
  }
  if (actor.deathProgress > 0) {
    const t = tmp.getContext("2d");
    t.globalCompositeOperation = "source-atop";
    t.fillStyle = "#222";
    t.globalAlpha = actor.deathProgress * 0.85;
    t.fillRect(0, 0, 64, 64);
  }

  ctx.save();
  ctx.globalAlpha = 1 - actor.deathProgress;
  const sc = actor.scale || 1;
  const w = 64 * sc, h = 64 * sc;
  if (actor.deathProgress > 0) {
    ctx.translate(actor.x, actor.y + bob);
    ctx.rotate(actor.deathProgress * Math.PI / 2);
    ctx.drawImage(tmp, -w/2, -h/2, w, h);
  } else {
    ctx.drawImage(tmp, actor.x - w/2, actor.y - h/2 + bob, w, h);
  }
  ctx.restore();
}

function spawnDamageNumber(x, y, text, color, fontSize) {
  arena.damageNumbers.push({ x, y, text, color, fontSize, life: 60 });
}
function spawnParticles(x, y, count, color) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 2 + Math.random() * 5;
    arena.particles.push({
      x, y,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s - 3,
      life: 30 + Math.floor(Math.random() * 25),
      color, size: 2 + Math.floor(Math.random() * 4),
    });
  }
}
function flashScreen(alpha = 0.4, duration = 300) {
  const ov = document.getElementById("flash-overlay");
  ov.style.transition = "none";
  ov.style.opacity = String(alpha);
  void ov.offsetWidth;
  ov.style.transition = `opacity ${duration}ms ease-out`;
  ov.style.opacity = "0";
}
function setHpBar(id, hp, maxHp) {
  document.getElementById(id).style.width = (hp / maxHp * 100) + "%";
}
function animateDeath(actor) {
  return new Promise(resolve => {
    const start = performance.now();
    const dur = 900;
    function tick(now) {
      const t = Math.min(1, (now - start) / dur);
      actor.deathProgress = t;
      if (t < 1) requestAnimationFrame(tick); else resolve();
    }
    requestAnimationFrame(tick);
  });
}

async function doAttack() {
  const p = arena.player, e = arena.enemy;
  arena.locked = true;
  const msg = document.getElementById("arena-msg");
  const isStrong = p.power > e.power;
  const origPX = p.targetX, origPY = p.targetY;

  // 1. Lunge
  p.targetX = p.x + (e.x - p.x) * 0.45;
  p.targetY = p.y + (e.y - p.y) * 0.45;
  msg.textContent = "YOU STRIKE...";
  await sleep(220);

  if (isStrong) {
    // STRONG — one shot
    e.hurtFlash = 1;
    arena.shake = 22;
    spawnParticles(e.x, e.y, 30, "#ffcf4d");
    spawnParticles(e.x, e.y, 15, "#ff3050");
    spawnDamageNumber(e.x, e.y - 50, `-${p.power}`, "#ffcf4d", 32);
    spawnDamageNumber(e.x + 40, e.y - 80, "CRITICAL!", "#ff3050", 22);
    flashScreen(0.35, 400);
    msg.textContent = "MASSIVE STRIKE!";
    e.hp = 0;
    setHpBar("hp-enemy", 0, e.maxHp);
    await sleep(280);

    p.targetX = origPX; p.targetY = origPY;
    await sleep(180);

    msg.textContent = "THE REAPER FALLS...";
    await animateDeath(e);
    spawnParticles(e.x, e.y, 60, "#8a1f3a");
    spawnParticles(e.x, e.y, 40, "#ff3050");
    arena.shake = 30;
    flashScreen(0.5, 500);
    await sleep(400);

    const result = await api("/api/attack", { method: "POST" });
    await sleep(500);
    showResult(result.result === "win", result.flag);
  } else {
    // WEAK — barely scratches
    const dmg = Math.max(1, Math.round(p.power * 0.02));
    e.hurtFlash = 0.35;
    arena.shake = 4;
    spawnParticles(e.x, e.y, 6, "#aaa");
    spawnDamageNumber(e.x, e.y - 40, `-${dmg}`, "#aaa", 16);
    msg.textContent = "THE REAPER BARELY FLINCHES";
    e.hp = Math.max(0, e.hp - dmg);
    setHpBar("hp-enemy", e.hp, e.maxHp);
    await sleep(350);

    p.targetX = origPX; p.targetY = origPY;
    await sleep(220);

    const origEX = e.targetX, origEY = e.targetY;
    msg.textContent = "THE REAPER SWINGS!";
    e.targetX = e.x + (p.x - e.x) * 0.35;
    e.targetY = e.y + (p.y - e.y) * 0.35;
    await sleep(280);

    p.hurtFlash = 1;
    arena.shake = 35;
    spawnParticles(p.x, p.y, 40, "#ff3050");
    spawnDamageNumber(p.x, p.y - 50, "OVERKILL", "#ff3050", 34);
    flashScreen(0.6, 500);
    msg.textContent = "A SINGLE BLOW ENDS YOU.";
    p.hp = 0;
    setHpBar("hp-player", 0, p.maxHp);
    await sleep(350);

    e.targetX = origEX; e.targetY = origEY;
    await sleep(200);

    await animateDeath(p);
    spawnParticles(p.x, p.y, 50, "#e9e4f5");
    await sleep(400);

    await api("/api/attack", { method: "POST" });
    await sleep(500);
    showResult(false);
  }
}

function showResult(won, flag) {
  document.getElementById("result-title").textContent = won ? "VICTORY" : "DEFEATED";
  document.getElementById("result-title").style.color = won ? "var(--accent2)" : "var(--accent)";
  document.getElementById("result-text").textContent = won
    ? "The Reaper has fallen. Your power was unmistakable."
    : "A power of " + arena.player.power + " was nothing against " + arena.enemy.power + ". Perhaps someone stronger walks the leaderboard.";
  document.getElementById("result-flag").textContent = flag || "";
  showScreen("screen-result");
}

// auto-resume
(async () => {
  if (getToken()) {
    const st = await api("/api/state");
    if (!st.error) { window.__state = st; await enterMenu(); return; }
  }
  showScreen("screen-login");
})();
