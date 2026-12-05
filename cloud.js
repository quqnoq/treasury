import { auth, db } from "./firebase.js";
import { signInWithEmailAndPassword, signOut, onAuthStateChanged }
  from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { doc, getDoc, setDoc }
  from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const ADMIN_UID = "GjD1n9bQO6PnsBA4PHhSyq3zDWC2";
const REF = doc(db, "kas", "main");
let ready = false, timer = null, last = "";

const btn = document.createElement("button");
btn.style.cssText = "position:fixed;left:12px;bottom:84px;z-index:50;padding:8px 12px;border-radius:20px;border:0;background:#2970ff;color:#fff;font-size:13px";
btn.textContent = "☁ Masuk cloud";
document.body.appendChild(btn);

function pack() {
  const o = JSON.parse(JSON.stringify(S));
  delete o.pin;
  delete o.cur;
  o.classes.forEach(c => { delete c.qris; });
  return JSON.stringify(o);
}

async function push() {
  if (!ready) return;
  const j = pack();
  if (j === last) return;
  try {
    await setDoc(REF, { json: j, updated: Date.now() });
    last = j;
    btn.textContent = "☁ Tersimpan";
  } catch (e) {
    btn.textContent = "☁ Gagal simpan";
  }
}

async function pull() {
  const snap = await getDoc(REF);
  if (snap.exists()) {
    const o = JSON.parse(snap.data().json);
    o.pin = S.pin;
    o.cur = null;
    o.classes.forEach(c => {
      const l = S.classes.find(x => x.id === c.id);
      if (l && l.qris) { c.qris = l.qris; c.hash = l.hash; }
    });
    S = o;
    try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) {}
    applyTheme();
  }
  last = snap.exists() ? pack() : "";
  ready = true;
  push();
}

const baseRender = window.render;
window.render = async function (...a) {
  const r = await baseRender.apply(this, a);
  clearTimeout(timer);
  timer = setTimeout(push, 1500);
  return r;
};

onAuthStateChanged(auth, async user => {
  if (user && user.uid === ADMIN_UID) {
    btn.textContent = "☁ Keluar";
    try { await pull(); } catch (e) { btn.textContent = "☁ Gagal muat"; return; }
    admin = true;
    render();
  } else {
    ready = false;
    btn.textContent = "☁ Masuk cloud";
    if (user) signOut(auth);
  }
});

btn.onclick = () => {
  if (auth.currentUser) {
    signOut(auth).then(() => {
      admin = false; S.cur = null; view = "pick"; det = null; sel = null; render();
    });
  } else ask();
};

function ask() {
  const ov = document.createElement("div");
  ov.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:60;display:flex;align-items:center;justify-content:center;padding:20px";
  ov.innerHTML = '<div style="background:var(--sf,#fff);color:var(--ink,#111);border-radius:16px;padding:18px;width:100%;max-width:340px"><div style="font-size:18px;font-weight:600;margin-bottom:8px">Masuk admin cloud</div><input id="cl-e" type="email" placeholder="Email admin" autocomplete="username" style="width:100%;margin-bottom:8px"><input id="cl-p" type="password" placeholder="Password" autocomplete="current-password" style="width:100%"><div id="cl-m" style="margin:8px 0;font-size:13px;min-height:16px"></div><div style="display:flex;gap:8px"><button id="cl-x">Batal</button><button id="cl-ok" style="flex:1">Masuk</button></div></div>';
  document.body.appendChild(ov);
  const g = s => ov.querySelector(s);
  g("#cl-x").onclick = () => ov.remove();
  g("#cl-ok").onclick = async () => {
    g("#cl-m").textContent = "Memproses…";
    try {
      await signInWithEmailAndPassword(auth, g("#cl-e").value.trim(), g("#cl-p").value);
      ov.remove();
    } catch (e) {
      g("#cl-m").textContent = "Email atau password salah.";
    }
  };
}
