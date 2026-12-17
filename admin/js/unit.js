/* Modul Unit & Fasilitas: kamar kos, rumah kontrakan, foto unit, foto fasilitas unit, dan galeri fasilitas umum */
(function () {
  'use strict';

  var K = KOS, DB = K.DB;
  var ADMIN_PREFIX = '../user/';
  var formMediaEditor = null;
  var quickMediaEditor = null;
  var quickPhotoUnitId = null;
  var quickDetailUnitId = null;
  var DETAIL_KEYS = ['deskripsi', 'lokasi', 'tipePenghuni', 'ukuran', 'lantai', 'kapasitas', 'listrik', 'deposit', 'minSewa', 'kontakWa', 'catatan', 'peraturan'];

  function penghuniAktif(idUnit) {
    return DB.all('penghuni').filter(function (p) { return p.status === 'Aktif' && p.idUnit === idUnit; })[0] || null;
  }

  function splitFacilities(text) {
    return String(text || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function cloneFacilityPhotos(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(function (item) { return item && item.gambar; }).map(function (item) {
      return { nama: String(item.nama || 'Fasilitas').trim(), gambar: String(item.gambar) };
    });
  }

  function isValidImageInput(url) {
    return /^(data:image\/|https?:\/\/|\/|\.\.\/|img\/)/i.test(String(url || '').trim());
  }

  /* ---------- Editor reusable: Foto Utama Unit + Foto Fasilitas Unit ---------- */
  function createUnitMediaEditor(container, initialData, opts) {
    opts = opts || {};
    var state = {
      gambar: (initialData && initialData.gambar) ? String(initialData.gambar) : '',
      fotoFasilitas: cloneFacilityPhotos(initialData && initialData.fotoFasilitas)
    };
    var pendingQuickName = '';
    var pendingReplaceIdx = -1;

    function currentJenis() {
      if (opts.getJenis) return opts.getJenis();
      return (initialData && initialData.jenis) || 'Kamar Kos';
    }

    function currentFacilities() {
      if (opts.getFasilitas) return splitFacilities(opts.getFasilitas());
      return splitFacilities(initialData && initialData.fasilitas);
    }

    function render() {
      var jenis = currentJenis();
      var fallbackSrc = K.defaultUnitImage({ jenis: jenis }, ADMIN_PREFIX);
      var mainSrc = K.unitImage({ jenis: jenis, gambar: state.gambar }, ADMIN_PREFIX);
      var hasCustomMain = Boolean(state.gambar);

      var existingNames = state.fotoFasilitas.map(function (x) { return x.nama.toLowerCase(); });
      var suggestions = currentFacilities().filter(function (name) {
        return existingNames.indexOf(name.toLowerCase()) === -1;
      });

      var suggestHtml = suggestions.length
        ? '<div class="kos-fas-suggest mb-2"><small class="text-muted mr-1">Tambah cepat foto fasilitas:</small>' +
            suggestions.map(function (name) {
              return '<button type="button" class="btn btn-xs btn-outline-success kos-btn-quick-fas" data-name="' + K.esc(name) + '">' +
                '<i class="fas fa-plus"></i> ' + K.esc(name) + '</button>';
            }).join('') + '</div>'
        : '';

      var fasCardsHtml = state.fotoFasilitas.length
        ? '<div class="kos-fas-grid">' + state.fotoFasilitas.map(function (item, idx) {
            var src = K.resolveImage(item.gambar, ADMIN_PREFIX);
            return '<div class="kos-fas-card" data-idx="' + idx + '">' +
              '<div class="kos-fas-thumb-wrap">' +
                '<img src="' + K.esc(src) + '" alt="' + K.esc(item.nama) + '" class="kos-fas-thumb" onerror="this.onerror=null;this.src=\'' + K.esc(fallbackSrc) + '\'">' +
              '</div>' +
              '<div class="kos-fas-card-body">' +
                '<input type="text" class="form-control form-control-sm kos-fas-name-input" data-idx="' + idx + '" value="' + K.esc(item.nama) + '" placeholder="Nama fasilitas">' +
                '<div class="kos-fas-card-actions">' +
                  '<button type="button" class="btn btn-xs btn-outline-primary kos-btn-replace-fas" data-idx="' + idx + '" title="Ganti gambar dari komputer"><i class="fas fa-sync-alt"></i> Ganti</button>' +
                  '<button type="button" class="btn btn-xs btn-outline-secondary kos-btn-url-fas" data-idx="' + idx + '" title="Ganti dengan URL gambar"><i class="fas fa-link"></i> URL</button>' +
                  '<button type="button" class="btn btn-xs btn-outline-danger kos-btn-del-fas" data-idx="' + idx + '" title="Hapus foto fasilitas"><i class="fas fa-trash"></i></button>' +
                '</div>' +
              '</div>' +
            '</div>';
          }).join('') + '</div>'
        : '<div class="text-muted small py-2"><i class="far fa-images mr-1"></i> Belum ada foto fasilitas untuk unit ini. Klik tombol fasilitas di atas atau tambahkan di bawah.</div>';

      container.innerHTML =
        '<div class="kos-media-section">' +
          '<div class="kos-media-subtitle"><i class="fas fa-home mr-1"></i> Foto Utama Unit ' +
            '<span class="badge badge-' + (hasCustomMain ? 'success' : 'secondary') + ' ml-1">' + (hasCustomMain ? 'Foto Kustom' : 'Foto Default') + '</span>' +
          '</div>' +
          '<div class="kos-media-box">' +
            '<div class="kos-media-preview-wrap">' +
              '<img src="' + K.esc(mainSrc) + '" alt="Foto utama unit" class="kos-media-preview" onerror="this.onerror=null;this.src=\'' + K.esc(fallbackSrc) + '\'">' +
            '</div>' +
            '<div class="kos-media-controls">' +
              '<div class="d-flex flex-wrap align-items-center" style="gap:8px">' +
                '<button type="button" class="btn btn-sm btn-primary kos-btn-upload-main"><i class="fas fa-upload mr-1"></i> ' + (hasCustomMain ? 'Ganti Foto Unit' : 'Upload Foto Unit') + '</button>' +
                (hasCustomMain ? '<button type="button" class="btn btn-sm btn-outline-danger kos-btn-reset-main"><i class="fas fa-undo mr-1"></i> Pakai Default</button>' : '') +
              '</div>' +
              '<div class="input-group input-group-sm mt-2">' +
                '<input type="text" class="form-control kos-input-main-url" value="' + K.esc(hasCustomMain && state.gambar.indexOf('data:') !== 0 ? state.gambar : '') + '" placeholder="Atau tempel URL gambar unit (https://...)">' +
                '<div class="input-group-append"><button type="button" class="btn btn-outline-secondary kos-btn-apply-main-url">Pakai URL</button></div>' +
              '</div>' +
              '<small class="form-text text-muted mb-0">Foto ini tampil di kartu katalog &amp; detail unit pada halaman user.</small>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="kos-media-section mt-3">' +
          '<div class="kos-media-subtitle"><i class="fas fa-images mr-1"></i> Foto Fasilitas Unit ' +
            '<span class="badge badge-info ml-1">' + state.fotoFasilitas.length + ' foto</span>' +
          '</div>' +
          suggestHtml +
          '<div class="kos-fas-addbar">' +
            '<input type="text" class="form-control form-control-sm kos-new-fas-name" placeholder="Nama fasilitas (misal: AC, KM Dalam, Dapur, Parkiran)">' +
            '<button type="button" class="btn btn-sm btn-success kos-btn-add-fas-file"><i class="fas fa-upload mr-1"></i> Upload Foto</button>' +
            '<button type="button" class="btn btn-sm btn-outline-secondary kos-btn-add-fas-url"><i class="fas fa-link mr-1"></i> Dari URL</button>' +
          '</div>' +
          fasCardsHtml +
        '</div>' +
        '<input type="file" accept="image/*" class="d-none kos-file-main">' +
        '<input type="file" accept="image/*" class="d-none kos-file-fas-add">' +
        '<input type="file" accept="image/*" class="d-none kos-file-fas-replace">';
    }

    container.addEventListener('click', function (e) {
      var btn;

      if (e.target.closest('.kos-btn-upload-main')) {
        container.querySelector('.kos-file-main').click();
        return;
      }
      if (e.target.closest('.kos-btn-reset-main')) {
        state.gambar = '';
        render();
        return;
      }
      if (e.target.closest('.kos-btn-apply-main-url')) {
        var url = container.querySelector('.kos-input-main-url').value.trim();
        if (!url) { K.notify('Masukkan URL gambar terlebih dahulu.', 'danger'); return; }
        if (!isValidImageInput(url)) { K.notify('URL gambar harus diawali https://, http://, atau path gambar valid.', 'danger'); return; }
        state.gambar = url;
        render();
        return;
      }

      btn = e.target.closest('.kos-btn-quick-fas');
      if (btn) {
        pendingQuickName = btn.getAttribute('data-name') || 'Fasilitas';
        container.querySelector('.kos-file-fas-add').click();
        return;
      }

      if (e.target.closest('.kos-btn-add-fas-file')) {
        var nameInput = container.querySelector('.kos-new-fas-name');
        pendingQuickName = (nameInput && nameInput.value.trim()) || '';
        container.querySelector('.kos-file-fas-add').click();
        return;
      }

      if (e.target.closest('.kos-btn-add-fas-url')) {
        var nmInput = container.querySelector('.kos-new-fas-name');
        var nm = (nmInput && nmInput.value.trim()) || prompt('Masukkan nama fasilitas (misal: AC, KM Dalam, Dapur):', '');
        if (!nm || !nm.trim()) return;
        var u = prompt('Tempel URL gambar untuk fasilitas "' + nm.trim() + '":', 'https://');
        if (!u || !u.trim() || u.trim() === 'https://') return;
        if (!isValidImageInput(u)) { K.notify('URL gambar tidak valid.', 'danger'); return; }
        state.fotoFasilitas.push({ nama: nm.trim(), gambar: u.trim() });
        render();
        return;
      }

      btn = e.target.closest('.kos-btn-replace-fas');
      if (btn) {
        pendingReplaceIdx = Number(btn.getAttribute('data-idx'));
        container.querySelector('.kos-file-fas-replace').click();
        return;
      }

      btn = e.target.closest('.kos-btn-url-fas');
      if (btn) {
        var rIdx = Number(btn.getAttribute('data-idx'));
        if (!state.fotoFasilitas[rIdx]) return;
        var cur = state.fotoFasilitas[rIdx].gambar;
        var nextUrl = prompt('Tempel URL gambar baru untuk "' + state.fotoFasilitas[rIdx].nama + '":', cur.indexOf('data:') === 0 ? 'https://' : cur);
        if (!nextUrl || !nextUrl.trim() || nextUrl.trim() === 'https://') return;
        if (!isValidImageInput(nextUrl)) { K.notify('URL gambar tidak valid.', 'danger'); return; }
        state.fotoFasilitas[rIdx].gambar = nextUrl.trim();
        render();
        return;
      }

      btn = e.target.closest('.kos-btn-del-fas');
      if (btn) {
        var dIdx = Number(btn.getAttribute('data-idx'));
        state.fotoFasilitas.splice(dIdx, 1);
        render();
      }
    });

    container.addEventListener('input', function (e) {
      if (e.target.classList.contains('kos-fas-name-input')) {
        var idx = Number(e.target.getAttribute('data-idx'));
        if (state.fotoFasilitas[idx]) state.fotoFasilitas[idx].nama = e.target.value;
      }
    });

    container.addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;

      if (e.target.classList.contains('kos-file-main')) {
        K.compressImage(file, { maxWidth: 900, maxHeight: 675, quality: 0.76 }, function (res) {
          if (!res.ok) { K.notify(res.message, 'danger'); return; }
          state.gambar = res.dataUrl;
          render();
        });
        return;
      }

      if (e.target.classList.contains('kos-file-fas-add')) {
        var label = pendingQuickName || file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Fasilitas';
        pendingQuickName = '';
        K.compressImage(file, { maxWidth: 720, maxHeight: 540, quality: 0.74 }, function (res) {
          if (!res.ok) { K.notify(res.message, 'danger'); return; }
          state.fotoFasilitas.push({ nama: label, gambar: res.dataUrl });
          render();
        });
        return;
      }

      if (e.target.classList.contains('kos-file-fas-replace')) {
        var idx = pendingReplaceIdx;
        pendingReplaceIdx = -1;
        if (!state.fotoFasilitas[idx]) return;
        K.compressImage(file, { maxWidth: 720, maxHeight: 540, quality: 0.74 }, function (res) {
          if (!res.ok) { K.notify(res.message, 'danger'); return; }
          state.fotoFasilitas[idx].gambar = res.dataUrl;
          render();
        });
      }
    });

    render();

    return {
      refresh: render,
      reset: function (data) {
        state.gambar = (data && data.gambar) ? String(data.gambar) : '';
        state.fotoFasilitas = cloneFacilityPhotos(data && data.fotoFasilitas);
        render();
      },
      getValue: function () {
        return {
          gambar: state.gambar,
          fotoFasilitas: state.fotoFasilitas.filter(function (x) { return x && x.gambar; }).map(function (x) {
            return { nama: String(x.nama || 'Fasilitas').trim() || 'Fasilitas', gambar: x.gambar };
          })
        };
      }
    };
  }

  /* ---------- CRUD Tabel Unit ---------- */
  var crudApi = K.crud({
    table: 'unit',
    title: 'Unit',
    columns: [
      { title: 'NO', render: function (r, no) { return no; } },
      { title: 'NAMA UNIT', render: function (r) { return '<strong>' + K.esc(r.nama) + '</strong>'; } },
      { title: 'FOTO', render: function (r) {
        var src = K.unitImage(r, ADMIN_PREFIX);
        var fallback = K.defaultUnitImage(r, ADMIN_PREFIX);
        var jmlFas = Array.isArray(r.fotoFasilitas) ? r.fotoFasilitas.length : 0;
        return '<div class="kos-tbl-photo-cell">' +
          '<img src="' + K.esc(src) + '" alt="' + K.esc(r.nama) + '" class="kos-tbl-thumb btn-kelola-foto" data-id="' + r.id + '" title="Klik untuk kelola foto unit &amp; fasilitas" onerror="this.onerror=null;this.src=\'' + K.esc(fallback) + '\'">' +
          '<div class="kos-tbl-photo-meta">' +
            '<button type="button" class="btn btn-xs btn-info btn-kelola-foto" data-id="' + r.id + '" title="Kelola foto unit &amp; fasilitas"><i class="fas fa-camera"></i> Foto</button>' +
            '<button type="button" class="btn btn-xs btn-secondary btn-kelola-detail" data-id="' + r.id + '" title="Sesuaikan detail unit di halaman user"><i class="fas fa-sliders-h"></i> Detail</button>' +
            (jmlFas ? '<span class="badge badge-light border" title="' + jmlFas + ' foto fasilitas"><i class="fas fa-images text-info"></i> +' + jmlFas + '</span>' : '') +
          '</div>' +
        '</div>';
      } },
      { title: 'JENIS', render: function (r) { return K.esc(r.jenis); } },
      { title: 'HARGA / BULAN', render: function (r) { return K.rupiah(r.harga); } },
      { title: 'FASILITAS', render: function (r) { return K.esc(r.fasilitas); } },
      { title: 'PENGHUNI', render: function (r) { var p = penghuniAktif(r.id); return p ? K.esc(p.nama) : '-'; } },
      { title: 'STATUS', render: function (r) {
        return K.badge(r.status, r.status === 'Kosong' ? 'success' : r.status === 'Terisi' ? 'primary' : 'warning');
      } }
    ],
    fields: [
      { name: 'nama', label: 'NAMA UNIT', placeholder: 'Contoh: Kamar A1 / Kontrakan Melati', col: 6 },
      { name: 'jenis', label: 'JENIS', type: 'select', options: ['Kamar Kos', 'Rumah Kontrakan'], col: 6 },
      { name: 'harga', label: 'HARGA SEWA PER BULAN (Rp)', type: 'number', min: 1, placeholder: '850000', col: 6 },
      { name: 'status', label: 'STATUS', type: 'select', col: 6,
        hint: 'Status "Terisi" diatur otomatis saat ada penghuni aktif.',
        optionsFn: function (row) { return row && penghuniAktif(row.id) ? ['Terisi'] : ['Kosong', 'Perawatan']; } },
      { name: 'fasilitas', label: 'FASILITAS', type: 'textarea', placeholder: 'AC, kasur, lemari, KM dalam', required: false },
      {
        name: '_detailHeading',
        type: 'custom',
        raw: true,
        render: function () {
          return '<div class="col-12 mt-2 mb-2"><div class="kos-form-section-title"><i class="fas fa-sliders-h mr-1"></i> Detail Lengkap Unit <small class="text-muted font-weight-normal">(tampil saat user klik Detail)</small></div></div>';
        },
        read: function () { return undefined; }
      },
      { name: 'deskripsi', label: 'DESKRIPSI UNIT', type: 'textarea', placeholder: 'Jelaskan suasana kamar/rumah, pencahayaan, dan keunggulannya', required: false, col: 12 },
      { name: 'lokasi', label: 'LOKASI / POSISI', placeholder: 'Contoh: Blok B - Lantai 2, dekat taman', required: false, col: 8 },
      { name: 'tipePenghuni', label: 'PERUNTUKAN', type: 'select', options: ['Campur', 'Putra', 'Putri', 'Keluarga'], required: false, col: 4 },
      { name: 'ukuran', label: 'UKURAN / LUAS', placeholder: 'Contoh: 3 x 4 m / Tipe 45 m²', required: false, col: 4 },
      { name: 'lantai', label: 'LANTAI', placeholder: 'Contoh: Lantai 1', required: false, col: 4 },
      { name: 'kapasitas', label: 'KAPASITAS', placeholder: 'Contoh: 1 - 2 Orang', required: false, col: 4 },
      { name: 'listrik', label: 'LISTRIK &amp; AIR', placeholder: 'Contoh: Token prabayar (air termasuk)', required: false, col: 4 },
      { name: 'deposit', label: 'DEPOSIT / JAMINAN', placeholder: 'Contoh: Rp 0 (Tanpa deposit)', required: false, col: 4 },
      { name: 'minSewa', label: 'MINIMAL SEWA', placeholder: 'Contoh: 1 Bulan', required: false, col: 4 },
      { name: 'kontakWa', label: 'NO. WHATSAPP PENGELOLA', type: 'tel', placeholder: '081200000002 (kosongkan jika disembunyikan)', required: false, col: 6 },
      { name: 'catatan', label: 'CATATAN TAMBAHAN', placeholder: 'Contoh: Bebas banjir, dekat minimarket 24 jam', required: false, col: 6 },
      { name: 'peraturan', label: 'PERATURAN UNIT', type: 'textarea', placeholder: 'Tulis 1 aturan per baris atau pisahkan tanda ;', required: false, col: 12 },
      {
        name: 'gambar',
        label: 'GAMBAR UNIT &amp; FOTO FASILITAS',
        type: 'custom',
        col: 12,
        render: function () { return '<div id="unitMediaEditorMount"></div>'; },
        read: function () { return formMediaEditor ? formMediaEditor.getValue().gambar : ''; }
      },
      {
        name: 'fotoFasilitas',
        type: 'custom',
        raw: true,
        render: function () { return ''; },
        read: function () { return formMediaEditor ? formMediaEditor.getValue().fotoFasilitas : []; }
      }
    ],
    defaults: function () {
      var def = K.unitDetails({ jenis: 'Kamar Kos' });
      return {
        jenis: 'Kamar Kos', status: 'Kosong', gambar: '', fotoFasilitas: [],
        deskripsi: def.deskripsi, lokasi: def.lokasi, tipePenghuni: def.tipePenghuni,
        ukuran: def.ukuran, lantai: def.lantai, kapasitas: def.kapasitas,
        listrik: def.listrik, deposit: def.deposit, minSewa: def.minSewa,
        kontakWa: def.kontakWa, catatan: def.catatan, peraturan: def.peraturan
      };
    },
    onOpen: function (form, row) {
      if (row) {
        var det = K.unitDetails(row);
        DETAIL_KEYS.forEach(function (k) {
          var el = form.querySelector('#f_' + k);
          if (el && row[k] == null) el.value = det[k] || '';
        });
      }
      var mount = form.querySelector('#unitMediaEditorMount');
      if (!mount) return;
      formMediaEditor = createUnitMediaEditor(mount, row || { jenis: 'Kamar Kos', gambar: '', fotoFasilitas: [] }, {
        getJenis: function () { var el = form.querySelector('#f_jenis'); return el ? el.value : 'Kamar Kos'; },
        getFasilitas: function () { var el = form.querySelector('#f_fasilitas'); return el ? el.value : ''; }
      });
      var jenisEl = form.querySelector('#f_jenis');
      var fasEl = form.querySelector('#f_fasilitas');
      if (jenisEl) jenisEl.addEventListener('change', function () { formMediaEditor.refresh(); });
      if (fasEl) fasEl.addEventListener('blur', function () { formMediaEditor.refresh(); });
    },
    onReset: function (form, row) {
      if (formMediaEditor) formMediaEditor.reset(row || { jenis: 'Kamar Kos', gambar: '', fotoFasilitas: [] });
    },
    validate: function (d, lama) {
      delete d._detailHeading;
      var kembar = DB.all('unit').some(function (u) {
        return u.nama.toLowerCase() === d.nama.toLowerCase() && (!lama || u.id !== lama.id);
      });
      if (kembar) return 'Nama unit "' + d.nama + '" sudah dipakai.';
      if (d.harga <= 0) return 'Harga sewa harus lebih dari 0.';
      var dipakai = lama && penghuniAktif(lama.id);
      d.status = dipakai ? 'Terisi' : (d.status === 'Terisi' ? 'Kosong' : d.status);
      return null;
    },
    canDelete: function (r) {
      var dipakai = DB.all('penghuni').some(function (p) { return p.idUnit === r.id; });
      return dipakai ? 'Unit tidak bisa dihapus karena tercatat pada data penghuni.' : null;
    },
    after: function () { DB.syncUnits(); }
  });

  /* ---------- Modal Kelola Foto Cepat (1 klik dari tabel unit) ---------- */
  $(function () {
    $('#tabel').on('click', '.btn-kelola-foto', function () {
      var u = DB.get('unit', $(this).data('id'));
      if (!u) return;
      quickPhotoUnitId = u.id;
      $('#modalFotoUnitJudul').html('<i class="fas fa-camera mr-1"></i> Kelola Foto: ' + K.esc(u.nama));
      var body = document.getElementById('fotoUnitBody');
      body.innerHTML = '<div id="quickMediaMount"></div>';
      quickMediaEditor = createUnitMediaEditor(document.getElementById('quickMediaMount'), u, {
        getJenis: function () { return u.jenis; },
        getFasilitas: function () { return u.fasilitas; }
      });
      $('#modalFotoUnit').modal('show');
    });

    $('#formFotoUnit').on('submit', function (e) {
      e.preventDefault();
      if (!quickPhotoUnitId || !quickMediaEditor) return;
      var val = quickMediaEditor.getValue();
      DB.update('unit', quickPhotoUnitId, {
        gambar: val.gambar,
        fotoFasilitas: val.fotoFasilitas
      });
      $('#modalFotoUnit').modal('hide');
      if (crudApi && crudApi.draw) crudApi.draw();
      K.notify('Gambar unit & fasilitas berhasil disimpan.');
    });

    /* ---------- Modal Sesuaikan Detail Unit (1 klik dari tabel unit) ---------- */
    $('#tabel').on('click', '.btn-kelola-detail', function () {
      var u = DB.get('unit', $(this).data('id'));
      if (!u) return;
      quickDetailUnitId = u.id;
      var det = K.unitDetails(u);
      $('#modalDetailAdminJudul').html('<i class="fas fa-sliders-h mr-1"></i> Sesuaikan Detail: ' + K.esc(u.nama));
      DETAIL_KEYS.forEach(function (k) {
        var el = document.getElementById('du_' + k);
        if (el) el.value = (u[k] != null) ? u[k] : (det[k] || '');
      });
      $('#modalDetailUnitAdmin').modal('show');
    });

    $('#formDetailUnitAdmin').on('submit', function (e) {
      e.preventDefault();
      if (!quickDetailUnitId) return;
      var patch = {};
      DETAIL_KEYS.forEach(function (k) {
        var el = document.getElementById('du_' + k);
        patch[k] = el ? el.value.trim() : '';
      });
      DB.update('unit', quickDetailUnitId, patch);
      $('#modalDetailUnitAdmin').modal('hide');
      if (crudApi && crudApi.draw) crudApi.draw();
      K.notify('Detail unit berhasil diperbarui.');
    });

    /* ---------- Galeri Foto Fasilitas Umum ---------- */
    var fuCurrentImg = '';

    function updateFuPreview(src) {
      fuCurrentImg = src || '';
      var img = document.getElementById('fuPreview');
      var ph = document.getElementById('fuPlaceholder');
      var clr = document.getElementById('fuClear');
      if (fuCurrentImg) {
        img.src = K.resolveImage(fuCurrentImg, ADMIN_PREFIX);
        img.classList.remove('d-none');
        ph.classList.add('d-none');
        clr.classList.remove('d-none');
      } else {
        img.removeAttribute('src');
        img.classList.add('d-none');
        ph.classList.remove('d-none');
        clr.classList.add('d-none');
      }
    }

    function renderFasilitasUmum() {
      var list = DB.all('fasilitasUmum');
      var grid = document.getElementById('fasilitasUmumGrid');
      if (!grid) return;
      if (!list.length) {
        grid.innerHTML = '<div class="col-12"><div class="text-center text-muted py-4 border rounded bg-light">' +
          '<i class="far fa-images fa-2x mb-2 d-block"></i>' +
          'Belum ada foto fasilitas umum. Klik <strong>Tambah Foto Fasilitas Umum</strong> untuk menambahkan foto area bersama (parkiran, dapur bersama, ruang tamu, dll).' +
          '</div></div>';
        return;
      }
      grid.innerHTML = list.map(function (item) {
        var src = K.resolveImage(item.gambar, ADMIN_PREFIX);
        return '<div class="col-md-4 col-sm-6 mb-3">' +
          '<div class="card h-100 mb-0 shadow-sm">' +
            '<div class="kos-fu-card-img-wrap">' +
              '<img src="' + K.esc(src) + '" alt="' + K.esc(item.nama) + '" class="kos-fu-card-img">' +
            '</div>' +
            '<div class="card-body py-2 px-3 d-flex flex-column">' +
              '<h6 class="font-weight-bold mb-1">' + K.esc(item.nama) + '</h6>' +
              '<p class="text-muted small mb-2 flex-grow-1">' + K.esc(item.deskripsi || 'Fasilitas bersama untuk penghuni.') + '</p>' +
              '<div class="d-flex" style="gap:6px">' +
                '<button type="button" class="btn btn-xs btn-warning flex-fill btn-ubah-fu" data-id="' + item.id + '"><i class="fas fa-pen"></i> Ubah / Ganti Foto</button>' +
                '<button type="button" class="btn btn-xs btn-danger btn-hapus-fu" data-id="' + item.id + '" title="Hapus"><i class="fas fa-trash"></i></button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
      }).join('');
    }

    function openFasUmumModal(item) {
      document.getElementById('fuId').value = item ? item.id : '';
      document.getElementById('fuNama').value = item ? item.nama : '';
      document.getElementById('fuDeskripsi').value = item ? (item.deskripsi || '') : '';
      document.getElementById('fuFile').value = '';
      var urlVal = (item && item.gambar && item.gambar.indexOf('data:') !== 0) ? item.gambar : '';
      document.getElementById('fuUrl').value = urlVal;
      document.getElementById('modalFasUmumJudul').textContent = item ? 'Ubah Foto Fasilitas Umum' : 'Tambah Foto Fasilitas Umum';
      updateFuPreview(item ? item.gambar : '');
      $('#modalFasUmum').modal('show');
    }

    $('#btnTambahFasUmum').on('click', function () { openFasUmumModal(null); });

    $('#fasilitasUmumGrid').on('click', '.btn-ubah-fu', function () {
      var item = DB.get('fasilitasUmum', $(this).data('id'));
      if (item) openFasUmumModal(item);
    });

    $('#fasilitasUmumGrid').on('click', '.btn-hapus-fu', function () {
      var item = DB.get('fasilitasUmum', $(this).data('id'));
      if (!item) return;
      if (!confirm('Hapus foto fasilitas "' + item.nama + '"?')) return;
      DB.remove('fasilitasUmum', item.id);
      renderFasilitasUmum();
      K.notify('Foto fasilitas umum dihapus.');
    });

    $('#fuFile').on('change', function () {
      var file = this.files && this.files[0];
      if (!file) return;
      K.compressImage(file, { maxWidth: 880, maxHeight: 620, quality: 0.76 }, function (res) {
        if (!res.ok) { K.notify(res.message, 'danger'); return; }
        document.getElementById('fuUrl').value = '';
        updateFuPreview(res.dataUrl);
      });
    });

    $('#fuApplyUrl').on('click', function () {
      var url = document.getElementById('fuUrl').value.trim();
      if (!url) { K.notify('Masukkan URL gambar terlebih dahulu.', 'danger'); return; }
      if (!isValidImageInput(url)) { K.notify('URL gambar tidak valid.', 'danger'); return; }
      updateFuPreview(url);
    });

    $('#fuClear').on('click', function () {
      document.getElementById('fuFile').value = '';
      document.getElementById('fuUrl').value = '';
      updateFuPreview('');
    });

    $('#formFasUmum').on('submit', function (e) {
      e.preventDefault();
      var nama = document.getElementById('fuNama').value.trim();
      var deskripsi = document.getElementById('fuDeskripsi').value.trim();
      var id = Number(document.getElementById('fuId').value || 0);
      if (!nama) { K.notify('Nama fasilitas wajib diisi.', 'danger'); return; }
      if (!fuCurrentImg) { K.notify('Silakan upload atau masukkan URL gambar fasilitas.', 'danger'); return; }

      if (id) {
        DB.update('fasilitasUmum', id, { nama: nama, deskripsi: deskripsi, gambar: fuCurrentImg });
        K.notify('Foto fasilitas umum berhasil diubah.');
      } else {
        DB.insert('fasilitasUmum', { nama: nama, deskripsi: deskripsi, gambar: fuCurrentImg });
        K.notify('Foto fasilitas umum berhasil ditambahkan.');
      }
      $('#modalFasUmum').modal('hide');
      renderFasilitasUmum();
    });

    renderFasilitasUmum();
  });
})();
