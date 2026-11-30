// Lamp & Light — personal faith study app. All data is stored on this device.
const KEY = "lamp-light-v1";
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const bookById = Object.fromEntries(BOOKS.map(b => [b.id, b]));

function defaults() {
  return {
    settings: { esvKey: "", name: "Michael" },
    family: [
      { id: "wife", label: "My wife" },
      { id: "d15", label: "My daughter (15)" },
      { id: "s14", label: "My son (14)" },
      { id: "d9", label: "My daughter (9)" },
    ],
    books: {},     // id -> {status:'want'|'reading'|'done', progress:'', pct:0, note:'', started, finished}
    notes: {},     // 'YYYY-MM-DD' -> {stood:'', praying:'', midday:'', family:''}
    prayers: [],   // {id, text, who, created, answered, answeredOn, answer}
    prayedOn: {},  // 'YYYY-MM-DD' -> true (prayed through the list)
    verseCache: {} // ref -> text
  };
}
let S = load();
function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) return Object.assign(defaults(), d); } catch {}
  return defaults();
}
function save() { localStorage.setItem(KEY, JSON.stringify(S)); }
function toast(msg) {
  const t = document.createElement("div"); t.className = "toast"; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 1600);
}

// ---------- dates ----------
const pad = n => String(n).padStart(2, "0");
const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayIndex = (d = new Date()) => Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const nice = k => new Date(k + "T12:00").toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
const todayVerse = () => VERSES[dayIndex() % VERSES.length];
const todayAction = () => FAMILY_ACTIONS[dayIndex() % FAMILY_ACTIONS.length];
const todayFamilyVerse = () => FAMILY_VERSES[dayIndex() % FAMILY_VERSES.length];
const todayMidday = () => MIDDAY_PROMPTS[dayIndex() % MIDDAY_PROMPTS.length];
const youversion = y => `https://www.bible.com/bible/59/${y}.ESV`;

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
  try {
    const t = await esvText(ref);
    el.innerHTML = t ? esc(t)
      : `<span class="muted small">Add your free ESV key in Settings (⚙︎) to show the verse text here.</span>`;
  } catch {
    el.innerHTML = `<span class="muted small">Couldn't load the verse right now. Tap "Open in YouVersion."</span>`;
  }
}

// ---------- routing ----------
const views = { today, notes, prayer, books, settings };
function go(v) { location.hash = v; }
function render() {
  const [v, arg] = location.hash.slice(1).split("/");
  const view = views[v] ? v : "today";
  document.querySelectorAll("nav a").forEach(a => a.classList.toggle("on", a.dataset.v === view));
  $("#app").innerHTML = "";
  views[view](arg);
  window.scrollTo(0, 0);
}
addEventListener("hashchange", render);

