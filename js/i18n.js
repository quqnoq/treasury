(function () {
  var KEY = 'kaskelas.v2';

  var en = {
    'Kas Treasury - Transparansi Kas Kelas Mahasiswa': 'Kas Treasury - Transparent University Class Funds',
    'Kas Seluruh Kelas': 'All Class Funds',
    'Saldo': 'Balance',
    'Pemasukan': 'Income',
    'Pengeluaran': 'Expense',
    'Kurs per US$': 'Exchange rate per US$',
    'Prodi': 'Program',
    'Nama': 'Name',
    'Mhs': 'Students',
    'Riwayat transaksi': 'Transaction history',
    'Ketuk transaksi untuk memeriksa hash.': 'Tap a transaction to check its hash.',
    'dari': 'of',
    'baris': 'rows',
    'per halaman': 'per page',
    'Baris per halaman': 'Rows per page',
    'Grafik muncul setelah ada transaksi.': 'The chart appears after transactions.',
    'Saldo dari waktu ke waktu': 'Balance over time',
    'Transaksi': 'Transactions',
    'Hari': 'Day',
    'Minggu': 'Week',
    'Bulan': 'Month',
    'Beranda': 'Home',
    'Cara bayar': 'How to pay',
    'Voting': 'Voting',
    'Keamanan dan verifikasi': 'Security and verification',
    'Privasi': 'Privacy',
    'Ketentuan layanan': 'Terms of service',
    'Tentang': 'About',
    'Bahasa': 'Language',
    'Indonesia': 'Indonesia',
    'English': 'English',
    'Tema': 'Theme',
    'Otomatis': 'Automatic',
    'Terang': 'Light',
    'Gelap': 'Dark',
    'Keluar': 'Logout',
    'Masuk admin': 'Admin login',
    'Keluar admin': 'Admin logout',
    'Akun bendahara': 'Treasurer accounts',
    'Cari': 'Search',
    'Cari ID atau keterangan': 'Search ID or description',
    'Admin': 'Admin',
    'Total seluruh dana': 'Total funds',
    'Kelas': 'Classes',
    'Mahasiswa': 'Students',
    'Blok': 'Transactions',
    'mhs': 'students',
    'Ketuk kelasmu untuk bayar iuran.': 'Tap your class to pay dues.',
    'Mode admin aktif. Ketuk kelas untuk mengelola.': 'Admin mode active. Tap a class to manage.',
    'Kelas ini': 'This class',
    'Belum tersedia': 'Unavailable',
    'Tambah kelas': 'Add class',
    'Buat kelas baru': 'Create new class',
    'NAMA KELAS, MIS. SISTEM INFORMASI': 'CLASS NAME, E.G. INFORMATION SYSTEM',
    'Iuran per minggu, mis. 5000': 'Weekly dues, e.g. 5000',
    'Nama penerima QRIS (bendahara)': 'QRIS recipient name (treasurer)',
    'Bulan mulai iuran': 'First month of dues',
    'Buat kelas': 'Create class',
    'Kurs dolar': 'US dollar exchange rate',
    'Simpan kurs manual': 'Save manual rate',
    'Ambil kurs otomatis': 'Get automatic rate',
    'Pulihkan backup': 'Restore backup',
    'Pilih kelas dan namamu, lalu scan QRIS kelas.': 'Choose your class and name, then scan the class QRIS.',
    'Masukkan NIM atau nama': 'Enter student ID or name',
    'Dana kelas': 'Class funds',
    'Pembayaran': 'Payment',
    'Pilih nama lain': 'Choose another name',
    'Belum bayar': 'Not paid',
    'minggu': 'weeks',
    'Belum ada kelas di perangkat ini.': 'No classes available on this device.',
    'QRIS kelas belum diunggah.': 'The class QRIS has not been uploaded.',
    'Minta bendahara mengunggahnya di Setelan.': 'Ask the treasurer to upload it in Settings.',
    'QRIS diblokir': 'QRIS blocked',
    'Penerima resmi': 'Official recipient',
    'Cocokkan nama penerima saat scan. Hash terverifikasi': 'Check the recipient name when scanning. Hash verified',
    'Cari': 'Search',
    'Transaksi': 'Transactions',
    'Hari': 'Day',
    'Minggu': 'Week',
    'Bulan': 'Month',
    'Tanggal': 'Date',
    'Mulai': 'Start',
    'Trx': 'Tx',
    'Bersih': 'Net',
    'Umur': 'Age',
    'Terbaru': 'Newest',
    'Lebih baru': 'Newer',
    'Lebih lama': 'Older',
    'Terlama': 'Oldest',
    'Belum ada transaksi.': 'No transactions yet.',
    'Pemasukan': 'Income',
    'Pengeluaran': 'Expense',
    'Jumlah': 'Amount',
    'Keterangan': 'Description',
    'Waktu': 'Time',
    'Kembali': 'Back',
    'Simpan': 'Save',
    'Batal': 'Cancel',
    'Hapus': 'Delete',
    'Setelan': 'Settings',
    'Riwayat': 'History',
    'Ringkasan': 'Summary',
    'Pembayaran': 'Payment',
    'Masuk': 'Login',
    'PIN': 'PIN',
    'Masukkan PIN bendahara.': 'Enter the treasurer PIN.',
    'PIN pertama ini dipakai untuk masuk admin (minimal 4 angka).': 'This first PIN is used to log in as admin (at least 4 digits).',
    'Ulangi PIN': 'Repeat PIN',
    'Simpan PIN dan masuk': 'Save PIN and login',
    'Buat PIN admin': 'Create admin PIN',
    'Masuk admin': 'Admin login'
  };

  var id = {};
  Object.keys(en).forEach(function (text) { id[en[text]] = text; });

  function readState() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }

  function language() {
    var s = readState();
    return s.lang === 'en' ? 'en' : 'id';
  }

  function translateText(text) {
    var lang = language();
    if (lang === 'en') {
      if (en[text]) return en[text];
      var changed = text;
      Object.keys(en).sort(function (a, b) { return b.length - a.length; }).forEach(function (source) {
        changed = changed.split(source).join(en[source]);
      });
      return changed;
    }
    return id[text] || text;
  }

  function apply(root) {
    if (!root) root = document;
    var lang = language();
    document.documentElement.lang = lang;
    if (lang === 'en' && document.title === 'Kas Treasury - Transparansi Kas Kelas Mahasiswa') {
      document.title = 'Kas Treasury - Transparent University Class Funds';
    } else if (lang === 'id' && document.title === 'Kas Treasury - Transparent University Class Funds') {
      document.title = 'Kas Treasury - Transparansi Kas Kelas Mahasiswa';
    }

    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    var node;
    while ((node = walker.nextNode())) {
      if (!node.nodeValue || !node.nodeValue.trim()) continue;
      var old = node.nodeValue;
      var trimmed = old.trim();
      var translated = translateText(trimmed);
      if (translated !== trimmed) node.nodeValue = old.replace(trimmed, translated);
    }

    root.querySelectorAll && root.querySelectorAll('[placeholder],[aria-label],[title]').forEach(function (el) {
      ['placeholder', 'aria-label', 'title'].forEach(function (attr) {
        var value = el.getAttribute(attr);
        if (value) {
          var translated = translateText(value);
          if (translated !== value) el.setAttribute(attr, translated);
        }
      });
    });
  }

  function setLanguage(lang) {
    lang = lang === 'en' ? 'en' : 'id';
    var s = readState();
    s.lang = lang;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
    if (window.S) window.S.lang = lang;
    apply(document);
  }

  window.TreasuryI18n = {
    apply: apply,
    getLanguage: language,
    setLanguage: setLanguage,
    translate: translateText
  };

  document.addEventListener('DOMContentLoaded', function () { apply(document); });

  var timer = 0;
  if (window.MutationObserver) {
    var observer = new MutationObserver(function () {
      clearTimeout(timer);
      timer = setTimeout(function () { apply(document); }, 20);
    });
    observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  }

  apply(document);
})();
