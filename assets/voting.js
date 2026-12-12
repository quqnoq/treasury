import { auth, db } from "../js/firebase.js";
import { collection, doc, addDoc, getDoc, getDocs, onSnapshot, query, where, orderBy, limit, writeBatch, increment, serverTimestamp }
  from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const root = document.getElementById("voting"), app = document.getElementById("app");
if (root && app) {
root.className = "card";
const V = collection(db, "votes"), VP = collection(db, "votes_public"), P0 = "0".repeat(64);
const F = t => new Date(t).toLocaleString("id-ID"),
E = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])),
R = t => { if (!t) return ""; const s = (Date.now() - t) / 1e3; return s < 60 ? "baru saja" : s < 3600 ? (s / 60 | 0) + " mnt" : s < 86400 ? (s / 3600 | 0) + " jam" : (s / 86400 | 0) + " hari"; },
I = d => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">${d}</svg>`,
CL = `<i class="vc">${I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')}</i>`,
LK = `<i class="vl">${I('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>')}</i>`,
TK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ea580c" stroke-width="2" stroke-linejoin="round"><path d="M3 9V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a3 3 0 0 0 0 6v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a3 3 0 0 0 0-6z"/></svg>';
const tm = x => x.t && x.t.toMillis ? x.t.toMillis() : 0;
const N = () => S.classes.length, Q = () => Math.floor(N() / 2) + 1;   /* 1 kelas = 1 bendahara = 1 suara */
const key = x => JSON.stringify([x.seq, x.id, x.judul, x.kat, x.by, x.y, x.n, tm(x)]);
const publicKey = x => JSON.stringify([x.seq, x.id, x.judul, x.kat, x.y, x.n, tm(x)]);
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
let role = null, mine = null, run = null, seal = [], myb = null, ready = false, sealing = false, syncing = false, note = "", okc = null, unsubs = [];

/* bukti timestamp Bitcoin (OpenTimestamps) ditulis Worker ke field `ots` (string JSON); tidak ikut dalam hash rantai */
const ots = x => { try { return x.ots ? JSON.parse(x.ots) : null; } catch (e) { return null; } };
const otsTxt = x => { const o = ots(x); return !o ? "belum dicap" : o.hash !== x.hash ? "bukti tidak cocok" : o.st === "ok" ? "terkunci di Bitcoin" : "menunggu blok Bitcoin"; };
const it = x => { const o = ots(x), ok = !!(o && o.st === "ok" && o.hash === x.hash); return `<div class="vi"><div class="vh"><b style="flex:1">#${x.seq} · ${E(x.kat)}</b><span class="vk">${E(x.hash.slice(0, 4))}…${E(x.hash.slice(-4))} ${ok ? LK : CL}</span></div>
<div class="${x.status === "lolos" ? "vo" : "vn"}">${x.status === "lolos" ? "✓ Lolos" : "✕ Ditolak"} · ${x.y}/${x.tot || N()} · ${R(x.sealed)}</div>
<div class="vm">voting ke-${x.seq}<br>judul: ${E(x.judul)}<br>waktu: ${F(tm(x))}<br>hash: ${E(x.hash)}<br>sebelumnya: ${E(x.prev)}<br>pengaju: Bendahara · bitcoin: ${otsTxt(x)}${ok ? ` · <a href="#" data-a="o" data-id="${E(x.id)}">unduh .ots</a>` : ""}</div></div>`; };

