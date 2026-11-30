// Lamp & Light — personal faith study app. All data is stored on this device.
const KEY = "lamp-light-v1";
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// Library = built-in books + books the user added, minus books they hid.
const MY_SHELF = SHELVES.length;
const shelfNames = () => [...SHELVES, "My Books"];
const allBooks = () => BOOKS.concat((S.custom || []).map(c => Object.assign({}, c, { shelves: [c.shelf], custom: true })));
const libBooks = () => allBooks().filter(b => !S.hidden[b.id]);
let bookById = {};
const refreshBooks = () => { bookById = Object.fromEntries(allBooks().map(b => [b.id, b])); };

// ---------- icons ----------
const I = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  pray: '<path d="M12 3v18M7 8h10"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5Z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  arrow: '<path d="M7 17 17 7M8 7h9v9"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8Z"/>',
  flame: '<path d="M12 2c1 3 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-8Z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  home: '<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10"/>',
  scroll: '<path d="M8 21h10a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H6"/><path d="M6 3a2 2 0 0 0-2 2v2h4V5a2 2 0 0 0-2-2Z"/><path d="M8 7v12a2 2 0 0 1-4 0v-1"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  brief: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/>',
  rings: '<circle cx="9" cy="13" r="6"/><circle cx="15" cy="13" r="6"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9Z"/>',
  download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4M4 21h16"/>',
};
const icon = (n, s = 22, w = 1.8) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${I[n]}</svg>`;

// Each shelf gets its own cover colors and emblem.
const SHELF_STYLE = [
  { c: ["#5b2a2a", "#2a1414"], i: "shield" },  // History, the West & Islam
  { c: ["#1f3b5c", "#0f1d2e"], i: "scroll" },  // Apologetics
  { c: ["#5a4220", "#2b1f0e"], i: "user" },    // Biographies
  { c: ["#283a2c", "#121c15"], i: "book" },    // Theology
  { c: ["#4a2f57", "#21152a"], i: "flame" },   // Spiritual Growth
  { c: ["#2d3d4f", "#141c26"], i: "home" },    // Manhood & Womanhood
  { c: ["#3d3a2a", "#1c1a12"], i: "brief" },   // Business & Leadership
  { c: ["#5c2f40", "#2a1520"], i: "rings" },   // Marriage & Relationships
  { c: ["#6b5220", "#2e2208"], i: "star" },    // Faith, Culture & Freedom
  { c: ["#3b4150", "#1a1d25"], i: "pen" },     // My Books (added by the user)
];

function defaults() {
  return {
    settings: { name: "", role: "", translation: "web", esvKey: "", times: { am: "06:00", mid: "12:00", pm: "20:30" }, onboarded: false },
    family: [],
    books: {}, notes: {}, prayers: [], prayedOn: {}, verseCache: {}, hidden: {}, custom: []
  };
}
// Chapter guides drive a book's progress; theme guides sit alongside the normal chapter/page tracker.
// Every book gets a guide: a written one if we have it, otherwise a universal guide for books people add.
function universalGuide(b) {
  const T = b.title, A = b.author && b.author !== "Unknown author" ? b.author : "the author";
  const V = v => v.split(";").map(x => x.split("|"));
  return { kind: "themes", universal: true,
    note: "A general study guide that works for any book. A guide written for this specific book has been requested; it will replace this one automatically when it's ready.",
    parts: ["Before you read", "Key themes", "After you finish"],
    ch: [
      { p: 0, t: "Getting oriented", who: "Before you read", q: "What should I watch for as I read?",
        k: `Before you start ${T}, skim the table of contents, the introduction, and a little about ${A}. Ask what question the book is trying to answer, and pray for an open, discerning heart.`,
        v: V("Proverbs 18:15|PRO.18.15;Psalm 119:18|PSA.119.18"), r: "What do you hope God teaches you through this book?" },
      { p: 1, t: "The main message", who: "Key theme", q: `What is ${A} trying to say?`,
        k: "As you read, notice repeated ideas, key words, and the stories the author uses to make a point. Try to sum up each chapter in a sentence.",
        v: V("Proverbs 4:7|PRO.4.7"), r: "Write the book's main idea in one sentence." },
      { p: 1, t: "Test it by Scripture", who: "Key theme", q: "Does this line up with God's Word?",
        k: "Look up the passages the author cites and read them in context. Hold on to what agrees with Scripture, and where something doesn't, let the Bible have the final word.",
        v: V("Acts 17:11|ACT.17.11;1 Thessalonians 5:21|1TH.5.21"), r: "Which passage did this book help you understand better? Was there anything you questioned?" },
      { p: 1, t: "What it asks of you", who: "Key theme", q: "How should this change me?",
        k: "Good books move us to love God and others more. Look for one belief to strengthen, one habit to start or stop, and one person to share it with.",
        v: V("James 1:22-25|JAS.1.22-25"), r: "What is God asking you to believe or do differently?" },
      { p: 2, t: "Putting it into practice", who: "After you finish", q: "What will I do with what I've learned?",
        k: `When you finish ${T}, write a short summary, the line you want to remember, and one action step. Then share what you learned with someone in your family or small group.`,
        v: V("Colossians 3:16|COL.3.16"), r: "Who will you share this book with, and what will you tell them?" },
    ] };
}
const titleKey = t => (t || "").toLowerCase().replace(/&/g, " and ").replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/^(the|a|an) /, "");
const addedGuide = b => b && b.custom && typeof ADDED_GUIDES !== "undefined" ? ADDED_GUIDES[titleKey(b.title)] : null;
const guideFor = id => GUIDES[id] || addedGuide(bookById[id]) || (bookById[id]?.custom ? universalGuide(bookById[id]) : null);
const chapGuide = id => !!(guideFor(id) && guideFor(id).kind !== "themes");
const isThemes = id => !!(guideFor(id) && guideFor(id).kind === "themes");
let S = load();
refreshBooks();
function load() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY)); } catch {}
  if (!d) return defaults();
  d = Object.assign(defaults(), d);
  d.settings = Object.assign(defaults().settings, d.settings);
  // Copies saved before the welcome screen existed belong to the original user: keep their ESV setup,
  // family, and planning-period schedule exactly as they were.
  if (!d.settings.onboarded) {
    const legacyRoles = { wife: "spouse", d15: "daughter", s14: "son", d9: "daughter" };
    d.family = (d.family || []).map(f => Object.assign({ role: legacyRoles[f.id] || "other" }, f));
    Object.assign(d.settings, {
      onboarded: true, role: "husband", translation: "esv",
      esvKey: d.settings.esvKey || "",
      name: d.settings.name || "Michael", times: { am: "05:00", mid: "10:20", pm: "20:30" }, midLabel: "Planning-period pause"
    });
    d.verseCache = {};
    localStorage.setItem(KEY, JSON.stringify(d));
  }
  return d;
}
function save() {
  S.meta = Object.assign({}, S.meta, { updatedAt: new Date().toISOString() });
  localStorage.setItem(KEY, JSON.stringify(S));
  if (typeof Cloud !== "undefined") Cloud.queue();
}
function toast(msg) {
  document.querySelectorAll(".toast").forEach(t => t.remove());
  const t = document.createElement("div"); t.className = "toast"; t.innerHTML = `<i>${icon("check", 16, 2.4)}</i>${esc(msg)}`;
  document.body.appendChild(t); setTimeout(() => t.remove(), 1700);
}

// ---------- dates ----------
const pad = n => String(n).padStart(2, "0");
const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayIndex = (d = new Date()) => Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const nice = k => new Date(k + "T12:00").toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
const short = k => new Date(k + "T12:00").toLocaleDateString(undefined, { month: "short", day: "numeric" });
const todayVerse = () => VERSES[dayIndex() % VERSES.length];
const hasSpouse = () => S.family.some(f => f.role === "spouse");
const hasKids = () => S.family.some(f => f.role === "son" || f.role === "daughter");
function todayAction() {
  const list = FAMILY_ACTIONS.filter(a => !a.need || (a.need === "s" && hasSpouse()) || (a.need === "k" && hasKids()));
  const sp = S.settings.role === "wife" ? "husband" : "wife";
  return list[dayIndex() % list.length].t.replace(/\{sp\}/g, sp);
}
function familyTitle() {
  const r = S.settings.role, k = hasKids();
  if (r === "husband") return k ? "Husband &amp; father" : "Husband";
  if (r === "wife") return k ? "Wife &amp; mother" : "Wife";
  return k ? "Parent" : "Love your neighbor";
}
const fmtTime = t => { const [h, m] = (t || "12:00").split(":").map(Number); return `${(h % 12) || 12}:${pad(m)}${h < 12 ? "am" : "pm"}`; };
const pronoun = f => f.role === "son" ? "him" : f.role === "daughter" ? "her" : f.role === "spouse" ? (S.settings.role === "wife" ? "him" : "her") : "them";
const todayFamilyVerse = () => FAMILY_VERSES[dayIndex() % FAMILY_VERSES.length];
const todayMidday = () => MIDDAY_PROMPTS[dayIndex() % MIDDAY_PROMPTS.length];
// ---------- translations ----------
const TR = {
  web: { name: "WEB", full: "World English Bible", yv: 206, about: "Modern English. Public domain, free to use.",
         lamp: "Your word is a lamp to my feet, and a light for my path.", copy: "Scripture quotations are from the World English Bible (WEB), which is in the public domain." },
  kjv: { name: "KJV", full: "King James Version", yv: 1, about: "The classic 1611 translation. Public domain.",
         lamp: "Thy word is a lamp unto my feet, and a light unto my path.", copy: "Scripture quotations are from the King James Version (KJV), which is in the public domain in the United States." },
  esv: { name: "ESV", full: "English Standard Version", yv: 59, about: "Needs your own free personal key from api.esv.org.",
         lamp: "Your word is a lamp to my feet and a light to my path.", copy: "Scripture quotations are from the ESV® Bible, © 2001 by Crossway. Used by permission. All rights reserved." },
};
const tr = () => TR[S.settings.translation] || TR.web;
const tName = () => tr().name;
const youversion = y => `https://www.bible.com/bible/${tr().yv}/${y}.${tr().name}`;
const hasNote = k => { const n = S.notes[k]; return n && (n.stood || n.praying || n.midday); };
function streak() {
  let n = 0; const d = new Date();
  if (!(hasNote(dkey(d)) || S.prayedOn[dkey(d)])) d.setDate(d.getDate() - 1); // today not done yet doesn't break it
  while (hasNote(dkey(d)) || S.prayedOn[dkey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// ---------- Scripture text ----------
const esvKey = () => S.settings.esvKey;
async function verseText(ref) {
  const t = S.settings.translation in TR ? S.settings.translation : "web", ck = t + "|" + ref;
  if (S.verseCache[ck]) return S.verseCache[ck];
  let text;
  if (t === "esv") text = await esvText(ref);
  else {
    const r = await fetch(`https://bible-api.com/${encodeURIComponent(ref)}?translation=${t}`);
    if (!r.ok) throw new Error("bible-api " + r.status);
    text = ((await r.json()).text || "").replace(/\s+/g, " ").trim();
  }
  if (text) { S.verseCache[ck] = text; save(); }
  return text;
}
async function esvText(ref) {
  if (!esvKey()) return null;
  const url = "https://api.esv.org/v3/passage/text/?" + new URLSearchParams({
    q: ref, "include-headings": "false", "include-footnotes": "false", "include-verse-numbers": "false",
    "include-short-copyright": "false", "include-passage-references": "false"
  });
  const r = await fetch(url, { headers: { Authorization: "Token " + esvKey() } });
  if (!r.ok) throw new Error("ESV " + r.status);
  const j = await r.json();
  return (j.passages || []).join(" ").replace(/\s+/g, " ").trim();
}
async function fillVerse(el, ref) {
  if (!el) return;
  try {
    const t = await verseText(ref);
    el.innerHTML = t ? esc(t) : `<span class="muted small">Add your ESV key in Settings, or switch to a free translation.</span>`;
  } catch {
    el.innerHTML = `<span class="muted small">Couldn't load the verse right now. Tap the reference to read it in YouVersion.</span>`;
  }
}

// ---------- routing ----------
const TABS = [["today", "Today", "sun"], ["notes", "Notes", "pen"], ["prayer", "Prayer", "pray"], ["books", "Library", "book"]];
const views = { today, notes, prayer, books, settings, guide, welcome };
function go(v) { location.hash = v; }
function render() {
  const [v, arg] = decodeURIComponent(location.hash.slice(1)).split("/");
  const view = !S.settings.onboarded ? "welcome" : views[v] && v !== "welcome" ? v : "today";
  document.body.classList.toggle("onboarding", view === "welcome");
  const tab = view === "guide" ? "books" : view;
  $("#nav").innerHTML = TABS.map(([k, l, i]) => `<a href="#${k}" class="${k === tab ? "on" : ""}">${icon(i, 22, k === tab ? 2.1 : 1.8)}${l}</a>`).join("");
  const m = $("#app"); m.innerHTML = `<div class="view"></div>`;
  views[view](arg, m.firstChild);
  window.scrollTo(0, 0);
}
function rerender() { const y = scrollY; render(); scrollTo(0, y); }
addEventListener("hashchange", () => { document.querySelectorAll(".sheet").forEach(x => x.remove()); render(); });

// ---------- shared pieces ----------
const ring = (pct, size = 96, label = "") => {
  const r = size / 2 - 7, c = 2 * Math.PI * r;
  return `<div class="ring" style="width:${size}px;height:${size}px">
    <svg width="${size}" height="${size}"><defs><linearGradient id="rg" x1="0" x2="1"><stop offset="0" stop-color="#a8843c"/><stop offset="1" stop-color="#f3d99a"/></linearGradient></defs>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="rgba(255,255,255,.07)" stroke-width="8" fill="none"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="url(#rg)" stroke-width="8" fill="none" stroke-linecap="round"
        stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct / 100)}"/></svg>
    <div class="n"><div><b>${Math.round(pct)}%</b><br><span>${label}</span></div></div></div>`;
};
function coverHTML(b, cls = "") {
  const st = SHELF_STYLE[b.shelves.find(i => i !== 8) ?? 8] || SHELF_STYLE[MY_SHELF];
  const s = S.books[b.id] || {};
  return `<div class="cover ${cls}" style="background:linear-gradient(160deg,${st.c[0]},${st.c[1]})">
    <div class="ic" style="color:rgba(255,255,255,.8)">${icon(st.i, 16, 1.6)}</div>
    <div><div class="ct">${esc(b.title)}</div><div class="rule"></div><div class="ca">${esc(b.author)}</div></div>
    ${s.status === "done" ? `<div class="badge">${icon("check", 13, 3)}</div>` : ""}
    ${s.status === "reading" ? `<div class="prog"><i style="width:${s.pct || 4}%"></i></div>` : ""}
  </div>`;
}
const bookTile = b => `<div class="bk" onclick="openBook('${b.id}')">${coverHTML(b)}
  <div class="bt">${esc(b.title)}</div><div class="ba">${esc(b.author)}</div></div>`;
const contCard = b => { const s = S.books[b.id] || {};
  return `<div class="cont" onclick="${chapGuide(b.id) ? `go('guide/${b.id}')` : `openBook('${b.id}')`}">${coverHTML(b)}<div class="grow">
    <div class="h3 ellipsis" style="font-size:16px">${esc(b.title)}</div><div class="xs muted ellipsis">${esc(b.author)}</div>
    <div class="spread xs" style="margin:10px 0 6px"><span class="text2">${esc(s.progress || "In progress")}</span><span class="muted">${s.pct || 0}%</span></div>
    <div class="bar"><i style="width:${s.pct || 2}%"></i></div>
    <button class="chip gold" style="margin-top:10px;border:0" onclick="event.stopPropagation();bumpBook('${b.id}')">${icon("plus", 12, 2.6)} ${chapGuide(b.id) ? "Chapter read" : s.unit === "pg" ? "Update page" : "Finished a chapter"}</button></div></div>`; };
function bumpBook(id) {
  if (chapGuide(id)) { const rec = guideState(id), next = guideFor(id).ch.findIndex((_, i) => !rec.chapters[i]?.done);
    if (next >= 0) toggleChapter(id, next); return; }
  const s = S.books[id];
  if (!s || !s.total || s.unit === "pg") return openBook(id);
  s.cur = Math.min(s.total, (s.cur || 0) + 1); s.pct = Math.round(s.cur / s.total * 100);
  s.progress = `Chapter ${s.cur} of ${s.total}`;
  if (s.cur >= s.total) { s.status = "done"; s.finished = dkey(); }
  save(); toast(s.status === "done" ? "Book finished. Well done!" : `Chapter ${s.cur} done`); rerender();
}

// ---------- TODAY ----------
function today(_, el) {
  const v = todayVerse(), k = dkey(), n = S.notes[k] || {};
  const h = new Date().getHours();
  const greet = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const reading = libBooks().filter(b => S.books[b.id]?.status === "reading");
  const matched = v.books.filter(id => !S.hidden[id]).map(id => bookById[id]).filter(Boolean);
  const open = S.prayers.filter(p => !p.answered).length;
  const answered = S.prayers.filter(p => p.answered).length;
  const prayed = S.prayedOn[k];
  const finished = libBooks().filter(b => S.books[b.id]?.status === "done").length;
  const fv = todayFamilyVerse();

  el.innerHTML = `
    <div class="eyebrow">${nice(k)}</div>
    <h1 class="title">${greet}${S.settings.name ? ", " + esc(S.settings.name) : ""}</h1>
    <p class="subtitle">"${esc(tr().lamp)}" <span class="muted">Psalm 119:105</span></p>

    <div class="card hero">
      <div class="qmark">“</div>
      <div class="spread"><span class="eyebrow">Verse of the day</span><span class="chip gold">${esc(v.theme)}</span></div>
      <div class="scripture" id="vtext"><span class="muted small">Loading…</span></div>
      <div class="refrow"><span class="ref">${esc(v.ref)} · ${tName()}</span>
        <a class="chip" href="${youversion(v.y)}" target="_blank" rel="noopener">YouVersion ${icon("arrow", 13, 2)}</a></div>
    </div>

    <div class="stats">
      <div class="stat"><b>${streak()}</b><span>day streak</span></div>
      <div class="stat"><b>${answered}</b><span>prayers answered</span></div>
      <div class="stat"><b>${finished}</b><span>books finished</span></div>
    </div>

    ${matched.length ? `<div class="sec"><h2>Read alongside</h2><span class="meta">${esc(v.theme)}</span></div>
    <div class="shelf-row">${matched.map(bookTile).join("")}</div>` : ""}

    ${reading.length ? `<div class="sec"><h2>Continue reading</h2><a class="meta" href="#books">Library</a></div>
      <div class="shelf-row">${reading.map(contCard).join("")}</div>` : ""}

    <div class="sec"><h2>Today's reflection</h2>${n.stood || n.praying ? `<span class="chip green">${icon("check", 13, 2.6)} Saved</span>` : ""}</div>
    <div class="card">
      <div class="field" style="margin-top:0"><label>What stood out to me?</label>
        <textarea id="n-stood" placeholder="From your Gospel reading or a book…">${esc(n.stood)}</textarea></div>
      <div class="field"><label>What am I praying about?</label>
        <textarea id="n-praying" placeholder="Bring it to the Lord…">${esc(n.praying)}</textarea></div>
      <button class="primary block" onclick="saveToday()">Save reflection</button>
    </div>

    <div class="card flat">
      <div class="spread"><span class="eyebrow">Midday</span><span class="xs muted">${fmtTime(S.settings.times.mid)}</span></div>
      <div class="h3" style="margin:4px 0 4px">${esc(S.settings.midLabel || "Midday pause")}</div>
      <p class="text2" style="margin:0 0 12px">${esc(todayMidday())}</p>
      <textarea id="n-midday" placeholder="Optional: a line about it" style="min-height:58px">${esc(n.midday)}</textarea>
      <button class="ghost" onclick="saveToday()">Save</button>
    </div>

    <div class="card flat">
      <div class="spread"><div><div class="h3">Pray through your list</div>
        <div class="small muted">${open} open request${open === 1 ? "" : "s"} · your family by name</div></div>
        ${prayed ? `<span class="chip green">${icon("check", 13, 2.6)} Prayed</span>` : ""}</div>
      <div class="row" style="margin-top:14px"><a class="btn" href="#prayer" style="flex:1">Open list</a>
        ${prayed ? "" : `<button class="primary" style="flex:1" onclick="markPrayed()">I prayed today</button>`}</div>
    </div>

    <div class="sec"><h2>${familyTitle()}</h2><span class="meta">Today</span></div>
    <div class="card">
      <div class="scripture sm" id="fvtext"><span class="muted small">Loading…</span></div>
      <a class="ref" href="${youversion(fv.y)}" target="_blank" rel="noopener">${esc(fv.ref)} · ${tName()}</a>
      <hr>
      <div class="eyebrow" style="margin-bottom:6px">Today's action</div>
      <p style="margin:0 0 14px;font-size:16.5px">${esc(todayAction())}</p>
      <div class="check" onclick="toggleFamily()"><span class="box ${n.family ? "on" : ""}">${icon("check", 16, 3)}</span>
        <span class="${n.family ? "text2" : ""}">${n.family ? "Done. Well done!" : "Mark as done"}</span></div>
    </div>`;
  fillVerse($("#vtext"), v.ref);
  fillVerse($("#fvtext"), fv.ref);
}
function saveToday() {
  const k = dkey();
  S.notes[k] = Object.assign(S.notes[k] || {}, {
    stood: $("#n-stood").value.trim(), praying: $("#n-praying").value.trim(),
    midday: $("#n-midday").value.trim(), verse: todayVerse().ref
  });
  save(); toast("Reflection saved"); rerender();
}
function toggleFamily() {
  const k = dkey(); S.notes[k] = S.notes[k] || {};
  ["stood", "praying", "midday"].forEach(f => { const e = $("#n-" + f); if (e) S.notes[k][f] = e.value.trim(); });
  S.notes[k].family = !S.notes[k].family; save(); rerender();
}
function markPrayed() { S.prayedOn[dkey()] = true; save(); toast("Praise God"); rerender(); }

// ---------- NOTES ----------
function notes(arg, el) {
  if (arg) return noteEditor(arg, el);
  const keys = Object.keys(S.notes).filter(hasNote).sort().reverse();
  el.innerHTML = `
    <div class="eyebrow">Journal</div><h1 class="title">Daily notes</h1>
    <p class="subtitle">${keys.length} reflection${keys.length === 1 ? "" : "s"} · ${streak()}-day streak</p>
    <a class="btn primary block" href="#notes/${dkey()}" style="margin-bottom:22px">${icon("pen", 18, 2)} Write today's note</a>
    ${keys.length ? `<div class="tl">${keys.map(k => { const n = S.notes[k];
      return `<div class="card flat" style="cursor:pointer" onclick="go('notes/${k}')"><span class="dot"></span>
        <div class="spread"><b class="h3" style="font-size:17px">${nice(k)}</b>${n.verse ? `<span class="xs muted">${esc(n.verse)}</span>` : ""}</div>
        ${n.stood ? `<p class="text2" style="margin:8px 0 0"><span class="eyebrow" style="font-size:10px">Stood out</span><br>${esc(n.stood)}</p>` : ""}
        ${n.praying ? `<p class="text2" style="margin:8px 0 0"><span class="eyebrow" style="font-size:10px">Praying</span><br>${esc(n.praying)}</p>` : ""}
        ${n.midday ? `<p class="text2" style="margin:8px 0 0"><span class="eyebrow" style="font-size:10px">Midday</span><br>${esc(n.midday)}</p>` : ""}
      </div>`; }).join("")}</div>`
    : `<div class="card flat empty">${icon("pen", 34, 1.5)}Two lines after your morning reading is all it takes.</div>`}`;
}
function noteEditor(k, el) {
  const n = S.notes[k] || {};
  el.innerHTML = `
    <button class="ghost" onclick="go('notes')">${icon("back", 18, 2.2)} All notes</button>
    <div class="eyebrow" style="margin-top:6px">Reflection</div><h1 class="title">${nice(k)}</h1>
    ${n.verse ? `<p class="subtitle">${esc(n.verse)}</p>` : `<div style="height:16px"></div>`}
    <div class="card">
      <div class="field" style="margin-top:0"><label>What stood out to me?</label><textarea id="e-stood">${esc(n.stood)}</textarea></div>
      <div class="field"><label>What am I praying about?</label><textarea id="e-praying">${esc(n.praying)}</textarea></div>
      <div class="field"><label>Midday reflection</label><textarea id="e-midday" style="min-height:58px">${esc(n.midday)}</textarea></div>
      <button class="primary block" onclick="saveNote('${k}')">Save</button>
      <button class="ghost block" style="color:var(--rose);margin-top:6px" onclick="if(confirm('Delete this note?')){delete S.notes['${k}'];save();go('notes')}">Delete note</button>
    </div>`;
}
function saveNote(k) {
  S.notes[k] = Object.assign(S.notes[k] || {}, {
    stood: $("#e-stood").value.trim(), praying: $("#e-praying").value.trim(), midday: $("#e-midday").value.trim()
  });
  if (k === dkey() && !S.notes[k].verse) S.notes[k].verse = todayVerse().ref;
  save(); toast("Saved"); go("notes");
}

// ---------- PRAYER ----------
let prayerTab = "open";
const AV = ["linear-gradient(145deg,#f3d99a,#c99a45)", "linear-gradient(145deg,#f0b8c8,#c9708c)", "linear-gradient(145deg,#a9c8f0,#5d85c4)", "linear-gradient(145deg,#c8b4f0,#8a6cc9)"];
const initials = s => s.replace(/\(.*?\)/g, "").replace(/^my\s+/i, "").trim().split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase();
function prayer(_, el) {
  const who = id => S.family.find(f => f.id === id)?.label || "";
  const openN = S.prayers.filter(p => !p.answered).length, ansN = S.prayers.length - openN;
  const list = S.prayers.filter(p => prayerTab === "open" ? !p.answered : p.answered)
    .sort((a, b) => (b.answeredOn || b.created).localeCompare(a.answeredOn || a.created));
  el.innerHTML = `
    <div class="eyebrow">Pray without ceasing</div><h1 class="title">Prayer</h1>
    <p class="subtitle">1 Thessalonians 5:17</p>

    <div class="sec" style="margin-top:0"><h2>My family</h2><span class="meta">Tap to add a request</span></div>
    <div class="card flat list">${S.family.length ? "" : `<div class="empty" style="padding:14px">Add your family in <a href="#settings">Settings</a> to pray for them by name.</div>`}${S.family.map((f, i) => {
      const c = S.prayers.filter(p => p.who === f.id && !p.answered).length;
      return `<div class="li" style="cursor:pointer" onclick="addPrayer('${f.id}')">
        <div class="avatar" style="background:${AV[i % 4]}">${esc(initials(f.label) || "♥")}</div>
        <div class="grow"><div style="font-weight:600">${esc(f.label)}</div><div class="xs muted">${c ? c + " open request" + (c > 1 ? "s" : "") : "Pray for " + pronoun(f) + " by name today"}</div></div>
        <span class="muted">${icon("plus", 18, 2)}</span></div>`; }).join("")}</div>

    <div class="card" id="newp">
      <div class="field" style="margin-top:0"><label>New request</label>
        <textarea id="p-text" style="min-height:62px" placeholder="Who or what are you praying for?"></textarea></div>
      <div class="row"><select id="p-who" style="flex:1;width:auto">
          <option value="">General</option>
          ${S.family.map(f => `<option value="${f.id}">${esc(f.label)}</option>`).join("")}
        </select><button class="primary" onclick="savePrayer()">${icon("plus", 16, 2.4)} Add</button></div>
    </div>

    <div class="seg" style="margin:22px 0 14px">
      <button class="${prayerTab === "open" ? "on" : ""}" onclick="prayerTab='open';rerender()">Praying · ${openN}</button>
      <button class="${prayerTab === "answered" ? "on" : ""}" onclick="prayerTab='answered';rerender()">Answered · ${ansN}</button>
    </div>
    <div class="card flat list">${list.length ? list.map(p => `
      <div class="li" style="align-items:flex-start">
        <span class="box ${p.answered ? "on" : ""}" style="cursor:pointer;margin-top:2px" onclick="toggleAnswered('${p.id}')">${icon("check", 16, 3)}</span>
        <div class="grow"><div class="${p.answered ? "done-txt" : ""}">${esc(p.text)}</div>
          <div class="xs muted" style="margin-top:3px">${who(p.who) ? esc(who(p.who)) + " · " : ""}since ${short(p.created.slice(0, 10))}</div>
          ${p.answered ? `<div class="chip green" style="margin-top:8px">${icon("star", 12, 2)} Answered ${short(p.answeredOn.slice(0, 10))}</div>${p.answer ? `<div class="small text2" style="margin-top:6px">${esc(p.answer)}</div>` : ""}` : ""}
        </div>
        <button class="ghost" style="color:var(--muted);padding:2px" onclick="delPrayer('${p.id}')" aria-label="Delete">${icon("x", 16, 2)}</button>
      </div>`).join("") : `<div class="empty">${icon(prayerTab === "open" ? "pray" : "star", 30, 1.5)}${prayerTab === "open" ? "Add your first request above." : "Answered prayers will be recorded here."}</div>`}
    </div>
    ${prayerTab === "open" && !S.prayedOn[dkey()] ? `<button class="primary block" onclick="markPrayed()">I prayed through my list today</button>` : ""}`;
}
function addPrayer(fid) { $("#p-who").value = fid; $("#newp").scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(() => $("#p-text").focus(), 300); }
function savePrayer() {
  const text = $("#p-text").value.trim(); if (!text) return $("#p-text").focus();
  S.prayers.push({ id: Date.now().toString(36), text, who: $("#p-who").value, created: new Date().toISOString(), answered: false });
  save(); toast("Request added"); rerender();
}
function toggleAnswered(id) {
  const p = S.prayers.find(x => x.id === id);
  if (!p.answered) {
    const how = prompt("Praise God! How was it answered? (optional)");
    if (how === null) return;
    Object.assign(p, { answered: true, answeredOn: new Date().toISOString(), answer: how.trim() });
    toast("Marked answered");
  } else Object.assign(p, { answered: false, answeredOn: null, answer: "" });
  save(); rerender();
}
function delPrayer(id) { if (confirm("Delete this request?")) { S.prayers = S.prayers.filter(p => p.id !== id); save(); rerender(); } }

// ---------- LIBRARY ----------
let bookFilter = "all", bookQuery = "";
const st = id => S.books[id]?.status || "want";
function books(arg, el) {
  if (arg === "hidden") return hiddenPage(el);
  if (arg !== undefined && arg !== "") return shelfPage(+arg, el);
  const L = libBooks(), N = L.length;
  const done = L.filter(b => st(b.id) === "done").length, reading = L.filter(b => st(b.id) === "reading");
  const shelvesUsed = shelfNames().filter((_, i) => L.some(b => b.shelves.includes(i))).length;
  const hiddenN = Object.keys(S.hidden).filter(id => S.hidden[id] && bookById[id]).length;
  el.innerHTML = `
    <div class="spread"><div class="eyebrow">${N} books · ${shelvesUsed} shelves</div>
      <button class="chip gold" style="border:0" onclick="addBookSheet()">${icon("plus", 13, 2.6)} Add a book</button></div>
    <h1 class="title">Library</h1>
    <p class="subtitle">Hand-picked books on faith, theology, family, leadership, and culture.</p>
    <div class="card ringwrap">${ring(N ? done / N * 100 : 0, 96, "finished")}
      <div class="grow"><div class="h3">${done} of ${N} read</div>
        <div class="small muted" style="margin:2px 0 12px">${reading.length} in progress · ${N - done - reading.length} to go</div>
        <div class="row">${reading.length ? `<span class="chip gold">${icon("book", 13, 2)} ${reading.length} reading</span>` : `<span class="chip">Tap a book to start</span>`}</div></div></div>
    <div class="search">${icon("search", 18, 2)}<input id="bq" placeholder="Search titles or authors" value="${esc(bookQuery)}" autocomplete="off"></div>
    <div class="seg">${[["all", "All"], ["reading", "Reading"], ["want", "To read"], ["done", "Finished"]].map(([k, l]) =>
      `<button class="${bookFilter === k ? "on" : ""}" onclick="bookFilter='${k}';rerender()">${l}</button>`).join("")}</div>
    <div id="shelves"></div>
    ${hiddenN ? `<a class="btn block" href="#books/hidden" style="margin-top:26px;background:none">${hiddenN} hidden book${hiddenN === 1 ? "" : "s"} · Manage</a>` : ""}`;
  const draw = () => {
    const q = bookQuery.toLowerCase().trim();
    const out = $("#shelves");
    if (q || bookFilter !== "all") {
      const list = L.filter(b => (bookFilter === "all" || st(b.id) === bookFilter) && (!q || (b.title + " " + b.author).toLowerCase().includes(q)));
      out.innerHTML = list.length ? `<div class="sec"><h2>${q ? "Results" : { reading: "Reading", want: "To read", done: "Finished" }[bookFilter]}</h2><span class="meta">${list.length}</span></div>
        <div class="grid">${list.map(bookTile).join("")}</div>`
        : `<div class="card flat empty" style="margin-top:18px">${icon("search", 30, 1.5)}No books match.${q ? `<br><button class="ghost" onclick="addBookSheet(bookQuery)">Add "${esc(bookQuery)}" to my library</button>` : ""}</div>`;
      return;
    }
    const order = [MY_SHELF, ...SHELVES.map((_, i) => i)];
    out.innerHTML = (reading.length ? `<div class="sec"><h2>Continue reading</h2><span class="meta">${reading.length}</span></div>
        <div class="shelf-row">${reading.map(contCard).join("")}</div>` : "") +
      order.map(i => {
        const list = L.filter(b => b.shelves.includes(i));
        if (!list.length) return "";
        const d = list.filter(b => st(b.id) === "done").length;
        const ss = SHELF_STYLE[i];
        return `<div class="sec"><h2 style="display:flex;align-items:center;gap:8px"><span style="color:var(--gold)">${icon(ss.i, 18, 2)}</span>${esc(shelfNames()[i])}</h2>
          <a class="meta" href="#books/${i}">${d}/${list.length} · See all</a></div>
          <div class="shelf-row">${list.map(bookTile).join("")}</div>`;
      }).join("");
  };
  draw();
  $("#bq").addEventListener("input", e => { bookQuery = e.target.value; draw(); });
}
function shelfPage(i, el) {
  const list = libBooks().filter(b => b.shelves.includes(i)), d = list.filter(b => st(b.id) === "done").length;
  el.innerHTML = `<button class="ghost" onclick="go('books')">${icon("back", 18, 2.2)} Library</button>
    <div class="eyebrow" style="margin-top:6px">Shelf</div><h1 class="title">${esc(shelfNames()[i] || "Shelf")}</h1>
    <p class="subtitle">${d} of ${list.length} finished</p>
    <div class="grid">${list.map(bookTile).join("")}</div>`;
}
function hiddenPage(el) {
  const list = allBooks().filter(b => S.hidden[b.id]);
  el.innerHTML = `<button class="ghost" onclick="go('books')">${icon("back", 18, 2.2)} Library</button>
    <div class="eyebrow" style="margin-top:6px">Not in your library</div><h1 class="title">Hidden books</h1>
    <p class="subtitle">These won't appear in your shelves, counts, or daily suggestions. Bring any back anytime.</p>
    <div class="card flat list">${list.length ? list.map(b => `<div class="li"><div class="grow"><div style="font-weight:600">${esc(b.title)}</div><div class="xs muted">${esc(b.author)}</div></div>
      <button onclick="toggleHidden('${b.id}')">Show</button></div>`).join("") : `<div class="empty">No hidden books.</div>`}</div>`;
}
function toggleHidden(id) {
  if (S.hidden[id]) delete S.hidden[id]; else S.hidden[id] = true;
  save(); document.querySelectorAll(".sheet").forEach(x => x.remove());
  toast(S.hidden[id] ? "Hidden from your library" : "Back in your library"); rerender();
}
function addBookSheet(prefill = "") {
  const el = document.createElement("div"); el.className = "sheet";
  el.onclick = e => { if (e.target === el) el.remove(); };
  el.innerHTML = `<div><div class="grabber"></div>
    <div class="eyebrow">My library</div><div class="title" style="font-size:26px;margin:6px 0 14px">Add a book</div>
    <div class="field"><label>Title</label><input id="nb-title" value="${esc(prefill)}" placeholder="Book title"></div>
    <div class="field"><label>Author</label><input id="nb-author" placeholder="Author"></div>
    <div class="field"><label>Shelf</label><select id="nb-shelf">${shelfNames().map((n, i) => `<option value="${i}" ${i === MY_SHELF ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></div>
    <div class="field"><label>Chapters (optional)</label><input id="nb-total" inputmode="numeric" placeholder="From the table of contents"></div>
    <div class="row" style="margin-top:16px"><button style="flex:1" onclick="this.closest('.sheet').remove()">Cancel</button>
      <button class="primary" style="flex:2" id="nb-save">Add to library</button></div></div>`;
  document.body.appendChild(el);
  setTimeout(() => el.querySelector(prefill ? "#nb-author" : "#nb-title").focus(), 300);
  el.querySelector("#nb-save").onclick = () => {
    const title = el.querySelector("#nb-title").value.trim();
    if (!title) return el.querySelector("#nb-title").focus();
    const match = BOOKS.find(x => titleKey(x.title) === titleKey(title));
    if (match) {
      el.remove(); if (S.hidden[match.id]) { delete S.hidden[match.id]; save(); refreshBooks(); }
      toast("That book is already in the library"); bookQuery = ""; bookFilter = "all"; render(); setTimeout(() => openBook(match.id), 250); return;
    }
    const id = "my-" + Date.now().toString(36);
    S.custom.push({ id, title, author: el.querySelector("#nb-author").value.trim() || "Unknown author", shelf: +el.querySelector("#nb-shelf").value, added: dkey() });
    const total = parseInt(el.querySelector("#nb-total").value, 10);
    if (total > 0) S.books[id] = { status: "want", unit: "ch", cur: 0, total, pct: 0, progress: "", note: "" };
    save(); refreshBooks(); el.remove(); bookQuery = ""; bookFilter = "all"; toast("Added to your library");
    if (typeof Cloud !== "undefined") Cloud.requestGuides();
    if (location.hash !== "#books") go("books"); else render();
    setTimeout(() => openBook(id), 250);
  };
}
function deleteCustom(id) {
  if (!confirm("Delete this book and its notes from your library?")) return;
  S.custom = S.custom.filter(c => c.id !== id); delete S.books[id]; save(); refreshBooks();
  document.querySelectorAll(".sheet").forEach(x => x.remove()); toast("Book deleted"); rerender();
}
function openBook(id) {
  const b = bookById[id], s = S.books[id] || { status: "want", progress: "", pct: 0, note: "" };
  const verses = VERSES.filter(v => v.books.includes(id));
  const el = document.createElement("div"); el.className = "sheet";
  el.onclick = e => { if (e.target === el) el.remove(); };
  el.innerHTML = `<div>
    <div class="grabber"></div>
    ${guideFor(id) ? `<button class="primary block" style="margin-bottom:16px" onclick="go('guide/${id}')">${icon("book", 18, 2)} ${isThemes(id) ? `Open study guide · ${guideFor(id).ch.length} sections` : `Open chapter guide · ${guideFor(id).ch.length} chapters`}</button>` : ""}
    <div style="display:flex;gap:18px;align-items:flex-end;margin-bottom:18px">${coverHTML(b, "lg")}
      <div class="grow"><div class="eyebrow" style="font-size:10px">${b.shelves.map(i => esc(shelfNames()[i])).join(" · ")}</div>
        <div class="title" style="font-size:24px;margin:6px 0 4px">${esc(b.title)}</div>
        <div class="text2 small">${esc(b.author)}</div></div></div>
    ${!STUDY[id] && addedGuide(b)?.s ? `<div class="card flat" style="margin-bottom:16px"><div class="eyebrow" style="margin-bottom:6px">Summary</div>
      <p style="margin:0;font:400 16.5px/1.6 var(--serif);color:#efe9dc">${esc(addedGuide(b).s)}</p></div>` : ""}
    ${STUDY[id] ? `<div class="card flat" style="margin-bottom:16px">
      <div class="eyebrow" style="margin-bottom:6px">Summary</div>
      <p style="margin:0;font:400 16.5px/1.6 var(--serif);color:#efe9dc">${esc(STUDY[id].s)}</p>
      ${STUDY[id].g ? `<p class="xs muted" style="margin:8px 0 0">General overview. Confirm details as you read.</p>` : ""}
    </div>` : ""}
    <div class="seg">${[["want", "To read"], ["reading", "Reading"], ["done", "Finished"]].map(([k, l]) =>
      `<button class="${s.status === k ? "on" : ""}" data-s="${k}">${l}</button>`).join("")}</div>
    ${chapGuide(id) ? `<div class="card flat" style="margin-top:16px;padding:14px">
        <div class="spread small"><span class="text2">${esc(s.progress || "Not started")}</span><b class="ref">${s.pct || 0}%</b></div>
        <div class="bar" style="margin-top:8px"><i style="width:${s.pct || 0}%"></i></div>
        <p class="xs muted" style="margin:8px 0 0">Progress updates automatically as you mark chapters read in the guide.</p></div>`
    : `<div class="field" style="margin-top:18px"><div class="spread"><label style="margin:0 0 0 2px">Where I am</label>
        <div class="seg" style="padding:3px"><button data-u="ch" class="${(s.unit || "ch") === "ch" ? "on" : ""}" style="padding:5px 12px">Chapter</button><button data-u="pg" class="${s.unit === "pg" ? "on" : ""}" style="padding:5px 12px">Page</button></div></div>
        <div class="row" style="margin-top:10px;flex-wrap:nowrap">
          <button id="b-minus" aria-label="Back one" style="width:48px;height:48px;padding:0;font-size:22px">−</button>
          <input id="b-cur" inputmode="numeric" value="${s.cur || ""}" placeholder="0" style="text-align:center;font:600 22px var(--serif);width:84px;flex:none">
          <button id="b-plus" aria-label="Forward one" style="width:48px;height:48px;padding:0;font-size:22px">+</button>
          <span class="muted">of</span>
          <input id="b-total" inputmode="numeric" value="${s.total || ""}" placeholder="total" style="text-align:center;width:84px;flex:none"></div>
        <div class="bar" style="margin-top:14px"><i id="b-bar" style="width:${s.pct || 0}%"></i></div>
        <div class="spread xs" style="margin-top:6px"><span class="muted" id="b-hint">Enter the total once, from the table of contents.</span><b class="ref" id="b-pctv">${s.pct || 0}%</b></div></div>`}
    <div class="field"><label>My notes on this book</label><textarea id="b-note" placeholder="Key ideas, quotes, questions…">${esc(s.note)}</textarea></div>
    ${STUDY[id] ? `<div class="field"><label>Reflection questions</label>${STUDY[id].q.map((q, i) => `
      <div class="card flat" style="padding:14px;margin-bottom:10px">
        <div style="display:flex;gap:10px"><span class="ref" style="flex:none">${i + 1}.</span><div style="font-weight:600">${esc(q)}</div></div>
        <textarea data-q="${i}" placeholder="My answer…" style="min-height:62px;margin-top:10px">${esc((s.answers || [])[i])}</textarea>
      </div>`).join("")}</div>` : ""}
    ${verses.length ? `<div class="field"><label>Related Scripture</label><div class="row">${verses.map(v =>
      `<a class="chip gold" href="${youversion(v.y)}" target="_blank" rel="noopener">${esc(v.ref)}</a>`).join("")}</div></div>` : ""}
    ${s.started ? `<p class="xs muted">Started ${nice(s.started)}${s.finished ? " · Finished " + nice(s.finished) : ""}</p>` : ""}
    <div style="margin-top:8px">${b.custom
      ? `<button class="ghost" style="color:var(--rose)" onclick="deleteCustom('${id}')">${icon("x", 15, 2.2)} Delete this book</button>`
      : `<button class="ghost" style="color:var(--muted)" onclick="toggleHidden('${id}')">${S.hidden[id] ? "Show in my library" : "Hide from my library"}</button>`}</div>
    <div class="row" style="margin-top:12px"><button style="flex:1" onclick="this.closest('.sheet').remove()">Close</button>
      <button class="primary" style="flex:2" id="b-save">Save</button></div></div>`;
  document.body.appendChild(el);
  let status = s.status, unit = s.unit || "ch", pct = s.pct || 0;
  const q = sel => el.querySelector(sel), num = sel => Math.max(0, parseInt(q(sel)?.value, 10) || 0);
  const calc = () => {
    if (chapGuide(id)) return;
    let cur = num("#b-cur"), total = num("#b-total");
    if (total && cur > total) { cur = total; q("#b-cur").value = cur; }
    if (total) pct = Math.round(cur / total * 100);
    else if (status === "done") pct = 100;
    q("#b-bar").style.width = pct + "%"; q("#b-pctv").textContent = pct + "%";
    q("#b-hint").textContent = total ? `${unit === "pg" ? "Page" : "Chapter"} ${cur} of ${total}` : "Enter the total once, from the table of contents.";
    if (total && cur >= total && status !== "done") setStatus("done");
    else if (cur > 0 && status === "want") setStatus("reading");
  };
  const setStatus = v => { status = v; el.querySelectorAll("[data-s]").forEach(x => x.classList.toggle("on", x.dataset.s === v)); };
  el.querySelectorAll("[data-s]").forEach(btn => btn.onclick = () => {
    setStatus(btn.dataset.s);
    if (status === "done" && !chapGuide(id) && num("#b-total")) q("#b-cur").value = num("#b-total");
    calc();
  });
  if (!chapGuide(id)) {
    el.querySelectorAll("[data-u]").forEach(btn => btn.onclick = () => {
      unit = btn.dataset.u; el.querySelectorAll("[data-u]").forEach(x => x.classList.toggle("on", x === btn)); calc(); });
    q("#b-plus").onclick = () => { q("#b-cur").value = num("#b-cur") + 1; calc(); };
    q("#b-minus").onclick = () => { q("#b-cur").value = Math.max(0, num("#b-cur") - 1); if (status === "done") setStatus("reading"); calc(); };
    q("#b-cur").oninput = calc; q("#b-total").oninput = calc;
    calc();
  }
  q("#b-save").onclick = () => {
    if (pct > 0 && status === "want") status = "reading";
    const extra = chapGuide(id) ? {} : (() => { const cur = num("#b-cur"), total = num("#b-total");
      return { unit, cur, total, progress: total ? `${unit === "pg" ? "Page" : "Chapter"} ${cur} of ${total}` : (cur ? `${unit === "pg" ? "Page" : "Chapter"} ${cur}` : s.progress || "") }; })();
    const rec = Object.assign({}, s, extra, { status, pct: status === "done" ? 100 : pct, note: q("#b-note").value.trim(),
      answers: [...el.querySelectorAll("[data-q]")].map(t => t.value.trim()) });
    if (status !== "want" && !rec.started) rec.started = dkey();
    rec.finished = status === "done" ? (rec.finished || dkey()) : null;
    S.books[id] = rec; save(); el.remove(); toast(status === "done" ? "Finished. Well done!" : "Saved"); rerender();
  };
}

// ---------- CHAPTER GUIDE ----------
function guideState(id) {
  const rec = S.books[id] = S.books[id] || { status: "want", progress: "", pct: 0, note: "" };
  rec.chapters = rec.chapters || {};
  return rec;
}
function guide(id, el) {
  const g = guideFor(id), b = bookById[id];
  if (!g || !b) return go("books");
  const rec = guideState(id), n = g.ch.length;
  const done = g.ch.filter((_, i) => rec.chapters[i]?.done).length;
  const next = g.ch.findIndex((_, i) => !rec.chapters[i]?.done);
  el.innerHTML = `
    <button class="ghost" onclick="go('books')">${icon("back", 18, 2.2)} Library</button>
    <div class="eyebrow" style="margin-top:6px">${g.kind === "themes" ? "Study guide" : "Chapter guide"}</div><h1 class="title">${esc(b.title)}</h1>
    <p class="subtitle">${esc(b.author)}</p>
    ${g.note ? `<p class="xs muted" style="margin:-12px 0 16px">${esc(g.note)}</p>` : ""}
    <div class="card ringwrap">${ring(done / n * 100, 96, "complete")}
      <div class="grow"><div class="h3">${done} of ${n} ${g.kind === "themes" ? "sections" : "chapters"}</div>
        <div class="small muted" style="margin:4px 0 0">${next < 0 ? "Finished. Well done!" : `Next: <span class="text2">${esc(g.ch[next].t)}</span>`}</div>
        ${next >= 0 ? `<button class="primary" style="margin-top:12px" onclick="openChapter(${next})">${done ? "Continue" : "Start"} reading</button>` : ""}</div></div>
    ${g.parts.map((part, pi) => {
      const list = g.ch.map((c, i) => [c, i]).filter(([c]) => c.p === pi);
      return `<div class="sec"><h2 style="font-size:18px">${esc(part)}</h2></div>` + list.map(([c, i]) => {
        const cs = rec.chapters[i] || {};
        return `<details class="card flat chap" id="ch${i}" style="padding:0" ${i === next && done ? "" : ""}>
          <summary style="list-style:none;cursor:pointer;padding:16px;display:flex;gap:14px;align-items:center">
            <span class="avatar" style="width:38px;height:38px;font-size:14px;${cs.done ? "background:var(--green)" : "background:var(--surface3);color:var(--gold2);box-shadow:inset 0 0 0 1px var(--hair2)"}">${cs.done ? icon("check", 16, 3) : (["Introduction", "Conclusion", "Before you read", "After you finish"].includes(g.parts[pi]) ? "•" : g.ch.slice(0, i).filter(x => !["Introduction", "Conclusion", "Before you read", "After you finish"].includes(g.parts[x.p])).length + 1)}</span>
            <div class="grow"><div style="font-weight:650">${esc(c.t)}</div><div class="xs muted">${esc(c.who)}</div></div>
            <span class="muted" style="transform:rotate(180deg)">${icon("back", 16, 2)}</span></summary>
          <div style="padding:0 16px 16px">
            <div class="eyebrow" style="font-size:10px">The question</div>
            <p style="margin:4px 0 14px;font:italic 400 18px/1.5 var(--serif);color:#f4efe4">${esc(c.q)}</p>
            <div class="eyebrow" style="font-size:10px">${["case-for-christ", "enough-faith"].includes(id) ? "Key evidence" : "Key idea"}</div>
            <p class="text2" style="margin:4px 0 14px">${esc(c.k)}</p>
            <div class="eyebrow" style="font-size:10px;margin-bottom:8px">Scripture</div>
            <div class="row" style="margin-bottom:16px">${c.v.map(([r, y]) => `<a class="chip gold" href="${youversion(y)}" target="_blank" rel="noopener">${esc(r)} ${icon("arrow", 12, 2)}</a>`).join("")}</div>
            ${c.x ? `<div style="margin:0 0 16px;padding:12px 14px;border-radius:14px;background:var(--gold-glow);box-shadow:inset 0 0 0 1px rgba(224,184,98,.25)">
              <div class="eyebrow" style="font-size:10px">Practice</div><p style="margin:4px 0 0">${esc(c.x)}</p></div>` : ""}
            <div class="eyebrow" style="font-size:10px">Reflect</div>
            <p style="margin:4px 0 8px;font-weight:600">${esc(c.r)}</p>
            <textarea placeholder="My answer…" oninput="chapterAnswer('${id}',${i},this.value)">${esc(cs.a)}</textarea>
            <div class="check" style="margin-top:14px" onclick="toggleChapter('${id}',${i})">
              <span class="box ${cs.done ? "on" : ""}">${icon("check", 16, 3)}</span><span>${cs.done ? "Done" : g.kind === "themes" ? "Mark as done" : "Mark chapter as read"}</span></div>
          </div></details>`;
      }).join("");
    }).join("")}`;
}
function openChapter(i) { const d = $("#ch" + i); if (!d) return; d.open = true; d.scrollIntoView({ behavior: "smooth", block: "start" }); }
let ansTimer;
function chapterAnswer(id, i, v) {
  const rec = guideState(id); rec.chapters[i] = Object.assign(rec.chapters[i] || {}, { a: v });
  clearTimeout(ansTimer); ansTimer = setTimeout(save, 400);
}
function toggleChapter(id, i) {
  const g = guideFor(id), rec = guideState(id);
  const c = rec.chapters[i] = rec.chapters[i] || {};
  c.done = !c.done;
  if (g.kind === "themes") { save(); if (c.done) toast("Section complete"); rerender(); const d0 = $("#ch" + i); if (d0 && !c.done) d0.open = true; return; }
  const done = g.ch.filter((_, k) => rec.chapters[k]?.done).length, next = g.ch.findIndex((_, k) => !rec.chapters[k]?.done);
  rec.pct = Math.round(done / g.ch.length * 100);
  rec.status = done === g.ch.length ? "done" : done ? "reading" : rec.status === "done" ? "reading" : rec.status;
  if (rec.status !== "want" && !rec.started) rec.started = dkey();
  rec.finished = rec.status === "done" ? (rec.finished || dkey()) : null;
  rec.progress = next < 0 ? "Finished" : "Next: " + g.ch[next].t;
  save();
  if (c.done) toast(rec.status === "done" ? "Book finished. Well done!" : "Chapter complete");
  rerender();
  const d = $("#ch" + i); if (d && !c.done) d.open = true;
}

// ---------- SETTINGS ----------
const ROLE_LABEL = { spouse: "Spouse", son: "Son", daughter: "Daughter", other: "Other" };
const newId = () => Math.random().toString(36).slice(2, 9);
function familyEditor(list) {
  return `<div id="fam">${list.map((f, i) => `
    <div class="row" style="flex-wrap:nowrap;margin-bottom:10px" data-row="${i}">
      <input data-name value="${esc(f.label)}" placeholder="Name" style="flex:1">
      <select data-role style="width:120px;flex:none">${Object.entries(ROLE_LABEL).map(([k, l]) => `<option value="${k}" ${f.role === k ? "selected" : ""}>${l}</option>`).join("")}</select>
      <button aria-label="Remove" style="width:44px;height:44px;padding:0;flex:none" onclick="famRemove(${i})">${icon("x", 16, 2)}</button>
    </div>`).join("")}</div>
    <button class="ghost" onclick="famAdd()">${icon("plus", 16, 2.4)} Add a person</button>`;
}
let famDraft = [];
function famRead() {
  document.querySelectorAll("#fam [data-row]").forEach(r => {
    const f = famDraft[+r.dataset.row]; f.label = r.querySelector("[data-name]").value.trim(); f.role = r.querySelector("[data-role]").value; });
}
function famAdd() { famRead(); famDraft.push({ id: newId(), label: "", role: hasSpouseDraft() ? "daughter" : "spouse" }); $("#famwrap").innerHTML = familyEditor(famDraft); }
function famRemove(i) { famRead(); famDraft.splice(i, 1); $("#famwrap").innerHTML = familyEditor(famDraft); }
const hasSpouseDraft = () => famDraft.some(f => f.role === "spouse");
const famCommit = () => { famRead(); S.family = famDraft.filter(f => f.label).map(f => Object.assign({}, f)); };

function translationPicker() {
  const t = S.settings.translation;
  return Object.entries(TR).map(([k, x]) => `
    <div class="card flat" style="cursor:pointer;padding:14px;margin-bottom:10px;${t === k ? "box-shadow:inset 0 0 0 1.5px var(--gold)" : ""}" onclick="pickTranslation('${k}')">
      <div class="spread"><div><b>${x.full}</b> <span class="muted">(${x.name})</span></div>
        <span class="box ${t === k ? "on" : ""}" style="width:22px;height:22px;border-radius:50%">${icon("check", 13, 3)}</span></div>
      <div class="xs muted" style="margin-top:4px">${x.about}${k === "web" ? " Recommended." : ""}</div>
      ${k === "esv" && t === "esv" ? `<input id="esvkey" value="${esc(S.settings.esvKey)}" placeholder="Paste your ESV API key" autocomplete="off" autocapitalize="off" style="margin-top:10px" onclick="event.stopPropagation()" oninput="S.settings.esvKey=this.value.trim();S.verseCache={};save()">` : ""}
    </div>`).join("");
}
function pickTranslation(k) { S.settings.translation = k; save(); const w = $("#trwrap"); if (w) w.innerHTML = translationPicker(); }

// Calendar file with three daily reminders that open the app.
function calendarFile() {
  const base = location.href.split("#")[0];
  const t = S.settings.times, d = new Date(); d.setDate(d.getDate() + 1);
  const day = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const ev = (key, title, desc, hash) => { const [h, m] = t[key].split(":");
    return ["BEGIN:VEVENT", `UID:lamp-light-${key}-${day}@lamplight`, `DTSTAMP:${day}T000000Z`, `DTSTART:${day}T${h}${m}00`, `DURATION:PT10M`,
      "RRULE:FREQ=DAILY", `SUMMARY:${title}`, `DESCRIPTION:${desc}\\n${base}#${hash}`, `URL:${base}#${hash}`,
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${title}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT"].join("\r\n"); };
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Lamp & Light//EN", "CALSCALE:GREGORIAN",
    ev("am", "Lamp & Light: Morning reading", "Read today's verse and write a short note.", "today"),
    ev("mid", "Lamp & Light: " + (S.settings.midLabel || "Midday pause"), "Take two minutes to pray.", "today"),
    ev("pm", "Lamp & Light: Evening reflection", "Look back on today and add to your prayer list.", "notes"),
    "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a");
  a.href = "data:text/calendar;charset=utf-8," + encodeURIComponent(ics);
  a.download = "lamp-and-light-reminders.ics"; document.body.appendChild(a); a.click(); a.remove();
}
const timeFields = () => `
  ${[["am", "Morning reading"], ["mid", "Midday pause"], ["pm", "Evening reflection"]].map(([k, l]) => `
    <div class="spread" style="margin-bottom:10px"><span>${l}</span>
      <input type="time" value="${S.settings.times[k]}" style="width:140px" onchange="S.settings.times['${k}']=this.value;save()"></div>`).join("")}`;

// ---------- WELCOME ----------
let wStep = 0;
function welcome(_, el) {
  const steps = 5;
  const dots = `<div class="row" style="justify-content:center;gap:6px;margin:0 0 22px">${Array.from({ length: steps }, (_, i) =>
    `<span style="width:${i === wStep ? 22 : 7}px;height:7px;border-radius:7px;background:${i <= wStep ? "var(--gold)" : "var(--surface3)"};transition:all .3s"></span>`).join("")}</div>`;
  const nav = (next = "Continue", back = true) => `<div class="row" style="margin-top:22px;flex-wrap:nowrap">
    ${back ? `<button style="flex:1" onclick="wGo(-1)">Back</button>` : ""}<button class="primary" style="flex:2" onclick="wGo(1)">${next}</button></div>`;
  let body = "";
  if (wStep === 0) body = `
    <div style="text-align:center;padding-top:6vh">
      <div style="width:88px;height:88px;margin:0 auto 22px;border-radius:26px;display:grid;place-items:center;background:linear-gradient(145deg,#2a2416,#141209);box-shadow:inset 0 0 0 1px rgba(224,184,98,.4),0 20px 50px rgba(224,184,98,.15)">
        <svg width="40" height="46" viewBox="0 0 14 16"><path d="M7 0C5 3 3.5 4.6 3.5 7.2A3.5 3.5 0 0 0 10.5 7.2C10.5 4.6 9 3 7 0Z" fill="#e0b862"/><rect x="1" y="11" width="12" height="2.4" rx="1.2" fill="#e0b862"/><rect x="4" y="14" width="6" height="2" rx="1" fill="#a8843c"/></svg></div>
      <h1 class="title" style="font-size:40px">Lamp &amp; Light</h1>
      <p class="scripture sm" style="max-width:420px;margin:14px auto 6px">"${esc(TR.web.lamp)}"</p>
      <p class="xs muted" style="margin:0 0 28px">Psalm 119:105</p>
      <div class="card flat" style="text-align:left">
        ${[["sun", "A verse every day", "with books from your library on the same theme"], ["pen", "Daily reflection", "two simple questions to start a journaling habit"],
           ["pray", "A prayer list", "pray for your family by name and record answered prayers"], ["book", "A 88-book library", "summaries, reflection questions, and chapter guides"]].map(([i, t, d]) =>
          `<div class="row" style="flex-wrap:nowrap;align-items:flex-start;margin:8px 0"><span style="color:var(--gold);flex:none">${icon(i, 22, 1.9)}</span><div><b>${t}</b><div class="small muted">${d}</div></div></div>`).join("")}
      </div>
      <button class="primary block" style="margin-top:10px" onclick="wGo(1)">Get started</button>
      <button class="ghost block" style="margin-top:6px" onclick="signInSheet(() => { if (S.settings.onboarded) { location.hash = 'today'; render(); } else wGo(1); })">I already have an account · Sign in</button>
      <p class="xs muted" style="margin-top:14px">Everything you write stays on this device unless you choose to back it up.<br><a href="privacy.html">Privacy Policy</a> · <a href="terms.html">Terms of Use</a></p>
    </div>`;
  if (wStep === 1) body = `${dots}
    <div class="eyebrow">Step 1 of 4</div><h1 class="title">About you</h1><p class="subtitle">So the app can greet you and tailor your daily encouragement.</p>
    <div class="card"><div class="field" style="margin-top:0"><label>Your first name</label><input id="w-name" value="${esc(S.settings.name)}" placeholder="First name" autocomplete="given-name"></div>
      <div class="field"><label>Which describes you?</label><div class="seg" id="w-role">${[["husband", "Husband"], ["wife", "Wife"], ["single", "Not married"]].map(([k, l]) =>
        `<button class="${S.settings.role === k ? "on" : ""}" data-r="${k}" onclick="document.querySelectorAll('#w-role button').forEach(b=>b.classList.toggle('on',b===this))">${l}</button>`).join("")}</div></div></div>
    ${nav()}`;
  if (wStep === 2) { famDraft = S.family.map(f => Object.assign({}, f));
    if (!famDraft.length && (S.settings.role === "husband" || S.settings.role === "wife")) famDraft.push({ id: newId(), label: "", role: "spouse" });
    body = `${dots}
    <div class="eyebrow">Step 2 of 4</div><h1 class="title">Your family</h1><p class="subtitle">Add the people you want to pray for by name every day. You can skip this and add them later.</p>
    <div class="card" id="famwrap">${familyEditor(famDraft)}</div>${nav()}`; }
  if (wStep === 3) body = `${dots}
    <div class="eyebrow">Step 3 of 4</div><h1 class="title">Bible translation</h1><p class="subtitle">Used for your daily verses. You can change it anytime in Settings.</p>
    <div id="trwrap">${translationPicker()}</div>${nav()}`;
  if (wStep === 4) body = `${dots}
    <div class="eyebrow">Step 4 of 4</div><h1 class="title">Your daily rhythm</h1><p class="subtitle">Pick three short moments in your day.</p>
    <div class="card">${timeFields()}
      <button class="block" style="margin-top:6px" onclick="calendarFile()">${icon("clock", 16, 2)} Add reminders to my calendar</button>
      <p class="xs muted" style="margin:8px 0 0">Downloads three daily calendar events that open the app. On iPhone, open the downloaded file and tap "Add All."</p></div>
    <div class="card flat"><b>Put it on your home screen</b><p class="small muted" style="margin:6px 0 0">In Safari, tap Share, then "Add to Home Screen." It opens like a regular app and works offline.</p></div>
    ${nav("Start my journey")}`;
  el.innerHTML = body;
}
function wGo(d) {
  if (wStep === 1) { S.settings.name = ($("#w-name")?.value || "").trim(); const r = document.querySelector("#w-role button.on"); S.settings.role = r ? r.dataset.r : ""; }
  if (wStep === 2) famCommit();
  if (wStep === 3 && d > 0 && S.settings.translation === "esv" && !S.settings.esvKey) { toast("Paste your ESV key, or pick WEB or KJV"); return; }
  save();
  if (wStep === 4 && d > 0) { S.settings.onboarded = true; save(); wStep = 0; location.hash = "today"; render(); toast("Welcome" + (S.settings.name ? ", " + S.settings.name : "")); return; }
  wStep = Math.max(0, wStep + d); render();
}

// ---------- SETTINGS ----------
function settings(_, el) {
  famDraft = S.family.map(f => Object.assign({}, f));
  el.innerHTML = `
    <div class="eyebrow">Preferences</div><h1 class="title">Settings</h1><div style="height:14px"></div>
    <div class="sec" style="margin-top:0"><h2>About you</h2></div>
    <div class="card flat">
      <div class="field" style="margin-top:0"><label>Your name</label><input id="s-name" value="${esc(S.settings.name)}"></div>
      <div class="field"><label>Which describes you?</label><select id="s-role">${[["husband", "Husband"], ["wife", "Wife"], ["single", "Not married"]].map(([k, l]) =>
        `<option value="${k}" ${S.settings.role === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
    </div>
    <div class="sec"><h2>Family</h2><span class="meta">Names stay on this device</span></div>
    <div class="card flat" id="famwrap">${familyEditor(famDraft)}</div>
    <button class="primary block" onclick="saveSettings()">Save</button>
    <div class="sec"><h2>Bible translation</h2></div>
    <div id="trwrap">${translationPicker()}</div>
    <p class="xs muted">${esc(tr().copy)}</p>
    <div class="sec"><h2>Daily rhythm</h2></div>
    <div class="card flat">${timeFields()}
      <button class="block" style="margin-top:6px" onclick="calendarFile()">${icon("clock", 16, 2)} Add reminders to my calendar</button></div>
    <div class="sec"><h2>Account &amp; backup</h2></div>
    <div class="card flat">
      ${Cloud.signedIn ? `<div class="spread"><div><b>${esc(Cloud.email)}</b><div class="xs" id="sync-status">${syncLabel()}</div></div></div>
        <div class="row" style="margin-top:14px"><button style="flex:1" onclick="Cloud.sync()">Sync now</button><button style="flex:1" onclick="signOutNow()">Sign out</button></div>
        <div class="row" style="margin-top:6px;justify-content:space-between"><button class="ghost" onclick="changePasswordSheet()">Change password</button>
          <button class="ghost" style="color:var(--rose)" onclick="deleteAccountSheet()">Delete account</button></div>`
      : `<p class="small text2" style="margin:0 0 12px">Sign in to back up your notes, prayers, and progress, and use them on another device. Free.</p>
        <div class="row"><button class="primary" style="flex:1" onclick="signInSheet(null, 'signup')">Create account</button><button style="flex:1" onclick="signInSheet()">Sign in</button></div>`}
    </div>
    <div class="sec"><h2>Help</h2></div>
    <div class="card flat"><p class="small text2" style="margin:0 0 12px">Questions, ideas, or something not working? We'd love to hear from you.</p>
      <div class="row"><a class="btn" style="flex:1" href="start.html">Getting started</a>
        <a class="btn" style="flex:1" href="mailto:fourthwatchlabs@gmail.com?subject=${encodeURIComponent("Lamp & Light support")}">Contact support</a></div>
      <p class="xs muted" style="margin:10px 0 0">Lamp &amp; Light is made by Fourth Watch Labs · <a href="privacy.html">Privacy Policy</a> · <a href="terms.html">Terms of Use</a></p></div>
    <div class="sec"><h2>Export</h2></div>
    <div class="card flat">
      <p class="small text2" style="margin:0 0 14px">Save a copy of everything as a file, for example to Files or iCloud Drive.</p>
      <div class="row"><button style="flex:1" onclick="exportData()">${icon("download", 16, 2)} Export</button>
        <label class="btn" style="flex:1">Restore<input type="file" accept="application/json" style="display:none" onchange="importData(this.files[0])"></label></div>
    </div>`;
}
function saveSettings() {
  S.settings.name = $("#s-name").value.trim();
  S.settings.role = $("#s-role").value;
  famCommit(); save(); toast("Settings saved"); rerender();
}
function exportData() {
  const blob = new Blob([JSON.stringify(S, null, 2)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = `lamp-and-light-backup-${dkey()}.json`; a.click();
}
function importData(file) {
  if (!file) return;
  file.text().then(t => {
    try { const d = JSON.parse(t); if (!d.notes || !d.prayers) throw 0;
      if (confirm("Replace what's on this phone with this backup?")) { S = Object.assign(defaults(), d); save(); refreshBooks(); toast("Restored"); render(); }
    } catch { alert("That file isn't a Lamp & Light backup."); }
  });
}

// ---------- start ----------
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js");
if (/(^|&)(access_token|error_description)=/.test(location.hash.slice(1))) finishLinkSignIn();
else { render(); if (Cloud.signedIn) Cloud.sync(); }
