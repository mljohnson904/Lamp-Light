// Lamp & Light — personal faith study app. All data is stored on this device.
const KEY = "lamp-light-v1";
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const bookById = Object.fromEntries(BOOKS.map(b => [b.id, b]));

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
  { c: ["#6b5220", "#2e2208"], i: "star" },    // Charlie Kirk's Recommendations
];

function defaults() {
  return {
    settings: { esvKey: "", name: "Michael" },
    family: [
      { id: "wife", label: "My wife" },
      { id: "d15", label: "My daughter (15)" },
      { id: "s14", label: "My son (14)" },
      { id: "d9", label: "My daughter (9)" },
    ],
    books: {}, notes: {}, prayers: [], prayedOn: {}, verseCache: {}
  };
}
let S = load();
function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) return Object.assign(defaults(), d); } catch {}
  return defaults();
}
function save() { localStorage.setItem(KEY, JSON.stringify(S)); }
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
const todayAction = () => FAMILY_ACTIONS[dayIndex() % FAMILY_ACTIONS.length];
const todayFamilyVerse = () => FAMILY_VERSES[dayIndex() % FAMILY_VERSES.length];
const todayMidday = () => MIDDAY_PROMPTS[dayIndex() % MIDDAY_PROMPTS.length];
const youversion = y => `https://www.bible.com/bible/59/${y}.ESV`;
const hasNote = k => { const n = S.notes[k]; return n && (n.stood || n.praying || n.midday); };
function streak() {
  let n = 0; const d = new Date();
  if (!(hasNote(dkey(d)) || S.prayedOn[dkey(d)])) d.setDate(d.getDate() - 1); // today not done yet doesn't break it
  while (hasNote(dkey(d)) || S.prayedOn[dkey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// ---------- ESV text ----------
const esvKey = () => S.settings.esvKey || (typeof DEFAULT_ESV_KEY !== "undefined" ? DEFAULT_ESV_KEY : "");
async function esvText(ref) {
  if (S.verseCache[ref]) return S.verseCache[ref];
  if (!esvKey()) return null;
  const url = "https://api.esv.org/v3/passage/text/?" + new URLSearchParams({
    q: ref, "include-headings": "false", "include-footnotes": "false", "include-verse-numbers": "false",
    "include-short-copyright": "false", "include-passage-references": "false"
  });
  const r = await fetch(url, { headers: { Authorization: "Token " + esvKey() } });
  if (!r.ok) throw new Error("ESV " + r.status);
  const j = await r.json();
  const text = (j.passages || []).join(" ").replace(/\s+/g, " ").trim();
  if (text) { S.verseCache[ref] = text; save(); }
  return text;
}
async function fillVerse(el, ref) {
  if (!el) return;
  try {
    const t = await esvText(ref);
    el.innerHTML = t ? esc(t) : `<span class="muted small">Add an ESV key in Settings to show the verse here.</span>`;
  } catch {
    el.innerHTML = `<span class="muted small">Couldn't load the verse right now. Tap the reference to read it in YouVersion.</span>`;
  }
}

// ---------- routing ----------
const TABS = [["today", "Today", "sun"], ["notes", "Notes", "pen"], ["prayer", "Prayer", "pray"], ["books", "Library", "book"]];
const views = { today, notes, prayer, books, settings, guide };
function go(v) { location.hash = v; }
function render() {
  const [v, arg] = decodeURIComponent(location.hash.slice(1)).split("/");
  const view = views[v] ? v : "today";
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
  const st = SHELF_STYLE[b.shelves.find(i => i !== 8) ?? 8] || SHELF_STYLE[0];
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
  return `<div class="cont" onclick="${typeof GUIDES !== "undefined" && GUIDES[b.id] ? `go('guide/${b.id}')` : `openBook('${b.id}')`}">${coverHTML(b)}<div class="grow">
    <div class="h3 ellipsis" style="font-size:16px">${esc(b.title)}</div><div class="xs muted ellipsis">${esc(b.author)}</div>
    <div class="spread xs" style="margin:10px 0 6px"><span class="text2">${esc(s.progress || "In progress")}</span><span class="muted">${s.pct || 0}%</span></div>
    <div class="bar"><i style="width:${s.pct || 2}%"></i></div>
    <button class="chip gold" style="margin-top:10px;border:0" onclick="event.stopPropagation();bumpBook('${b.id}')">${icon("plus", 12, 2.6)} ${GUIDES[b.id] ? "Chapter read" : s.unit === "pg" ? "Update page" : "Finished a chapter"}</button></div></div>`; };
function bumpBook(id) {
  if (GUIDES[id]) { const rec = guideState(id), next = GUIDES[id].ch.findIndex((_, i) => !rec.chapters[i]?.done);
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
  const reading = BOOKS.filter(b => S.books[b.id]?.status === "reading");
  const matched = v.books.map(id => bookById[id]).filter(Boolean);
  const open = S.prayers.filter(p => !p.answered).length;
  const answered = S.prayers.filter(p => p.answered).length;
  const prayed = S.prayedOn[k];
  const finished = BOOKS.filter(b => S.books[b.id]?.status === "done").length;
  const fv = todayFamilyVerse();

  el.innerHTML = `
    <div class="eyebrow">${nice(k)}</div>
    <h1 class="title">${greet}, ${esc(S.settings.name)}</h1>
    <p class="subtitle">"Your word is a lamp to my feet and a light to my path." <span class="muted">Psalm 119:105</span></p>

    <div class="card hero">
      <div class="qmark">“</div>
      <div class="spread"><span class="eyebrow">Verse of the day</span><span class="chip gold">${esc(v.theme)}</span></div>
      <div class="scripture" id="vtext"><span class="muted small">Loading…</span></div>
      <div class="refrow"><span class="ref">${esc(v.ref)} · ESV</span>
        <a class="chip" href="${youversion(v.y)}" target="_blank" rel="noopener">YouVersion ${icon("arrow", 13, 2)}</a></div>
    </div>

    <div class="stats">
      <div class="stat"><b>${streak()}</b><span>day streak</span></div>
      <div class="stat"><b>${answered}</b><span>prayers answered</span></div>
      <div class="stat"><b>${finished}</b><span>books finished</span></div>
    </div>

    <div class="sec"><h2>Read alongside</h2><span class="meta">${esc(v.theme)}</span></div>
    <div class="shelf-row">${matched.map(bookTile).join("")}</div>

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
      <div class="spread"><span class="eyebrow">Midday</span><span class="xs muted">10:20 – 11:51</span></div>
      <div class="h3" style="margin:4px 0 4px">Planning-period pause</div>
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

    <div class="sec"><h2>Husband &amp; father</h2><span class="meta">Today</span></div>
    <div class="card">
      <div class="scripture sm" id="fvtext"><span class="muted small">Loading…</span></div>
      <a class="ref" href="${youversion(fv.y)}" target="_blank" rel="noopener">${esc(fv.ref)} · ESV</a>
      <hr>
      <div class="eyebrow" style="margin-bottom:6px">Today's action</div>
      <p style="margin:0 0 14px;font-size:16.5px">${esc(todayAction())}</p>
      <div class="check" onclick="toggleFamily()"><span class="box ${n.family ? "on" : ""}">${icon("check", 16, 3)}</span>
        <span class="${n.family ? "text2" : ""}">${n.family ? "Done. Well done, Dad." : "Mark as done"}</span></div>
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
    <div class="card flat list">${S.family.map((f, i) => {
      const c = S.prayers.filter(p => p.who === f.id && !p.answered).length;
      return `<div class="li" style="cursor:pointer" onclick="addPrayer('${f.id}')">
        <div class="avatar" style="background:${AV[i % 4]}">${esc(initials(f.label) || "♥")}</div>
        <div class="grow"><div style="font-weight:600">${esc(f.label)}</div><div class="xs muted">${c ? c + " open request" + (c > 1 ? "s" : "") : "Pray for " + ({ wife: "her", s14: "him" }[f.id] || (/son/i.test(f.label) ? "him" : "her")) + " by name today"}</div></div>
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
  if (arg !== undefined && arg !== "") return shelfPage(+arg, el);
  const done = BOOKS.filter(b => st(b.id) === "done").length, reading = BOOKS.filter(b => st(b.id) === "reading");
  el.innerHTML = `
    <div class="eyebrow">${BOOKS.length} books · ${SHELVES.length} shelves</div><h1 class="title">Library</h1>
    <p class="subtitle">Pastor Martin Sedra's recommendations and Charlie Kirk's reading list.</p>
    <div class="card ringwrap">${ring(done / BOOKS.length * 100, 96, "finished")}
      <div class="grow"><div class="h3">${done} of ${BOOKS.length} read</div>
        <div class="small muted" style="margin:2px 0 12px">${reading.length} in progress · ${BOOKS.length - done - reading.length} to go</div>
        <div class="row">${reading.length ? `<span class="chip gold">${icon("book", 13, 2)} ${reading.length} reading</span>` : `<span class="chip">Tap a book to start</span>`}</div></div></div>
    <div class="search">${icon("search", 18, 2)}<input id="bq" placeholder="Search titles or authors" value="${esc(bookQuery)}" autocomplete="off"></div>
    <div class="seg">${[["all", "All"], ["reading", "Reading"], ["want", "To read"], ["done", "Finished"]].map(([k, l]) =>
      `<button class="${bookFilter === k ? "on" : ""}" onclick="bookFilter='${k}';rerender()">${l}</button>`).join("")}</div>
    <div id="shelves"></div>`;
  const draw = () => {
    const q = bookQuery.toLowerCase().trim();
    const out = $("#shelves");
    if (q || bookFilter !== "all") {
      const list = BOOKS.filter(b => (bookFilter === "all" || st(b.id) === bookFilter) && (!q || (b.title + " " + b.author).toLowerCase().includes(q)));
      out.innerHTML = list.length ? `<div class="sec"><h2>${q ? "Results" : { reading: "Reading", want: "To read", done: "Finished" }[bookFilter]}</h2><span class="meta">${list.length}</span></div>
        <div class="grid">${list.map(bookTile).join("")}</div>`
        : `<div class="card flat empty" style="margin-top:18px">${icon("search", 30, 1.5)}No books match.</div>`;
      return;
    }
    out.innerHTML = (reading.length ? `<div class="sec"><h2>Continue reading</h2><span class="meta">${reading.length}</span></div>
        <div class="shelf-row">${reading.map(contCard).join("")}</div>` : "") +
      SHELVES.map((name, i) => {
        const list = BOOKS.filter(b => b.shelves.includes(i));
        const d = list.filter(b => st(b.id) === "done").length;
        const ss = SHELF_STYLE[i];
        return `<div class="sec"><h2 style="display:flex;align-items:center;gap:8px"><span style="color:var(--gold)">${icon(ss.i, 18, 2)}</span>${esc(name)}</h2>
          <a class="meta" href="#books/${i}">${d}/${list.length} · See all</a></div>
          <div class="shelf-row">${list.map(bookTile).join("")}</div>`;
      }).join("");
  };
  draw();
  $("#bq").addEventListener("input", e => { bookQuery = e.target.value; draw(); });
}
function shelfPage(i, el) {
  const list = BOOKS.filter(b => b.shelves.includes(i)), d = list.filter(b => st(b.id) === "done").length;
  el.innerHTML = `<button class="ghost" onclick="go('books')">${icon("back", 18, 2.2)} Library</button>
    <div class="eyebrow" style="margin-top:6px">Shelf</div><h1 class="title">${esc(SHELVES[i])}</h1>
    <p class="subtitle">${d} of ${list.length} finished</p>
    <div class="grid">${list.map(bookTile).join("")}</div>`;
}
function openBook(id) {
  const b = bookById[id], s = S.books[id] || { status: "want", progress: "", pct: 0, note: "" };
  const verses = VERSES.filter(v => v.books.includes(id));
  const el = document.createElement("div"); el.className = "sheet";
  el.onclick = e => { if (e.target === el) el.remove(); };
  el.innerHTML = `<div>
    <div class="grabber"></div>
    ${GUIDES[id] ? `<button class="primary block" style="margin-bottom:16px" onclick="go('guide/${id}')">${icon("book", 18, 2)} Open chapter guide · ${GUIDES[id].ch.length} chapters</button>` : ""}
    <div style="display:flex;gap:18px;align-items:flex-end;margin-bottom:18px">${coverHTML(b, "lg")}
      <div class="grow"><div class="eyebrow" style="font-size:10px">${b.shelves.map(i => esc(SHELVES[i])).join(" · ")}</div>
        <div class="title" style="font-size:24px;margin:6px 0 4px">${esc(b.title)}</div>
        <div class="text2 small">${esc(b.author)}</div></div></div>
    ${STUDY[id] ? `<div class="card flat" style="margin-bottom:16px">
      <div class="eyebrow" style="margin-bottom:6px">Summary</div>
      <p style="margin:0;font:400 16.5px/1.6 var(--serif);color:#efe9dc">${esc(STUDY[id].s)}</p>
      ${STUDY[id].g ? `<p class="xs muted" style="margin:8px 0 0">General overview. Confirm details as you read.</p>` : ""}
    </div>` : ""}
    <div class="seg">${[["want", "To read"], ["reading", "Reading"], ["done", "Finished"]].map(([k, l]) =>
      `<button class="${s.status === k ? "on" : ""}" data-s="${k}">${l}</button>`).join("")}</div>
    ${GUIDES[id] ? `<div class="card flat" style="margin-top:16px;padding:14px">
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
    <div class="row" style="margin-top:16px"><button style="flex:1" onclick="this.closest('.sheet').remove()">Close</button>
      <button class="primary" style="flex:2" id="b-save">Save</button></div></div>`;
  document.body.appendChild(el);
  let status = s.status, unit = s.unit || "ch", pct = s.pct || 0;
  const q = sel => el.querySelector(sel), num = sel => Math.max(0, parseInt(q(sel)?.value, 10) || 0);
  const calc = () => {
    if (GUIDES[id]) return;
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
    if (status === "done" && !GUIDES[id] && num("#b-total")) q("#b-cur").value = num("#b-total");
    calc();
  });
  if (!GUIDES[id]) {
    el.querySelectorAll("[data-u]").forEach(btn => btn.onclick = () => {
      unit = btn.dataset.u; el.querySelectorAll("[data-u]").forEach(x => x.classList.toggle("on", x === btn)); calc(); });
    q("#b-plus").onclick = () => { q("#b-cur").value = num("#b-cur") + 1; calc(); };
    q("#b-minus").onclick = () => { q("#b-cur").value = Math.max(0, num("#b-cur") - 1); if (status === "done") setStatus("reading"); calc(); };
    q("#b-cur").oninput = calc; q("#b-total").oninput = calc;
    calc();
  }
  q("#b-save").onclick = () => {
    if (pct > 0 && status === "want") status = "reading";
    const extra = GUIDES[id] ? {} : (() => { const cur = num("#b-cur"), total = num("#b-total");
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
  const g = GUIDES[id], b = bookById[id];
  if (!g || !b) return go("books");
  const rec = guideState(id), n = g.ch.length;
  const done = g.ch.filter((_, i) => rec.chapters[i]?.done).length;
  const next = g.ch.findIndex((_, i) => !rec.chapters[i]?.done);
  el.innerHTML = `
    <button class="ghost" onclick="go('books')">${icon("back", 18, 2.2)} Library</button>
    <div class="eyebrow" style="margin-top:6px">Chapter guide</div><h1 class="title">${esc(b.title)}</h1>
    <p class="subtitle">${esc(b.author)}</p>
    ${g.note ? `<p class="xs muted" style="margin:-12px 0 16px">${esc(g.note)}</p>` : ""}
    <div class="card ringwrap">${ring(done / n * 100, 96, "complete")}
      <div class="grow"><div class="h3">${done} of ${n} chapters</div>
        <div class="small muted" style="margin:4px 0 0">${next < 0 ? "Finished. Well done!" : `Next: <span class="text2">${esc(g.ch[next].t)}</span>`}</div>
        ${next >= 0 ? `<button class="primary" style="margin-top:12px" onclick="openChapter(${next})">${done ? "Continue" : "Start"} reading</button>` : ""}</div></div>
    ${g.parts.map((part, pi) => {
      const list = g.ch.map((c, i) => [c, i]).filter(([c]) => c.p === pi);
      return `<div class="sec"><h2 style="font-size:18px">${esc(part)}</h2></div>` + list.map(([c, i]) => {
        const cs = rec.chapters[i] || {};
        return `<details class="card flat chap" id="ch${i}" style="padding:0" ${i === next && done ? "" : ""}>
          <summary style="list-style:none;cursor:pointer;padding:16px;display:flex;gap:14px;align-items:center">
            <span class="avatar" style="width:38px;height:38px;font-size:14px;${cs.done ? "background:var(--green)" : "background:var(--surface3);color:var(--gold2);box-shadow:inset 0 0 0 1px var(--hair2)"}">${cs.done ? icon("check", 16, 3) : (g.parts[pi] === "Introduction" || g.parts[pi] === "Conclusion" ? "•" : g.ch.slice(0, i).filter(x => !["Introduction", "Conclusion"].includes(g.parts[x.p])).length + 1)}</span>
            <div class="grow"><div style="font-weight:650">${esc(c.t)}</div><div class="xs muted">${esc(c.who)}</div></div>
            <span class="muted" style="transform:rotate(180deg)">${icon("back", 16, 2)}</span></summary>
          <div style="padding:0 16px 16px">
            <div class="eyebrow" style="font-size:10px">The question</div>
            <p style="margin:4px 0 14px;font:italic 400 18px/1.5 var(--serif);color:#f4efe4">${esc(c.q)}</p>
            <div class="eyebrow" style="font-size:10px">${id === "tactics" ? "Key idea" : "Key evidence"}</div>
            <p class="text2" style="margin:4px 0 14px">${esc(c.k)}</p>
            <div class="eyebrow" style="font-size:10px;margin-bottom:8px">Scripture</div>
            <div class="row" style="margin-bottom:16px">${c.v.map(([r, y]) => `<a class="chip gold" href="${youversion(y)}" target="_blank" rel="noopener">${esc(r)} ${icon("arrow", 12, 2)}</a>`).join("")}</div>
            ${c.x ? `<div style="margin:0 0 16px;padding:12px 14px;border-radius:14px;background:var(--gold-glow);box-shadow:inset 0 0 0 1px rgba(224,184,98,.25)">
              <div class="eyebrow" style="font-size:10px">Practice</div><p style="margin:4px 0 0">${esc(c.x)}</p></div>` : ""}
            <div class="eyebrow" style="font-size:10px">Reflect</div>
            <p style="margin:4px 0 8px;font-weight:600">${esc(c.r)}</p>
            <textarea placeholder="My answer…" oninput="chapterAnswer('${id}',${i},this.value)">${esc(cs.a)}</textarea>
            <div class="check" style="margin-top:14px" onclick="toggleChapter('${id}',${i})">
              <span class="box ${cs.done ? "on" : ""}">${icon("check", 16, 3)}</span><span>${cs.done ? "Read" : "Mark chapter as read"}</span></div>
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
  const g = GUIDES[id], rec = guideState(id);
  const c = rec.chapters[i] = rec.chapters[i] || {};
  c.done = !c.done;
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
function settings(_, el) {
  el.innerHTML = `
    <div class="eyebrow">Preferences</div><h1 class="title">Settings</h1><div style="height:14px"></div>
    <div class="sec" style="margin-top:0"><h2>You &amp; your family</h2></div>
    <div class="card flat">
      <div class="field" style="margin-top:0"><label>Your name</label><input id="s-name" value="${esc(S.settings.name)}"></div>
      ${S.family.map(f => `<div class="field"><label>${({ wife: "Wife", d15: "Daughter (15)", s14: "Son (14)", d9: "Daughter (9)" })[f.id] || "Family"}</label><input data-f="${f.id}" value="${esc(f.label)}"></div>`).join("")}
      <p class="xs muted" style="margin:0">Type their first names. Names stay on this phone only.</p>
    </div>
    <div class="sec"><h2>Scripture</h2></div>
    <div class="card flat">
      <div class="field" style="margin-top:0"><label>ESV API key</label>
        <input id="s-key" value="${esc(S.settings.esvKey)}" placeholder="Built-in key in use" autocomplete="off" autocapitalize="off"></div>
      <p class="xs muted" style="margin:0">A key is built in. Paste a new one from api.esv.org only to replace it.<br>Scripture quotations are from the ESV® Bible, © 2001 by Crossway. Used by permission. All rights reserved.</p>
    </div>
    <button class="primary block" onclick="saveSettings()">Save settings</button>
    <div class="sec"><h2>Backup</h2></div>
    <div class="card flat">
      <p class="small text2" style="margin:0 0 14px">Your notes, prayers, and progress live only on this phone. Export a backup now and then and save it to Files or iCloud Drive.</p>
      <div class="row"><button style="flex:1" onclick="exportData()">${icon("download", 16, 2)} Export</button>
        <label class="btn" style="flex:1">Restore<input type="file" accept="application/json" style="display:none" onchange="importData(this.files[0])"></label></div>
    </div>`;
}
function saveSettings() {
  S.settings.esvKey = $("#s-key").value.trim();
  S.settings.name = $("#s-name").value.trim() || "Michael";
  document.querySelectorAll("[data-f]").forEach(i => { const f = S.family.find(x => x.id === i.dataset.f); if (f && i.value.trim()) f.label = i.value.trim(); });
  S.verseCache = {}; save(); toast("Settings saved");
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
      if (confirm("Replace what's on this phone with this backup?")) { S = Object.assign(defaults(), d); save(); toast("Restored"); render(); }
    } catch { alert("That file isn't a Lamp & Light backup."); }
  });
}

// ---------- start ----------
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js");
render();
