/* Postcard — client-side app (hash router, no build step) */
(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const IMG = (f) => `/assets/img/${f}`;
  const app = $("#app");

  const REGIONS = [
    { id: "all", label: "All destinations" },
    { id: "tunisia", label: "Tunisia" },
    { id: "europe", label: "Europe" },
    { id: "north-africa", label: "North Africa" },
    { id: "asia", label: "Asia" },
  ];

  const ICON = {
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    flip: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/></svg>',
    pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    pick: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="10" r="3"/><path d="M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11Z"/></svg>',
    print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="7"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    leaf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 4 13c0-6 7-9 16-9 0 9-3 16-9 16Z"/><path d="M4 20c4-4 7-6 11-8"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
  };

  // ---------------- data ----------------
  let CARDS = [];
  let CREDITS = {};
  const byId = (id) => CARDS.find((c) => c.id === id);

  async function loadData() {
    const [cards, credits] = await Promise.all([
      fetch("/assets/data/postcards.json").then((r) => r.json()),
      fetch("/assets/data/credits.json").then((r) => r.json()).catch(() => ({})),
    ]);
    CARDS = cards;
    CREDITS = credits;
  }

  // ---------------- ui helpers ----------------
  function toast(msg, kind = "") {
    const el = document.createElement("div");
    el.className = `toast ${kind}`;
    el.textContent = msg;
    $("#toasts").appendChild(el);
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 300); }, 4200);
  }

  function reveal() {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    $$(".reveal", app).forEach((el) => io.observe(el));
  }

  const card = (c, i = 0) => `
    <a class="dest-card reveal ${c.featured ? "featured" : ""}" href="#/postcard/${c.id}" style="transition-delay:${(i % 4) * 60}ms">
      <div class="media">
        <img src="${IMG(c.img)}" alt="${esc(c.name)}, ${esc(c.country)}" loading="lazy">
        ${c.featured ? '<span class="badge gold">★ Most loved</span>' : ""}
        <span class="stamp-mini">${c.flag}</span>
      </div>
      <div class="body">
        <span class="place">${esc(c.country)}</span>
        <h3>${esc(c.name)}</h3>
        <p>${esc(c.blurb)}</p>
        <div class="foot">
          <span class="badge sea">${esc(c.tagline)}</span>
          <span class="btn btn-ghost btn-sm">View ${ICON.arrow}</span>
        </div>
      </div>
    </a>`;

  const postcardEl = (c, { message, name, street, city, country } = {}) => `
    <div class="postcard-stage">
      <div class="postcard" id="postcard" title="Click to flip">
        <div class="face front">
          <img src="${IMG(c.img)}" alt="${esc(c.name)}">
          <div class="greeting"><small>Greetings from</small>${esc(c.name)}</div>
        </div>
        <div class="face back">
          <div class="message" id="pcMessage">${esc(message ?? `Dear friend,\n\nWish you were here! ${c.name} is even more beautiful than the pictures.\n\nSee you soon ♥`)}</div>
          <div class="divider"></div>
          <div class="addr">
            <div class="stamp"><img src="${IMG(c.img)}" alt=""></div>
            <div class="postmark">Postcard<br>${esc(c.country)}<br>2026</div>
            <div class="lines">
              <div id="pcName">${esc(name ?? "Sarra Ben Ali")}</div>
              <div id="pcStreet">${esc(street ?? "12 Rue de la Liberté")}</div>
              <div id="pcCity">${esc(city ?? "1002 Tunis")}</div>
              <div id="pcCountry">${esc(country ?? "Tunisia")}</div>
            </div>
          </div>
        </div>
      </div>
    </div>`;

  function bindFlip() {
    const pc = $("#postcard");
    if (!pc) return;
    pc.addEventListener("click", () => pc.classList.toggle("flipped"));
    $$("[data-flip]").forEach((b) => b.addEventListener("click", () => pc.classList.toggle("flipped")));
  }

  // ---------------- views ----------------
  const views = {};

  views.home = () => {
    const hero = byId("sidi-bou-said");
    const featured = ["sidi-bou-said", "santorini", "kyoto", "chebika"].map(byId).filter(Boolean);
    return `
    <section class="hero">
      <div class="hero-bg"><img src="${IMG(hero.img)}" alt="Sidi Bou Saïd overlooking the Gulf of Tunis"></div>
      <div class="wrap">
        <span class="eyebrow">Printed in Tunis · Mailed worldwide</span>
        <h1 style="margin-top:18px">Send a <em>real</em> postcard from anywhere.</h1>
        <p>Pick a destination, write a few lines, and we print your card on heavyweight matte stock and drop it in the mail. No stamps, no post-office queue.</p>
        <div class="hero-actions">
          <a class="btn btn-accent btn-lg" href="#/explore">Start exploring postcards ${ICON.arrow}</a>
          <a class="btn btn-light btn-lg" href="#/how-it-works">How it works</a>
        </div>
        <div class="hero-meta">
          <div><b>40+</b>countries delivered</div>
          <div><b>12k</b>cards mailed in beta</div>
          <div><b>4.9★</b>from early travellers</div>
        </div>
      </div>
      <span class="hero-credit">Photo: ${esc(CREDITS[hero.id]?.author || "")}</span>
    </section>

    <section class="section">
      <div class="wrap">
        <div class="section-head">
          <div>
            <span class="eyebrow">This season's favourites</span>
            <h2>Postcards people can't stop sending</h2>
          </div>
          <a class="btn btn-ghost" href="#/explore">See all ${CARDS.length} destinations ${ICON.arrow}</a>
        </div>
        <div class="grid grid-4">${featured.map(card).join("")}</div>
      </div>
    </section>

    <section class="section alt">
      <div class="wrap">
        <div class="center" style="margin-bottom:48px">
          <span class="eyebrow">How it works</span>
          <h2 style="margin-top:12px">Three steps, one smile in the mailbox</h2>
        </div>
        <div class="grid grid-3">
          ${[
            ["01", ICON.pick, "Pick a destination", "Browse hand-picked photos from Sidi Bou Saïd to Kyoto. Every card is a real place, shot by real photographers."],
            ["02", ICON.pen, "Write your message", "Type a few lines and an address. We set it in a handwritten-style font and preview the back of the card live."],
            ["03", ICON.mail, "We print & mail it", "Printed in our Tunis studio on 350gsm matte card, stamped and mailed within 48h. Tracking included."],
          ].map(([n, ic, t, d], i) => `
            <div class="feature reveal" style="transition-delay:${i * 80}ms">
              <div class="step-n">${n}</div>
              <h3>${t}</h3><p>${d}</p>
            </div>`).join("")}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="wrap split">
        <div class="photo-stack reveal">
          <img src="${IMG("sidi-door.jpg")}" alt="A studded blue door in Sidi Bou Saïd">
          <img src="${IMG("tunis-medina.jpg")}" alt="The Zitouna Mosque minaret above the Medina of Tunis">
        </div>
        <div class="reveal">
          <span class="eyebrow">Our story</span>
          <h2 style="margin:12px 0 18px">Made by a small team in the Medina's shadow</h2>
          <p class="lead">Postcard started in 2025 as a weekend project between three friends who missed receiving actual mail. Today we print every card ourselves, a few streets away from the Zitouna Mosque.</p>
          <p class="muted">We're still in beta and we ship something new almost every week. Thanks for your patience while we polish the rough edges.</p>
          <a class="btn btn-dark" href="#/about" style="margin-top:12px">Meet the team ${ICON.arrow}</a>
        </div>
      </div>
    </section>

    <section class="section alt">
      <div class="wrap">
        <div class="stat-row reveal" style="margin-bottom:64px">
          <div class="stat"><b>350gsm</b><span>Matte, FSC-certified card</span></div>
          <div class="stat"><b>48h</b><span>From your screen to the mailbox</span></div>
          <div class="stat"><b>10</b><span>Hand-picked destinations</span></div>
          <div class="stat"><b>0</b><span>Stamps for you to lick</span></div>
        </div>
        <div class="grid grid-3">
          ${[
            ["My grandmother framed it. She'd never had a postcard from Kyoto before, and now it's on her living-room wall.", "Yasmine K.", "Sfax", "#d4643a"],
            ["Ordered the Sidi Bou Saïd card for my friend in Lyon. It arrived in 5 days and looked better than the shop ones.", "Mehdi B.", "Tunis", "#1b5fae"],
            ["The handwritten font is so convincing my mum thought I'd actually written it. I'll take the compliment.", "Lina A.", "Paris", "#1d8a4e"],
          ].map(([q, n, c, col]) => `
            <div class="quote reveal"><p>“${q}”</p>
            <div class="who"><span class="avatar" style="background:${col}">${n[0]}</span><div><b>${n}</b><div class="muted">${c}</div></div></div></div>`).join("")}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="wrap">
        <div class="cta-band reveal">
          <img src="${IMG("santorini.jpg")}" alt="">
          <h2>Someone out there deserves better than a text message.</h2>
          <p>Ten destinations, one beautiful card, delivered to their door. Takes about two minutes.</p>
          <a class="btn btn-accent btn-lg" href="#/explore">Choose a postcard ${ICON.arrow}</a>
        </div>
      </div>
    </section>`;
  };

  views.explore = (params) => {
    const region = REGIONS.some((r) => r.id === params.get("region")) ? params.get("region") : "all";
    const q = params.get("q") || "";
    return `
    <section class="page-hero">
      <div class="wrap">
        <div class="crumbs"><a href="#/">Home</a> / <span>Explore</span></div>
        <span class="eyebrow">The collection</span>
        <h1>Explore postcards</h1>
        <p class="lead">Every card in our collection is a real place photographed by real people. Pick one to see it up close, flip it over, and write your message.</p>
      </div>
    </section>
    <section class="section tight" style="padding-top:0">
      <div class="wrap">
        <div class="toolbar">
          <div class="chips" id="chips">
            ${REGIONS.map((r) => `<button class="chip ${r.id === region ? "active" : ""}" data-region="${r.id}">${r.label}</button>`).join("")}
          </div>
          <label class="search">${ICON.search}<input id="q" type="search" placeholder="Search a city or country…" value="${esc(q)}"></label>
        </div>
        <div class="grid grid-3" id="results"></div>
      </div>
    </section>`;
  };
  views.explore.mount = (params) => {
    let region = REGIONS.some((r) => r.id === params.get("region")) ? params.get("region") : "all";
    const input = $("#q");
    const render = () => {
      const q = input.value.trim().toLowerCase();
      const list = CARDS.filter((c) => (region === "all" || c.region === region) &&
        (!q || `${c.name} ${c.country} ${c.tagline}`.toLowerCase().includes(q)));
      $("#results").innerHTML = list.length ? list.map(card).join("") :
        `<div class="empty" style="grid-column:1/-1"><div class="display">No postcards found</div>Try another city, or browse all destinations.</div>`;
      reveal();
    };
    $$("#chips .chip").forEach((b) => b.addEventListener("click", () => {
      region = b.dataset.region;
      $$("#chips .chip").forEach((x) => x.classList.toggle("active", x === b));
      history.replaceState(null, "", region === "all" ? "#/explore" : `#/explore?region=${region}`);
      render();
    }));
    input.addEventListener("input", render);
    render();
  };

  views.postcard = (params, id) => {
    const c = byId(id);
    if (!c) return views.notfound();
    const related = CARDS.filter((x) => x.id !== c.id && x.region === c.region).slice(0, 3);
    const more = related.length ? related : CARDS.filter((x) => x.id !== c.id).slice(0, 3);
    const cr = CREDITS[c.id];
    return `
    <section class="page-hero" style="padding-bottom:16px">
      <div class="wrap">
        <div class="crumbs"><a href="#/">Home</a> / <a href="#/explore">Explore</a> / <a href="#/explore?region=${c.region}">${esc(REGIONS.find((r) => r.id === c.region)?.label)}</a> / <span>${esc(c.name)}</span></div>
      </div>
    </section>
    <section class="section tight" style="padding-top:8px">
      <div class="wrap detail">
        <div>
          ${postcardEl(c)}
          <div class="flip-hint">${ICON.flip} Click the card to flip it over</div>
          ${cr ? `<p class="muted" style="font-size:.8rem;margin-top:6px">Photo: ${esc(cr.author)} · ${esc(cr.license)} · <a href="${esc(cr.source)}" target="_blank" rel="noopener" style="text-decoration:underline">Wikimedia Commons</a></p>` : ""}
        </div>
        <div>
          <span class="eyebrow">${esc(c.country)}</span>
          <h1 style="font-size:clamp(2.2rem,4vw,3.2rem);margin:12px 0 8px">${esc(c.name)}</h1>
          <span class="badge ${c.featured ? "gold" : "sea"}">${c.featured ? "★ " : ""}${esc(c.tagline)}</span>
          <p class="lead" style="margin-top:20px">${esc(c.description)}</p>
          <div class="facts">
            <div class="fact"><span>Best season</span><b>${esc(c.season)}</b></div>
            <div class="fact"><span>Coordinates</span><b>${esc(c.coords)}</b></div>
            <div class="fact"><span>Format</span><b>A6 · 350gsm matte</b></div>
            <div class="fact"><span>Ships in</span><b>48 hours</b></div>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <a class="btn btn-primary btn-lg" href="#/send/${c.id}">${ICON.pen} Write this postcard</a>
            <button class="btn btn-ghost btn-lg" data-flip>${ICON.flip} Flip</button>
          </div>
        </div>
      </div>
    </section>
    <section class="section alt">
      <div class="wrap">
        <div class="section-head"><div><span class="eyebrow">Keep exploring</span><h2>You might also like</h2></div>
          <a class="btn btn-ghost" href="#/explore">${ICON.back} All postcards</a></div>
        <div class="grid grid-3">${more.map(card).join("")}</div>
      </div>
    </section>`;
  };
  views.postcard.mount = bindFlip;

  views.send = (params, id) => {
    const c = byId(id);
    if (!c) return views.notfound();
    return `
    <section class="page-hero" style="padding-bottom:16px">
      <div class="wrap">
        <div class="crumbs"><a href="#/">Home</a> / <a href="#/explore">Explore</a> / <a href="#/postcard/${c.id}">${esc(c.name)}</a> / <span>Write</span></div>
        <span class="eyebrow">Step 2 of 3</span>
        <h1>Write your postcard</h1>
      </div>
    </section>
    <section class="section tight" style="padding-top:8px">
      <div class="wrap detail">
        <div>
          ${postcardEl(c, { message: "", name: "", street: "", city: "", country: "" })}
          <div class="flip-hint">${ICON.flip} Live preview: the back updates as you type. Click to see the front.</div>
        </div>
        <form class="panel" id="sendForm" novalidate>
          <div class="field"><label for="fMsg">Your message</label>
            <textarea class="textarea" id="fMsg" maxlength="280" placeholder="Wish you were here…" required></textarea>
            <div class="hint"><span id="count">0</span>/280 characters</div></div>
          <div class="field"><label for="fName">Recipient</label><input class="input" id="fName" placeholder="Full name" required></div>
          <div class="field"><label for="fStreet">Street address</label><input class="input" id="fStreet" placeholder="12 Rue de la Liberté" required></div>
          <div class="grid grid-2" style="gap:12px">
            <div class="field"><label for="fCity">Postcode & city</label><input class="input" id="fCity" placeholder="1002 Tunis" required></div>
            <div class="field"><label for="fCountry">Country</label><input class="input" id="fCountry" placeholder="Tunisia" required></div>
          </div>
          <div class="alert warn" style="margin-bottom:18px">${ICON.print}<div><b>Beta notice:</b> mailing is paused this week while we migrate our internal image service. You can still design your card.</div></div>
          <button class="btn btn-primary btn-block btn-lg" type="submit">${ICON.mail} Print & mail this postcard</button>
        </form>
      </div>
    </section>`;
  };
  views.send.mount = () => {
    const pc = $("#postcard");
    pc.classList.add("flipped");
    pc.addEventListener("click", () => pc.classList.toggle("flipped"));
    const link = (input, target, fallback) => {
      const upd = () => { $(target).textContent = $(input).value || fallback; };
      $(input).addEventListener("input", () => { pc.classList.add("flipped"); upd(); });
      upd();
    };
    link("#fMsg", "#pcMessage", "Your message will appear here…");
    link("#fName", "#pcName", "Recipient name");
    link("#fStreet", "#pcStreet", "Street address");
    link("#fCity", "#pcCity", "Postcode & city");
    link("#fCountry", "#pcCountry", "Country");
    $("#fMsg").addEventListener("input", (e) => { $("#count").textContent = e.target.value.length; });
    $("#sendForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const missing = $$("#sendForm [required]").filter((x) => !x.value.trim());
      if (missing.length) { missing[0].focus(); return toast("Please fill in the message and the full address.", "err"); }
      toast("Thanks! Your card is saved. Mailing is paused during our beta migration; we'll email you when it ships.", "ok");
    });
  };

  views["how-it-works"] = () => `
    <section class="page-hero">
      <div class="wrap">
        <div class="crumbs"><a href="#/">Home</a> / <span>How it works</span></div>
        <span class="eyebrow">From pixels to paper</span>
        <h1>How Postcard works</h1>
        <p class="lead">We handle printing, stamps and postage. You just choose a place and say something nice.</p>
      </div>
    </section>
    <section class="section tight" style="padding-top:0">
      <div class="wrap grid grid-4">
        ${[
          [ICON.pick, "Choose", "Pick from ten destinations photographed by real travellers and licensed openly."],
          [ICON.pen, "Write", "Up to 280 characters, set in a warm handwritten style. Preview both sides live."],
          [ICON.print, "Print", "Printed in Tunis on 350gsm FSC card with archival inks that won't fade."],
          [ICON.mail, "Mail", "Stamped and posted within 48h. Most cards arrive in 4–9 days."],
        ].map(([ic, t, d], i) => `<div class="feature reveal" style="transition-delay:${i * 70}ms"><div class="ic">${ic}</div><h3>${t}</h3><p>${d}</p></div>`).join("")}
      </div>
    </section>
    <section class="section alt">
      <div class="wrap split">
        <div class="reveal">
          <span class="eyebrow">Sustainability</span>
          <h2 style="margin:12px 0 18px">Good paper, low waste</h2>
          <p class="lead">Our card stock is FSC-certified and our studio runs on a mix of grid and rooftop solar. Misprints become notebook covers, not landfill.</p>
          <div class="grid grid-2" style="margin-top:26px;gap:14px">
            <div class="feature"><div class="ic">${ICON.leaf}</div><h3>FSC paper</h3><p>Certified, responsibly sourced stock.</p></div>
            <div class="feature"><div class="ic">${ICON.globe}</div><h3>Local post</h3><p>Mailed through La Poste Tunisienne.</p></div>
          </div>
        </div>
        <div class="reveal"><img src="${IMG("chebika.jpg")}" alt="Chebika oasis" style="border-radius:var(--radius);box-shadow:var(--shadow-lg);aspect-ratio:4/5;object-fit:cover;width:100%"></div>
      </div>
    </section>
    <section class="section"><div class="wrap center"><a class="btn btn-accent btn-lg" href="#/explore">Start exploring postcards ${ICON.arrow}</a></div></section>`;

  views.about = () => `
    <section class="page-hero">
      <div class="wrap">
        <div class="crumbs"><a href="#/">Home</a> / <span>About</span></div>
        <span class="eyebrow">About us</span>
        <h1>Three friends, one printer,<br>a lot of stamps.</h1>
        <p class="lead">We're a tiny team in Tunis who believe a postcard on the fridge beats a hundred likes. We're still in beta, moving fast and cleaning up later.</p>
      </div>
    </section>
    <section class="section tight" style="padding-top:0">
      <div class="wrap">
        <img class="reveal" src="${IMG("carthage.jpg")}" alt="Antonine Baths, Carthage" style="width:100%;aspect-ratio:21/8;object-fit:cover;border-radius:24px;box-shadow:var(--shadow)">
      </div>
    </section>
    <section class="section tight">
      <div class="wrap">
        <div class="section-head"><div><span class="eyebrow">The team</span><h2>Who's behind Postcard</h2></div></div>
        <div class="grid grid-3">
          ${[
            ["Amine", "Co-founder · Product", "Picks every photo in the collection and still hand-checks the first print of each new card.", "#1b5fae"],
            ["Nour", "Co-founder · Operations", "Runs the print studio and is on first-name terms with every clerk at the Tunis central post office.", "#d4643a"],
            ["Karim", "Engineering (all of it)", "Builds the site, the print queue and the internal image service, usually in that order, usually at 2am.", "#1d8a4e"],
          ].map(([n, r, d, col]) => `
            <div class="panel reveal"><div style="display:flex;align-items:center;gap:14px;margin-bottom:14px">
              <span class="avatar" style="width:56px;height:56px;font-size:1.3rem;background:${col}">${n[0]}</span>
              <div><h3 style="font-size:1.2rem">${n}</h3><div class="muted" style="font-size:.88rem">${r}</div></div></div>
              <p style="margin:0;color:var(--ink-2)">${d}</p></div>`).join("")}
        </div>
      </div>
    </section>
    <section class="section alt">
      <div class="wrap stat-row">
        <div class="stat reveal"><b>2025</b><span>Founded in Tunis</span></div>
        <div class="stat reveal"><b>12,480</b><span>Cards printed</span></div>
        <div class="stat reveal"><b>43</b><span>Countries reached</span></div>
        <div class="stat reveal"><b>3</b><span>People, 1 printer</span></div>
      </div>
    </section>`;

  views.faq = () => `
    <section class="page-hero">
      <div class="wrap">
        <div class="crumbs"><a href="#/">Home</a> / <span>FAQ</span></div>
        <span class="eyebrow">Help centre</span>
        <h1>Frequently asked questions</h1>
      </div>
    </section>
    <section class="section tight" style="padding-top:0">
      <div class="wrap faq" style="max-width:820px">
        ${[
          ["How long does delivery take?", "Cards are printed and posted within 48 hours. Delivery usually takes 2–4 days within Tunisia, 4–9 days to Europe and up to 3 weeks elsewhere."],
          ["Can I upload my own photo?", "Not yet! A souvenir uploader that lets you attach your own photo by URL is in development and will land in a future release."],
          ["What does it cost?", "During the beta, the first postcard is on us. Paid plans and a launch-week sale are coming soon."],
          ["Which countries do you ship to?", "We've delivered to 43 countries so far. If La Poste Tunisienne can reach it, so can we."],
          ["Why is mailing paused?", "We're migrating our print queue and internal image service to new infrastructure. Designing cards still works, and they'll be mailed as soon as we're back."],
          ["How do I contact you?", "Email hello@postcard.tn. We're three people, so please be patient, but we answer everyone."],
        ].map(([q, a], i) => `<details ${i === 0 ? "open" : ""}><summary>${q}</summary><p>${a}</p></details>`).join("")}
      </div>
    </section>`;

  views.credits = () => `
    <section class="page-hero">
      <div class="wrap">
        <div class="crumbs"><a href="#/">Home</a> / <span>Photo credits</span></div>
        <span class="eyebrow">Thank you, photographers</span>
        <h1>Photo credits</h1>
        <p class="lead">All photos are sourced from Wikimedia Commons under free licences.</p>
      </div>
    </section>
    <section class="section tight" style="padding-top:0">
      <div class="wrap grid grid-2">
        ${Object.entries(CREDITS).map(([k, v]) => `
          <a class="panel" href="${esc(v.source)}" target="_blank" rel="noopener" style="display:flex;gap:16px;align-items:center;padding:16px">
            <img src="${IMG(k + ".jpg")}" alt="" style="width:96px;height:72px;object-fit:cover;border-radius:10px;flex:none" loading="lazy">
            <div style="min-width:0"><b style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(v.title)}</b>
            <span class="muted" style="font-size:.88rem">${esc(v.author)} · ${esc(v.license)}</span></div></a>`).join("")}
      </div>
    </section>`;

  views.notfound = () => `
    <section class="section"><div class="wrap empty">
      <div class="display" style="font-size:3rem">Lost in the mail</div>
      <p>We couldn't find that page. It may have been moved, or it never existed.</p>
      <a class="btn btn-primary" href="#/">Back home</a>
    </div></section>`;

  // ---------------- router ----------------
  function parse() {
    const raw = location.hash.replace(/^#/, "") || "/";
    const [path, qs] = raw.split("?");
    const parts = path.split("/").filter(Boolean);
    return { name: parts[0] || "home", arg: parts[1] ? decodeURIComponent(parts[1]) : undefined, params: new URLSearchParams(qs || "") };
  }

  function route() {
    const { name, arg, params } = parse();
    const view = views[name] || views.notfound;
    const doRender = () => {
      app.innerHTML = `<div class="fade-page">${view(params, arg)}</div>`;
      view.mount && view.mount(params, arg);
      reveal();
      $$("#navLinks a").forEach((a) => a.classList.toggle("active", a.dataset.route === name));
      $("#nav").classList.remove("open");
      const t = { home: "Real postcards from anywhere", explore: "Explore postcards", "how-it-works": "How it works", about: "About us", faq: "FAQ", credits: "Photo credits" }[name]
        || (arg && byId(arg) ? `${byId(arg).name}, ${byId(arg).country}` : "Page not found");
      document.title = `${t} · Postcard`;
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    if (document.startViewTransition) document.startViewTransition(doRender); else doRender();
  }

  // ---------------- boot ----------------
  window.addEventListener("scroll", () => $("#nav").classList.toggle("scrolled", scrollY > 8), { passive: true });
  $("#navToggle").addEventListener("click", () => $("#nav").classList.toggle("open"));
  window.addEventListener("hashchange", route);

  app.innerHTML = `<div class="wrap section"><div class="skeleton" style="height:420px;border-radius:24px"></div></div>`;
  loadData().then(route).catch(() => {
    app.innerHTML = `<div class="wrap section empty"><div class="display">Something went wrong</div>Please refresh the page.</div>`;
  });
})();
