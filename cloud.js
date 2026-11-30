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

  // ---- email + password ----
  async signUp(email, password) {
    const s = await this.api("/auth/v1/signup", { method: "POST", body: JSON.stringify({ email, password }) }, false);
    if (!s.access_token) return { needsConfirm: true };   // "Confirm email" is on: a code was emailed
    this.saveSession(this.withExpiry(s)); return s;
  },
  async confirmSignup(email, token) {
    let s;
    try { s = await this.api("/auth/v1/verify", { method: "POST", body: JSON.stringify({ type: "signup", email, token }) }, false); }
    catch { s = await this.api("/auth/v1/verify", { method: "POST", body: JSON.stringify({ type: "email", email, token }) }, false); }
    this.saveSession(this.withExpiry(s)); return s;
  },
  resendSignup(email) { return this.api("/auth/v1/resend", { method: "POST", body: JSON.stringify({ type: "signup", email }) }, false);
  },
  async signInPassword(email, password) {
    const s = await this.api("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email, password }) }, false);
    this.saveSession(this.withExpiry(s)); return s;
  },
  // ---- password reset with an emailed code ----
  requestReset(email) { return this.api("/auth/v1/recover", { method: "POST", body: JSON.stringify({ email }) }, false); },
  async resetWithCode(email, token, password) {
    const s = await this.api("/auth/v1/verify", { method: "POST", body: JSON.stringify({ type: "recovery", email, token }) }, false);
    this.saveSession(this.withExpiry(s));
    await this.setPassword(password);
  },
  setPassword(password) { return this.api("/auth/v1/user", { method: "PUT", body: JSON.stringify({ password }) }); },
  // ---- sign in with an emailed code (optional) ----
  sendCode(email) { return this.api("/auth/v1/otp", { method: "POST", body: JSON.stringify({ email, create_user: true }) }, false); },
  async verify(email, token) {
    const s = await this.api("/auth/v1/verify", { method: "POST", body: JSON.stringify({ type: "email", email, token }) }, false);
    this.saveSession(this.withExpiry(s));
    return s;
  },
  async deleteAccount() {
    await this.api("/rest/v1/rpc/delete_my_account", { method: "POST", body: "{}" });
    this.saveSession(null); localStorage.removeItem(AUTH_KEY + "-synced"); this.lastSync = null;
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
      setTimeout(() => this.requestGuides(), 0);
    } catch (e) { this.dirty = true; this.status = "error"; this.error = e.message; }
    this.paint();
  },
  // Tell the server which added books still need a written guide (once per book).
  async requestGuides() {
    if (!this.signedIn || !navigator.onLine) return;
    const todo = (S.custom || []).filter(c => !c.requested && !addedGuide(Object.assign({ custom: true }, c)));
    for (const c of todo) {
      try {
        try {
          await this.api("/rest/v1/book_requests", { method: "POST", headers: { Prefer: "return=minimal" },
            body: JSON.stringify({ title_key: titleKey(c.title), title: c.title, author: c.author || "" }) });
        } catch (e) { if (!/duplicate|23505|409/i.test(e.message)) throw e; }   // already requested counts as sent
        c.requested = true; this.requestError = null;
      } catch (e) { console.warn("Guide request failed:", e.message); this.requestError = e.message; return; }
    }
    if (todo.length) { save(); this.paint(); }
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
    this.paint(); this.requestGuides();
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
  const pending = (S.custom || []).filter(c => !c.requested && !addedGuide(Object.assign({ custom: true }, c))).length;
  const req = Cloud.requestError ? `<br><span style="color:var(--rose)">Guide request not sent: ${esc(Cloud.requestError)}</span>`
    : pending ? `<br><span class="muted">${pending} guide request${pending > 1 ? "s" : ""} waiting to send</span>`
    : (S.custom || []).length ? `<br><span class="muted">Guide requests sent ✓</span>` : "";
  return `<span class="text2">Backed up · last sync ${esc(when)}</span>${req}`;
}

