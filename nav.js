(function () {
  var app = document.getElementById('app');
  if (!app) return;

  var st = document.createElement('style');
  st.textContent = '.hs,.bk{display:none!important}' +
    '#app{margin-left:auto;margin-right:auto}';
  document.head.appendChild(st);

  /* Mode desktop di HP/tablet: perbesar isi supaya pas selebar layar */
  var BASE = 600;
  var Z = '';
  function fixedFit() {
    var w = window.innerWidth;
    Array.prototype.forEach.call(document.body.children, function (el) {
      if (el === app || /^(SCRIPT|STYLE|LINK)$/.test(el.tagName)) return;
      if (getComputedStyle(el).position !== 'fixed') return;
      el.style.zoom = '';
      if (Z && el.getBoundingClientRect().width > w * 0.5) return;
      el.style.zoom = Z;
    });
  }
  function fit() {
    var w = window.innerWidth;
    var sentuh = window.matchMedia && window.matchMedia('(pointer:coarse)').matches;
    if (sentuh && w >= 700 && w <= 1400) {
      Z = (w / BASE).toFixed(3);
      app.style.maxWidth = BASE + 'px';
      app.style.zoom = Z;
    } else {
      Z = '';
      app.style.zoom = '';
      app.style.maxWidth = '';
    }
    fixedFit();
  }
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', fit);
  window.addEventListener('pageshow', fit);

  function keAtas() {
    window.scrollTo(0, 0);
    app.scrollTop = 0;
  }

  var PICK = { view: 'pick', cur: null, tab: 'home', det: null, mhs: null };

  function snap() {
    return {
      view: view,
      cur: (S && S.cur) || null,
      tab: tab,
      det: det || null,
      mhs: mhs || null
    };
  }
  function key(o) { return JSON.stringify(o); }

  var hk = key(snap());
  history.replaceState(snap(), '');

  window.addEventListener('popstate', function (e) {
    var s = e.state || PICK;
    if (s.view === 'main') {
      var ada = (S.classes || []).some(function (k) { return k.id === s.cur; });
      if (!admin || !ada) s = PICK;
    }
    view = s.view;
    S.cur = s.cur;
    tab = s.tab;
    det = s.det;
    mhs = s.mhs;
    sel = null;
    armed = null;
    login = false;
    hk = key(snap());
    keAtas();
    render();
  });

  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-act="back"]') : null;
    if (b && app.contains(b)) {
      e.stopPropagation();
      e.preventDefault();
      history.back();
    }
  }, true);

  function toast(m) {
    var t = document.createElement('div');
    t.className = 'toast';
    t.textContent = m;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2600);
  }

  function addDeleteCard() {
    if (view !== 'main' || tab !== 'set' || det || !admin) return;
    var c = cls();
    var pad = app.querySelector('.pad');
    if (!c || !pad || document.getElementById('dn')) return;

    var box = document.createElement('div');
    box.className = 'card';

    var t = document.createElement('div');
    t.className = 'nm';
    t.textContent = 'Hapus kelas';

    var info = document.createElement('div');
    info.className = 'mu';
    info.style.margin = '6px 0';
    info.textContent = 'Kelas ini: ' + c.name + ' (' + c.members.length +
      ' mahasiswa, ' + c.tx.length + ' transaksi). Penghapusan tidak bisa dibatalkan. ' +
      'Ketik nama kelas untuk konfirmasi.';

    var inp = document.createElement('input');
    inp.id = 'dn';
    inp.placeholder = 'Ketik nama kelas';

    var btn = document.createElement('button');
    btn.className = 'd full';
    btn.style.marginTop = '6px';
    btn.textContent = 'Hapus kelas ini';
    btn.onclick = function () {
      var k = cls();
      if (!admin || !k) return;
      if (inp.value.trim().toLowerCase() !== k.name.trim().toLowerCase()) {
        toast('Nama kelas tidak cocok.');
        return;
      }
      S.classes = S.classes.filter(function (x) { return x.id !== k.id; });
      S.cur = null;
      view = 'pick';
      tab = 'home';
      det = null;
      sel = null;
      armed = null;
      msg = 'Kelas dihapus.';
      save();
      render();
    };

    box.appendChild(t);
    box.appendChild(info);
    box.appendChild(inp);
    box.appendChild(btn);
    pad.appendChild(box);
  }

  var MAP = [
    [/Blok terbaru/g, 'Transaksi terbaru'],
    [/Semua blok/g, 'Semua transaksi'],
    [/^Blok #/, 'Transaksi #'],
    [/Yakin hapus blok ini\?/g, 'Yakin hapus transaksi ini?'],
    [/Hapus blok/g, 'Hapus transaksi'],
    [/Belum ada blok\./g, 'Belum ada transaksi.'],
    [/^Blok milik /, 'Transaksi '],
    [/^Blok$/, 'Riwayat']
  ];

  function bersih() {

    var w = document.createTreeWalker(app, NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = w.nextNode())) {
      var o = n.nodeValue, t = o;
      for (var i = 0; i < MAP.length; i++) t = t.replace(MAP[i][0], MAP[i][1]);
      if (t !== o) n.nodeValue = t;
    }

    var s = app.querySelector('#srch');
    if (s) s.placeholder = 'Cari nama, NIM, atau keterangan';

    app.querySelectorAll('.kv').forEach(function (r) {
      var l = r.firstElementChild;
      /* layar detail publik (.pubv) memang menampilkan hash, jangan dibuang */
      if (l && /^Hash/.test(l.textContent) && !r.closest('.pubv')) r.remove();
    });

    app.querySelectorAll('b').forEach(function (b) {
      if (/^Rantai blok/.test(b.textContent)) {
        var cd = b.closest('.card');
        if (cd) cd.remove();
      }
    });

    var v = app.querySelector('[data-act="verify"]');
    if (v) v.remove();

    var sn = app.querySelector('.st.n');
    if (sn) {
      var lab = sn.querySelector('.mu'), vl = sn.querySelector('.v');
      if (lab && /Blok/.test(lab.textContent)) lab.textContent = 'Mahasiswa';
      if (vl && vl.textContent.indexOf('·') > -1) {
        vl.textContent = vl.textContent.split('·')[1].trim();
      }
    }

    app.querySelectorAll('.flow span').forEach(function (sp) {
      if (/^Blok\b/.test(sp.textContent)) sp.remove();
    });
  }

  new MutationObserver(function (muts) {
    muts.forEach(function (m) {
      m.addedNodes.forEach(function (nd) {
        if (nd.classList && nd.classList.contains('toast')) {
          nd.textContent = nd.textContent.replace('Blok dihapus.', 'Transaksi dihapus.');
        }
      });
    });
    fixedFit();
  }).observe(document.body, { childList: true });

  new MutationObserver(function () {
    var s = snap(), k = key(s);
    if (k !== hk) {
      var p = JSON.parse(hk);
      var hanyaTab = p.view === s.view && p.cur === s.cur &&
        key(p.det) === key(s.det) && key(p.mhs) === key(s.mhs);
      if (hanyaTab) history.replaceState(s, '');
      else history.pushState(s, '');
      hk = k;
      keAtas();
    }
    bersih();
    addDeleteCard();
  }).observe(app, { childList: true });

  bersih();
})();
