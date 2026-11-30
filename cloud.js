// Accounts and cloud backup through Supabase (email code sign-in + one private data row per person).
// The URL and publishable key are public by design; Row Level Security keeps each person's data private.
const CLOUD = {
  url: "https://npyvsnibwgnpudegehnc.supabase.co",
  key: "sb_publishable_jZRlClDVNvr76d7X0limNw_odBnQ4hg",
};
const AUTH_KEY = "lamp-light-auth";
const Cloud = {
  session: null, status: "idle", lastSync: null, timer: null, dirty: false,

  load() {
    try { this.session = JSON.parse(localStorage.getItem(AUTH_KEY)); } catch { this.session = null; }
    this.lastSync = localStorage.getItem(AUTH_KEY + "-synced");
  },
  saveSession(s) { this.session = s; s ? localStorage.setItem(AUTH_KEY, JSON.stringify(s)) : localStorage.removeItem(AUTH_KEY); },
  get signedIn() { return !!this.session?.refresh_token; },
  get email() { return this.session?.user?.email || ""; },

  async api(path, opts = {}, auth = true) {
    const headers = Object.assign({ apikey: CLOUD.key, "Content-Type": "application/json" }, opts.headers || {});
    if (auth) { await this.fresh(); headers.Authorization = "Bearer " + this.session.access_token; }
    const r = await fetch(CLOUD.url + path, Object.assign({}, opts, { headers }));
    if (!r.ok) { let m = r.status + ""; try { const j = await r.json(); m = j.msg || j.message || j.error_description || m; } catch {} throw new Error(m); }
    const t = await r.text(); return t ? JSON.parse(t) : null;
  },
  async fresh() {
    if (!this.session) throw new Error("Not signed in");
    if (Date.now() / 1000 < (this.session.expires_at || 0) - 60) return;
    const s = await this.api("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: JSON.stringify({ refresh_token: this.session.refresh_token }) }, false);
    this.saveSession(this.withExpiry(s));
  },
  withExpiry(s) { if (!s.expires_at) s.expires_at = Math.floor(Date.now() / 1000) + (s.expires_in || 3600); return s; },

  // ---- sign in with an emailed code ----
  sendCode(email) { return this.api("/auth/v1/otp", { method: "POST", body: JSON.stringify({ email, create_user: true }) }, false); },
  async verify(email, token) {
    const s = await this.api("/auth/v1/verify", { method: "POST", body: JSON.stringify({ type: "email", email, token }) }, false);
    this.saveSession(this.withExpiry(s));
    return s;
  },
  async signOut() {
    try { await this.api("/auth/v1/logout", { method: "POST" }); } catch {}
    this.saveSession(null); localStorage.removeItem(AUTH_KEY + "-synced"); this.lastSync = null;
  },

  // ---- data ----
  snapshot() { const d = JSON.parse(JSON.stringify(S)); delete d.verseCache; return d; },
  async pull() {
    const rows = await this.api(`/rest/v1/user_data?select=data,updated_at&user_id=eq.${this.session.user.id}`);
    return rows && rows[0] ? rows[0] : null;
  },
  async push() {
    if (!this.signedIn || !navigator.onLine) { this.dirty = true; return; }
    this.status = "syncing"; this.paint();
    try {
      const now = new Date().toISOString();
      await this.api("/rest/v1/user_data", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ user_id: this.session.user.id, data: this.snapshot(), updated_at: now }) });
      this.markSynced(now); this.dirty = false; this.status = "ok";
    } catch (e) { this.dirty = true; this.status = "error"; this.error = e.message; }
    this.paint();
  },
  markSynced(t) { this.lastSync = t; localStorage.setItem(AUTH_KEY + "-synced", t); },
  queue() { if (!this.signedIn) return; this.dirty = true; clearTimeout(this.timer); this.timer = setTimeout(() => this.push(), 2500); },

  // On start, focus, and after sign-in: bring in newer cloud data, or send ours up.
  async sync({ firstTime = false } = {}) {
    if (!this.signedIn || !navigator.onLine) return;
    this.status = "syncing"; this.paint();
    try {
      const remote = await this.pull();
      const localTime = S.meta?.updatedAt || "";
      if (!remote) { await this.push(); return; }
      const remoteNewer = remote.updated_at > (this.lastSync || "") && (remote.data?.meta?.updatedAt || remote.updated_at) > localTime;
      if (firstTime && hasLocalContent() && remote.data && hasLocalContent(remote.data)) {
        this.status = "choose"; this.pending = remote; this.paint(); return chooseCopy(remote);
      }
      if (firstTime ? hasLocalContent(remote.data) || !hasLocalContent() : remoteNewer && !this.dirty) adoptRemote(remote);
      else if (this.dirty || localTime > (this.lastSync || "")) { await this.push(); return; }
      else this.markSynced(remote.updated_at);
      this.status = "ok";
    } catch (e) { this.status = "error"; this.error = e.message; }
    this.paint();
  },
  paint() { const el = document.getElementById("sync-status"); if (el) el.innerHTML = syncLabel(); },
};
Cloud.load();

// Signing in from the emailed link: Supabase sends the browser back with tokens after the #.
async function finishLinkSignIn() {
  const h = location.hash.slice(1);
  if (!/(^|&)(access_token|error_description)=/.test(h)) return false;
  const p = new URLSearchParams(h);
  history.replaceState(null, "", location.pathname + location.search + "#settings");
  if (p.get("error_description")) { render(); toast("Sign-in link problem: " + p.get("error_description")); return true; }
  try {
    const s = { access_token: p.get("access_token"), refresh_token: p.get("refresh_token"), expires_in: +p.get("expires_in") || 3600 };
    const user = await (await fetch(CLOUD.url + "/auth/v1/user", { headers: { apikey: CLOUD.key, Authorization: "Bearer " + s.access_token } })).json();
    Cloud.saveSession(Cloud.withExpiry(Object.assign(s, { user })));
    toast("Signed in"); await Cloud.sync({ firstTime: true }); render();
  } catch (e) { render(); toast("Couldn't finish signing in: " + e.message); }
  return true;
}

