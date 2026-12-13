import { auth, db } from "./firebase.js";
import { signInWithEmailAndPassword, signOut, onAuthStateChanged, getAuth, createUserWithEmailAndPassword }
  from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { initializeApp, getApps }
  from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { doc, getDoc, getDocs, setDoc, deleteDoc, collection, query, where, orderBy, writeBatch, serverTimestamp }
  from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const ADMIN_UID = "GjD1n9bQO6PnsBA4PHhSyq3zDWC2";
const F = ["t", "n", "w", "m", "f", "to", "note", "d", "p", "h", "proof"];
/* Kolom kelas yang boleh masuk ringkasan (terbaca semua bendahara).
   Jangan masukkan nama orang. Sesuaikan dengan nama kolom di app.js. */
const PUB = ["id", "name", "p", "sem", "kl"];
let role = null, mine = null, ready = false, busy = false, timer = null;
let lastM = "", lastC = {}, lastT = {}, lastR = "";

function mk(txt, bottom, bg) {
  const b = document.createElement("button");
  b.className = "cloudbtn";
  b.style.cssText = "position:fixed;left:12px;bottom:" + bottom + "px;z-index:50;padding:8px 12px;border-radius:20px;border:0;background:" + bg + ";color:#fff;font-size:13px";
  b.textContent = txt;
  document.body.appendChild(b);
  return b;
}
const st = document.createElement("style");
st.textContent = "body:has(.sheet) .cloudbtn{display:none!important}.tile.terkunci{opacity:.55;pointer-events:none;cursor:not-allowed}body.role-bendahara [data-act=\"delm\"],body.role-bendahara [data-act=\"setsave\"]{display:none!important}";
document.head.appendChild(st);
const btn = mk("Masuk", 84, "#2970ff");
/* tombol melayang disembunyikan; tetap ada di DOM agar menu bisa memakainya */
btn.style.display = "none";
const mgr = mk("👥 Bendahara", 124, "#0e9f6e");
mgr.style.display = "none";

/* status cloud: dipakai menu (window.cloudStatus + event "cloudstatus") */
function setStatus(t) {
  btn.textContent = t;
  window.cloudStatus = t;
  document.dispatchEvent(new CustomEvent("cloudstatus", { detail: t }));
}
window.cloudStatus = btn.textContent;

/* ---------- sembunyikan bagian khusus dev untuk bendahara ---------- */
const DEV_ONLY = ["tambah kelas", "kurs dolar", "pulihkan backup", "buat kelas baru"];
function hideDev() {
  if (role !== "bendahara") return;
  const app = document.getElementById("app");
  if (!app) return;
  app.querySelectorAll("*").forEach(el => {
    if (el.children.length || el.closest("button")) return;
    if (!DEV_ONLY.includes((el.textContent || "").trim().toLowerCase())) return;
    el.style.display = "none";
    const nx = el.nextElementSibling;
    if (nx) nx.style.display = "none";
  });
}
new MutationObserver(hideDev).observe(document.body, { childList: true, subtree: true });

