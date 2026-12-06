(function () {
  var app = document.getElementById('app');
  if (!app || typeof render !== 'function') return;

  var ST = {};
  var MS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var pend = {};

  function stOf(sc) {
    return ST[sc] || (ST[sc] = { zoom: 'all', grp: 'month', kls: '*', pg: 0 });
  }
  function p2(n) { return (n < 10 ? '0' : '') + n; }

  // Kode kelas dinormalkan ke format classes.csv: "SI A1 S" (spasi, huruf besar).
  // Data lama bertitik/strip (SI.A1.S, SI-A1-S) otomatis terbaca sama.
  function normK(k) {
    return String(k || '').toUpperCase().replace(/[._\-]+/g, ' ')
      .replace(/[^A-Z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
  }

  function code(k) {
    var w = String(k.name || '').trim().split(/\s+/).filter(Boolean);
    if (w.length > 1) return w.map(function (x) { return x[0]; }).join('').slice(0, 3).toUpperCase();
    return (w[0] || '?').slice(0, 3).toUpperCase();
  }
  function trim1(v) { return String(Math.round(v * 10) / 10).replace('.', ','); }
  function compact(n) {
    var a = Math.abs(n), s = n < 0 ? '-' : '';
    if (a >= 1e9) return s + trim1(a / 1e9) + 'M';
    if (a >= 1e6) return s + trim1(a / 1e6) + 'jt';
    if (a >= 1e3) return s + Math.round(a / 1e3) + 'rb';
    return s + Math.round(a);
  }
  function axisLab(d, g) {
    if (g === 'year') return '' + d.getFullYear();
    if (g === 'month') return MS[d.getMonth()] + ' ' + String(d.getFullYear()).slice(2);
    return p2(d.getDate()) + ' ' + MS[d.getMonth()];
  }
  function longLab(d, g) {
    if (g === 'year') return '' + d.getFullYear();
    if (g === 'month') return MS[d.getMonth()] + ' ' + d.getFullYear();
    return (g === 'week' ? 'Mgg ' : '') + p2(d.getDate()) + ' ' + MS[d.getMonth()] + ' ' + d.getFullYear();
  }

  function gather(sc) {
    var ks = sc === 'all' ? S.classes : S.classes.filter(function (k) { return k.id === sc; });
    var out = [];
    ks.forEach(function (k) {
      var mm = {};
      k.members.forEach(function (m) { mm[m.id] = m; });
      k.tx.forEach(function (x, i) {
        var m = x.m ? mm[x.m] : null;
        out.push({
          x: x, k: k, i: i, m: m, d: new Date(x.d),
          v: x.t === 'in' ? x.n : -x.n,
          nim: m ? (m.nim || String(m.id).toUpperCase()) : '',
          par: normK(m && m.k)
        });
      });
    });
    return out;
  }
  function filt(items, sc, st) {
    if (sc === 'all' || st.kls === '*') return items;
    return items.filter(function (z) { return z.x.t === 'in' && z.par === st.kls; });
  }

  var UP = { day: 'week', week: 'month', month: 'year' };
  var SPAN = { year: 365, month: 31, week: 7, day: 1 };
  function bstart(d, g) {
    var y = d.getFullYear(), m = d.getMonth(), t = d.getDate();
    if (g === 'year') return new Date(y, 0, 1);
    if (g === 'month') return new Date(y, m, 1);
    if (g === 'week') return new Date(y, m, t - ((d.getDay() + 6) % 7));
    return new Date(y, m, t);
  }
  function bnext(b, g) {
    var y = b.getFullYear(), m = b.getMonth(), t = b.getDate();
    if (g === 'year') return new Date(y + 1, 0, 1);
    if (g === 'month') return new Date(y, m + 1, 1);
    if (g === 'week') return new Date(y, m, t + 7);
    return new Date(y, m, t + 1);
  }
  function mkSeries(items, zoom, grp) {
    if (!items.length) return null;
    var ev = items.slice().sort(function (a, b) { return a.d - b.d; });
    var now = new Date(), last = ev[ev.length - 1].d, endD = last > now ? last : now;
    var startD = zoom === 'all' ? ev[0].d : new Date(endD.getTime() - SPAN[zoom] * 864e5);
    var base = 0, w = [];
    ev.forEach(function (z) { if (z.d < startD) base += z.v; else w.push(z); });
    var g = grp, pts, b, stop;
    for (;;) {
      pts = [];
      b = bstart(startD, g);
      stop = bstart(endD, g);
      while (b <= stop && pts.length < 1000) { pts.push({ t0: b }); b = bnext(b, g); }
      if (pts.length <= 400 || !UP[g]) break;
      g = UP[g];
    }
    var j = 0, cur = base;
    pts.forEach(function (p, i) {
      var nx = i + 1 < pts.length ? pts[i + 1].t0 : null;
      while (j < w.length && (!nx || w[j].d < nx)) cur += w[j++].v;
      p.bal = cur;
    });
    return { pts: pts, grp: g };
  }

  function chartHtml(sr) {
    var W = 320, H = 150, L = 42, R = 8, T = 10, B = 22;
    var pts = sr.pts, n = pts.length, g = sr.grp;
    var mx = 0, mi = 0;
    pts.forEach(function (p) { if (p.bal > mx) mx = p.bal; if (p.bal < mi) mi = p.bal; });
    var flat = mx === 0 && mi === 0;
    if (mx === mi) mx = mi + 1;
    var rg = mx - mi, ih = H - T - B, bw = (W - L - R) / n;
    function Y(v) { return +(T + (1 - (v - mi) / rg) * ih).toFixed(1); }
    function X(i) { return +(L + i * bw).toFixed(1); }
    var y0 = Y(0), area = 'M' + X(0) + ' ' + y0, top = '';
    pts.forEach(function (p, i) {
      var y = Y(p.bal);
      area += 'L' + X(i) + ' ' + y + 'L' + X(i + 1) + ' ' + y;
      top += (i ? 'L' : 'M') + X(i) + ' ' + y + 'L' + X(i + 1) + ' ' + y;
    });
    area += 'L' + X(n) + ' ' + y0 + 'Z';

    var grid = '';
    (flat ? [0] : [mx, (mx + mi) / 2, mi]).forEach(function (v) {
      var y = Y(v);
      grid += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '" stroke="currentColor" stroke-opacity=".14"/>' +
        '<text x="' + (L - 4) + '" y="' + (y + 3) + '" text-anchor="end" font-size="9" fill="currentColor" fill-opacity=".6">' + compact(v) + '</text>';
    });

    var idx = [];
    for (var q = 0; q < 4; q++) {
      var ix = Math.round(q * (n - 1) / 3);
      if (idx.indexOf(ix) < 0) idx.push(ix);
    }
    var labs = '';
    idx.forEach(function (i, k) {
      var an = n === 1 ? 'middle' : (k === 0 ? 'start' : (k === idx.length - 1 ? 'end' : 'middle'));
      labs += '<text x="' + (+(L + (i + 0.5) * bw).toFixed(1)) + '" y="' + (H - 6) + '" text-anchor="' + an +
        '" font-size="9" fill="currentColor" fill-opacity=".6">' + esc(axisLab(pts[i].t0, g)) + '</text>';
    });

    var hit = '';
    if (n <= 150) {
      pts.forEach(function (p, i) {
        hit += '<rect x="' + X(i) + '" y="' + T + '" width="' + (+bw.toFixed(1)) + '" height="' + ih +
          '" fill="transparent" data-dcr="pt" data-lab="' + esc(longLab(p.t0, g)) + '" data-val="' + esc(rp(p.bal)) + '"/>';
      });
    }
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block" role="img" aria-label="Grafik saldo">' +
      grid + '<path d="' + area + '" fill="var(--ac)" fill-opacity=".22"/>' +
      '<path d="' + top + '" fill="none" stroke="var(--ac)" stroke-width="1.6" stroke-linejoin="round"/>' +
      labs + hit + '</svg>';
  }

  function chip(a, v, label, on) {
    return '<span role="button" tabindex="0" data-dcr="' + a + '" data-v="' + esc(v) + '" style="display:inline-block;padding:3px 9px;margin:0 4px 4px 0;border-radius:6px;font-size:12px;cursor:pointer;border:1px solid ' +
      (on ? 'var(--ac);background:var(--ac);color:#fff' : 'rgba(128,128,128,.35)') + '">' + label + '</span>';
  }
  function kodes(k) {
    var o = {};
    k.members.forEach(function (m) { var v = normK(m.k); if (v) o[v] = 1; });
    return Object.keys(o).sort();
  }
  function fixK(sc, st) {
    if (sc === 'all' || st.kls === '*') return;
    var k = S.classes.find(function (c) { return c.id === sc; });
    if (!k || kodes(k).indexOf(st.kls) < 0) st.kls = '*';
  }
  function klsRow(sc, st) {
    if (sc === 'all') return '';
    var k = S.classes.find(function (c) { return c.id === sc; });
    var ks = k ? kodes(k) : [];
    if (!ks.length) return '';
    return '<div class="mu sm">Kelas</div><div>' + ['*'].concat(ks).map(function (v) {
      return chip('kls', v, v === '*' ? 'Semua' : esc(v), st.kls === v);
    }).join('') + '</div>';
  }

  function drawChart(el, sc) {
    var st = stOf(sc);
    fixK(sc, st);
    var sr = mkSeries(filt(gather(sc), sc, st), st.zoom, st.grp);
    var h = '<div class="row sp"><b>' + (sc === 'all' ? 'Saldo seluruh dana' : 'Saldo dari waktu ke waktu') + '</b></div>' + klsRow(sc, st) +
      '<div class="mu sm" style="margin-top:6px">Zoom</div><div>' +
      [['all', 'Semua'], ['year', 'Tahun'], ['month', 'Bulan'], ['week', 'Minggu'], ['day', 'Hari']].map(function (z) {
        return chip('zoom', z[0], z[1], st.zoom === z[0]);
      }).join('') + '</div>';
    if (!sr) {
      h += '<div class="empty">Belum ada transaksi.</div>';
    } else {
      var lp = sr.pts[sr.pts.length - 1];
      h += chartHtml(sr) + '<div class="mu sm" data-cap style="text-align:center;margin:2px 0 8px">' +
        esc(longLab(lp.t0, sr.grp)) + ' · ' + esc(rp(lp.bal)) + '</div>';
    }
    h += '<div class="mu sm">Per</div><div>' +
      [['year', 'Tahun'], ['month', 'Bulan'], ['week', 'Minggu'], ['day', 'Hari']].map(function (z) {
        return chip('grp', z[0], z[1], (sr ? sr.grp : st.grp) === z[0]);
      }).join('') + '</div>';
    el.innerHTML = h;
  }

  function rowHtml(z, sc) {
    var isIn = z.x.t === 'in';
    var kl = z.par || (sc === 'all' ? code(z.k) : '–');
    var left = isIn
      ? '<span style="flex:1;min-width:0;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;color:var(--ac);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(z.nim || '—') + '</span>'
      : '<span style="flex:1;min-width:0;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(z.x.note || 'Pengeluaran') + '</span>';
    var act = sc === 'all'
      ? (admin ? ' data-dcr="gotx" data-c="' + esc(z.k.id) + '" data-id="' + esc(z.x.id) + '"' : '')
      : ' data-act="txdet" data-id="' + esc(z.x.id) + '"';
    return '<div' + act + ' style="display:flex;gap:6px;align-items:center;padding:9px 0;border-top:1px solid rgba(128,128,128,.18);' + (act ? 'cursor:pointer' : '') + '">' +
      left + '<span style="width:66px;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(kl) + '</span>' +
      '<span class="' + (isIn ? 'in' : 'out') + '" style="width:84px;text-align:right;font-size:13px">' + (isIn ? '+' : '−') + esc(rp(z.x.n)) + '</span>' +
      '<span class="mu sm" style="width:80px;text-align:right">' + esc(tgl(z.x.d)) + '</span></div>';
  }

  function hasChart(sc) {
    return Array.prototype.some.call(app.querySelectorAll('[data-dcr-mount]'), function (e) {
      return e.getAttribute('data-kind') === 'chart' && e.getAttribute('data-scope') === sc;
    });
  }

  function drawList(el, sc) {
    var st = stOf(sc), per = +el.getAttribute('data-per') || 8;
    fixK(sc, st);
    var items = filt(gather(sc), sc, st).sort(function (a, b) { return (b.d - a.d) || (b.i - a.i); });
    var n = items.length, pages = Math.max(1, Math.ceil(n / per));
    if (st.pg >= pages) st.pg = pages - 1;
    if (st.pg < 0) st.pg = 0;
    var a = st.pg * per, h = hasChart(sc) ? '' : klsRow(sc, st);
    h += '<div style="display:flex;gap:6px;padding:4px 0 6px;font-size:12px" class="mu"><span style="flex:1">NIM</span><span style="width:66px">' +
      (sc === 'all' ? 'Jur' : 'Kls') + '</span><span style="width:84px;text-align:right">Jumlah</span><span style="width:80px;text-align:right">Tanggal</span></div>';
    if (!n) h += '<div class="empty">Belum ada transaksi.</div>';
    else h += items.slice(a, a + per).map(function (z) { return rowHtml(z, sc); }).join('');
    h += '<div class="row sp" style="margin-top:8px;align-items:center"><span class="mu sm">Menampilkan ' + (n ? a + 1 : 0) + '–' + Math.min(a + per, n) + ' dari ' + n + '</span><span>' +
      (st.pg > 0 ? chip('pg', '-1', '‹ Sebelumnya', false) : '') +
      (st.pg < pages - 1 ? chip('pg', '1', 'Berikutnya ›', false) : '') + '</span></div>';
    el.innerHTML = h;
  }

  function draw(el) {
    try {
      var sc = el.getAttribute('data-scope');
      if (el.getAttribute('data-kind') === 'chart') drawChart(el, sc);
      else drawList(el, sc);
    } catch (e) { console.error('dcr', e); }
  }
  function drawAll() {
    Array.prototype.forEach.call(app.querySelectorAll('[data-dcr-mount]'), draw);
  }
  function redrawScope(sc) {
    Array.prototype.forEach.call(app.querySelectorAll('[data-dcr-mount]'), function (e) {
      if (e.getAttribute('data-scope') === sc) draw(e);
    });
  }
  function setMount(el, kind, sc, per) {
    if (!el || !el.classList || !el.classList.contains('card')) return;
    el.setAttribute('data-dcr-mount', '');
    el.setAttribute('data-kind', kind);
    el.setAttribute('data-scope', sc);
    el.setAttribute('data-per', per);
    el.innerHTML = '';
  }

  function mountPick(tiles) {
    if (app.querySelector('[data-dcr-mount]')) return;
    var note = tiles.nextElementSibling || tiles;
    var f = document.createDocumentFragment();
    function add(tag, txt, kind) {
      var e = document.createElement(tag);
      if (txt) e.textContent = txt;
      if (kind) {
        e.className = 'card';
        e.setAttribute('data-dcr-mount', '');
        e.setAttribute('data-kind', kind);
        e.setAttribute('data-scope', 'all');
        e.setAttribute('data-per', '8');
      }
      f.appendChild(e);
    }
    add('h2', 'Grafik saldo');
    add('div', '', 'chart');
    add('h2', 'Transaksi terbaru');
    add('div', '', 'list');
    note.parentNode.insertBefore(f, note.nextSibling);
  }

  function maskDetail(c) {
    if (!det || det.k !== 'tx') return;
    var x = c.tx.find(function (t) { return t.id === det.id; });
    if (!x) return;
    var m = x.m ? c.members.find(function (z) { return z.id === x.m; }) : null;
    Array.prototype.forEach.call(app.querySelectorAll('.kv'), function (r) {
      var l = r.firstElementChild, v = r.lastElementChild;
      if (!l || !v) return;
      var t = l.textContent.trim();
      if (t === 'Keterangan' && x.t === 'in') v.textContent = 'Iuran ' + x.w + ' minggu';
      if (t === 'Mahasiswa' && m) (v.querySelector('button') || v).textContent = m.nim || String(m.id).toUpperCase();
    });
  }

  function setParalel(c) {
    var ta = app.querySelector('#bm');
    if (ta) {
      ta.placeholder = 'Budi Santoso, 2301001, SI A1 S\nSiti Aisyah, 2301002, SI A1 M';
      var lab = ta.previousElementSibling;
      if (lab && /Tempel daftar/.test(lab.textContent)) {
        lab.textContent = 'Tempel daftar, satu per baris: Nama, NIM, Kode kelas (mis. SI A1 S). NIM dan kode boleh dikosongkan.';
      }
      var dl = document.createElement('datalist');
      dl.id = 'dcr-kd';
      dl.innerHTML = kodes(c).map(function (v) { return '<option value="' + esc(v) + '">'; }).join('');
      ta.parentNode.appendChild(dl);
    }
    Array.prototype.forEach.call(app.querySelectorAll('[data-act="delm"]'), function (b) {
      var id = b.getAttribute('data-id');
      var m = c.members.find(function (z) { return z.id === id; });
      if (!m) return;
      var s = document.createElement('input');
      s.setAttribute('data-dcr-par', id);
      s.setAttribute('list', 'dcr-kd');
      s.setAttribute('maxlength', '12');
      s.setAttribute('aria-label', 'Kode kelas');
      s.placeholder = 'SI A1 S';
      s.value = normK(m.k);
      s.style.cssText = 'width:110px;margin:0 6px 0 0;padding:4px 6px;font-size:13px;font-family:ui-monospace,Menlo,Consolas,monospace';
      b.parentNode.insertBefore(s, b);
    });
  }

  function applyPend() {
    var c = cls();
    if (!c) return;
    var ch = 0;
    c.members.forEach(function (m) {
      var k = (m.name + '|' + (m.nim || '')).toLowerCase();
      if (!m.k && pend[k]) { m.k = pend[k]; ch = 1; }
    });
    if (ch) { pend = {}; save(); }
  }

  function enhance() {
    var tiles = app.querySelector('.tiles');
    if (tiles) {
      mountPick(tiles);
    } else if (view === 'main') {
      var c = cls(), pad = app.querySelector('.pad');
      if (!c || !pad) return;
      if (det) maskDetail(c);
      else if (tab === 'home') {
        var sr = app.querySelector('#sr');
        setMount(sr && sr.nextElementSibling, 'chart', c.id, 8);
        setMount(pad.lastElementChild, 'list', c.id, 8);
      } else if (tab === 'blok') {
        setMount(pad.lastElementChild, 'list', c.id, 20);
      } else if (tab === 'set') {
        setParalel(c);
      }
    }
    drawAll();
  }

  function onClick(e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-dcr]') : null;
    if (!el || !app.contains(el)) return;
    var a = el.getAttribute('data-dcr'), v = el.getAttribute('data-v');
    var host = el.closest('[data-dcr-mount]');
    if (a === 'gotx') {
      if (!admin) return;
      S.cur = el.getAttribute('data-c');
      view = 'main'; tab = 'blok'; win = 0; armed = null; sel = null;
      det = { k: 'tx', id: el.getAttribute('data-id') };
      render();
      return;
    }
    if (!host) return;
    if (a === 'pt') {
      var cap = host.querySelector('[data-cap]');
      if (cap) cap.textContent = el.getAttribute('data-lab') + ' · ' + el.getAttribute('data-val');
      return;
    }
    var sc = host.getAttribute('data-scope'), st = stOf(sc);
    if (a === 'zoom') st.zoom = v;
    else if (a === 'grp') st.grp = v;
    else if (a === 'kls') { st.kls = v; st.pg = 0; }
    else if (a === 'pg') st.pg = Math.max(0, st.pg + (+v));
    redrawScope(sc);
  }
  app.addEventListener('click', onClick);
  app.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.getAttribute && e.target.getAttribute('data-dcr')) {
      e.preventDefault();
      onClick(e);
    }
  });
  app.addEventListener('change', function (e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    var id = t.getAttribute('data-dcr-par');
    if (id === null) return;
    var c = cls();
    var m = c && c.members.find(function (z) { return z.id === id; });
    if (!m) return;
    var v = normK(t.value).slice(0, 12);
    t.value = v;
    if (v) m.k = v; else delete m.k;
    save();
  });
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-act="bulk"]') : null;
    var ta = document.getElementById('bm');
    if (!b || !ta) return;
    ta.value.split('\n').forEach(function (l) {
      var p = l.split(/[,;\t]/).map(function (s) { return s.trim(); });
      var kk = normK(p[2]);
      if (p[0] && /^[A-Z0-9 ]{2,12}$/.test(kk)) pend[(p[0] + '|' + (p[1] || '')).toLowerCase()] = kk;
    });
  }, true);

  var _render = render;
  render = async function () {
    var r = await _render.apply(this, arguments);
    try { applyPend(); enhance(); } catch (e) { console.error('dcr', e); }
    return r;
  };

  window.__dcr = { mkSeries: mkSeries, chartHtml: chartHtml, gather: gather, normK: normK };
  try { enhance(); } catch (e) { console.error('dcr', e); }
})();
