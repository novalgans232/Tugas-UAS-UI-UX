/* Portal User: browsing unit, pengajuan sewa, riwayat pembayaran, dan pengaturan profil */
(function () {
  'use strict';

  var K = KOS, DB = K.DB, Auth = K.Auth;
  var me = Auth.user();
  if (!me) return;

  var activeFilter = 'all';
  var searchQuery = '';

  function refreshUser() {
    me = Auth.user() || me;
  }

  function myPenghuni() {
    return DB.all('penghuni').filter(function (p) {
      return p.idPengguna === me.id || (me.noHp && p.noHp === me.noHp);
    })[0] || null;
  }

  function renderHeaderAndStats() {
    refreshUser();
    document.getElementById('tahunPortal').textContent = new Date().getFullYear();
    document.getElementById('portalInitial').textContent = (me.nama || 'U').charAt(0).toUpperCase();
    document.getElementById('portalUserName').textContent = me.nama;
    document.getElementById('portalUserRole').textContent = me.level;
    document.getElementById('heroGreeting').textContent = 'Halo, ' + me.nama + '!';
    document.getElementById('heroMeta').textContent = me.email + (me.noHp ? ' • ' + me.noHp : '') + (me.pekerjaan ? ' • ' + me.pekerjaan : '');

    if (me.level !== 'User') {
      document.getElementById('adminBanner').classList.remove('d-none');
    }

    var units = DB.all('unit');
    var tersedia = units.filter(function (u) { return u.status === 'Kosong'; }).length;
    var myReq = DB.all('pengajuan').filter(function (x) { return x.idPengguna === me.id; });
    var penghuni = myPenghuni();
    var unitAktif = (penghuni && penghuni.status === 'Aktif') ? DB.get('unit', penghuni.idUnit) : null;
    var bayar = penghuni ? DB.all('pembayaran').filter(function (b) { return b.idPenghuni === penghuni.id; }) : [];
    var totalBayar = bayar.reduce(function (s, b) { return s + Number(b.jumlah || 0); }, 0);

    document.getElementById('pStatTersedia').textContent = tersedia + ' Unit';
    document.getElementById('pStatPengajuan').textContent = myReq.length;
    document.getElementById('pStatHunian').textContent = unitAktif ? unitAktif.nama : 'Belum Menyewa';
    document.getElementById('pStatBayar').textContent = K.rupiah(totalBayar);
  }

  function statusBadge(status) {
    if (status === 'Kosong') return '<span class="kos-badge kos-badge-success">Tersedia</span>';
    if (status === 'Terisi') return '<span class="kos-badge kos-badge-primary">Terisi</span>';
    return '<span class="kos-badge kos-badge-warning">Perawatan</span>';
  }

  function renderUnits() {
    var units = DB.all('unit').filter(function (u) {
      if (activeFilter === 'Kosong' && u.status !== 'Kosong') return false;
      if ((activeFilter === 'Kamar Kos' || activeFilter === 'Rumah Kontrakan') && u.jenis !== activeFilter) return false;
      if (searchQuery) {
        var hay = (u.nama + ' ' + u.jenis + ' ' + (u.fasilitas || '')).toLowerCase();
        if (hay.indexOf(searchQuery) === -1) return false;
      }
      return true;
    });

    var grid = document.getElementById('portalUnitGrid');
    if (!units.length) {
      grid.innerHTML = '<div class="kos-empty-state"><p style="margin:0;font-weight:700">Unit tidak ditemukan.</p></div>';
      return;
    }

    grid.innerHTML = units.map(function (u) {
      var isHouse = u.jenis === 'Rumah Kontrakan';
      var tags = String(u.fasilitas || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean).map(function (f) {
        return '<span class="kos-tag">' + K.esc(f) + '</span>';
      }).join('');
      var btn = u.status === 'Kosong'
        ? '<button type="button" class="kos-button btn-ajukan-unit" data-id="' + u.id + '"><i class="fas fa-calendar-check"></i> Ajukan Sewa</button>'
        : '<button type="button" class="kos-button kos-button-ghost" disabled style="opacity:.65;cursor:not-allowed">' + K.esc(u.status) + '</button>';

      return '<article class="kos-unit-card">' +
        '<div class="kos-unit-banner' + (isHouse ? ' is-house' : '') + '">' +
        '<span class="kos-unit-type"><i class="fas ' + (isHouse ? 'fa-home' : 'fa-bed') + '"></i> ' + K.esc(u.jenis) + '</span>' +
        statusBadge(u.status) + '</div>' +
        '<div class="kos-unit-body">' +
        '<h3 class="kos-unit-title">' + K.esc(u.nama) + '</h3>' +
        '<p class="kos-unit-price">' + K.rupiah(u.harga) + ' <small>/ bulan</small></p>' +
        '<div class="kos-tags">' + (tags || '<span class="kos-tag">Fasilitas standar</span>') + '</div>' +
        '<div class="kos-unit-foot">' + btn + '</div></div></article>';
    }).join('');
  }

  function renderRiwayat() {
    var penghuni = myPenghuni();
    var hunianPanel = document.getElementById('hunianAktifPanel');
    if (penghuni && penghuni.status === 'Aktif') {
      var unit = DB.get('unit', penghuni.idUnit);
      hunianPanel.innerHTML =
        '<div class="kos-panel-head"><h2>Hunian Aktif Anda</h2><span class="kos-badge kos-badge-success">Aktif</span></div>' +
        '<p style="margin:0 0 6px;font-size:17px;font-weight:800;color:#173a32">' + K.esc(unit ? unit.nama : '-') + ' (' + K.esc(unit ? unit.jenis : '-') + ')</p>' +
        '<p style="margin:0 0 6px;color:#2b7d65;font-weight:700">' + K.rupiah(unit ? unit.harga : 0) + ' / bulan &bull; Masuk sejak ' + K.tgl(penghuni.tglMasuk) + '</p>' +
        '<p style="margin:0;color:#62736d;font-size:14px">Fasilitas: ' + K.esc(unit ? unit.fasilitas : '-') + '</p>';
    } else {
      hunianPanel.innerHTML =
        '<div class="kos-panel-head"><h2>Hunian Aktif Anda</h2><span class="kos-badge kos-badge-secondary">Belum Ada</span></div>' +
        '<p style="margin:0;color:#62736d;font-size:14px">Anda belum tercatat sebagai penghuni aktif. Pilih unit tersedia di tab <strong>Katalog &amp; Ajukan Sewa</strong> untuk mulai menyewa.</p>';
    }

    var myReq = DB.all('pengajuan').filter(function (x) { return x.idPengguna === me.id; }).sort(function (a, b) { return b.id - a.id; });
    document.getElementById('tbMyPengajuan').innerHTML = myReq.length ? myReq.map(function (req) {
      var u = DB.get('unit', req.idUnit);
      var cls = req.status === 'Disetujui' ? 'success' : req.status === 'Menunggu' ? 'warning' : req.status === 'Ditolak' ? 'danger' : 'secondary';
      var aksi = req.status === 'Menunggu'
        ? '<button type="button" class="kos-button kos-button-small kos-button-ghost btn-batal-req" data-id="' + req.id + '">Batalkan</button>'
        : '-';
      return '<tr><td>' + K.tgl(req.tglAjukan) + '</td><td><strong>' + K.esc(u ? u.nama : '-') + '</strong></td>' +
        '<td>' + K.tgl(req.tglMasuk) + '</td><td>' + K.esc(req.durasi) + ' bulan</td>' +
        '<td><span class="kos-badge kos-badge-' + cls + '">' + K.esc(req.status) + '</span></td><td>' + aksi + '</td></tr>';
    }).join('') : '<tr><td colspan="6" style="text-align:center;color:#74837d;padding:24px">Belum ada pengajuan sewa.</td></tr>';

    var bayar = penghuni ? DB.all('pembayaran').filter(function (b) { return b.idPenghuni === penghuni.id; }).sort(function (a, b) { return b.id - a.id; }) : [];
    document.getElementById('tbMyPembayaran').innerHTML = bayar.length ? bayar.map(function (b) {
      var u = penghuni ? DB.get('unit', penghuni.idUnit) : null;
      return '<tr><td>' + K.tgl(b.tglBayar) + '</td><td>' + K.esc(u ? u.nama : '-') + '</td>' +
        '<td>' + K.BULAN[b.bulan - 1] + ' ' + b.tahun + '</td><td>' + K.esc(b.metode) + '</td>' +
        '<td><strong>' + K.rupiah(b.jumlah) + '</strong></td></tr>';
    }).join('') : '<tr><td colspan="5" style="text-align:center;color:#74837d;padding:24px">Belum ada riwayat pembayaran tercatat.</td></tr>';
  }

  function fillProfileForm() {
    refreshUser();
    document.getElementById('profNama').value = me.nama || '';
    document.getElementById('profEmail').value = me.email || '';
    document.getElementById('profHp').value = me.noHp || '';
    document.getElementById('profKerja').value = me.pekerjaan || '';
  }

  function switchTab(tabName) {
    document.querySelectorAll('#portalTabs .kos-tab-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-tab') === tabName);
    });
    ['unit', 'riwayat', 'profil'].forEach(function (t) {
      document.getElementById('tab-' + t).classList.toggle('d-none', t !== tabName);
    });
  }

  function openSewaModal(unitId) {
    var u = DB.get('unit', unitId);
    if (!u || u.status !== 'Kosong') {
      K.notify('Unit tidak tersedia untuk disewa.', 'danger');
      return;
    }
    document.getElementById('sewaErr').classList.add('d-none');
    document.getElementById('sewaUnitId').value = u.id;
    document.getElementById('sewaTglMasuk').value = K.hariIni();
    document.getElementById('sewaUnitInfo').innerHTML =
      '<strong style="color:#173a32;font-size:16px">' + K.esc(u.nama) + '</strong> &bull; ' + K.esc(u.jenis) +
      '<div style="color:#2b7d65;font-weight:800;margin-top:4px">' + K.rupiah(u.harga) + ' / bulan</div>' +
      '<small style="color:#5f706a">' + K.esc(u.fasilitas || '') + '</small>';
    document.getElementById('modalSewa').classList.add('open');
  }

  function closeSewaModal() {
    document.getElementById('modalSewa').classList.remove('open');
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderHeaderAndStats();
    renderUnits();
    renderRiwayat();
    fillProfileForm();

    document.getElementById('btnLogoutPortal').addEventListener('click', function () {
      Auth.logout();
      location.href = 'login.html';
    });

    document.getElementById('portalTabs').addEventListener('click', function (e) {
      var btn = e.target.closest('.kos-tab-btn');
      if (!btn) return;
      switchTab(btn.getAttribute('data-tab'));
    });

    document.getElementById('portalFilters').addEventListener('click', function (e) {
      var btn = e.target.closest('.kos-pill');
      if (!btn) return;
      document.querySelectorAll('#portalFilters .kos-pill').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      activeFilter = btn.getAttribute('data-filter');
      renderUnits();
    });

    document.getElementById('portalSearch').addEventListener('input', function (e) {
      searchQuery = String(e.target.value || '').trim().toLowerCase();
      renderUnits();
    });

    document.getElementById('portalUnitGrid').addEventListener('click', function (e) {
      var btn = e.target.closest('.btn-ajukan-unit');
      if (!btn) return;
      openSewaModal(btn.getAttribute('data-id'));
    });

    document.getElementById('btnCloseSewa').addEventListener('click', closeSewaModal);
    document.getElementById('btnBatalSewa').addEventListener('click', closeSewaModal);
    document.getElementById('modalSewa').addEventListener('click', function (e) {
      if (e.target === this) closeSewaModal();
    });

    document.getElementById('formSewa').addEventListener('submit', function (e) {
      e.preventDefault();
      var errEl = document.getElementById('sewaErr');
      errEl.classList.add('d-none');

      var idUnit = Number(document.getElementById('sewaUnitId').value);
      var ktp = document.getElementById('sewaKtp').value.trim();
      var tglMasuk = document.getElementById('sewaTglMasuk').value;
      var durasi = Number(document.getElementById('sewaDurasi').value || 1);
      var catatan = document.getElementById('sewaCatatan').value.trim();

      if (!/^\d{16}$/.test(ktp)) {
        errEl.textContent = 'No. KTP harus 16 digit angka.';
        errEl.classList.remove('d-none');
        return;
      }
      if (!me.noHp) {
        errEl.textContent = 'Lengkapi No. HP di tab Profil terlebih dahulu.';
        errEl.classList.remove('d-none');
        return;
      }
      var duplikat = DB.all('pengajuan').some(function (x) {
        return x.idPengguna === me.id && x.idUnit === idUnit && x.status === 'Menunggu';
      });
      if (duplikat) {
        errEl.textContent = 'Anda sudah memiliki pengajuan yang sedang menunggu untuk unit ini.';
        errEl.classList.remove('d-none');
        return;
      }

      DB.insert('pengajuan', {
        idPengguna: me.id,
        idUnit: idUnit,
        nama: me.nama,
        email: me.email,
        noHp: me.noHp,
        pekerjaan: me.pekerjaan || 'Lainnya',
        noKtp: ktp,
        tglMasuk: tglMasuk || K.hariIni(),
        durasi: durasi,
        catatan: catatan,
        status: 'Menunggu',
        tglAjukan: K.hariIni()
      });

      closeSewaModal();
      document.getElementById('formSewa').reset();
      renderHeaderAndStats();
      renderRiwayat();
      switchTab('riwayat');
      K.notify('Pengajuan sewa berhasil dikirim!');
    });

    document.getElementById('tbMyPengajuan').addEventListener('click', function (e) {
      var btn = e.target.closest('.btn-batal-req');
      if (!btn) return;
      var req = DB.get('pengajuan', btn.getAttribute('data-id'));
      if (!req || req.idPengguna !== me.id || req.status !== 'Menunggu') return;
      DB.update('pengajuan', req.id, { status: 'Dibatalkan' });
      renderHeaderAndStats();
      renderRiwayat();
      K.notify('Pengajuan sewa dibatalkan.');
    });

    document.getElementById('formProfil').addEventListener('submit', function (e) {
      e.preventDefault();
      var errEl = document.getElementById('profilErr');
      var okEl = document.getElementById('profilOk');
      errEl.classList.add('d-none');
      okEl.classList.add('d-none');

      var res = Auth.updateProfile(me.id, {
        nama: document.getElementById('profNama').value,
        email: document.getElementById('profEmail').value,
        noHp: document.getElementById('profHp').value,
        pekerjaan: document.getElementById('profKerja').value,
        passwordLama: document.getElementById('profPassLama').value,
        passwordBaru: document.getElementById('profPassBaru').value,
        konfirmasiPassword: document.getElementById('profPassKonf').value
      });

      if (!res.ok) {
        errEl.textContent = res.message;
        errEl.classList.remove('d-none');
        return;
      }

      document.getElementById('profPassLama').value = '';
      document.getElementById('profPassBaru').value = '';
      document.getElementById('profPassKonf').value = '';
      renderHeaderAndStats();
      okEl.innerHTML = '<i class="fas fa-check-circle"></i> Profil akun berhasil diperbarui.';
      okEl.classList.remove('d-none');
    });

    var params = new URLSearchParams(location.search);
    var unitParam = params.get('unit');
    if (unitParam) {
      openSewaModal(unitParam);
    }
  });
})();
