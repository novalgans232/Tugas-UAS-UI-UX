/*
 * SIM Kos & Kontrakan - inti aplikasi (HTML + JavaScript, tanpa backend)
 * - DB      : penyimpanan data di localStorage (pengganti MySQL pada versi PHP)
 * - Auth    : login sederhana (pengganti session PHP)
 * - Layout  : navbar + sidebar + footer disisipkan otomatis ke setiap halaman
 * - crud()  : membuat halaman data + form tambah/ubah/hapus dari satu konfigurasi
 */
(function (w) {
  'use strict';

  var KEY = 'kos_db_v1';
  var SESS = 'kos_session_v1';
  var mem = {};

  /* ---------- penyimpanan (localStorage, dengan cadangan di memori) ---------- */
  function sGet(k) { try { return localStorage.getItem(k); } catch (e) { return mem[k] || null; } }
  function sSet(k, v) {
    try { localStorage.setItem(k, v); return true; }
    catch (e) { mem[k] = v; return false; }
  }
  function sDel(k) { try { localStorage.removeItem(k); } catch (e) { delete mem[k]; } }

  /* ---------- helper umum ---------- */
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli',
    'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function rupiah(n) { return 'Rp ' + Number(n || 0).toLocaleString('id-ID'); }
  function tgl(iso) {
    if (!iso) return '-';
    var p = String(iso).split('-');
    return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : iso;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hariIni() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function badge(text, kind) { return '<span class="badge badge-' + kind + '">' + esc(text) + '</span>'; }

  function notify(msg, type) {
    var el = document.createElement('div');
    el.className = 'alert alert-' + (type || 'success') + ' kos-toast';
    el.innerHTML = '<i class="fas fa-' + (type === 'danger' ? 'exclamation-circle' : 'check-circle') + ' mr-1"></i> ' + esc(msg);
    document.body.appendChild(el);
    setTimeout(function () { el.style.opacity = '0'; }, 2200);
    setTimeout(function () { el.remove(); }, 2800);
  }

  /* ---------- data awal (contoh) ---------- */
  function seed() {
    var now = new Date();
    var unit = [
      {
        id: 1, nama: 'Kamar A1', jenis: 'Kamar Kos', harga: 850000,
        fasilitas: 'AC, kasur, lemari, KM dalam', status: 'Terisi',
        deskripsi: 'Kamar kos bersih dan nyaman dengan pencahayaan alami, sirkulasi udara baik, cocok untuk karyawan maupun mahasiswa.',
        lokasi: 'Blok A - Lantai 1, dekat area parkir utama',
        ukuran: '3 x 4 m', lantai: 'Lantai 1', kapasitas: '1 Orang', tipePenghuni: 'Campur',
        listrik: 'Token prabayar (air termasuk)', deposit: 'Rp 0 (Tanpa deposit)', minSewa: '1 Bulan',
        peraturan: 'Jam tamu maksimal pukul 22.00\nDilarang merokok di dalam kamar\nMenjaga kebersihan dan ketenangan bersama',
        kontakWa: '081200000002', catatan: 'Akses gerbang 24 jam, dekat minimarket & warung makan.'
      },
      {
        id: 2, nama: 'Kamar A2', jenis: 'Kamar Kos', harga: 850000,
        fasilitas: 'AC, kasur, lemari, KM dalam', status: 'Terisi',
        deskripsi: 'Kamar kos strategis di lantai 1 dengan perabotan lengkap siap pakai dan kamar mandi dalam yang bersih.',
        lokasi: 'Blok A - Lantai 1, menghadap taman',
        ukuran: '3 x 4 m', lantai: 'Lantai 1', kapasitas: '1 Orang', tipePenghuni: 'Campur',
        listrik: 'Token prabayar (air termasuk)', deposit: 'Rp 0 (Tanpa deposit)', minSewa: '1 Bulan',
        peraturan: 'Jam tamu maksimal pukul 22.00\nDilarang merokok di dalam kamar\nMenjaga kebersihan dan ketenangan bersama',
        kontakWa: '081200000002', catatan: 'Lingkungan tenang, cocok untuk bekerja atau kuliah.'
      },
      {
        id: 3, nama: 'Kamar A3', jenis: 'Kamar Kos', harga: 750000,
        fasilitas: 'Kipas angin, kasur, lemari, KM luar', status: 'Terisi',
        deskripsi: 'Pilihan kamar ekonomis dengan ventilasi sejuk, kasur nyaman, dan kamar mandi luar yang rutin dibersihkan.',
        lokasi: 'Blok A - Lantai 1, dekat ruang jemur',
        ukuran: '3 x 3 m', lantai: 'Lantai 1', kapasitas: '1 Orang', tipePenghuni: 'Campur',
        listrik: 'Termasuk listrik & air', deposit: 'Rp 0 (Tanpa deposit)', minSewa: '1 Bulan',
        peraturan: 'Jam tamu maksimal pukul 22.00\nDilarang membawa hewan peliharaan\nMenjaga kebersihan area bersama',
        kontakWa: '081200000002', catatan: 'Tarif hemat sudah termasuk air & listrik standar.'
      },
      {
        id: 4, nama: 'Kamar B1', jenis: 'Kamar Kos', harga: 1000000,
        fasilitas: 'AC, WiFi, kasur, KM dalam, water heater', status: 'Kosong',
        deskripsi: 'Kamar kos tipe eksklusif lebih luas, sudah dilengkapi AC, WiFi cepat, dan water heater di kamar mandi dalam.',
        lokasi: 'Blok B - Lantai 2, view taman hijau',
        ukuran: '3,5 x 4,5 m', lantai: 'Lantai 2', kapasitas: '1 - 2 Orang', tipePenghuni: 'Campur',
        listrik: 'Token prabayar (WiFi & air termasuk)', deposit: 'Rp 250.000', minSewa: '1 Bulan',
        peraturan: 'Jam tamu maksimal pukul 22.00\nDilarang merokok di dalam kamar\nTamu menginap wajib melapor ke pengelola',
        kontakWa: '081200000002', catatan: 'Unit siap huni, bebas banjir, tersedia area parkir motor beratap.'
      },
      {
        id: 5, nama: 'Kamar B2', jenis: 'Kamar Kos', harga: 1000000,
        fasilitas: 'AC, WiFi, kasur, KM dalam, water heater', status: 'Perawatan',
        deskripsi: 'Kamar kos tipe eksklusif lantai 2 dengan fasilitas lengkap AC, WiFi kencang, dan water heater.',
        lokasi: 'Blok B - Lantai 2',
        ukuran: '3,5 x 4,5 m', lantai: 'Lantai 2', kapasitas: '1 - 2 Orang', tipePenghuni: 'Campur',
        listrik: 'Token prabayar (WiFi & air termasuk)', deposit: 'Rp 250.000', minSewa: '1 Bulan',
        peraturan: 'Jam tamu maksimal pukul 22.00\nDilarang merokok di dalam kamar',
        kontakWa: '081200000002', catatan: 'Sedang dilakukan pengecatan ulang & pengecekan AC rutin.'
      },
      {
        id: 6, nama: 'Kontrakan Melati', jenis: 'Rumah Kontrakan', harga: 1800000,
        fasilitas: '2 kamar tidur, 1 KM, dapur, carport', status: 'Terisi',
        deskripsi: 'Rumah kontrakan nyaman untuk pasangan atau keluarga kecil, dilengkapi dapur terpisah dan carport pribadi.',
        lokasi: 'Cluster Melati No. 1, akses jalan mobil',
        ukuran: 'Tipe 45 m²', lantai: '1 Lantai', kapasitas: 'Keluarga (2 - 4 Orang)', tipePenghuni: 'Keluarga',
        listrik: 'Token 1300 VA (air PDAM)', deposit: 'Rp 500.000', minSewa: '3 Bulan',
        peraturan: 'Wajib lapor RT setempat setelah menempati\nMenjaga ketertiban dan kebersihan halaman\nDilarang mengubah struktur bangunan tanpa izin',
        kontakWa: '081200000002', catatan: 'Halaman asri, dekat sekolah, masjid, dan pusat belanja.'
      },
      {
        id: 7, nama: 'Kontrakan Mawar', jenis: 'Rumah Kontrakan', harga: 2200000,
        fasilitas: '3 kamar tidur, 2 KM, dapur, carport', status: 'Kosong',
        deskripsi: 'Rumah kontrakan luas 3 kamar tidur dengan 2 kamar mandi, ruang keluarga lega, dapur bersih, dan carport teduh.',
        lokasi: 'Cluster Mawar No. 2, akses jalan mobil',
        ukuran: 'Tipe 60 m²', lantai: '1 Lantai', kapasitas: 'Keluarga (3 - 5 Orang)', tipePenghuni: 'Keluarga',
        listrik: 'Token 2200 VA (air PDAM)', deposit: 'Rp 500.000', minSewa: '3 Bulan',
        peraturan: 'Wajib lapor RT setempat setelah menempati\nMenjaga ketertiban dan kebersihan lingkungan\nDilarang mengubah struktur bangunan tanpa izin',
        kontakWa: '081200000002', catatan: 'Siap huni, lingkungan hijau & aman dengan gerbang cluster.'
      }
    ];
    var penghuni = [
      { id: 1, nama: 'Budi Santoso', noKtp: '3174010101900001', noHp: '081234567801', pekerjaan: 'Karyawan swasta', idUnit: 1, tglMasuk: '2026-01-05', status: 'Aktif' },
      { id: 2, nama: 'Siti Rahma', noKtp: '3174015202020002', noHp: '081234567802', pekerjaan: 'Mahasiswi', idUnit: 2, tglMasuk: '2026-03-01', status: 'Aktif' },
      { id: 3, nama: 'Andi Pratama', noKtp: '3174011505950003', noHp: '081234567803', pekerjaan: 'Freelancer', idUnit: 3, tglMasuk: '2026-06-10', status: 'Aktif' },
      { id: 4, nama: 'Rina Wulandari', noKtp: '3174014409880004', noHp: '081234567804', pekerjaan: 'Wiraswasta', idUnit: 6, tglMasuk: '2025-11-01', status: 'Aktif' },
      { id: 5, nama: 'Dedi Kurniawan', noKtp: '3174012003920005', noHp: '081234567805', pekerjaan: 'Karyawan swasta', idUnit: 4, tglMasuk: '2025-08-01', status: 'Keluar' }
    ];
    var pembayaran = [], id = 1, metode = ['Transfer', 'Tunai', 'E-Wallet'];
    penghuni.forEach(function (p) {
      if (p.status !== 'Aktif') return;
      var harga = unit.filter(function (u) { return u.id === p.idUnit; })[0].harga;
      for (var m = 5; m >= 0; m--) {
        var d = new Date(now.getFullYear(), now.getMonth() - m, 1);
        var awal = p.tglMasuk.slice(0, 7);
        if (d.getFullYear() + '-' + pad(d.getMonth() + 1) < awal) continue;
        if (m === 0 && (p.id === 3 || p.id === 4)) continue; // contoh tunggakan bulan ini
        pembayaran.push({
          id: id++, idPenghuni: p.id, bulan: d.getMonth() + 1, tahun: d.getFullYear(),
          tglBayar: d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(1 + (p.id * 2 + m) % 7),
          jumlah: harga, metode: metode[(p.id + m) % 3], ket: ''
        });
      }
    });
    var pengguna = [
      { id: 1, nama: 'Administrator', email: 'admin@kos.com', password: 'admin123', noHp: '081200000001', pekerjaan: 'Pengelola', level: 'Admin' },
      { id: 2, nama: 'Pemilik Kos', email: 'pemilik@kos.com', password: 'pemilik123', noHp: '081200000002', pekerjaan: 'Pemilik', level: 'Pemilik' }
    ];
    return { unit: unit, penghuni: penghuni, pembayaran: pembayaran, pengguna: pengguna, pengajuan: [], fasilitasUmum: [] };
  }

  /* ---------- DB ---------- */
  var cache = null;
  function load() {
    if (cache) return cache;
    try {
      var d = JSON.parse(sGet(KEY));
      if (d && d.unit && d.penghuni && d.pembayaran && d.pengguna) {
        if (!Array.isArray(d.pengajuan)) d.pengajuan = [];
        if (!Array.isArray(d.fasilitasUmum)) d.fasilitasUmum = [];
        cache = d;
        return cache;
      }
    } catch (e) { /* abaikan, pakai data awal */ }
    cache = seed();
    save();
    return cache;
  }
  function save() {
    var ok = sSet(KEY, JSON.stringify(cache));
    if (!ok && document.body) {
      notify('Penyimpanan browser penuh. Gunakan gambar lebih kecil atau URL gambar.', 'danger');
    }
    return ok;
  }

  var DB = {
    all: function (t) { return load()[t].slice(); },
    get: function (t, id) {
      return load()[t].filter(function (r) { return r.id === Number(id); })[0] || null;
    },
    insert: function (t, obj) {
      var rows = load()[t];
      var max = rows.reduce(function (a, r) { return Math.max(a, r.id); }, 0);
      obj.id = max + 1;
      rows.push(obj);
      save();
      return obj;
    },
    update: function (t, id, patch) {
      var r = DB.get(t, id);
      if (!r) return null;
      Object.keys(patch).forEach(function (k) { r[k] = patch[k]; });
      save();
      return r;
    },
    remove: function (t, id) {
      var d = load();
      d[t] = d[t].filter(function (r) { return r.id !== Number(id); });
      save();
    },
    // Status unit "Terisi/Kosong" dihitung otomatis dari penghuni yang masih aktif.
    syncUnits: function () {
      var d = load();
      d.unit.forEach(function (u) {
        if (u.status === 'Perawatan') return;
        var dipakai = d.penghuni.some(function (p) { return p.status === 'Aktif' && p.idUnit === u.id; });
        u.status = dipakai ? 'Terisi' : 'Kosong';
      });
      save();
    },
    reset: function () { cache = seed(); save(); }
  };

  /* ---------- login & registrasi ---------- */
  var Auth = {
    login: function (email, pass) {
      email = String(email || '').trim().toLowerCase();
      var u = DB.all('pengguna').filter(function (x) {
        return x.email.toLowerCase() === email && x.password === pass;
      })[0];
      if (!u) return false;
      sSet(SESS, String(u.id));
      return true;
    },
    register: function (namaOrInput, emailArg, passArg, optsArg) {
      var input = (namaOrInput && typeof namaOrInput === 'object')
        ? namaOrInput
        : { nama: namaOrInput, email: emailArg, password: passArg, confirmPassword: passArg, autoLogin: true };
      var opts = optsArg || input;
      var nama = String(input.nama || '').trim();
      var email = String(input.email || '').trim().toLowerCase();
      var noHp = String(input.noHp || '').trim();
      var pekerjaan = String(input.pekerjaan || '').trim();
      var pass = String(input.password || '');
      var konfirmasi = String(input.confirmPassword != null ? input.confirmPassword : pass);
      var level = input.level === 'Pemilik' ? 'Pemilik' : 'User';

      if (nama.length < 2) return { ok: false, message: 'Nama lengkap minimal 2 karakter.' };
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: 'Format email tidak valid.' };
      var sudahAda = DB.all('pengguna').some(function (u) {
        return u.email.toLowerCase() === email;
      });
      if (sudahAda) return { ok: false, message: 'Email tersebut sudah terdaftar. Silakan masuk.' };
      if (noHp && !/^[0-9+][0-9]{8,14}$/.test(noHp)) return { ok: false, message: 'No HP / WhatsApp tidak valid (9-15 digit).' };
      if (pass.length < 6) return { ok: false, message: 'Password minimal 6 karakter.' };
      if (pass !== konfirmasi) return { ok: false, message: 'Konfirmasi password tidak cocok.' };

      var u = DB.insert('pengguna', {
        nama: nama,
        email: email,
        password: pass,
        noHp: noHp,
        pekerjaan: pekerjaan || (level === 'Pemilik' ? 'Pemilik' : 'Lainnya'),
        level: level,
        createdAt: hariIni()
      });
      if (opts.autoLogin) sSet(SESS, String(u.id));
      return { ok: true, user: u };
    },
    updateProfile: function (id, input) {
      var u = DB.get('pengguna', id);
      if (!u) return { ok: false, message: 'Akun tidak ditemukan.' };
      var nama = String(input.nama || '').trim();
      var email = String(input.email || '').trim().toLowerCase();
      var noHp = String(input.noHp || '').trim();
      var pekerjaan = String(input.pekerjaan || '').trim();

      if (nama.length < 2) return { ok: false, message: 'Nama lengkap minimal 2 karakter.' };
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: 'Format email tidak valid.' };
      var kembar = DB.all('pengguna').some(function (x) {
        return x.id !== u.id && x.email.toLowerCase() === email;
      });
      if (kembar) return { ok: false, message: 'Email tersebut sudah dipakai akun lain.' };
      if (noHp && !/^[0-9+][0-9]{8,14}$/.test(noHp)) return { ok: false, message: 'No HP tidak valid (9-15 digit).' };

      var patch = {
        nama: nama,
        email: email,
        noHp: noHp,
        pekerjaan: pekerjaan || u.pekerjaan || 'Lainnya'
      };
      if (input.passwordBaru) {
        if (input.passwordLama !== u.password) return { ok: false, message: 'Password saat ini tidak sesuai.' };
        if (String(input.passwordBaru).length < 6) return { ok: false, message: 'Password baru minimal 6 karakter.' };
        if (input.passwordBaru !== input.konfirmasiPassword) return { ok: false, message: 'Konfirmasi password baru tidak cocok.' };
        patch.password = input.passwordBaru;
      }
      var updated = DB.update('pengguna', u.id, patch);
      return { ok: true, user: updated };
    },
    user: function () {
      var id = sGet(SESS);
      return id ? DB.get('pengguna', id) : null;
    },
    homeUrl: function (u) {
      var user = u || Auth.user();
      return (user && user.level === 'User') ? 'portal.html' : '../admin/dashboard.html';
    },
    logout: function () { sDel(SESS); }
  };

  var isLogin = document.documentElement.hasAttribute('data-login');
  var isPublic = document.documentElement.hasAttribute('data-public');
  var isPortal = document.documentElement.hasAttribute('data-portal');
  var meGuard = Auth.user();
  if (!isLogin && !isPublic && !meGuard) { location.replace('../user/login.html'); }
  else if (!isLogin && !isPublic && !isPortal && meGuard && meGuard.level === 'User') {
    location.replace('../user/index.html');
  }

  /* ---------- layout: navbar, sidebar, footer ---------- */
  var MENU = [
    { key: 'dashboard', href: 'dashboard.html', icon: 'fa-tachometer-alt', text: 'Dashboard' },
    { key: 'unit', href: 'unit.html', icon: 'fa-door-open', text: 'Unit Kos & Kontrakan' },
    { key: 'penghuni', href: 'penghuni.html', icon: 'fa-users', text: 'Penghuni' },
    { key: 'pembayaran', href: 'pembayaran.html', icon: 'fa-money-bill-wave', text: 'Pembayaran Sewa' },
    { key: 'pengguna', href: 'pengguna.html', icon: 'fa-user-cog', text: 'Pengguna' }
  ];

  function buildLayout() {
    var wrapper = document.querySelector('.wrapper');
    if (!wrapper) return;
    var aktif = document.body.getAttribute('data-page');
    var me = Auth.user();

    var menu = MENU.map(function (m) {
      return '<li class="nav-item"><a href="' + m.href + '" class="nav-link' + (m.key === aktif ? ' active' : '') + '">' +
        '<i class="nav-icon fas ' + m.icon + '"></i><p>' + m.text + '</p></a></li>';
    }).join('');

    var nav = document.createElement('nav');
    nav.className = 'main-header navbar navbar-expand navbar-white navbar-light';
    nav.innerHTML =
      '<ul class="navbar-nav"><li class="nav-item">' +
      '<a class="nav-link" data-widget="pushmenu" href="#" role="button"><i class="fas fa-bars"></i></a></li></ul>' +
      '<ul class="navbar-nav ml-auto">' +
      '<li class="nav-item d-none d-sm-block"><span class="nav-link text-muted"><i class="far fa-calendar-alt mr-1"></i>' +
      new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '</span></li>' +
      '<li class="nav-item"><a class="nav-link" href="../user/index.html" title="Lihat Beranda"><i class="fas fa-globe mr-1"></i> Beranda</a></li>' +
      '<li class="nav-item"><a class="nav-link" href="#" id="btnLogout" title="Keluar"><i class="fas fa-sign-out-alt"></i> Keluar</a></li></ul>';

    var aside = document.createElement('aside');
    aside.className = 'main-sidebar sidebar-dark-primary elevation-4';
    aside.innerHTML =
      '<a href="dashboard.html" class="brand-link"><i class="fas fa-home brand-image img-circle elevation-3 text-center pt-1" style="opacity:.9;line-height:1.9"></i>' +
      '<span class="brand-text font-weight-light">SIM Kos &amp; Kontrakan</span></a>' +
      '<div class="sidebar">' +
      '<div class="user-panel mt-3 pb-3 mb-3 d-flex"><div class="image"><i class="fas fa-user-circle fa-2x text-white-50"></i></div>' +
      '<div class="info"><a href="#" class="d-block">' + esc(me ? me.nama : '') + '</a>' +
      '<small class="text-muted">' + esc(me ? me.level : '') + '</small></div></div>' +
      '<nav class="mt-2"><ul class="nav nav-pills nav-sidebar flex-column" role="menu">' + menu +
      '<li class="nav-item"><a href="#" class="nav-link" id="btnLogout2"><i class="nav-icon fas fa-sign-out-alt"></i><p>Logout</p></a></li>' +
      '</ul></nav></div>';

    var footer = document.createElement('footer');
    footer.className = 'main-footer';
    footer.innerHTML = '<strong>SIM Pengelolaan Kos &amp; Kontrakan</strong> &mdash; dibuat dengan template ' +
      '<a href="https://adminlte.io" target="_blank" rel="noopener">AdminLTE 3</a>.' +
      '<div class="float-right d-none d-sm-inline-block"><b>Versi</b> HTML 1.0</div>';

    wrapper.insertBefore(aside, wrapper.firstChild);
    wrapper.insertBefore(nav, wrapper.firstChild);
    wrapper.appendChild(footer);

    function keluar(e) { e.preventDefault(); Auth.logout(); location.href = '../user/login.html'; }
    document.getElementById('btnLogout').addEventListener('click', keluar);
    document.getElementById('btnLogout2').addEventListener('click', keluar);
  }

  if (!isLogin && !isPublic && !isPortal) { document.addEventListener('DOMContentLoaded', buildLayout); }

  /* ---------- halaman CRUD generik ----------
   * cfg = {
   *   table, title, icon,
   *   columns : [{ title, render(row, no) }]   (kolom UBAH & HAPUS ditambah otomatis)
   *   fields  : [{ name, label, type, required, options | optionsFn(row), placeholder, hint, col }]
   *   defaults: function () { return {...} }              nilai awal form tambah
   *   validate: function (data, oldRow) -> pesan error    boleh kosong
   *   canDelete: function (row) -> pesan error            boleh kosong
   *   after   : function (row, oldRow)                    dipanggil setelah simpan / hapus
   *   onOpen  : function (formEl, row)                    dipanggil saat form dibuka
   *   exportable: true                                    tombol copy/excel/pdf/print
   * }
   */
  function crud(cfg) {
    var $ = w.jQuery;
    var dt = null, editing = null;

    var cols = cfg.columns.map(function (c) {
      return { title: c.title, className: 'text-center', render: function (d, t, r, meta) { return c.render(r, meta.row + 1); } };
    });
    // Saat layar sempit, kolom lain yang diciutkan lebih dulu; nama + tombol aksi tetap tampil.
    if (cols[1]) cols[1].responsivePriority = 2;
    cols.push({ title: 'UBAH', className: 'text-center', orderable: false, searchable: false, responsivePriority: 1,
      render: function (d, t, r) { return '<button class="btn btn-warning btn-circle btn-ubah" data-id="' + r.id + '" title="Ubah"><i class="fas fa-pen"></i></button>'; } });
    cols.push({ title: 'HAPUS', className: 'text-center', orderable: false, searchable: false, responsivePriority: 1,
      render: function (d, t, r) { return '<button class="btn btn-danger btn-circle btn-hapus" data-id="' + r.id + '" title="Hapus"><i class="fas fa-trash"></i></button>'; } });

    function draw() {
      var rows = DB.all(cfg.table);
      if (dt) { dt.clear().rows.add(rows).draw(false); return; }
      var opt = {
        data: rows, columns: cols, responsive: true, autoWidth: false, lengthChange: false, pageLength: 10,
        language: {
          search: 'Cari:', info: 'Menampilkan _START_ - _END_ dari _TOTAL_ data', infoEmpty: 'Tidak ada data',
          zeroRecords: 'Data tidak ditemukan', emptyTable: 'Belum ada data',
          paginate: { previous: 'Sebelumnya', next: 'Berikutnya' }
        }
      };
      if (cfg.exportable) {
        var idx = [];
        for (var i = 0; i < cols.length - 2; i++) idx.push(i); // tanpa kolom UBAH & HAPUS
        var ex = { columns: idx };
        opt.buttons = [
          { extend: 'copy', text: 'Salin', exportOptions: ex }, { extend: 'excel', exportOptions: ex },
          { extend: 'pdf', exportOptions: ex }, { extend: 'print', text: 'Cetak', exportOptions: ex }
        ];
      }
      dt = $('#tabel').DataTable(opt);
      if (cfg.exportable) { dt.buttons().container().appendTo('#tabel_wrapper .col-md-6:eq(0)'); }
    }

    function fieldHtml(f, row) {
      if (f.type === 'custom') {
        var inner = f.render ? f.render(row) : '';
        if (f.raw) return inner;
        return '<div class="form-group col-md-' + (f.col || 12) + '">' +
          (f.label ? '<label>' + f.label + '</label>' : '') + inner +
          (f.hint ? '<small class="form-text text-muted">' + f.hint + '</small>' : '') + '</div>';
      }
      var val = (row[f.name] == null || f.type === 'password') ? '' : row[f.name];
      var id = 'f_' + f.name, req = f.required === false ? '' : ' required';
      var ctl;
      if (f.type === 'select') {
        var opts = (f.optionsFn ? f.optionsFn(editing) : f.options) || [];
        ctl = '<select class="form-control" name="' + f.name + '" id="' + id + '"' + req + '><option value="">- Pilih -</option>' +
          opts.map(function (o) {
            var v = typeof o === 'object' ? o.value : o, l = typeof o === 'object' ? o.label : o;
            return '<option value="' + esc(v) + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + esc(l) + '</option>';
          }).join('') + '</select>';
      } else if (f.type === 'textarea') {
        ctl = '<textarea class="form-control" rows="2" name="' + f.name + '" id="' + id + '" placeholder="' + esc(f.placeholder || '') + '"' + req + '>' + esc(val) + '</textarea>';
      } else {
        ctl = '<input type="' + (f.type || 'text') + '" class="form-control" name="' + f.name + '" id="' + id + '" value="' + esc(val) + '" placeholder="' + esc(f.placeholder || '') + '"' + req +
          (f.type === 'number' ? ' min="' + (f.min == null ? 0 : f.min) + '"' + (f.max != null ? ' max="' + f.max + '"' : '') : '') + '>';
      }
      return '<div class="form-group col-md-' + (f.col || 12) + '"><label for="' + id + '">' + f.label + '</label>' + ctl +
        (f.hint ? '<small class="form-text text-muted">' + f.hint + '</small>' : '') + '</div>';
    }

    function openForm(row) {
      editing = row || null;
      var data = row || (cfg.defaults ? cfg.defaults() : {});
      $('#modalJudul').text((row ? 'Ubah Data ' : 'Tambah Data ') + cfg.title);
      $('#formBody').html('<div class="row">' + cfg.fields.map(function (f) { return fieldHtml(f, data); }).join('') + '</div>');
      if (cfg.onOpen) cfg.onOpen(document.getElementById('formData'), row);
      $('#modalForm').modal('show');
    }

    function readForm() {
      var data = {};
      var formEl = document.getElementById('formData');
      cfg.fields.forEach(function (f) {
        if (f.read) {
          data[f.name] = f.read(formEl);
          return;
        }
        var el = document.getElementById('f_' + f.name);
        var v = el ? el.value.trim() : '';
        if (f.type === 'number' || f.numeric) v = v === '' ? 0 : Number(v);
        if (f.type === 'password') v = el ? el.value : ''; // password tidak di-trim
        data[f.name] = v;
      });
      return data;
    }

    $(function () {
      draw();

      $('#btnTambah').on('click', function () { openForm(null); });

      $('#tabel').on('click', '.btn-ubah', function () {
        openForm(DB.get(cfg.table, $(this).data('id')));
      });

      $('#tabel').on('click', '.btn-hapus', function () {
        var row = DB.get(cfg.table, $(this).data('id'));
        var err = cfg.canDelete ? cfg.canDelete(row) : null;
        if (err) { notify(err, 'danger'); return; }
        if (!confirm('Yakin ingin menghapus data ini?')) return;
        DB.remove(cfg.table, row.id);
        if (cfg.after) cfg.after(null, row);
        draw();
        notify('Data ' + cfg.title.toLowerCase() + ' berhasil dihapus');
      });

      $('#formData').on('reset', function () {
        if (cfg.onReset) {
          setTimeout(function () { cfg.onReset(document.getElementById('formData'), editing); }, 0);
        }
      });

      $('#formData').on('submit', function (e) {
        e.preventDefault();
        var data = readForm();
        var err = cfg.validate ? cfg.validate(data, editing) : null;
        if (err) { notify(err, 'danger'); return; }
        var hasil, lama = editing ? JSON.parse(JSON.stringify(editing)) : null;
        if (editing) { hasil = DB.update(cfg.table, editing.id, data); }
        else { hasil = DB.insert(cfg.table, data); }
        if (cfg.after) cfg.after(hasil, lama);
        $('#modalForm').modal('hide');
        draw();
        notify('Data ' + cfg.title.toLowerCase() + (lama ? ' berhasil diubah' : ' berhasil ditambahkan'));
      });
    });

    return { draw: draw, openForm: openForm };
  }

  /* ---------- helper gambar unit & fasilitas ---------- */
  function resolveImage(src, prefix) {
    var s = String(src || '').trim();
    if (!s) return '';
    if (/^(data:|https?:\/\/|\/|\.\.\/)/i.test(s)) return s;
    return (prefix || '') + s;
  }

  function defaultUnitImage(unit, prefix) {
    var isHouse = unit && unit.jenis === 'Rumah Kontrakan';
    return (prefix || '') + (isHouse ? 'img/kontrakan.jpg' : 'img/kos.jpg');
  }

  function unitImage(unit, prefix) {
    if (unit && unit.gambar) return resolveImage(unit.gambar, prefix);
    return defaultUnitImage(unit, prefix);
  }

  /* Helper detail lengkap unit dengan fallback rapi untuk data lama di localStorage */
  function unitDetails(unit) {
    var u = unit || {};
    var isHouse = u.jenis === 'Rumah Kontrakan';
    function pick(val, fallback) {
      return (val != null && String(val).trim() !== '') ? String(val).trim() : fallback;
    }
    var rulesRaw = pick(u.peraturan, isHouse
      ? 'Wajib lapor RT setempat setelah menempati\nMenjaga ketertiban dan kebersihan lingkungan\nDilarang mengubah struktur bangunan tanpa izin'
      : 'Jam tamu maksimal pukul 22.00\nDilarang merokok di dalam kamar\nMenjaga kebersihan dan ketenangan bersama');
    var peraturanList = rulesRaw.split(/\r?\n|;/).map(function (s) { return s.replace(/^[-•*]\s*/, '').trim(); }).filter(Boolean);
    var waRaw = u.kontakWa != null ? String(u.kontakWa).trim() : '081200000002';
    var waDigits = waRaw.replace(/[^\d]/g, '');
    if (waDigits.indexOf('0') === 0) waDigits = '62' + waDigits.slice(1);

    return {
      deskripsi: pick(u.deskripsi, isHouse
        ? 'Rumah kontrakan nyaman dan asri dengan tata ruang lega, cocok untuk keluarga maupun hunian jangka panjang.'
        : 'Kamar kos bersih, nyaman, dan tertata rapi dengan pencahayaan alami untuk menunjang aktivitas harian Anda.'),
      lokasi: pick(u.lokasi, isHouse ? 'Area Kontrakan KosKita, akses jalan mobil' : 'Area KosKita, lingkungan tenang & strategis'),
      ukuran: pick(u.ukuran, isHouse ? 'Tipe 45 m²' : '3 x 4 m'),
      lantai: pick(u.lantai, isHouse ? '1 Lantai' : 'Lantai 1'),
      kapasitas: pick(u.kapasitas, isHouse ? 'Keluarga (2 - 4 Orang)' : '1 Orang'),
      tipePenghuni: pick(u.tipePenghuni, isHouse ? 'Keluarga' : 'Campur'),
      listrik: pick(u.listrik, isHouse ? 'Token prabayar (air PDAM)' : 'Token prabayar (air termasuk)'),
      deposit: pick(u.deposit, isHouse ? 'Rp 500.000' : 'Rp 0 (Tanpa deposit)'),
      minSewa: pick(u.minSewa, isHouse ? '3 Bulan' : '1 Bulan'),
      peraturan: rulesRaw,
      peraturanList: peraturanList,
      kontakWa: waRaw,
      waHref: waDigits.length >= 9 ? ('https://wa.me/' + waDigits) : '',
      catatan: u.catatan != null ? String(u.catatan).trim() : (isHouse ? 'Lingkungan hijau, aman, dan bebas banjir.' : 'Akses mudah ke transportasi umum & minimarket.')
    };
  }

  function compressImage(file, opts, cb) {
    if (typeof opts === 'function') { cb = opts; opts = {}; }
    opts = opts || {};
    if (!file || !file.type || file.type.indexOf('image/') !== 0) {
      cb({ ok: false, message: 'File harus berupa gambar (JPG, PNG, atau WebP).' });
      return;
    }
    var maxW = opts.maxWidth || 880;
    var maxH = opts.maxHeight || 660;
    var quality = opts.quality || 0.76;
    var reader = new FileReader();
    reader.onerror = function () { cb({ ok: false, message: 'Gagal membaca file gambar.' }); };
    reader.onload = function (ev) {
      var img = new Image();
      img.onerror = function () { cb({ ok: false, message: 'Format gambar tidak dapat dibaca.' }); };
      img.onload = function () {
        var w0 = img.naturalWidth || img.width;
        var h0 = img.naturalHeight || img.height;
        var ratio = Math.min(1, maxW / w0, maxH / h0);
        var tw = Math.max(1, Math.round(w0 * ratio));
        var th = Math.max(1, Math.round(h0 * ratio));
        var canvas = document.createElement('canvas');
        canvas.width = tw;
        canvas.height = th;
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, tw, th);
        ctx.drawImage(img, 0, 0, tw, th);
        try {
          var dataUrl = canvas.toDataURL('image/jpeg', quality);
          cb({ ok: true, dataUrl: dataUrl });
        } catch (err) {
          cb({ ok: false, message: 'Gagal memproses gambar.' });
        }
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  w.KOS = {
    DB: DB, Auth: Auth, BULAN: BULAN, esc: esc, rupiah: rupiah, tgl: tgl, hariIni: hariIni,
    badge: badge, notify: notify, crud: crud,
    resolveImage: resolveImage, defaultUnitImage: defaultUnitImage, unitImage: unitImage, unitDetails: unitDetails, compressImage: compressImage,
    /* Dashboard (beranda) user setelah login, sebelum lanjut ke Portal Saya */
    userDashboardUrl: function (unitId, justLoggedIn) {
      var q = [];
      if (justLoggedIn) q.push('login=1');
      if (unitId) q.push('unit=' + encodeURIComponent(unitId));
      return 'index.html' + (q.length ? '?' + q.join('&') : '');
    }
  };
})(window);