function draw() {
  const kv = root.querySelector("#vj"), keep = kv ? kv.value : "";
  const l = seal[0];
  const sm = note ? E(note) : run ? `Berjalan · ${E(run.judul)} · ${run.y} setuju / ${run.n} tolak`
    : l ? `#${l.seq} · ${E(l.kat)} · ${l.status === "lolos" ? "✓ Lolos" : "✕ Ditolak"} ${l.y}/${l.tot || N()} · ${R(l.sealed)}` : "Belum ada voting.";
  let b = "";
  if (!role) { /* publik: hanya riwayat */ } else if (run) {
    b += `<div class="vi"><b>${E(run.judul)}</b><div class="vs">${E(run.kat)} · diajukan ${E(run.nama)}</div>
<div class="bar"><i style="width:${Math.min(100, run.y / Q() * 100)}%"></i></div>
<div class="vs">${run.y} setuju · ${run.n} tolak · butuh ${Q()} dari ${N()}</div>`
    + (role === "dev" ? '<div class="vs">Dev tidak ikut memilih.</div>'
      : myb ? `<div class="vs">Suaramu: ${myb.v ? "Setuju" : "Tolak"}</div>`
      : '<div class="vbt"><button data-a="y">Setuju</button><button class="g" data-a="n">Tolak</button></div>') + "</div>";
  } else {
    b += '<div class="vi vf"><input id="vj" maxlength="80" placeholder="Judul pengajuan"><select id="vc"><option>Pengeluaran</option><option>Pergantian akses</option><option>Lainnya</option></select><button data-a="p">Ajukan voting</button></div>';
  }
  if (seal.length) b += `<div class="vi"><button class="g" data-a="v">Verifikasi rantai</button>${okc === null ? "" : `<div class="${okc ? "vo" : "vn"}">${okc ? "✓ Rantai valid" : "✕ Rantai rusak"}</div>`}</div>` + seal.slice(0, 5).map(it).join("");
  root.innerHTML = `<div class="vh"><h3>${TK}Voting</h3><span class="vx">⌄</span></div><div class="vs">${sm}</div><div class="vb">${b}</div>`;
  const nv = root.querySelector("#vj"); if (nv && keep) nv.value = keep;
}

/* dev mengesahkan voting yang sudah lolos/gagal: hash dihitung dari blok sebelumnya + nomor urut */
async function chk() {
  if (role !== "dev" || !run || run.status !== "berjalan" || !ready || !run.t || sealing || syncing) return;
  const q = Q(), pass = run.y >= q, fail = run.n > N() - q;
  if (!pass && !fail) return;
  sealing = true;
  try {
    const l = seal[0], seq = l ? l.seq + 1 : 1, prev = l ? l.hash : P0, hash = await sha(prev + key({ ...run, seq }));
    const status = pass ? "lolos" : "ditolak", pubPrev = l ? l.pubHash : P0;
    const pubHash = await sha(pubPrev + publicKey({ ...run, id: run.id, seq }));
    const batch = writeBatch(db);
    batch.update(run.ref, { status, seq, prev, hash, sealed: Date.now(), tot: N() });
    batch.set(doc(db, "votes_public", run.id), {
      judul: run.judul, kat: run.kat, y: run.y, n: run.n, status, t: run.t,
      seq, prev, hash, sealed: Date.now(), tot: N(), pubPrev, pubHash
    });
    await batch.commit();
  } catch (e) { note = "Gagal mengesahkan: " + (e.code || e.message); draw(); }
  sealing = false;
}

async function verify() {
  const a = [...seal].reverse();
  okc = true;
  for (let i = 0; i < a.length; i++) {
    if (await sha(a[i].pubPrev + publicKey(a[i])) !== a[i].pubHash || (i && (a[i].pubPrev !== a[i - 1].pubHash || a[i].seq !== a[i - 1].seq + 1))) { okc = false; break; }
  }
  draw();
}

async function syncPublicHistory() {
  if (role !== "dev" || syncing) return;
  syncing = true;
  let synced = false;
  try {
    const snap = await getDocs(query(V, where("seq", ">", 0), orderBy("seq", "asc")));
    let pubPrev = P0, batch = writeBatch(db), count = 0;
    for (const d of snap.docs) {
      const x = { id: d.id, ...d.data() };
      const pubHash = await sha(pubPrev + publicKey(x));
      const safe = {
        judul: x.judul, kat: x.kat, y: x.y, n: x.n, status: x.status, t: x.t,
        seq: x.seq, prev: x.prev, hash: x.hash, sealed: x.sealed, tot: x.tot,
        pubPrev, pubHash
      };
      if (typeof x.ots === "string") safe.ots = x.ots;
      if (Number.isInteger(x.otsAt)) safe.otsAt = x.otsAt;
      batch.set(doc(db, "votes_public", d.id), safe);
      pubPrev = pubHash;
      if (++count === 400) {
        await batch.commit();
        batch = writeBatch(db);
        count = 0;
      }
    }
    if (count) await batch.commit();
    const projected = await getDocs(query(VP, where("seq", ">", 0), orderBy("seq", "desc"), limit(30)));
    seal = projected.docs.map(d => ({ id: d.id, ...d.data() }));
    ready = true;
    okc = null;
    synced = true;
    draw();
  } catch (e) {
    note = "Gagal memperbarui riwayat voting publik: " + (e.code || e.message);
    draw();
  } finally {
    syncing = false;
    if (synced) chk();
  }
}

