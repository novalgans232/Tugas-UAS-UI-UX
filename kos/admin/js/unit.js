/* Modul Unit (padanan "Area Parkir"): kamar kos & rumah kontrakan */
(function () {
  var K = KOS, DB = K.DB;

  function penghuniAktif(idUnit) {
    return DB.all('penghuni').filter(function (p) { return p.status === 'Aktif' && p.idUnit === idUnit; })[0] || null;
  }

  K.crud({
    table: 'unit',
    title: 'Unit',
    columns: [
      { title: 'NO', render: function (r, no) { return no; } },
      { title: 'NAMA UNIT', render: function (r) { return K.esc(r.nama); } },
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
      { name: 'fasilitas', label: 'FASILITAS', type: 'textarea', placeholder: 'AC, kasur, lemari, KM dalam', required: false }
    ],
    defaults: function () { return { jenis: 'Kamar Kos', status: 'Kosong' }; },
    validate: function (d, lama) {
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
})();