// ---------- TODAY ----------
function today() {
  const v = todayVerse(), k = dkey(), n = S.notes[k] || {};
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const reading = BOOKS.filter(b => S.books[b.id]?.status === "reading");
  const matched = v.books.map(id => bookById[id]).filter(Boolean);
  const open = S.prayers.filter(p => !p.answered);
  const prayed = S.prayedOn[k];

  $("#app").innerHTML = `
    <p class="muted" style="margin:0 0 12px">${greet}, ${esc(S.settings.name)} · ${nice(k)}</p>

    <div class="card">
      <div class="label">Verse of the day · ${esc(v.theme)}</div>
      <div class="verse" id="vtext"><span class="muted small">Loading…</span></div>
      <div class="spread"><span class="ref">${esc(v.ref)} (ESV)</span>
        <a class="small" href="${youversion(v.y)}" target="_blank" rel="noopener">Open in YouVersion ↗</a></div>
    </div>

    <div class="card">
      <div class="label">Matching reading</div>
      <p class="small muted" style="margin:0 0 6px">Books on your shelf about ${esc(v.theme.toLowerCase())}:</p>
      ${matched.map(b => bookRow(b)).join("")}
    </div>

    ${reading.length ? `<div class="card"><div class="label">Currently reading</div>
      ${reading.map(b => bookRow(b)).join("")}</div>` : ""}

    <div class="card">
      <div class="label">Today's note</div>
      <div class="field"><label>What stood out to me?</label>
        <textarea id="n-stood" placeholder="From your Gospel reading or a book…">${esc(n.stood)}</textarea></div>
      <div class="field"><label>What am I praying about?</label>
        <textarea id="n-praying">${esc(n.praying)}</textarea></div>
      <div class="row"><button class="gold" onclick="saveToday()">Save note</button>
        <span class="small muted" id="n-saved">${n.stood || n.praying ? "Saved ✓" : ""}</span></div>
    </div>

    <div class="card">
      <div class="label">Planning-period pause</div>
      <p style="margin:0 0 8px">${esc(todayMidday())}</p>
      <textarea id="n-midday" placeholder="Optional: a line about it" style="min-height:56px">${esc(n.midday)}</textarea>
      <button class="link" onclick="saveToday()">Save</button>
    </div>

    <div class="card">
      <div class="spread"><div class="label" style="margin:0">Pray through your list</div>
        ${prayed ? `<span class="pill done">Prayed today ✓</span>` : ""}</div>
      <p class="small muted" style="margin:6px 0 10px">${open.length} open request${open.length === 1 ? "" : "s"}, plus your family by name.</p>
      <div class="row"><a class="btn" href="#prayer">Open prayer list</a>
        ${prayed ? "" : `<button onclick="markPrayed()">I prayed today</button>`}</div>
    </div>

    <div class="card">
      <div class="label">Husband & dad · today</div>
      <blockquote style="margin:0 0 12px;padding-left:12px;border-left:3px solid var(--gold-dim)">
        <div class="verse" id="fvtext" style="font-size:17px;margin:0 0 4px"><span class="muted small">Loading…</span></div>
        <div class="small muted">— <a href="${youversion(todayFamilyVerse().y)}" target="_blank" rel="noopener">${esc(todayFamilyVerse().ref)} (ESV)</a></div></blockquote>
      <p style="margin:0 0 8px"><b>Today's action:</b> ${esc(todayAction())}</p>
      <label class="check small"><input type="checkbox" id="n-family" ${n.family ? "checked" : ""} onchange="saveToday()"> Did it</label>
    </div>`;
  fillVerse($("#vtext"), v.ref);
  fillVerse($("#fvtext"), todayFamilyVerse().ref);
}
function saveToday() {
  const k = dkey();
  S.notes[k] = Object.assign(S.notes[k] || {}, {
    stood: $("#n-stood").value.trim(), praying: $("#n-praying").value.trim(),
    midday: $("#n-midday").value.trim(), family: $("#n-family").checked,
    verse: todayVerse().ref
  });
  save(); $("#n-saved").textContent = "Saved ✓"; toast("Saved");
}
function markPrayed() { S.prayedOn[dkey()] = true; save(); toast("Praise God"); render(); }