function dl(id) {
  const x = seal.find(s => s.id === id), o = x && ots(x);
  if (!o || !o.file) return;
  const u = URL.createObjectURL(new Blob([Uint8Array.from(atob(o.file), c => c.charCodeAt(0))], { type: "application/octet-stream" }));
  const a = document.createElement("a"); a.href = u; a.download = "voting-" + x.seq + ".ots"; a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1e3);
}

async function cast(v) {
  if (!run || !auth.currentUser) return;
  try {
    const b = writeBatch(db);
    b.set(doc(db, "votes", run.id, "b", auth.currentUser.uid), { v, kelas: mine, ts: serverTimestamp() });
    b.update(doc(db, "votes", run.id), v ? { y: increment(1) } : { n: increment(1) });
    await b.commit();
    myb = { v }; note = "";
  } catch (e) { note = "Gagal memilih: " + (e.code || e.message); }
  draw();
}

async function propose() {
  const j = root.querySelector("#vj").value.trim(); if (!j) return;
  const c = S.classes.find(x => x.id === mine);
  try {
    await addDoc(V, { judul: j, kat: root.querySelector("#vc").value, by: auth.currentUser.uid, nama: role === "dev" ? "Dev" : "Bendahara " + (c ? c.name : ""), y: 0, n: 0, status: "berjalan", t: serverTimestamp() });
    note = "";
  } catch (e) { note = "Gagal mengajukan: " + (e.code || e.message); draw(); }
}

function sub() {
  unsubs.forEach(f => f()); unsubs = []; run = null; seal = []; myb = null; ready = false; okc = null; note = "";
  const er = e => { note = role ? "Tidak bisa memuat voting: " + (e.code || e.message) : ""; draw(); };
  if (role) unsubs.push(onSnapshot(query(V, where("status", "==", "berjalan"), limit(1)), s => {
    const d = s.docs[0];
    run = d ? { id: d.id, ref: d.ref, ...d.data() } : null;
    myb = null;
    if (run && role === "bendahara") getDoc(doc(db, "votes", run.id, "b", auth.currentUser.uid)).then(x => { myb = x.exists() ? x.data() : null; draw(); }).catch(() => {});
    draw(); chk();
  }, er));
  unsubs.push(onSnapshot(query(VP, where("seq", ">", 0), orderBy("seq", "desc"), limit(30)), s => {
    seal = s.docs.map(d => ({ id: d.id, ...d.data() })); ready = true; okc = null; draw(); chk(); mount();
  }, er));
  if (role === "dev") syncPublicHistory();
}

/* layar awal, tepat di bawah isi halaman: dev/bendahara selalu, pengunjung publik hanya jika sudah ada riwayat */
function mount() {
  if ((window.cloudRole || null) !== role) { role = window.cloudRole || null; mine = window.cloudMine || null; sub(); draw(); }
  const home = app.querySelector(".lvl-p") || (typeof view !== "undefined" && view === "main" && typeof tab !== "undefined" && tab === "home");
  if (home && (role || seal.length)) { if (root.parentNode !== app || app.lastElementChild !== root) app.appendChild(root); }
  else if (root.parentNode) root.remove();
}
new MutationObserver(mount).observe(app, { childList: true, subtree: true });
root.addEventListener("click", e => {
  const b = e.target.closest("[data-a]");
  if (b) { e.preventDefault(); ({ y: () => cast(true), n: () => cast(false), p: propose, v: verify, o: () => dl(b.dataset.id) })[b.dataset.a](); return; }
  if (e.target.closest("#voting > .vh, #voting > .vs")) root.classList.toggle("on");
});
setInterval(() => { if (!root.contains(document.activeElement)) draw(); }, 30000);
sub(); draw(); mount();
}