/* ---------- bentuk data ---------- */
const sig = (x, i) => JSON.stringify(F.map(k => x[k] === undefined ? null : x[k]).concat(i));
const cdoc = c => { const o = { ...c }; delete o.tx; delete o.qris; delete o.ro; delete o.sumN; delete o.sumSaldo; return JSON.stringify(o); };
const mdoc = () => {
  const o = { ...S };
  delete o.classes; delete o.pin; delete o.cur;
  o.order = S.classes.map(c => c.id);
  return JSON.stringify(o);
};
/* ringkasan publik: angka total dan transaksi dengan ID publik, tanpa nama atau NIM */
const saldoOf = c => c.tx.reduce((a, x) => a + (x.t === "out" ? -1 : x.t === "in" ? 1 : 0) * (x.n || 0), 0);
const txPublik = c => (c.tx || []).map(x => {
  const t = {};
  ["id", ...F].forEach(f => { if (x[f] !== undefined) t[f] = x[f]; });
  const m = (c.members || []).find(m => m.id === x.m);
  if (m && m.pid) t.pid = m.pid;
  return t;
});
const ringkas = () => JSON.stringify({
  order: S.classes.map(c => c.id),
  classes: S.classes.map(c => {
    const o = {};
    PUB.forEach(k => { if (c[k] !== undefined) o[k] = c[k]; });
    o.id = c.id;
    o.n = (c.members || []).length;
    o.saldo = saldoOf(c);
    /* total masuk/keluar supaya bendahara melihat angka seluruh kelas, bukan hanya kelasnya */
    const tx = c.tx || [], ti = tx.filter(x => x.t === "in"), to = tx.filter(x => x.t === "out");
    o.mi = ti.reduce((a, x) => a + (x.n || 0), 0); o.ni = ti.length;
    o.mo = to.reduce((a, x) => a + (x.n || 0), 0); o.no = to.length;
    o.tx = txPublik(c);
    return o;
  })
});
/* kelas hanya-baca dari ringkasan */
const roKelas = x => ({
  ...x,
  members: (x.tx || []).filter(t => t.m).map(t => ({ id: t.m, pid: t.pid, name: t.pid || "", w: 0 })),
  tx: x.tx || [], ro: true,
  sumN: x.n || 0, sumSaldo: x.saldo || 0,
  sumIn: x.mi || 0, sumOut: x.mo || 0,
  cntIn: x.ni || 0, cntOut: x.no || 0
});
const fixW = c => c.members.forEach(m => {
  m.w = c.tx.filter(x => x.m === m.id).reduce((a, x) => a + (x.w || 0), 0);
});
const keepLocal = c => {
  const l = S.classes.find(x => x.id === c.id);
  if (l && l.qris) { c.qris = l.qris; c.hash = l.hash; }
};
const saveLocal = () => { try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) {} };

/* bersihkan nama dari memori dan localStorage saat tidak login */
function scrub() {
  try {
    S.classes.forEach(c => (c.members || []).forEach(m => {
      m.name = m.pid || String(m.id).slice(0, 8).toUpperCase();
    }));
    saveLocal();
  } catch (e) { console.error(e); }
}

async function loadTx(k) {
  const s = await getDocs(query(collection(db, "kelas", k, "trx"), orderBy("i")));
  const a = [];
  s.forEach(d => {
    const x = d.data();
    x.id = d.id;
    delete x.i;
    if (x.ts && x.ts.toMillis) x.ts = x.ts.toMillis();
    a.push(x);
  });
  return a;
}

/* mahasiswa yang ditambahkan bendahara disimpan di kelas/{k}/mhs */
let lastA = {}, mhs = {};
async function loadMhs(c) {
  mhs[c.id] = new Set();
  try {
    const s = await getDocs(collection(db, "kelas", c.id, "mhs"));
    const ada = new Set((c.members = c.members || []).map(m => m.id));
    s.forEach(d => {
      mhs[c.id].add(d.id);
      if (ada.has(d.id)) return;
      const x = d.data();
      c.members.push({ id: d.id, name: x.name, nim: x.nim, pid: x.pid, w: 0 });
    });
  } catch (e) { console.warn("daftar mahasiswa tambahan tidak terbaca", e); }
}

function mark() {
  lastM = role === "dev" ? mdoc() : "";
  lastC = {}; lastT = {}; lastA = {};
  S.classes.forEach(c => {
    if (c.ro) return;
    lastA[c.id] = new Set(c.members.map(m => m.id));
    lastC[c.id] = cdoc(c);
    lastT[c.id] = Object.fromEntries(c.tx.map((x, i) => [x.id, sig(x, i)]));
  });
}

/* ---------- muat ringkasan untuk pengunjung umum (tanpa login) ---------- */
async function pullPublic() {
  const rs = await getDoc(doc(db, "meta", "ringkasan"));
  if (!rs.exists()) return;
  const r = JSON.parse(rs.data().json);
  const order = r.order || [];
  const cls = (r.classes || []).map(roKelas);
  cls.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  S = { ...S, cur: null, classes: cls };
  saveLocal(); applyTheme();
}

