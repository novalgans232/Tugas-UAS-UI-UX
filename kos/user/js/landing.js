/* Landing page publik: katalog unit live, filter, detail modal, dan navigasi status login */
(function () {
  'use strict';

  var K = KOS, DB = K.DB, Auth = K.Auth;
  var activeFilter = 'all';
  var searchQuery = '';

  function initHeaderAuth() {
    var me = Auth.user();
    var tahun = document.getElementById('tahun');
    if (tahun) tahun.textContent = new Date().getFullYear();

    if (me) {
      var home = Auth.homeUrl(me);
      var label = me.level === 'User' ? 'Portal Saya' : 'Buka Dashboard';

      document.getElementById('linkMasuk').classList.add('d-none');
      document.getElementById('linkDaftar').classList.add('d-none');
      document.getElementById('mobileMasuk').classList.add('d-none');
      document.getElementById('mobileDaftar').classList.add('d-none');

      var chip = document.getElementById('userChip');
      chip.classList.remove('d-none');
      document.getElementById('userInitial').textContent = (me.nama || 'U').charAt(0).toUpperCase();
      document.getElementById('userName').textContent = me.nama;

      var linkPortal = document.getElementById('linkPortal');
      linkPortal.href = home;
      linkPortal.innerHTML = label + ' <i class="fas fa-arrow-right"></i>';
      linkPortal.classList.remove('d-none');

      var mobilePortal = document.getElementById('mobilePortal');
      mobilePortal.href = home;
      mobilePortal.textContent = label;
      mobilePortal.classList.remove('d-none');

      var btnLogout = document.getElementById('btnLogoutPublic');
      btnLogout.classList.remove('d-none');
      btnLogout.addEventListener('click', function () {
        Auth.logout();
        location.reload();
      });

      var heroCta = document.getElementById('heroCtaAuth');
      if (heroCta) {
        heroCta.href = home;
        heroCta.innerHTML = '<i class="fas fa-th-large"></i> ' + label;
      }

      var ctaActions = document.getElementById('ctaActions');
      if (ctaActions) {
        ctaActions.innerHTML = '<a class="kos-button kos-button-light" href="' + home + '">' + label + ' <i class="fas fa-arrow-right"></i></a>';
      }
    }

    var burger = document.getElementById('btnMobileMenu');
    var menu = document.getElementById('mobileMenu');
    if (burger && menu) {
      burger.addEventListener('click', function () {
        menu.classList.toggle('open');
      });
      menu.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () { menu.classList.remove('open'); });
      });
    }
  }

  function renderStats(units) {
    var tersedia = units.filter(function (u) { return u.status === 'Kosong'; });
    var minHarga = units.reduce(function (m, u) { return (!m || u.harga < m) ? u.harga : m; }, 0);

    document.getElementById('statTotalUnit').textContent = units.length + ' Unit';
    document.getElementById('statKosongUnit').textContent = tersedia.length + ' Siap Huni';
    document.getElementById('statHargaMulai').textContent = K.rupiah(minHarga) + '/bln';
    document.getElementById('artAvailable').textContent = tersedia.length + ' dari ' + units.length + ' unit tersedia';
    document.getElementById('artMinPrice').textContent = 'Mulai ' + K.rupiah(minHarga) + '/bln';
  }

  function statusBadge(status) {
    if (status === 'Kosong') return '<span class="kos-badge kos-badge-success"><i class="fas fa-check-circle"></i> Tersedia</span>';
    if (status === 'Terisi') return '<span class="kos-badge kos-badge-primary"><i class="fas fa-user"></i> Terisi</span>';
    return '<span class="kos-badge kos-badge-warning"><i class="fas fa-tools"></i> Perawatan</span>';
  }

  function splitFacilities(text) {
    return String(text || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function renderUnits() {
    var units = DB.all('unit');
    renderStats(units);

    var filtered = units.filter(function (u) {
      if (activeFilter === 'Kosong' && u.status !== 'Kosong') return false;
      if ((activeFilter === 'Kamar Kos' || activeFilter === 'Rumah Kontrakan') && u.jenis !== activeFilter) return false;
      if (searchQuery) {
        var hay = (u.nama + ' ' + u.jenis + ' ' + (u.fasilitas || '')).toLowerCase();
        if (hay.indexOf(searchQuery) === -1) return false;
      }
      return true;
    });

    var grid = document.getElementById('unitGrid');
    if (!filtered.length) {
      grid.innerHTML = '<div class="kos-empty-state"><i class="fas fa-search fa-2x mb-2" style="color:#89a199"></i>' +
        '<p style="margin:8px 0 0;font-weight:700;color:#27443c">Tidak ada unit yang cocok dengan filter.</p>' +
        '<p style="margin:4px 0 0;font-size:14px">Coba ubah kategori atau kata kunci pencarian Anda.</p></div>';
      return;
    }

    var me = Auth.user();
    grid.innerHTML = filtered.map(function (u) {
      var isHouse = u.jenis === 'Rumah Kontrakan';
      var tags = splitFacilities(u.fasilitas).slice(0, 5).map(function (f) {
        return '<span class="kos-tag">' + K.esc(f) + '</span>';
      }).join('');
      var actionBtn;
      if (u.status === 'Kosong') {
        var target = me ? ('portal.html?unit=' + u.id) : ('register.html?unit=' + u.id);
        actionBtn = '<a class="kos-button" href="' + target + '"><i class="fas fa-calendar-check"></i> Ajukan Sewa</a>';
      } else {
        actionBtn = '<button type="button" class="kos-button kos-button-ghost btn-detail-unit" data-id="' + u.id + '" disabled style="opacity:.65;cursor:not-allowed">' +
          (u.status === 'Terisi' ? 'Sudah Terisi' : 'Dalam Perawatan') + '</button>';
      }

      return '<article class="kos-unit-card">' +
        '<div class="kos-unit-banner' + (isHouse ? ' is-house' : '') + '">' +
        '<span class="kos-unit-type"><i class="fas ' + (isHouse ? 'fa-home' : 'fa-bed') + '"></i> ' + K.esc(u.jenis) + '</span>' +
        statusBadge(u.status) +
        '</div>' +
        '<div class="kos-unit-body">' +
        '<h3 class="kos-unit-title">' + K.esc(u.nama) + '</h3>' +
        '<p class="kos-unit-price">' + K.rupiah(u.harga) + ' <small>/ bulan</small></p>' +
        '<div class="kos-tags">' + (tags || '<span class="kos-tag">Fasilitas standar</span>') + '</div>' +
        '<div class="kos-unit-foot">' +
        '<button type="button" class="kos-button kos-button-outline btn-detail-unit" data-id="' + u.id + '"><i class="fas fa-info-circle"></i> Detail</button>' +
        actionBtn +
        '</div></div></article>';
    }).join('');
  }

  function openUnitModal(id) {
    var u = DB.get('unit', id);
    if (!u) return;
    var me = Auth.user();
    var tags = splitFacilities(u.fasilitas).map(function (f) {
      return '<span class="kos-tag"><i class="fas fa-check" style="color:#32886e;margin-right:4px"></i> ' + K.esc(f) + '</span>';
    }).join('');

    document.getElementById('modalUnitTitle').textContent = u.nama;
    document.getElementById('modalUnitBody').innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px">' +
      '<span class="kos-unit-type"><i class="fas ' + (u.jenis === 'Rumah Kontrakan' ? 'fa-home' : 'fa-bed') + '"></i> ' + K.esc(u.jenis) + '</span>' +
      statusBadge(u.status) + '</div>' +
      '<p class="kos-unit-price" style="font-size:24px;margin-bottom:16px">' + K.rupiah(u.harga) + ' <small>/ bulan</small></p>' +
      '<p style="margin:0 0 8px;font-weight:700;color:#27443c;font-size:14px">Fasilitas Termasuk:</p>' +
      '<div class="kos-tags" style="margin-bottom:16px">' + (tags || '<span class="kos-tag">Sesuai standar pengelola</span>') + '</div>' +
      '<div class="kos-alert ' + (u.status === 'Kosong' ? 'kos-alert-success' : 'kos-alert-info') + '" style="margin-bottom:0">' +
      (u.status === 'Kosong'
        ? '<i class="fas fa-check-circle"></i> Unit ini siap huni! Buat akun atau login untuk mengajukan tanggal masuk.'
        : (u.status === 'Terisi'
          ? '<i class="fas fa-info-circle"></i> Unit ini saat ini sedang ditempati oleh penghuni aktif.'
          : '<i class="fas fa-tools"></i> Unit ini sedang dalam masa perawatan dan belum dapat disewa.')) +
      '</div>';

    var foot = document.getElementById('modalUnitFoot');
    if (u.status === 'Kosong') {
      if (me) {
        foot.innerHTML = '<button type="button" class="kos-button kos-button-small kos-button-ghost" id="modalTutupBtn">Tutup</button>' +
          '<a class="kos-button kos-button-small" href="portal.html?unit=' + u.id + '"><i class="fas fa-calendar-check"></i> Ajukan Sewa di Portal</a>';
      } else {
        foot.innerHTML = '<a class="kos-button kos-button-small kos-button-outline" href="login.html?unit=' + u.id + '">Masuk Akun</a>' +
          '<a class="kos-button kos-button-small" href="register.html?unit=' + u.id + '"><i class="fas fa-user-plus"></i> Buat Akun &amp; Sewa</a>';
      }
    } else {
      foot.innerHTML = '<button type="button" class="kos-button kos-button-small kos-button-ghost" id="modalTutupBtn">Tutup</button>';
    }

    var closeInside = document.getElementById('modalTutupBtn');
    if (closeInside) closeInside.addEventListener('click', closeUnitModal);
    document.getElementById('modalUnit').classList.add('open');
  }

  function closeUnitModal() {
    document.getElementById('modalUnit').classList.remove('open');
  }

  document.addEventListener('DOMContentLoaded', function () {
    initHeaderAuth();
    renderUnits();

    document.getElementById('filterPills').addEventListener('click', function (e) {
      var btn = e.target.closest('.kos-pill');
      if (!btn) return;
      document.querySelectorAll('#filterPills .kos-pill').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      activeFilter = btn.getAttribute('data-filter');
      renderUnits();
    });

    document.getElementById('cariUnit').addEventListener('input', function (e) {
      searchQuery = String(e.target.value || '').trim().toLowerCase();
      renderUnits();
    });

    document.getElementById('unitGrid').addEventListener('click', function (e) {
      var btn = e.target.closest('.btn-detail-unit');
      if (!btn) return;
      openUnitModal(btn.getAttribute('data-id'));
    });

    document.getElementById('btnCloseModalUnit').addEventListener('click', closeUnitModal);
    document.getElementById('modalUnit').addEventListener('click', function (e) {
      if (e.target === this) closeUnitModal();
    });

    document.getElementById('faqList').addEventListener('click', function (e) {
      var btn = e.target.closest('.kos-faq-btn');
      if (!btn) return;
      var item = btn.closest('.kos-faq-item');
      item.classList.toggle('open');
    });
  });
})();
