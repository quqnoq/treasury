(function () {
  var app = document.getElementById('app');
  if (!app || typeof render !== 'function') return;

  var ST = {};
  var MS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var pend = {};

  // ===== ID publik + ekspor ledger.csv (khusus admin) =====
  var POOL = null, poolP = null, LAST = '';
  function loadPool() {
    if (!poolP) {
      poolP = fetch('data/id_publik.csv', { cache: 'no-cache' }).then(function (r) {
        if (!r.ok) throw new Error('id_publik.csv ' + r.status);
        return r.text();
      }).then(function (t) {
        POOL = t.replace(/^\uFEFF/, '').split(/\r?\n/).map(function (l) { return l.trim().toUpperCase(); })
          .filter(function (l) { return /^[0-9A-F]{8}$/.test(l); });
        return POOL;
      }).catch(function (e) { poolP = null; throw e; });
    }
    return poolP;
  }
  function rnd(n) {
    if (window.crypto && crypto.getRandomValues) {
      var a = new Uint32Array(1);
      crypto.getRandomValues(a);
      return a[0] % n;
    }
    return Math.floor(Math.random() * n);
  }
  function assignIds() {
    var used = {}, n = 0, miss = 0;
    S.classes.forEach(function (c) { c.members.forEach(function (m) { if (m.pid) used[m.pid] = 1; }); });
    var free = POOL.filter(function (id) { return !used[id]; });
    S.classes.forEach(function (c) {
      c.members.forEach(function (m) {
        if (m.pid) return;
        if (!free.length) { miss++; return; }
        m.pid = free.splice(rnd(free.length), 1)[0];
        n++;
      });
    });
    if (n) save();
    return { n: n, miss: miss };
  }
  function dstr(d) {
    var t = new Date(d);
    return t.getFullYear() + '-' + p2(t.getMonth() + 1) + '-' + p2(t.getDate());
  }
  function cell(s) {
    s = String(s == null ? '' : s);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function buildCsv() {
    var rows = [], noM = 0;
    S.classes.forEach(function (c) {
      var ks = kodes(c), fb = ks.length === 1 ? ks[0] : normK(c.name), mm = {};
      c.members.forEach(function (m) { mm[m.id] = m; });
      c.tx.forEach(function (x) {
        var isIn = x.t === 'in', m = x.m ? mm[x.m] : null, desc, kl;
        if (isIn) { desc = (m && m.pid) || ''; if (!desc) noM++; kl = normK(m && m.k) || fb; }
        else { desc = x.note || 'Pengeluaran'; kl = fb; }
        rows.push({ d: new Date(x.d), l: [dstr(x.d), kl, isIn ? 'in' : 'out', x.n, desc, isIn ? '' : (x.proof || '')].map(cell).join(',') });
      });
    });
    rows.sort(function (a, b) { return a.d - b.d; });
    return {
      csv: ['date,class,type,amount,description,proof'].concat(rows.map(function (r) { return r.l; })).join('\n') + '\n',
      n: rows.length, noM: noM
    };
  }
  function expMsg(t) {
    var e = document.getElementById('dcr-exp-msg');
    if (e) e.textContent = t;
  }
  function doExport() {
    var out = document.getElementById('dcr-exp-out');
    if (out) out.style.display = 'none';
    expMsg('Memproses…');
    loadPool().then(function () {
      var r = assignIds(), b = buildCsv();
      LAST = b.csv;
      var ta = document.getElementById('dcr-exp-ta');
      if (ta) ta.value = b.csv;
      if (out) out.style.display = 'block';
      expMsg(b.n + ' baris.' +
        (r.n ? ' ' + r.n + ' ID baru dibuat.' : '') +
        (r.miss ? ' ' + r.miss + ' mahasiswa belum dapat ID (daftar ID habis).' : '') +
        (b.noM ? ' ' + b.noM + ' pemasukan tanpa mahasiswa, kolom ID kosong.' : '') +
        ' Salin atau unduh, lalu tempel ke data/ledger.csv.');
    }).catch(function () {
      expMsg('Gagal membaca data/id_publik.csv. Buka lewat alamat situs, lalu coba lagi.');
    });
  }
  function copyCsv() {
    var ta = document.getElementById('dcr-exp-ta');
    if (!ta || !LAST) return;
    function fb() { ta.focus(); ta.select(); try { document.execCommand('copy'); expMsg('Tersalin.'); } catch (e) { expMsg('Tekan lama teks lalu pilih Salin.'); } }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(LAST).then(function () { expMsg('Tersalin.'); }, fb);
    } else fb();
  }
  function dlCsv() {
    if (!LAST) return;
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([LAST], { type: 'text/csv;charset=utf-8' }));
    a.download