/* ---------- muat dari server ---------- */
async function pull() {
  if (role === "dev") {
    const ms = await getDoc(doc(db, "meta", "app"));
    if (!ms.exists()) {
      // migrasi satu kali dari dokumen lama kas/main (dokumen lama tidak diubah)
      const lg = await getDoc(doc(db, "kas", "main"));
      if (lg.exists()) {
        const o = JSON.parse(lg.data().json);
        o.pin = S.pin; o.cur = null;
        o.classes.forEach(c => { c.tx = c.tx || []; keepLocal(c); });
        S = o; saveLocal(); applyTheme();
      }
      lastM = ""; lastC = {}; lastT = {}; lastR = ""; lastA = {}; mhs = {};
      ready = true;
      push();
      return;
    }
    const meta = JSON.parse(ms.data().json);
    const order = meta.order || [];
    delete meta.order;
    const ks = await getDocs(collection(db, "kelas"));
    const classes = [];
    ks.forEach(d => classes.push(JSON.parse(d.data().json)));
    classes.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    for (const c of classes) { await loadMhs(c); c.tx = await loadTx(c.id); fixW(c); keepLocal(c); }
    S = { ...meta, pin: S.pin, cur: null, classes };
    lastR = "";
  } else {
    const cs = await getDoc(doc(db, "kelas", mine));
    if (!cs.exists()) throw new Error("kelas belum ada di server");
    const c = JSON.parse(cs.data().json);
    await loadMhs(c);
    c.tx = await loadTx(mine); fixW(c); keepLocal(c);
    // kelas lain: hanya ringkasan, tampil tapi tidak bisa dibuka
    let all = [c], order = [];
    try {
      const rs = await getDoc(doc(db, "meta", "ringkasan"));
      if (rs.exists()) {
        const r = JSON.parse(rs.data().json);
        order = r.order || [];
        const others = (r.classes || []).filter(x => x.id !== mine).map(roKelas);
        all = all.concat(others);
        all.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
      }
    } catch (e) { console.warn("ringkasan tidak terbaca", e); }
    S = { ...S, cur: null, classes: all };
  }
  saveLocal(); applyTheme(); mark();
  ready = true;
}

/* ---------- kirim ke server ---------- */
async function push() {
  if (!ready || busy || !role || !auth.currentUser) return;
  busy = true;
  const me = auth.currentUser.uid;
  const ops = [];
  const nc = { ...lastC }, nt = {};
  const nm = role === "dev" ? mdoc() : lastM;
  const nr = role === "dev" ? ringkas() : lastR;
  try {
    if (role === "dev") {
      if (nm !== lastM) ops.push(b => b.set(doc(db, "meta", "app"), { json: nm, updated: Date.now() }));
      if (nr !== lastR) ops.push(b => b.set(doc(db, "meta", "ringkasan"), { json: nr, updated: Date.now() }));
    }
    /* bendahara: mahasiswa baru dikirim terpisah, supaya kalau ditolak tidak membatalkan transaksi */
    if (role === "bendahara") {
      const c = S.classes.find(x => x.id === mine);
      const baru = c ? c.members.filter(m => !(lastA[mine] || new Set()).has(m.id)) : [];
      if (baru.length) {
        try {
          for (let i = 0; i < baru.length; i += 400) {
            const b = writeBatch(db);
            baru.slice(i, i + 400).forEach(m => b.set(doc(db, "kelas", mine, "mhs", m.id),
              { name: m.name, nim: m.nim || "", pid: m.pid || "", by: me, ts: serverTimestamp() }));
            await b.commit();
          }
          baru.forEach(m => lastA[mine].add(m.id));
          setStatus("Tersimpan");
        } catch (e) {
          console.error(e);
          setStatus("Gagal simpan mahasiswa");
        }
      }
    }
    for (const c of S.classes) {
      if (c.ro) continue;
      const k = c.id;
      /* dokumen kelas hanya boleh ditulis dev; minggu lunas dihitung ulang dari transaksi */
      if (role === "dev") {
        const ada = new Set(c.members.map(m => m.id));
        for (const id of (mhs[k] || [])) if (!ada.has(id)) ops.push(b => b.delete(doc(db, "kelas", k, "mhs", id)));
        const j = cdoc(c);
        if (j !== lastC[k]) { ops.push(b => b.set(doc(db, "kelas", k), { json: j, updated: Date.now() })); nc[k] = j; }
      }
      const old = lastT[k] || {}, cur = {};
      c.tx.forEach((x, i) => {
        cur[x.id] = sig(x, i);
        const r = doc(db, "kelas", k, "trx", x.id);
        const d = { i };
        F.forEach(f => { if (x[f] !== undefined) d[f] = x[f]; });
        if (!(x.id in old)) {
          d.by = me; d.ts = serverTimestamp();
          ops.push(b => b.set(r, d));
        }
      });
      /* riwayat transaksi hanya bertambah: yang sudah tercatat tidak diubah atau dihapus, juga oleh dev */
      nt[k] = { ...cur, ...old };
    }
    if (!ops.length) { busy = false; return; }
    for (let i = 0; i < ops.length; i += 400) {
      const b = writeBatch(db);
      ops.slice(i, i + 400).forEach(f => f(b));
      await b.commit();
    }
    lastM = nm; lastC = nc; lastT = nt; lastR = nr;
    setStatus("Tersimpan");
  } catch (e) {
    console.error(e);
    setStatus("Gagal simpan");
  }
  busy = false;
}

