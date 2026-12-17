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
      var imgSrc = K.unitImage(u);
      var fallbackSrc = K.defaultUnitImage(u);
      var fasPhotos = Array.isArray(u.fotoFasilitas) ? u.fotoFasilitas.filter(function (x) { return x && x.gambar; }) : [];
      var tags = splitFacilities(u.fasilitas).slice(0, 5).map(function (f) {
        return '<span class="kos-tag">' + K.esc(f) + '</span>';
      }).join('');
      var actionBtn;
      if (u.status === 'Kosong') {
        var target = me ? ('portal.html?unit=' + u.id) : ('login.html?unit=' + u.id);
        actionBtn = '<a class="kos-button" href="' + target + '"><i class="fas fa-calendar-check"></i> Ajukan Sewa</a>';
      } else {
        actionBtn = '<button type="button" class="kos-button kos-button-ghost btn-detail-unit" data-id="' + u.id + '" disabled style="opacity:.65;cursor:not-allowed">' +
          (u.status === 'Terisi' ? 'Sudah Terisi' : 'Dalam Perawatan') + '</button>';
      }

      return '<article class="kos-unit-card">' +
        '<div class="kos-unit-banner' + (isHouse ? ' is-house' : '') + '">' +
        '<img class="kos-unit-photo" src="' + K.esc(imgSrc) + '" alt="' + K.esc(u.nama) + '" loading="lazy" onerror="this.onerror=null;this.src=\'' + K.esc(fallbackSrc) + '\'">' +
        '<span class="kos-unit-type"><i class="fas ' + (isHouse ? 'fa-home' : 'fa-bed') + '"></i> ' + K.esc(u.jenis) + '</span>' +
        statusBadge(u.status) +
        (fasPhotos.length ? '<span class="kos-photo-count"><i class="fas fa-images"></i> ' + fasPhotos.length + ' Foto Fasilitas</span>' : '') +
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

  function renderFasilitasUmum() {
    var sec = document.getElementById('galeriFasilitasSection');
    var grid = document.getElementById('fasilitasUmumUserGrid');
    if (!sec || !grid) return;
    var list = DB.all('fasilitasUmum').filter(function (x) { return x && x.gambar; });
    if (!list.length) {
      sec.classList.add('d-none');
      return;
    }
    sec.classList.remove('d-none');
    grid.innerHTML = list.map(function (item) {
      var src = K.resolveImage(item.gambar);
      return '<article class="kos-fasum-card" data-fu-id="' + item.id + '">' +
        '<div class="kos-fasum-media"><img src="' + K.esc(src) + '" alt="' + K.esc(item.nama) + '" loading="lazy"></div>' +
        '<div class="kos-fasum-body">' +
        '<h3>' + K.esc(item.nama) + '</h3>' +
        '<p>' + K.esc(item.deskripsi || 'Fasilitas bersama untuk kenyamanan penghuni.') + '</p>' +
        '</div></article>';
    }).join('');
  }

  function openFasUmumModal(id) {
    var item = DB.get('fasilitasUmum', id);
    if (!item) return;
    var src = K.resolveImage(item.gambar);
    document.getElementById('modalUnitTitle').textContent = item.nama;
    document.getElementById('modalUnitBody').innerHTML =
      '<div class="kos-gallery-stage">' +
      '<img src="' + K.esc(src) + '" alt="' + K.esc(item.nama) + '">' +
      '<span class="kos-gallery-caption"><i class="fas fa-image"></i> ' + K.esc(item.nama) + '</span>' +
      '</div>' +
      '<p style="margin:14px 0 0;color:#556660;font-size:15px;line-height:1.6">' +
      K.esc(item.deskripsi || 'Fasilitas bersama yang dapat digunakan oleh seluruh penghuni KosKita.') + '</p>';
    document.getElementById('modalUnitFoot').innerHTML =
      '<button type="button" class="kos-button kos-button-small kos-button-ghost" id="modalTutupBtn">Tutup</button>';
    document.getElementById('modalTutupBtn').addEventListener('click', closeUnitModal);
    document.getElementById('modalUnit').classList.add('open');
  }

  function openUnitModal(id) {
    var u = DB.get('unit', id);
    if (!u) return;
    var me = Auth.user();
    var det = K.unitDetails(u);
    var mainSrc = K.unitImage(u);
    var fallbackSrc = K.defaultUnitImage(u);
    var fasPhotos = Array.isArray(u.fotoFasilitas) ? u.fotoFasilitas.filter(function (x) { return x && x.gambar; }) : [];
    var gallery = [{ nama: 'Foto Utama - ' + u.nama, shortName: 'Foto Utama', gambar: mainSrc }].concat(
      fasPhotos.map(function (p) {
        return { nama: p.nama || 'Fasilitas', shortName: p.nama || 'Fasilitas', gambar: K.resolveImage(p.gambar) };
      })
    );

    var galleryHtml = '<div class="kos-gallery">' +
      '<div class="kos-gallery-stage">' +
      '<img id="modalStageImg" src="' + K.esc(gallery[0].gambar) + '" alt="' + K.esc(gallery[0].nama) + '" onerror="this.onerror=null;this.src=\'' + K.esc(fallbackSrc) + '\'">' +
      '<span class="kos-gallery-caption" id="modalStageCaption"><i class="fas fa-camera"></i> ' + K.esc(gallery[0].nama) + '</span>' +
      (gallery.length > 1 ? '<span class="kos-gallery-counter" id="modalStageCounter">1 / ' + gallery.length + '</span>' : '') +
      '</div>' +
      (gallery.length > 1
        ? '<div class="kos-gallery-thumbs">' + gallery.map(function (g, idx) {
            return '<button type="button" class="kos-gallery-thumb' + (idx === 0 ? ' active' : '') + '" data-gidx="' + idx + '">' +
              '<img src="' + K.esc(g.gambar) + '" alt="' + K.esc(g.shortName) + '" onerror="this.onerror=null;this.src=\'' + K.esc(fallbackSrc) + '\'">' +
              '<span>' + K.esc(g.shortName) + '</span>' +
              '</button>';
          }).join('') + '</div>'
        : '') +
      '</div>';

    var tags = splitFacilities(u.fasilitas).map(function (f) {
      return '<span class="kos-tag"><i class="fas fa-check" style="color:#32886e;margin-right:4px"></i> ' + K.esc(f) + '</span>';
    }).join('');

    var rulesHtml = det.peraturanList.length
      ? '<div class="kos-detail-block">' +
        '<h4><i class="fas fa-clipboard-check"></i> Peraturan &amp; Ketentuan</h4>' +
        '<ul class="kos-detail-rules">' + det.peraturanList.map(function (r) {
          return '<li><i class="fas fa-check-circle"></i><span>' + K.esc(r) + '</span></li>';
        }).join('') + '</ul></div>'
      : '';

    var noteHtml = det.catatan
      ? '<div class="kos-detail-note"><i class="fas fa-sticky-note"></i><div><strong>Catatan Pengelola:</strong> ' + K.esc(det.catatan) + '</div></div>'
      : '';

    document.getElementById('modalUnitTitle').textContent = u.nama;
    document.getElementById('modalUnitBody').innerHTML =
      galleryHtml +
      '<div class="kos-detail-top">' +
        '<div class="kos-detail-badges">' +
          '<span class="kos-unit-type"><i class="fas ' + (u.jenis === 'Rumah Kontrakan' ? 'fa-home' : 'fa-bed') + '"></i> ' + K.esc(u.jenis) + '</span>' +
          '<span class="kos-badge kos-badge-info"><i class="fas fa-user-tag"></i> ' + K.esc(det.tipePenghuni) + '</span>' +
        '</div>' +
        statusBadge(u.status) +
      '</div>' +
      '<p class="kos-detail-location"><i class="fas fa-map-marker-alt"></i> ' + K.esc(det.lokasi) + '</p>' +
      '<div class="kos-detail-price-box">' +
        '<div>' +
          '<small>Tarif Sewa</small>' +
          '<p class="kos-unit-price">' + K.rupiah(u.harga) + ' <small>/ bulan</small></p>' +
        '</div>' +
        '<div class="kos-detail-terms">' +
          '<span><small>Min. Sewa</small><strong>' + K.esc(det.minSewa) + '</strong></span>' +
          '<span><small>Deposit</small><strong>' + K.esc(det.deposit) + '</strong></span>' +
        '</div>' +
      '</div>' +
      '<div class="kos-detail-specs">' +
        '<div class="kos-spec-item"><i class="fas fa-ruler-combined"></i><div><small>Ukuran / Luas</small><strong>' + K.esc(det.ukuran) + '</strong></div></div>' +
        '<div class="kos-spec-item"><i class="fas fa-layer-group"></i><div><small>Lantai / Posisi</small><strong>' + K.esc(det.lantai) + '</strong></div></div>' +
        '<div class="kos-spec-item"><i class="fas fa-users"></i><div><small>Kapasitas</small><strong>' + K.esc(det.kapasitas) + '</strong></div></div>' +
        '<div class="kos-spec-item"><i class="fas fa-bolt"></i><div><small>Listrik &amp; Air</small><strong>' + K.esc(det.listrik) + '</strong></div></div>' +
      '</div>' +
      '<div class="kos-detail-block">' +
        '<h4><i class="fas fa-align-left"></i> Deskripsi Hunian</h4>' +
        '<p class="kos-detail-desc">' + K.esc(det.deskripsi) + '</p>' +
      '</div>' +
      '<div class="kos-detail-block">' +
        '<h4><i class="fas fa-couch"></i> Fasilitas Termasuk</h4>' +
        '<div class="kos-tags" style="margin-bottom:0">' + (tags || '<span class="kos-tag">Sesuai standar pengelola</span>') + '</div>' +
      '</div>' +
      rulesHtml +
      noteHtml +
      '<div class="kos-alert ' + (u.status === 'Kosong' ? 'kos-alert-success' : 'kos-alert-info') + '" style="margin:14px 0 0">' +
      (u.status === 'Kosong'
        ? '<i class="fas fa-check-circle"></i> Unit ini siap huni! Silakan login terlebih dahulu untuk mengajukan sewa.'
        : (u.status === 'Terisi'
          ? '<i class="fas fa-info-circle"></i> Unit ini saat ini sedang ditempati oleh penghuni aktif.'
          : '<i class="fas fa-tools"></i> Unit ini sedang dalam masa perawatan dan belum dapat disewa.')) +
      '</div>';

    document.querySelectorAll('#modalUnitBody .kos-gallery-thumb').forEach(function (thumbBtn) {
      thumbBtn.addEventListener('click', function () {
        var idx = Number(thumbBtn.getAttribute('data-gidx'));
        var item = gallery[idx];
        if (!item) return;
        document.getElementById('modalStageImg').src = item.gambar;
        document.getElementById('modalStageImg').alt = item.nama;
        document.getElementById('modalStageCaption').innerHTML = '<i class="fas fa-camera"></i> ' + K.esc(item.nama);
        var counter = document.getElementById('modalStageCounter');
        if (counter) counter.textContent = (idx + 1) + ' / ' + gallery.length;
        document.querySelectorAll('#modalUnitBody .kos-gallery-thumb').forEach(function (b) { b.classList.remove('active'); });
        thumbBtn.classList.add('active');
      });
    });

    var waMsg = encodeURIComponent('Halo, saya ingin menanyakan detail unit ' + u.nama + ' di KosKita.');
    var waBtn = det.waHref
      ? '<a class="kos-button kos-button-small kos-button-outline" href="' + det.waHref + '?text=' + waMsg + '" target="_blank" rel="noopener"><i class="fab fa-whatsapp"></i> Tanya Pengelola</a>'
      : '';

    var foot = document.getElementById('modalUnitFoot');
    if (u.status === 'Kosong') {
      if (me) {
        foot.innerHTML = '<button type="button" class="kos-button kos-button-small kos-button-ghost" id="modalTutupBtn">Tutup</button>' +
          waBtn +
          '<a class="kos-button kos-button-small" href="portal.html?unit=' + u.id + '"><i class="fas fa-calendar-check"></i> Ajukan Sewa di Portal</a>';
      } else {
        foot.innerHTML = '<button type="button" class="kos-button kos-button-small kos-button-ghost" id="modalTutupBtn">Tutup</button>' +
          waBtn +
          '<a class="kos-button kos-button-small" href="login.html?unit=' + u.id + '"><i class="fas fa-sign-in-alt"></i> Masuk &amp; Ajukan Sewa</a>';
      }
    } else {
      foot.innerHTML = waBtn + '<button type="button" class="kos-button kos-button-small kos-button-ghost" id="modalTutupBtn">Tutup</button>';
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
    renderFasilitasUmum();

    var fasGrid = document.getElementById('fasilitasUmumUserGrid');
    if (fasGrid) {
      fasGrid.addEventListener('click', function (e) {
        var card = e.target.closest('.kos-fasum-card');
        if (!card) return;
        openFasUmumModal(card.getAttribute('data-fu-id'));
      });
    }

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
