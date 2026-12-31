// เข้าเว็บด้วย Google แล้วซิงก์ความคืบหน้าให้เองทุกเครื่อง
import * as F from './libs.js';
// ค่านี้เปิดเผยได้ ตัวที่กันข้อมูลคือ firestore.rules
const app = F.initializeApp({ apiKey: 'AIzaSyDZlkLje8QsW6hpxkewBeccJj_dCgtj-Yg', authDomain: 'miw-nl1.firebaseapp.com', projectId: 'miw-nl1', appId: '1:381105286111:web:5892a1f285ce3f7151726a' });
const auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence], popupRedirectResolver: F.browserPopupRedirectResolver });
const db = F.getFirestore(app), OWN = 'nl12:owner', KEY = 'nl12:ck', ls = { get: k => { try { return localStorage.getItem(k) } catch { return null } }, set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k) } catch {} } };
const V = new URL(import.meta.url).search; // เลขรุ่น กันเบราว์เซอร์หยิบไฟล์เก่าปนใหม่
const main = document.getElementById('app'), nav = document.querySelector('.top nav');
let NL, user, busy = false, dirty = false, tm = 0, note = '', bad = false, gen = 0;

// ลิงก์ #w-<รหัส 32 ตัว> เปิดครั้งเดียวเพื่อเชื่อม widget แล้วเอารหัสออกจากแถบที่อยู่ทันที
const WK = 'nl12:w', link = /^#w-([0-9a-f]{32})$/.exec(location.hash);
if (link) { ls.set(WK, link[1]); history.replaceState(null, '', location.pathname + location.search); }
let wk = null, sent = '';