// Sign-in sheet: create an account or sign in with email and password.
function signInSheet(after, mode = "signin") {
  const el = document.createElement("div"); el.className = "sheet";
  el.onclick = e => { if (e.target === el) el.remove(); };
  const confirmStep = email => {
    el.innerHTML = `<div><div class="grabber"></div><div class="eyebrow">Account</div>
      <div class="title" style="font-size:26px;margin:6px 0 8px">Check your email</div>
      <p class="text2 small" style="margin:0 0 14px">We sent a 6-digit code to <b>${esc(email)}</b>. Enter it to finish creating your account. Check spam if you don't see it.</p>
      <div class="field"><label>Code</label><input id="cf-code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="123456" style="font:600 24px var(--serif);letter-spacing:6px;text-align:center"></div>
      <button class="primary block" id="cf-go">Confirm</button>
      <button class="ghost block" id="cf-resend" style="margin-top:6px">Send a new code</button>
      <p class="xs muted" id="cf-msg" style="min-height:18px;margin:10px 0 0"></p></div>`;
    const q = s => el.querySelector(s), msg = t => q("#cf-msg").textContent = t;
    setTimeout(() => q("#cf-code").focus(), 200);
    q("#cf-resend").onclick = async () => { try { await Cloud.resendSignup(email); msg("New code sent."); } catch (e) { msg(e.message); } };
    q("#cf-go").onclick = async () => {
      const code = q("#cf-code").value.replace(/\D/g, "");
      if (code.length < 6) return msg("Enter the code from your email.");
      q("#cf-go").disabled = true; msg("Confirming…");
      try { await Cloud.confirmSignup(email, code); el.remove(); toast("Account created"); await Cloud.sync({ firstTime: true }); if (after) after(); else rerender(); }
      catch (e) { msg("That code didn't work: " + e.message); q("#cf-go").disabled = false; }
    };
  };
  const paint = () => {
    el.innerHTML = `<div><div class="grabber"></div>
    <div class="eyebrow">Account</div><div class="title" style="font-size:26px;margin:6px 0 8px">${{ signup: "Create your account", forgot: "Reset your password" }[mode] || "Sign in"}</div>
    <p class="text2 small" style="margin:0 0 14px">${mode === "forgot" ? "We'll email you a code. Enter it here with a new password." : "Back up your notes, prayers, and progress, and use them on any device. Your data is private to your account."}</p>
    ${mode === "forgot" ? "" : `<div class="seg" style="margin-bottom:6px"><button class="${mode === "signin" ? "on" : ""}" data-m="signin">Sign in</button><button class="${mode === "signup" ? "on" : ""}" data-m="signup">Create account</button></div>`}
    <div class="field"><label>Email</label><input id="si-email" type="email" autocomplete="email" inputmode="email" autocapitalize="off" placeholder="you@example.com"></div>
    ${mode === "forgot" ? `<button class="block" id="si-sendreset">Email me a reset code</button>
      <div id="si-reset2" style="display:none">
        <div class="field"><label>Code from your email</label><input id="si-code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="123456" style="font:600 22px var(--serif);letter-spacing:5px;text-align:center"></div>
        <div class="field"><label>New password (at least 8 characters)</label><input id="si-new" type="password" autocomplete="new-password"></div>
        <div class="field"><label>Confirm new password</label><input id="si-new2" type="password" autocomplete="new-password"></div>
        <button class="primary block" id="si-reset">Save new password</button></div>
      <button class="ghost block" data-m="signin" style="margin-top:8px">Back to sign in</button>
      <p class="xs muted" id="si-msg" style="min-height:18px;margin:10px 0 0"></p></div>` : `
    <div class="field"><label>Password${mode === "signup" ? " (at least 8 characters)" : ""}</label>
      <input id="si-pass" type="password" autocomplete="${mode === "signup" ? "new-password" : "current-password"}" placeholder="Password"></div>
    ${mode === "signup" ? `<div class="field"><label>Confirm password</label><input id="si-pass2" type="password" autocomplete="new-password" placeholder="Password again"></div>` : ""}
    ${mode === "signup" ? `<p class="xs muted" style="margin:4px 0 8px">By creating an account you agree to the <a href="terms.html">Terms of Use</a> and <a href="privacy.html">Privacy Policy</a>.</p>` : ""}
    <button class="primary block" id="si-go" style="margin-top:6px">${mode === "signup" ? "Create account" : "Sign in"}</button>
    ${mode === "signin" ? `<button class="ghost block" data-m="forgot" style="margin-top:6px">Forgot password?</button>` : ""}
    <p class="xs muted" id="si-msg" style="min-height:18px;margin:10px 0 0"></p></div>`}`;
    const q = s => el.querySelector(s), msg = t => q("#si-msg").textContent = t;
    el.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { const em = q("#si-email").value; mode = b.dataset.m; paint(); el.querySelector("#si-email").value = em; });
    setTimeout(() => q("#si-email")?.focus(), 250);
    if (mode === "forgot") {
      q("#si-sendreset").onclick = async () => {
        const email = q("#si-email").value.trim();
        if (!/^\S+@\S+\.\S+$/.test(email)) return msg("Enter the email for your account.");
        q("#si-sendreset").disabled = true; msg("Sending…");
        try { await Cloud.requestReset(email); q("#si-reset2").style.display = ""; q("#si-sendreset").style.display = "none"; msg(`If ${email} has an account, a code is on its way. Check spam too.`); setTimeout(() => q("#si-code").focus(), 100); }
        catch (e) { msg("Couldn't send the code: " + e.message); q("#si-sendreset").disabled = false; }
      };
      q("#si-reset").onclick = async () => {
        const email = q("#si-email").value.trim(), code = q("#si-code").value.replace(/\D/g, ""), pw = q("#si-new").value;
        if (code.length < 6) return msg("Enter the code from your email.");
        if (pw.length < 8) return msg("Use at least 8 characters for your new password.");
        if (pw !== q("#si-new2").value) return msg("The two passwords don't match.");
        q("#si-reset").disabled = true; msg("Saving…");
        try { await Cloud.resetWithCode(email, code, pw); el.remove(); toast("Password updated. You're signed in."); await Cloud.sync({ firstTime: true }); if (after) after(); else rerender(); }
        catch (e) { msg("That didn't work: " + e.message); q("#si-reset").disabled = false; }
      };
      return;
    }
    q("#si-go").onclick = async () => {
      const email = q("#si-email").value.trim(), pass = q("#si-pass").value;
      if (!/^\S+@\S+\.\S+$/.test(email)) return msg("Enter a valid email address.");
      if (mode === "signup") {
        if (pass.length < 8) return msg("Use at least 8 characters for your password.");
        if (pass !== q("#si-pass2").value) return msg("The two passwords don't match.");
      } else if (!pass) return msg("Enter your password.");
      q("#si-go").disabled = true; msg(mode === "signup" ? "Creating your account…" : "Signing in…");
      try {
        if (mode === "signup") {
          const r = await Cloud.signUp(email, pass);
          if (r.needsConfirm) return confirmStep(email);
        } else await Cloud.signInPassword(email, pass);
        el.remove(); toast(mode === "signup" ? "Account created" : "Signed in");
        await Cloud.sync({ firstTime: true });
        if (after) after(); else rerender();
      } catch (e) {
        const m = e.message || "";
        if (/not confirmed/i.test(m)) { await Cloud.resendSignup(email).catch(() => {}); return confirmStep(email); }
        msg(/invalid login/i.test(m) ? "Email or password is incorrect." : /already registered/i.test(m) ? "That email already has an account. Switch to Sign in." : m);
        q("#si-go").disabled = false;
      }
    };
  };
  paint(); document.body.appendChild(el);
}
function changePasswordSheet() {
  const el = document.createElement("div"); el.className = "sheet";
  el.onclick = e => { if (e.target === el) el.remove(); };
  el.innerHTML = `<div><div class="grabber"></div><div class="eyebrow">Account</div><div class="title" style="font-size:26px;margin:6px 0 14px">Change password</div>
    <div class="field"><label>New password (at least 8 characters)</label><input id="cp-1" type="password" autocomplete="new-password"></div>
    <div class="field"><label>Confirm new password</label><input id="cp-2" type="password" autocomplete="new-password"></div>
    <button class="primary block" id="cp-go">Save</button><p class="xs muted" id="cp-msg" style="min-height:18px;margin:10px 0 0"></p></div>`;
  document.body.appendChild(el);
  const q = s => el.querySelector(s);
  q("#cp-go").onclick = async () => {
    const a = q("#cp-1").value;
    if (a.length < 8) return q("#cp-msg").textContent = "Use at least 8 characters.";
    if (a !== q("#cp-2").value) return q("#cp-msg").textContent = "The two passwords don't match.";
    try { await Cloud.setPassword(a); el.remove(); toast("Password changed"); } catch (e) { q("#cp-msg").textContent = e.message; }
  };
}
function deleteAccountSheet() {
  const el = document.createElement("div"); el.className = "sheet";
  el.onclick = e => { if (e.target === el) el.remove(); };
  el.innerHTML = `<div><div class="grabber"></div><div class="eyebrow" style="color:var(--rose)">Danger zone</div>
    <div class="title" style="font-size:26px;margin:6px 0 10px">Delete your account?</div>
    <p class="text2 small" style="margin:0 0 10px">This permanently deletes your account (${esc(Cloud.email)}), your cloud backup, and your guide requests. It can't be undone.</p>
    <label class="check small" style="margin:12px 0"><input type="checkbox" id="da-local" style="width:20px;height:20px;accent-color:var(--rose)"> Also erase everything on this device</label>
    <p class="xs muted" style="margin:0 0 12px">If you leave this unchecked, your notes and prayers stay on this device only.</p>
    <div class="field"><label>Type DELETE to confirm</label><input id="da-confirm" autocapitalize="characters" autocomplete="off"></div>
    <div class="row" style="flex-wrap:nowrap"><button style="flex:1" onclick="this.closest('.sheet').remove()">Cancel</button>
      <button style="flex:1;background:var(--rose);color:#1d0b0b;box-shadow:none" id="da-go">Delete forever</button></div>
    <p class="xs muted" id="da-msg" style="min-height:18px;margin:10px 0 0"></p></div>`;
  document.body.appendChild(el);
  const q = s => el.querySelector(s);
  q("#da-go").onclick = async () => {
    if (q("#da-confirm").value.trim().toUpperCase() !== "DELETE") return q("#da-msg").textContent = "Type DELETE to confirm.";
    q("#da-go").disabled = true; q("#da-msg").textContent = "Deleting…";
    try {
      await Cloud.deleteAccount();
      if (q("#da-local").checked) { localStorage.removeItem(KEY); S = defaults(); refreshBooks(); location.hash = ""; }
      el.remove(); toast("Your account was deleted"); render();
    } catch (e) { q("#da-msg").textContent = "Couldn't delete the account: " + e.message; q("#da-go").disabled = false; }
  };
}
async function signOutNow() {
  if (!confirm("Sign out? Your data stays on this device, and stays backed up in your account.")) return;
  await Cloud.push(); await Cloud.signOut(); toast("Signed out"); rerender();
}

addEventListener("online", () => Cloud.dirty ? Cloud.push() : Cloud.sync());
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") Cloud.sync(); else if (Cloud.dirty) Cloud.push(); });
