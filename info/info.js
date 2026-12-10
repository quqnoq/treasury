/* Dipakai semua halaman info/: ikut tema yang dipilih di aplikasi, dan rapikan tampilan
   saat Chrome HP memakai "Situs desktop". Dimuat di <head> supaya tidak berkedip. */
(function () {
  var d = document.documentElement;

  /* Tema: sama dengan app.js (kunci 'kaskelas.v2', bawaan 'light') */
  function tema() {
    var t = 'light';
    try {
      var s = JSON.parse(localStorage.getItem('kaskelas.v2'));
      if (s && s.theme) t = s.theme;
    } catch (e) {}
    if (t === 'dark' || t === 'light') d.setAttribute('data-theme', t);
    else d.removeAttribute('data-theme');
  }
  tema();
  /* kembali lewat tombol back / tab lain mengganti tema */
  window.addEventListener('pageshow', tema);
  window.addEventListener('storage', function (e) { if (e.key === 'kaskelas.v2') tema(); });

  /* Mode "Situs desktop" di HP/tablet: layar dianggap ~980px, jadi teks kecil di tengah.
     Perbesar isi supaya pas selebar layar, seperti nav.js di halaman utama. */
  var BASE = 480;
  function fit() {
    var m = document.querySelector('main');
    if (!m) return;
    var w = window.innerWidth;
    var sentuh = window.matchMedia && window.matchMedia('(pointer:coarse)').matches;
    if (sentuh && w >= 700 && w <= 1400) {
      m.style.maxWidth = BASE + 'px';
      m.style.zoom = (w / BASE).toFixed(3);
    } else {
      m.style.maxWidth = '';
      m.style.zoom = '';
    }
  }
  document.addEventListener('DOMContentLoaded', fit);
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', fit);
  window.addEventListener('pageshow', fit);
})();