const baseRender = window.render;
window.render = async function (...a) {
  const r = await baseRender.apply(this, a);
  clearTimeout(timer);
  timer = setTimeout(push, 1500);
  return r;
};

/* ---------- login ---------- */
onAuthStateChanged(auth, async user => {
  ready = false;
  document.body.classList.remove("role-dev", "role-bendahara");
  if (!user) {
    role = null; mine = null; window.cloudRole = null; window.cloudMine = null;
    scrub();
    try { await pullPublic(); } catch (e) { console.warn("ringkasan publik gagal", e); }
    setStatus("Masuk");
    mgr.style.display = "none";
    render();
    return;
  }
  try {
    if (user.uid === ADMIN_UID) {
      role = "dev";
    } else {
      const u = await getDoc(doc(db, "users", user.uid));
      if (u.exists() && u.data().role === "bendahara" && u.data().kelas) {
        role = "bendahara"; mine = u.data().kelas;
      } else {
        await signOut(auth);
        return;
      }
    }
    setStatus("Keluar");
    await pull();
  } catch (e) {
    console.error(e);
    setStatus("Gagal muat");
    return;
  }
  window.cloudRole = role;
  window.cloudMine = mine;
  document.body.classList.add("role-" + role);
  mgr.style.display = role === "dev" ? "block" : "none";
  admin = true;
  /* bendahara langsung masuk ke kelasnya sendiri */
  if (role === "bendahara" && S.classes.some(c => c.id === mine)) {
    S.cur = mine; view = "main"; tab = "home"; det = null; sel = null;
  }
  render();
});

btn.onclick = () => {
  if (auth.currentUser) {
    signOut(auth).then(() => {
      scrub();
      admin = false; S.cur = null; view = "pick"; det = null; sel = null; render();
    });
  } else ask();
};
mgr.onclick = () => openMgr();