function hasLocalContent(d = S) {
  return !!(d && (Object.keys(d.notes || {}).length || (d.prayers || []).length || Object.keys(d.books || {}).length || (d.custom || []).length));
}
function adoptRemote(remote) {
  const cache = S.verseCache;
  S = Object.assign(defaults(), remote.data); S.settings = Object.assign(defaults().settings, S.settings);
  S.verseCache = cache || {};
  localStorage.setItem(KEY, JSON.stringify(S));
  Cloud.markSynced(remote.updated_at); refreshBooks(); render();
}
function chooseCopy(remote) {
  const n = d => `${Object.keys(d.notes || {}).length} notes, ${(d.prayers || []).length} prayers, ${Object.keys(d.books || {}).length} books tracked`;
  const el = document.createElement("div"); el.className = "sheet";
  el.innerHTML = `<div><div class="grabber"></div>
    <div class="eyebrow">Backup found</div><div class="title" style="font-size:24px;margin:6px 0 10px">Which copy do you want to keep?</div>
    <p class="text2 small">This device and your account both have data. Pick one; the other will be replaced.</p>
    <button class="block" style="margin:10px 0;text-align:left;justify-content:flex-start;padding:14px" id="cc-cloud"><div><b>Use my cloud backup</b><div class="xs muted">${n(remote.data)}</div></div></button>
    <button class="block" style="text-align:left;justify-content:flex-start;padding:14px" id="cc-local"><div><b>Keep this device's data</b><div class="xs muted">${n(S)}</div></div></button></div>`;
  document.body.appendChild(el);
  el.querySelector("#cc-cloud").onclick = () => { el.remove(); adoptRemote(remote); Cloud.status = "ok"; Cloud.paint(); toast("Backup restored"); };
  el.querySelector("#cc-local").onclick = async () => { el.remove(); await Cloud.push(); toast("Backed up this device"); };
}
function syncLabel() {
  if (!Cloud.signedIn) return `<span class="muted">Not signed in. Your data is only on this device.</span>`;
  const when = Cloud.lastSync ? new Date(Cloud.lastSync).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "not yet";
  if (Cloud.status === "syncing") return `<span class="text2">Syncing…</span>`;
  if (Cloud.status === "error") return `<span style="color:var(--rose)">Couldn't sync (${esc(Cloud.error || "offline")}). Will retry.</span>`;
  return `<span class="text2">Backed up · last sync ${esc(when)}</span>`;
}

// Sign-in sheet: email -> 6-digit code.
function signInSheet(after) {
  const el = document.createElement("div"); el.className = "sheet";
  el.onclick = e => { if (e.target === el) el.remove(); };
  el.innerHTML = `<div><div class="grabber"></div>
    <div class="eyebrow">Account</div><div class="title" style="font-size:26px;margin:6px 0 8px">Sign in to back up</div>
    <p class="text2 small" style="margin:0 0 14px">We'll email you a code. No password needed. Your notes and prayers are private to your account.</p>
    <div id="si-step1"><div class="field"><label>Email</label><input id="si-email" type="email" autocomplete="email" inputmode="email" placeholder="you@example.com"></div>
      <button class="primary block" id="si-send">Email me a code</button></div>
    <div id="si-step2" style="display:none"><div class="field"><label>Code from your email</label>
      <input id="si-code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="123456" style="font:600 24px var(--serif);letter-spacing:6px;text-align:center"></div>
      <button class="primary block" id="si-verify">Sign in</button>
      <button class="ghost block" id="si-back" style="margin-top:6px">Use a different email</button></div>
    <p class="xs muted" id="si-msg" style="min-height:18px;margin:10px 0 0"></p></div>`;
  document.body.appendChild(el);
  const q = s => el.querySelector(s), msg = t => q("#si-msg").textContent = t;
  setTimeout(() => q("#si-email").focus(), 300);
  q("#si-send").onclick = async () => {
    const email = q("#si-email").value.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return msg("Enter a valid email address.");
    q("#si-send").disabled = true; msg("Sending…");
    try { await Cloud.sendCode(email); q("#si-step1").style.display = "none"; q("#si-step2").style.display = ""; msg(`Code sent to ${email}. Check your inbox (and spam).`); setTimeout(() => q("#si-code").focus(), 100); }
    catch (e) { msg("Couldn't send the code: " + e.message); }
    q("#si-send").disabled = false;
  };
  q("#si-back").onclick = () => { q("#si-step2").style.display = "none"; q("#si-step1").style.display = ""; msg(""); };
  q("#si-verify").onclick = async () => {
    const code = q("#si-code").value.replace(/\D/g, "");
    if (code.length < 6) return msg("Enter the code from your email.");
    q("#si-verify").disabled = true; msg("Signing in…");
    try {
      await Cloud.verify(q("#si-email").value.trim(), code);
      el.remove(); toast("Signed in");
      await Cloud.sync({ firstTime: true });
      if (after) after(); else rerender();
    } catch (e) { msg("That code didn't work: " + e.message); }
    q("#si-verify").disabled = false;
  };
}
async function signOutNow() {
  if (!confirm("Sign out? Your data stays on this device, and stays backed up in your account.")) return;
  await Cloud.push(); await Cloud.signOut(); toast("Signed out"); rerender();
}

addEventListener("online", () => Cloud.dirty ? Cloud.push() : Cloud.sync());
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") Cloud.sync(); else if (Cloud.dirty) Cloud.push(); });