// ---------- NOTES ----------
function notes(arg) {
  if (arg) return noteEditor(arg);
  const keys = Object.keys(S.notes).filter(k => { const n = S.notes[k]; return n.stood || n.praying || n.midday; })
    .sort().reverse();
  $("#app").innerHTML = `
    <h2>Daily notes</h2>
    <div class="row" style="margin-bottom:14px"><a class="btn gold" href="#notes/${dkey()}">Write today's note</a></div>
    ${keys.length ? `<div class="card list">${keys.map(k => {
      const n = S.notes[k];
      return `<div class="item" onclick="go('notes/${k}')" style="cursor:pointer">
        <div class="spread"><b>${nice(k)}</b>${n.verse ? `<span class="small muted">${esc(n.verse)}</span>` : ""}</div>
        ${n.stood ? `<div class="small"><span class="muted">Stood out:</span> ${esc(n.stood)}</div>` : ""}
        ${n.praying ? `<div class="small"><span class="muted">Praying:</span> ${esc(n.praying)}</div>` : ""}
        ${n.midday ? `<div class="small"><span class="muted">Midday:</span> ${esc(n.midday)}</div>` : ""}
      </div>`;}).join("")}</div>`
    : `<div class="card muted">No notes yet. Two lines after your morning reading is all it takes.</div>`}`;
}
function noteEditor(k) {
  const n = S.notes[k] || {};
  $("#app").innerHTML = `
    <button class="link" onclick="go('notes')">‹ All notes</button>
    <h2>${nice(k)}</h2>
    <div class="card">
      <div class="field"><label>What stood out to me?</label><textarea id="e-stood">${esc(n.stood)}</textarea></div>
      <div class="field"><label>What am I praying about?</label><textarea id="e-praying">${esc(n.praying)}</textarea></div>
      <div class="field"><label>Midday reflection</label><textarea id="e-midday" style="min-height:56px">${esc(n.midday)}</textarea></div>
      <div class="row"><button class="gold" onclick="saveNote('${k}')">Save</button>
        <button onclick="if(confirm('Delete this note?')){delete S.notes['${k}'];save();go('notes')}">Delete</button></div>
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
function prayer() {
  const who = id => S.family.find(f => f.id === id)?.label || "";
  const list = S.prayers.filter(p => prayerTab === "open" ? !p.answered : p.answered)
    .sort((a, b) => (b.answeredOn || b.created).localeCompare(a.answeredOn || a.created));
  $("#app").innerHTML = `
    <h2>Prayer</h2>
    <div class="card">
      <div class="label">My family</div>
      <p class="small muted" style="margin:0 0 6px">Pray for each by name. Tap a name to add a specific request.</p>
      ${S.family.map(f => `<div class="book" onclick="addPrayer('${f.id}')"><span>${esc(f.label)}</span><span class="muted">＋</span></div>`).join("")}
    </div>
    <div class="card">
      <div class="field" style="margin-top:0"><label>New request</label>
        <textarea id="p-text" style="min-height:56px" placeholder="Who or what are you praying for?"></textarea></div>
      <div class="row"><select id="p-who" style="width:auto;flex:1">
          <option value="">Not family-specific</option>
          ${S.family.map(f => `<option value="${f.id}">${esc(f.label)}</option>`).join("")}
        </select><button class="gold" onclick="savePrayer()">Add</button></div>
    </div>
    <div class="tabs">
      <button class="${prayerTab === "open" ? "on" : ""}" onclick="prayerTab='open';render()">Praying (${S.prayers.filter(p => !p.answered).length})</button>
      <button class="${prayerTab === "answered" ? "on" : ""}" onclick="prayerTab='answered';render()">Answered (${S.prayers.filter(p => p.answered).length})</button>
    </div>
    <div class="card list">${list.length ? list.map(p => `
      <div class="item ${p.answered ? "answered" : ""}">
        <div class="check"><input type="checkbox" ${p.answered ? "checked" : ""} onchange="toggleAnswered('${p.id}')">
          <div style="flex:1"><div class="txt">${esc(p.text)}</div>
            <div class="small muted">${who(p.who) ? esc(who(p.who)) + " · " : ""}since ${nice(p.created.slice(0, 10))}
              ${p.answered ? `<br><span style="color:var(--green)">Answered ${nice(p.answeredOn.slice(0, 10))}</span>${p.answer ? ": " + esc(p.answer) : ""}` : ""}</div>
          </div>
          <button class="link small" onclick="delPrayer('${p.id}')" aria-label="Delete">✕</button></div>
      </div>`).join("") : `<div class="muted">${prayerTab === "open" ? "Nothing here yet. Add your first request above." : "Answered prayers will show up here."}</div>`}
    </div>
    ${prayerTab === "open" && !S.prayedOn[dkey()] ? `<button class="gold" style="width:100%" onclick="markPrayed()">I prayed through my list today</button>` : ""}`;
}
function addPrayer(fid) { $("#p-who").value = fid; $("#p-text").focus(); }
function savePrayer() {
  const text = $("#p-text").value.trim(); if (!text) return;
  S.prayers.push({ id: Date.now().toString(36), text, who: $("#p-who").value, created: new Date().toISOString(), answered: false });
  save(); toast("Added"); render();
}
function toggleAnswered(id) {
  const p = S.prayers.find(x => x.id === id);
  if (!p.answered) {
    const how = prompt("Praise God! How was it answered? (optional)");
    if (how === null) return render();
    Object.assign(p, { answered: true, answeredOn: new Date().toISOString(), answer: how.trim() });
  } else Object.assign(p, { answered: false, answeredOn: null, answer: "" });
  save(); render();
}
function delPrayer(id) { if (confirm("Delete this request?")) { S.prayers = S.prayers.filter(p => p.id !== id); save(); render(); } }

// ---------- BOOKS ----------
let bookFilter = "all", bookQuery = "";
function statusPill(b) {
  const s = S.books[b.id];
  if (s?.status === "reading") return `<span class="pill reading">${s.pct ? s.pct + "%" : "Reading"}</span>`;
  if (s?.status === "done") return `<span class="pill done">Finished</span>`;
  return "";
}
function bookRow(b) {
  return `<div class="book" onclick="openBook('${b.id}')"><div><div class="t">${esc(b.title)}</div>
    <div class="a">${esc(b.author)}${b.kirkTopic ? " · " + esc(b.kirkTopic) : ""}</div></div>${statusPill(b)}</div>`;
}
function books() {
  const st = id => S.books[id]?.status || "want";
  const counts = { reading: BOOKS.filter(b => st(b.id) === "reading").length, done: BOOKS.filter(b => st(b.id) === "done").length };
  const q = bookQuery.toLowerCase();
  const match = b => (bookFilter === "all" || st(b.id) === bookFilter) &&
    (!q || (b.title + " " + b.author).toLowerCase().includes(q));
  $("#app").innerHTML = `
    <h2>Bookshelf</h2>
    <div class="card"><div class="spread"><span>${counts.done} of ${BOOKS.length} finished</span>
      <span class="muted small">${counts.reading} in progress</span></div>
      <div class="bar"><div style="width:${(counts.done / BOOKS.length * 100).toFixed(1)}%"></div></div></div>
    <input id="bq" placeholder="Search title or author" value="${esc(bookQuery)}" style="margin-bottom:10px">
    <div class="tabs">${[["all", "All"], ["reading", "Reading"], ["want", "Not started"], ["done", "Finished"]].map(([k, l]) =>
      `<button class="${bookFilter === k ? "on" : ""}" onclick="bookFilter='${k}';render()">${l}</button>`).join("")}</div>
    <div id="shelves"></div>`;
  const draw = () => {
    $("#shelves").innerHTML = SHELVES.map((name, i) => {
      const list = BOOKS.filter(b => b.shelves.includes(i) && match(b));
      if (!list.length) return "";
      const done = BOOKS.filter(b => b.shelves.includes(i) && st(b.id) === "done").length;
      const total = BOOKS.filter(b => b.shelves.includes(i)).length;
      return `<details class="shelf" ${q || bookFilter !== "all" ? "open" : ""}><summary><span>${esc(name)}</span>
        <span class="muted small">${done}/${total}</span></summary>${list.map(bookRow).join("")}</details>`;
    }).join("") || `<div class="card muted">No books match.</div>`;
  };
  draw();
  $("#bq").addEventListener("input", e => { bookQuery = e.target.value; const was = bookFilter; draw(); });
}
function openBook(id) {
  const b = bookById[id], s = S.books[id] || { status: "want", progress: "", pct: 0, note: "" };
  const verses = VERSES.filter(v => v.books.includes(id));
  const el = document.createElement("div"); el.className = "sheet";
  el.onclick = e => { if (e.target === el) el.remove(); };
  el.innerHTML = `<div>
    <div class="spread"><div class="label" style="margin:0">${b.shelves.map(i => esc(SHELVES[i])).join(" · ")}</div>
      <button class="link" onclick="this.closest('.sheet').remove()">Done</button></div>
    <h2 style="margin:8px 0 2px">${esc(b.title)}</h2><p class="muted" style="margin:0 0 12px">${esc(b.author)}</p>
    <div class="tabs">${[["want", "Not started"], ["reading", "Reading"], ["done", "Finished"]].map(([k, l]) =>
      `<button class="${s.status === k ? "on" : ""}" data-s="${k}">${l}</button>`).join("")}</div>
    <div class="field"><label>Where I am (chapter or page)</label><input id="b-prog" value="${esc(s.progress)}" placeholder="e.g. Ch. 4 or p. 112"></div>
    <div class="field"><label>Percent done: <span id="b-pctv">${s.pct || 0}</span>%</label>
      <input id="b-pct" type="range" min="0" max="100" step="5" value="${s.pct || 0}" style="padding:0"></div>
    <div class="field"><label>My notes on this book</label><textarea id="b-note">${esc(s.note)}</textarea></div>
    ${verses.length ? `<hr><div class="label">Related Scripture</div>${verses.map(v =>
      `<div class="small" style="margin:4px 0"><a href="${youversion(v.y)}" target="_blank" rel="noopener">${esc(v.ref)}</a> <span class="muted">· ${esc(v.theme)}</span></div>`).join("")}` : ""}
    ${s.started ? `<p class="small muted">Started ${nice(s.started)}${s.finished ? " · Finished " + nice(s.finished) : ""}</p>` : ""}
    <button class="gold" style="width:100%;margin-top:12px" id="b-save">Save</button></div>`;
  document.body.appendChild(el);
  let status = s.status;
  el.querySelectorAll("[data-s]").forEach(btn => btn.onclick = () => {
    status = btn.dataset.s; el.querySelectorAll("[data-s]").forEach(x => x.classList.toggle("on", x === btn));
    if (status === "done") { el.querySelector("#b-pct").value = 100; el.querySelector("#b-pctv").textContent = 100; }
  });
  el.querySelector("#b-pct").oninput = e => el.querySelector("#b-pctv").textContent = e.target.value;
  el.querySelector("#b-save").onclick = () => {
    const pct = +el.querySelector("#b-pct").value;
    if (pct > 0 && status === "want") status = "reading";
    const rec = Object.assign({}, s, { status, pct, progress: el.querySelector("#b-prog").value.trim(), note: el.querySelector("#b-note").value.trim() });
    if (status !== "want" && !rec.started) rec.started = dkey();
    rec.finished = status === "done" ? (rec.finished || dkey()) : null;
    S.books[id] = rec; save(); el.remove(); toast("Saved"); render();
  };
}

// ---------- SETTINGS ----------
function settings() {
  $("#app").innerHTML = `
    <h2>Settings</h2>
    <div class="card">
      <div class="label">ESV verse text</div>
      <p class="small muted" style="margin:0 0 8px">Get a free personal key at <a href="https://api.esv.org" target="_blank" rel="noopener">api.esv.org</a> (create an account, then "Create an API key"). A key is already built in. Only paste one here if you replace it.</p>
      <input id="s-key" value="${esc(S.settings.esvKey)}" placeholder="Built-in key in use. Paste a new one only to replace it." autocomplete="off" autocapitalize="off">
      <p class="small muted">Scripture quotations are from the ESV® Bible, © 2001 by Crossway. Used by permission. All rights reserved.</p>
    </div>
    <div class="card">
      <div class="label">You and your family</div>
      <div class="field"><label>Your name</label><input id="s-name" value="${esc(S.settings.name)}"></div>
      ${S.family.map(f => `<div class="field"><label>${f.id === "wife" ? "Wife" : "Child"}</label><input data-f="${f.id}" value="${esc(f.label)}"></div>`).join("")}
      <p class="small muted">Tip: replace these with their names, like "Sarah (wife)."</p>
    </div>
    <button class="gold" style="width:100%;margin-bottom:14px" onclick="saveSettings()">Save settings</button>
    <div class="card">
      <div class="label">Back up your data</div>
      <p class="small muted" style="margin:0 0 8px">Your notes and prayers live only on this phone. Export a backup now and then and save it to Files or iCloud Drive.</p>
      <div class="row"><button onclick="exportData()">Export backup</button>
        <label class="btn">Restore backup<input type="file" accept="application/json" style="display:none" onchange="importData(this.files[0])"></label></div>
    </div>
    <div class="card">
      <div class="label">Reminder links</div>
      <p class="small muted" style="margin:0">Reminders open these pages: <br>5:00am → Today · 10:20am → Today (planning pause) · 8:30pm → Notes</p>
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
