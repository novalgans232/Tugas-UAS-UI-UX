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
      var imgSrc = K.unitImage(u);
      var fallbackSrc = K.defaultUnitImage(u);
      var fasPhotos = Array.isArray(u.fotoFasilitas) ? u.fotoFasilitas.filter(function (x) { return x && x.gambar; }) : [];
      var tags = String(u.fasilitas || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean).map(function (f) {
        return '<span class="kos-tag">' + K.esc(f) + '</span>';
      }).join('');
      var btn = u.status === 'Kosong'
        ? '<button type="button" class="kos-button btn-ajukan-unit" data-id="' + u.id + '"><i class="fas fa-calendar-check"></i> Ajukan Sewa</button>'
        : '<button type="button" class="kos-button kos-button-ghost" disabled style="opacity:.65;cursor:not-allowed">' + K.esc(u.status) + '</button>';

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
        '<button type="button" class="kos-button kos-button-outline btn-detail-portal" data-id="' + u.id + '"><i class="fas fa-images"></i> Detail</button>' +
        btn + '</div></div></article>';
    }).join('');
  }

  function renderPortalFasUmum() {
    var panel = document.getElementById('portalFasUmumPanel');
    var grid = document.getElementById('portalFasUmumGrid');
    if (!panel || !grid) return;
    var list = DB.all('fasilitasUmum').filter(function (x) { return x && x.gambar; });
    if (!list.length) {
      panel.classList.add('d-none');
      return;
    }
    panel.classList.remove('d-none');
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

  function openDetailPortal(unitId) {
    var u = DB.get('unit', unitId);
    if (!u) return;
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
      '<img id="portalStageImg" src="' + K.esc(gallery[0].gambar) + '" alt="' + K.esc(gallery[0].nama) + '" onerror="this.onerror=null;this.src=\'' + K.esc(fallbackSrc) + '\'">' +
      '<span class="kos-gallery-caption" id="portalStageCaption"><i class="fas fa-camera"></i> ' + K.esc(gallery[0].nama) + '</span>' +
      (gallery.length > 1 ? '<span class="kos-gallery-counter" id="portalStageCounter">1 / ' + gallery.length + '</span>' : '') +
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

    var tags = String(u.fasilitas || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean).map(function (f) {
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

    document.getElementById('modalDetailPortalTitle').textContent = u.nama;
    document.getElementById('modalDetailPortalBody').innerHTML =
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
        '<div class="kos-tags" style="margin-bottom:0">' + (tags || '<span class="kos-tag">Fasilitas standar</span>') + '</div>' +
      '</div>' +
      rulesHtml +
      noteHtml;

    document.querySelectorAll('#modalDetailPortalBody .kos-gallery-thumb').forEach(function (thumbBtn) {
      thumbBtn.addEventListener('click', function () {
        var idx = Number(thumbBtn.getAttribute('data-gidx'));
        var item = gallery[idx];
        if (!item) return;
        document.getElementById('portalStageImg').src = item.gambar;
        document.getElementById('portalStageImg').alt = item.nama;
        document.getElementById('portalStageCaption').innerHTML = '<i class="fas fa-camera"></i> ' + K.esc(item.nama);
        var counter = document.getElementById('portalStageCounter');
        if (counter) counter.textContent = (idx + 1) + ' / ' + gallery.length;
        document.querySelectorAll('#modalDetailPortalBody .kos-gallery-thumb').forEach(function (b) { b.classList.remove('active'); });
        thumbBtn.classList.add('active');
      });
    });

    var waMsg = encodeURIComponent('Halo, saya ingin menanyakan detail unit ' + u.nama + ' di KosKita.');
    var waBtn = det.waHref
      ? '<a class="kos-button kos-button-small kos-button-outline" href="' + det.waHref + '?text=' + waMsg + '" target="_blank" rel="noopener"><i class="fab fa-whatsapp"></i> Tanya Pengelola</a>'
      : '';

    var foot = document.getElementById('modalDetailPortalFoot');
    if (u.status === 'Kosong') {
      foot.innerHTML = '<button type="button" class="kos-button kos-button-small kos-button-ghost" id="btnTutupDetailPortal">Tutup</button>' +
        waBtn +
        '<button type="button" class="kos-button kos-button-small" id="btnAjukanDariDetail"><i class="fas fa-calendar-check"></i> Ajukan Sewa</button>';
      document.getElementById('btnAjukanDariDetail').addEventListener('click', function () {
        closeDetailPortal();
        openSewaModal(u.id);
      });
    } else {
      foot.innerHTML = waBtn + '<button type="button" class="kos-button kos-button-small kos-button-ghost" id="btnTutupDetailPortal">Tutup</button>';
    }
    document.getElementById('btnTutupDetailPortal').addEventListener('click', closeDetailPortal);
    document.getElementById('modalDetailPortal').classList.add('open');
  }

  function openFasUmumPortal(id) {
    var item = DB.get('fasilitasUmum', id);
    if (!item) return;
    var src = K.resolveImage(item.gambar);
    document.getElementById('modalDetailPortalTitle').textContent = item.nama;
    document.getElementById('modalDetailPortalBody').innerHTML =
      '<div class="kos-gallery-stage">' +
      '<img src="' + K.esc(src) + '" alt="' + K.esc(item.nama) + '">' +
      '<span class="kos-gallery-caption"><i class="fas fa-image"></i> ' + K.esc(item.nama) + '</span>' +
      '</div>' +
      '<p style="margin:14px 0 0;color:#556660;font-size:15px;line-height:1.6">' +
      K.esc(item.deskripsi || 'Fasilitas bersama yang tersedia untuk penghuni.') + '</p>';
    document.getElementById('modalDetailPortalFoot').innerHTML =
      '<button type="button" class="kos-button kos-button-small kos-button-ghost" id="btnTutupDetailPortal">Tutup</button>';
    document.getElementById('btnTutupDetailPortal').addEventListener('click', closeDetailPortal);
    document.getElementById('modalDetailPortal').classList.add('open');
  }

  function closeDetailPortal() {
    document.getElementById('modalDetailPortal').classList.remove('open');
  }

  function renderRiwayat() {
    var penghuni = myPenghuni();
    var hunianPanel = document.getElementById('hunianAktifPanel');
    if (penghuni && penghuni.status === 'Aktif') {
      var unit = DB.get('unit', penghuni.idUnit);
      var hunianImg = unit ? K.unitImage(unit) : '';
      var hunianFallback = unit ? K.defaultUnitImage(unit) : '';
      hunianPanel.innerHTML =
        '<div class="kos-panel-head"><h2>Hunian Aktif Anda</h2><span class="kos-badge kos-badge-success">Aktif</span></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:16px;align-items:center">' +
        (hunianImg ? '<img src="' + K.esc(hunianImg) + '" alt="' + K.esc(unit.nama) + '" onerror="this.onerror=null;this.src=\'' + K.esc(hunianFallback) + '\'" style="width:120px;height:88px;object-fit:cover;border-radius:10px;border:1px solid #e2ebe5;flex-shrink:0">' : '') +
        '<div>' +
        '<p style="margin:0 0 6px;font-size:17px;font-weight:800;color:#173a32">' + K.esc(unit ? unit.nama : '-') + ' (' + K.esc(unit ? unit.jenis : '-') + ')</p>' +
        '<p style="margin:0 0 6px;color:#2b7d65;font-weight:700">' + K.rupiah(unit ? unit.harga : 0) + ' / bulan &bull; Masuk sejak ' + K.tgl(penghuni.tglMasuk) + '</p>' +
        '<p style="margin:0;color:#62736d;font-size:14px">Fasilitas: ' + K.esc(unit ? unit.fasilitas : '-') + '</p>' +
        '</div></div>';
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
    var sewaImg = K.unitImage(u);
    var sewaFallback = K.defaultUnitImage(u);
    document.getElementById('sewaUnitInfo').innerHTML =
      '<div style="display:flex;gap:12px;align-items:center">' +
      '<img src="' + K.esc(sewaImg) + '" alt="' + K.esc(u.nama) + '" onerror="this.onerror=null;this.src=\'' + K.esc(sewaFallback) + '\'" style="width:76px;height:60px;object-fit:cover;border-radius:8px;flex-shrink:0">' +
      '<div><strong style="color:#173a32;font-size:16px">' + K.esc(u.nama) + '</strong> &bull; ' + K.esc(u.jenis) +
      '<div style="color:#2b7d65;font-weight:800;margin-top:4px">' + K.rupiah(u.harga) + ' / bulan</div>' +
      '<small style="color:#5f706a">' + K.esc(u.fasilitas || '') + '</small></div></div>';
    document.getElementById('modalSewa').classList.add('open');
  }

  function closeSewaModal() {
    document.getElementById('modalSewa').classList.remove('open');
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderHeaderAndStats();
    renderUnits();
    renderPortalFasUmum();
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
      var detailBtn = e.target.closest('.btn-detail-portal');
      if (detailBtn) {
        openDetailPortal(detailBtn.getAttribute('data-id'));
        return;
      }
      var btn = e.target.closest('.btn-ajukan-unit');
      if (!btn) return;
      openSewaModal(btn.getAttribute('data-id'));
    });

    var pFasGrid = document.getElementById('portalFasUmumGrid');
    if (pFasGrid) {
      pFasGrid.addEventListener('click', function (e) {
        var card = e.target.closest('.kos-fasum-card');
        if (!card) return;
        openFasUmumPortal(card.getAttribute('data-fu-id'));
      });
    }

    document.getElementById('btnCloseDetailPortal').addEventListener('click', closeDetailPortal);
    document.getElementById('modalDetailPortal').addEventListener('click', function (e) {
      if (e.target === this) closeDetailPortal();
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