/* ---------- เปิดเนื้อหา: data.bin เข้ารหัสไว้ กุญแจอยู่ใน Firestore และให้เฉพาะบัญชีที่อนุญาต ---------- */
const file = fetch('data.bin' + V).then(r => { if (!r.ok) throw { code: 'network' }; return r.arrayBuffer(); }); file.catch(() => {});
async function unlock(k) {
  const d = new Uint8Array(await file), raw = Uint8Array.from(atob(k), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  const p = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, key, d.slice(12));
  return new Response(new Blob([p]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
}
async function openSite() {
  const g = gen; let k = ls.get(KEY), t = null;
  if (k) t = await unlock(k).catch(() => null);
  if (t === null) { const s = await F.getDoc(F.doc(db, 'app', 'key')); k = s.data()?.k; t = await unlock(k); }
  if (g !== gen) return; ls.set(KEY, k);
  const s = document.createElement('script'); s.textContent = t; document.body.append(s);
  await new Promise((ok, no) => { const a = document.createElement('script'); a.src = 'app.js' + V; a.onload = ok; a.onerror = () => no({ code: 'network' }); document.body.append(a); });
  NL = window.NL; NL.paint = paint; nav.style.visibility = ''; NL.onSave(() => { if (!user) return; dirty = true; clearTimeout(tm); tm = setTimeout(quiet, 3000); });
}
function gate(msg = '', err = false, other = false) {
  nav.style.visibility = 'hidden'; main.innerHTML = '<div class="gate"><h1>NL1</h1><p class="sub">Sign in with Google and your progress follows you to every device.</p><button class="b y" type="button"></button><p class="msg" role="status"></p></div>';
  const b = main.querySelector('button'), m = main.querySelector('.msg'); b.textContent = other ? 'Use another account' : 'Sign in with Google'; b.disabled = busy; b.onclick = login; m.textContent = msg; if (err) m.classList.add('err');
}

/* ---------- ซิงก์ ---------- */
function say(t, b = false) { note = t; bad = b; NL ? paint() : gate(t, b); }
function paint() {
  const el = document.getElementById('acct'); if (!el || !user) return;
  el.textContent = ''; const p = document.createElement('p'), b = document.createElement('button'), s = document.createElement('p');
  p.textContent = user.email || user.displayName || 'Google account'; b.type = 'button'; b.className = 'lk'; b.textContent = 'Sign out'; b.onclick = out; b.disabled = busy;
  s.setAttribute('role', 'status'); s.className = bad ? 'warn' : ''; s.textContent = note; el.append(s, p, b);
}

// อ่านของบนคลาวด์ รวมกับในเครื่อง แล้วเขียนกลับเมื่อมีอะไรใหม่
async function sync() {
  if (!user || !NL) return; const g = gen, ref = F.doc(db, 'users', user.uid, 'nl1', 'progress'); dirty = false; let got = 0;
  try {
    await F.runTransaction(db, async t => {
      const s = await t.get(ref); if (g !== gen) throw { code: 'stale' };
      const before = s.exists() ? s.data().j : ''; if (before) got += NL.merge(JSON.parse(before));
      const now = JSON.stringify(NL.data()); if (now !== before) t.set(ref, { j: now, t: Date.now() });
    });
    if (g !== gen) return;
    say('Synced at ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })); if (got) NL.refresh();
    widget().catch(e => { if (ls.get(WK)) say(e?.code === 'permission-denied' ? 'Synced. The widget is not connected yet: publish the new database rules in Firebase first.' : 'Synced. The widget could not connect, trying again in a minute.', true); });
  } catch (e) {
    if (e?.code === 'stale') return; dirty = true;
    say(e?.code === 'permission-denied' ? 'This account can no longer sync. Your answers are still on this device.' : 'Could not sync. Your answers are safe on this device and will sync when you are back online.', true); throw e;
  }
}
// ส่งเฉพาะตัวเลขสรุปไปที่ pub/{รหัส} ให้ widget อ่าน รหัสเก็บไว้ในบัญชี ทุกเครื่องที่ล็อกอินจึงส่งให้เหมือนกัน
async function widget() {
  if (!user || !NL || busy) return; const g = gen, ref = F.doc(db, 'users', user.uid, 'nl1', 'widget'), want = ls.get(WK);
  if (want && want !== wk) { await F.runTransaction(db, async t => { t.set(ref, { k: want }); }); wk = want; sent = ''; }
  if (wk === null) wk = (await F.getDoc(ref)).data()?.k || '';
  if (!wk || g !== gen || busy) return;
  const s = JSON.stringify(NL.sum()); if (s === sent) return;
  await F.runTransaction(db, async t => { t.set(F.doc(db, 'pub', wk), { j: JSON.stringify({ ...JSON.parse(s), at: Date.now() }) }); });
  sent = s; if (want) { ls.set(WK); say('Synced. The widget is connected.'); }
}
let chain = Promise.resolve();
const run = () => (chain = chain.catch(() => {}).then(sync));
const quiet = () => run().catch(() => {});
document.addEventListener('visibilitychange', () => { if (!user) return; if (document.hidden) { if (dirty) { clearTimeout(tm); quiet(); } } else quiet(); });
setInterval(() => { if (user && NL && !document.hidden) quiet(); }, 60000);
addEventListener('online', () => user && quiet());

const inApp = /\bLine\/|FBAN|FBAV|Instagram|MicroMessenger/i.test(navigator.userAgent);
async function login() {
  if (inApp) return say('Google sign-in does not work inside this app. Open the link in Safari or Chrome.', true);
  const pr = new F.GoogleAuthProvider(); pr.setCustomParameters({ prompt: 'select_account' });
  const pop = F.signInWithPopup(auth, pr); busy = true; gate('Choose your account in the Google window…');
  try { await pop; busy = false; } catch (e) {
    const c = e?.code || ''; busy = false;
    gate(/popup-closed|cancelled-popup/.test(c) ? '' : /popup-blocked/.test(c) ? 'The browser blocked the sign-in window. Allow pop-ups and try again.' : /network/.test(c) ? 'No connection. Try again.' : 'Sign-in failed (' + (c || 'unknown error') + ')', !/popup-closed|cancelled-popup/.test(c));
  }
}
// ออกจากระบบ: ส่งขึ้นคลาวด์ให้ครบก่อน แล้วล้างเครื่องนี้ กันความคืบหน้าของคนละบัญชีปนกัน
async function out() {
  busy = true; clearTimeout(tm); say('Saving…');
  try { await run(); } catch { busy = false; return say('Not signed out yet: your latest answers have not been saved online. Reconnect and try again.', true); }
  try { await F.signOut(auth); NL.clear(); ls.set(OWN); ls.set(KEY); location.replace('./'); return; } catch { say('Could not sign out. Try again.', true); }
  busy = false; paint();
}
F.onAuthStateChanged(auth, async u => {
  gen++; user = u; busy = false;
  if (!u) { if (!NL) gate(); return; }
  if (NL) { if (ls.get(OWN) !== u.uid) location.reload(); return; }
  main.innerHTML = '<p class="load">Loading questions…</p>'; const g = gen;
  try { await openSite(); } catch (e) {
    if (g !== gen) return;
    if (e?.code === 'permission-denied') return gate(u.email + ' does not have access to this site.', true, true);
    return gate('Could not load. Check your connection and refresh.', true);
  }
  if (g !== gen || !NL) return;
  const o = ls.get(OWN); if (o && o !== u.uid) NL.clear(); ls.set(OWN, u.uid); say('Syncing…'); quiet(); NL.refresh();
});
nav.style.visibility = 'hidden';
