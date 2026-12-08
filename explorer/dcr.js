(function () {
  var app = document.getElementById('app');
  if (!app || typeof render !== 'function') return;

  function z(n) { return (n < 10 ? '0' : '') + n; }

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
    return t.getFullYear() + '-' + z(t.getMonth() + 1) + '-' + z(t.getDate());
  }
  function cell(s) {
    s = String(s == null ? '' : s);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  // Format: date,pid,type,amount,description,proof
  function buildCsv() {
    var rows = [], noM = 0;
    S.classes.forEach(function (c) {
      var mm = {};
      c.members.forEach(function (m) { mm[m.id] = m; });
      c.tx.forEach(function (x) {
        var isIn = x.t === 'in', m = x.m ? mm[x.m] : null, pid = '', desc = '';
        if (isIn) { pid = (m && m.pid) || ''; if (!pid) noM++; }
        else desc = x.note || 'Pengeluaran';
        rows.push({
          d: new Date(x.d),
          l: [dstr(x.d), pid, isIn ? 'in' : 'out', x.n, desc, isIn ? '' : (x.proof || '')].map(cell).join(',')
        });
      });
    });
    rows.sort(function (a, b) { return a.d - b.d; });
    return {
      csv: ['date,pid,type,amount,description,proof'].concat(rows.map(function (r) { return r.l; })).join('\n') + '\n',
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
    a.download = 'ledger.csv';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    expMsg('Diunduh.');
  }

  // ===== Panel di layar Setelan (khusus dev) =====
  function isDev() { return document.body.classList.contains('role-dev'); }
  function onSettings() {
    var hs = app.querySelectorAll('h1,h2,h3,header,.ttl,.title');
    for (var i = 0; i < hs.length; i++) {
      if (hs[i].textContent.trim() === 'Setelan') return true;
    }
    return false;
  }
  function mount() {
    if (document.getElementById('dcr-exp')) return;
    if (!isDev() || !onSettings()) return;
    var box = document.createElement('div');
    box.id = 'dcr-exp';
    box.style.cssText = 'border:1px solid rgba(128,128,128,.35);border-radius:10px;padding:12px;margin:12px 0';
    box.innerHTML =
      '<b>Ekspor ledger.csv</b>' +
      '<div style="font-size:12px;opacity:.75;margin:4px 0 8px">Membuat ID untuk mahasiswa yang belum punya, lalu menyusun data/ledger.csv.</div>' +
      '<button type="button" id="dcr-exp-go">Buat ledger.csv</button>' +
      '<div id="dcr-exp-msg" style="font-size:12px;margin-top:8px"></div>' +
      '<div id="dcr-exp-out" style="display:none;margin-top:8px">' +
      '<textarea id="dcr-exp-ta" readonly rows="6" style="width:100%;font:12px ui-monospace,Menlo,monospace"></textarea>' +
      '<div style="margin-top:6px"><button type="button" id="dcr-exp-cp">Salin</button> ' +
      '<button type="button" id="dcr-exp-dl">Unduh</button></div></div>';
    app.appendChild(box);
    document.getElementById('dcr-exp-go').addEventListener('click', doExport);
    document.getElementById('dcr-exp-cp').addEventListener('click', copyCsv);
    document.getElementById('dcr-exp-dl').addEventListener('click', dlCsv);
  }
  new MutationObserver(mount).observe(app, { childList: true, subtree: true });
  mount();
})();
