// ล็อกอินด้วย Google แล้วซิงก์ความคืบหน้าข้ามเครื่อง (ไม่ล็อกอินก็ใช้ได้ เก็บในเครื่องนี้)
import * as F from './libs.js';
// ค่านี้เปิดเผยได้ ตัวที่กันข้อมูลคือ firestore.rules
const app = F.initializeApp({ apiKey: 'AIzaSyDZlkLje8QsW6hpxkewBeccJj_dCgtj-Yg', authDomain: 'miw-nl1.firebaseapp.com', projectId: 'miw-nl1', appId: '1:381105286111:web:5892a1f285ce3f7151726a' });
const auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence], popupRedirectResolver: F.browserPopupRedirectResolver });
const db = F.getFirestore(app), NL = window.NL, OWN = 'nl12:owner';
const own = { get: () => { try { return localStorage.getItem(OWN) } catch { return null } }, set: v => { try { v ? localStorage.setItem(OWN, v) : localStorage.removeItem(OWN) } catch {} } };
let user, ready = false, busy = false, dirty = false, tm = 0, note = '', bad = false, gen = 0;

function say(t, b = false) { note = t; bad = b; paint(); }
function paint() {
  const el = document.getElementById('acct'); if (!el) return;
  el.textContent = ''; if (!ready) return;
  const p = document.createElement('p'), b = document.createElement('button'); b.type = 'button'; b.className = 'lk';
  if (user) { p.append('ซิงก์กับ ' + (user.email || user.displayName || 'บัญชี Google')); b.textContent = 'ออกจากระบบ'; b.onclick = out; }
  else { p.append('ความคืบหน้าเก็บในเครื่องนี้เท่านั้น'); b.textContent = 'ซิงก์ข้ามเครื่องด้วย Google'; b.onclick = login; }
  b.disabled = busy; el.append(p, b);
  const s = document.createElement('p'); s.setAttribute('role', 'status'); s.className = bad ? 'warn' : ''; s.textContent = note; el.append(s);
}
NL.paint = paint;

// อ่านของบนคลาวด์ รวมกับในเครื่อง แล้วเขียนกลับเมื่อมีอะไรใหม่
async function sync() {
  if (!user) return; const g = gen, ref = F.doc(db, 'users', user.uid, 'nl1', 'progress'); dirty = false; let got = 0;
  try {
    await F.runTransaction(db, async t => {
      const s = await t.get(ref); if (g !== gen) throw { code: 'stale' };
      const before = s.exists() ? s.data().j : ''; if (before) got += NL.merge(JSON.parse(before));
      const now = JSON.stringify(NL.data()); if (now !== before) t.set(ref, { j: now, t: Date.now() });
    });
    if (g !== gen) return;
    say('ซิงก์แล้ว ' + new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.'); if (got) NL.refresh();
  } catch (e) {
    if (e?.code === 'stale') return; dirty = true;
    say(e?.code === 'permission-denied' ? 'บัญชีนี้ยังเข้าถึงฐานข้อมูลไม่ได้ ลองออกจากระบบแล้วเข้าใหม่' : 'ซิงก์ไม่สำเร็จ คำตอบยังอยู่ในเครื่องนี้ จะลองใหม่เมื่อต่อเน็ตได้', true); throw e;
  }
}
let chain = Promise.resolve();
const run = () => (chain = chain.catch(() => {}).then(sync));
const quiet = () => run().catch(() => {});
NL.onSave(() => { if (!user) return; dirty = true; clearTimeout(tm); tm = setTimeout(quiet, 3000); });
document.addEventListener('visibilitychange', () => { if (!user) return; if (document.hidden) { if (dirty) { clearTimeout(tm); quiet(); } } else quiet(); });
addEventListener('online', () => user && quiet());

const inApp = /\bLine\/|FBAN|FBAV|Instagram|MicroMessenger/i.test(navigator.userAgent);
async function login() {
  if (inApp) return say('เบราว์เซอร์ในแอปนี้ล็อกอิน Google ไม่ได้ เปิดลิงก์ใน Safari หรือ Chrome แทน', true);
  const pr = new F.GoogleAuthProvider(); pr.setCustomParameters({ prompt: 'select_account' });
  const pop = F.signInWithPopup(auth, pr); busy = true; say('');
  try { await pop; } catch (e) {
    const c = e?.code || '';
    say(/popup-closed|cancelled-popup/.test(c) ? '' : /popup-blocked/.test(c) ? 'เบราว์เซอร์บล็อกหน้าต่างล็อกอิน อนุญาต popup แล้วลองใหม่' : /network/.test(c) ? 'ต่อเน็ตไม่ได้ ลองใหม่อีกครั้ง' : 'ล็อกอินไม่สำเร็จ (' + (c || 'ไม่ทราบสาเหตุ') + ')', !/popup-closed|cancelled-popup/.test(c));
  }
  busy = false; paint();
}
// ออกจากระบบ: ส่งขึ้นคลาวด์ให้ครบก่อน แล้วล้างเครื่องนี้ กันความคืบหน้าของคนละบัญชีปนกัน
async function out() {
  busy = true; clearTimeout(tm); say('กำลังบันทึก…');
  try { await run(); } catch { busy = false; return say('ยังออกจากระบบไม่ได้ เพราะคำตอบล่าสุดยังไม่ขึ้นคลาวด์ ต่อเน็ตแล้วลองใหม่', true); }
  try { await F.signOut(auth); own.set(null); NL.clear(); note = ''; NL.refresh(); } catch { say('ออกจากระบบไม่สำเร็จ ลองใหม่', true); }
  busy = false; paint();
}
F.onAuthStateChanged(auth, u => {
  gen++; user = u; ready = true;
  if (u) { const o = own.get(); if (o && o !== u.uid) NL.clear(); own.set(u.uid); say('กำลังซิงก์…'); quiet(); } else paint();
});