function ask() {
  const ov = document.createElement("div");
  ov.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:60;display:flex;align-items:center;justify-content:center;padding:20px";
  ov.innerHTML = '<div style="background:var(--sf,#fff);color:var(--ink,#111);border-radius:16px;padding:18px;width:100%;max-width:340px"><div style="font-size:18px;font-weight:600;margin-bottom:8px">Masuk</div><input id="cl-e" type="email" placeholder="Email" autocomplete="username" style="width:100%;margin-bottom:8px"><input id="cl-p" type="password" placeholder="Password" autocomplete="current-password" style="width:100%"><button id="cl-s" type="button" style="margin-top:8px">Tampilkan password</button><div id="cl-m" style="margin:8px 0;font-size:13px;min-height:16px"></div><div style="display:flex;gap:8px"><button id="cl-x">Batal</button><button id="cl-ok" style="flex:1">Masuk</button></div></div>';
  document.body.appendChild(ov);
  const g = s => ov.querySelector(s);
  g("#cl-x").onclick = () => ov.remove();
  g("#cl-s").onclick = () => {
    const t = g("#cl-p").type === "password" ? "text" : "password";
    g("#cl-p").type = t;
    g("#cl-s").textContent = t === "text" ? "Sembunyikan password" : "Tampilkan password";
  };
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

/* ---------- kelola akun bendahara (hanya dev) ---------- */
async function openMgr() {
  if (role !== "dev") return;
  const ov = document.createElement("div");
  ov.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:60;display:flex;align-items:center;justify-content:center;padding:20px";
  document.body.appendChild(ov);
  const g = s => ov.querySelector(s);

  async function draw(note) {
    let rows = "";
    try {
      const sn = await getDocs(query(collection(db, "users"), where("role", "==", "bendahara")));
      sn.forEach(d => {
        const u = d.data(), k = S.classes.find(c => c.id === u.kelas);
        rows += '<div style="display:flex;gap:8px;align-items:center;margin:6px 0"><div style="flex:1;font-size:13px"><b>' + esc(u.nama || "-") + "</b><br>" + esc(u.email || "") + " · " + esc(k ? k.name : u.kelas) + '</div><button data-u="' + esc(d.id) + '">Cabut</button></div>';
      });
    } catch (e) { rows = "Gagal memuat daftar."; }
    const opts = S.classes.map(c => '<option value="' + esc(c.id) + '">' + esc(c.name) + "</option>").join("");
    ov.innerHTML = '<div style="background:var(--sf,#fff);color:var(--ink,#111);border-radius:16px;padding:18px;width:100%;max-width:360px;max-height:88vh;overflow:auto"><div style="font-size:18px;font-weight:600;margin-bottom:8px">Akun bendahara</div>' + (rows || '<div style="font-size:13px">Belum ada akun.</div>') + '<hr style="margin:12px 0"><select id="mg-k" style="width:100%;margin-bottom:8px">' + opts + '</select><input id="mg-n" placeholder="Nama bendahara" style="width:100%;margin-bottom:8px"><input id="mg-e" type="email" placeholder="Email" style="width:100%;margin-bottom:8px"><input id="mg-p" type="password" placeholder="Password" autocomplete="new-password" style="width:100%;margin-bottom:8px"><input id="mg-p2" type="password" placeholder="Ulangi password" autocomplete="new-password" style="width:100%"><button id="mg-s" type="button" style="margin-top:8px">Tampilkan password</button><div id="mg-m" style="margin:8px 0;font-size:13px;min-height:16px">' + (note || "") + '</div><div style="display:flex;gap:8px"><button id="mg-x">Tutup</button><button id="mg-ok" style="flex:1">Buat akun</button></div></div>';
    g("#mg-x").onclick = () => ov.remove();
    g("#mg-s").onclick = () => {
      const t = g("#mg-p").type === "password" ? "text" : "password";
      g("#mg-p").type = t; g("#mg-p2").type = t;
      g("#mg-s").textContent = t === "text" ? "Sembunyikan password" : "Tampilkan password";
    };
    ov.querySelectorAll("[data-u]").forEach(b => {
      b.onclick = async () => {
        if (!confirm("Cabut akses bendahara ini?")) return;
        try { await deleteDoc(doc(db, "users", b.dataset.u)); draw("Akses dicabut."); }
        catch (e) { g("#mg-m").textContent = "Gagal mencabut: " + (e.code || e.message); }
      };
    });
    g("#mg-ok").onclick = async () => {
      const kelas = g("#mg-k").value, nama = g("#mg-n").value.trim(), email = g("#mg-e").value.trim(), pw = g("#mg-p").value, pw2 = g("#mg-p2").value;
      if (!kelas || !nama || !email || !pw) { g("#mg-m").textContent = "Lengkapi semua kolom."; return; }
      if (pw !== pw2) { g("#mg-m").textContent = "Password dan ulangi password tidak sama."; return; }
      g("#mg-m").textContent = "Memproses…";
      try {
        const app2 = getApps().find(a => a.name === "second") || initializeApp(auth.app.options, "second");
        const a2 = getAuth(app2);
        const cr = await createUserWithEmailAndPassword(a2, email, pw);
        await setDoc(doc(db, "users", cr.user.uid), { role: "bendahara", kelas, nama, email, at: Date.now() });
        await signOut(a2);
        draw("Akun dibuat. Kirim email dan password ke bendahara.");
      } catch (e) {
        const M = {
          "auth/password-does-not-meet-requirements": "Password belum memenuhi aturan proyek (lihat Firebase, Authentication, Settings, Password policy). Coba 12 karakter atau lebih dengan huruf besar, huruf kecil, angka, dan simbol.",
          "auth/email-already-in-use": "Email ini sudah terdaftar.",
          "auth/invalid-email": "Format email salah.",
          "auth/weak-password": "Password terlalu lemah."
        };
        g("#mg-m").textContent = M[e.code] || ("Gagal: " + (e.code || e.message));
      }
    };
  }
  draw();
}
