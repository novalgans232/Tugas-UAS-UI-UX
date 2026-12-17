/* Modul Penghuni (padanan "Kendaraan"): data penyewa kamar kos / rumah kontrakan */
(function () {
  var K = KOS, DB = K.DB;

  function namaUnit(id) { var u = DB.get('unit', id); return u ? u.nama : '-'; }

  K.crud({
    table: 'penghuni',
    title: 'Penghuni',
    columns: [
      { title: 'NO', render: function (r, no) { return no; } },
      { title: 'NAMA', render: function (r) { return K.esc(r.nama); } },
      { title: 'NO KTP', render: function (r) { return K.esc(r.noKtp); } },
      { title: 'NO HP', render: function (r) { return K.esc(r.noHp); } },
      { title: 'PEKERJAAN', render: function (r) { return K.esc(r.pekerjaan); } },
      { title: 'UNIT', render: function (r) { return K.esc(namaUnit(r.idUnit)); } },
      { title: 'TGL MASUK', render: function (r) { return K.tgl(r.tglMasuk); } },
      { title: 'STATUS', render: function (r) { return K.badge(r.status, r.status === 'Aktif' ? 'success' : 'secondary'); } }
    ],
    fields: [
      { name: 'nama', label: 'NAMA LENGKAP', placeholder: 'Masukkan nama', col: 6 },
      { name: 'noKtp', label: 'NO KTP', placeholder: '16 digit', col: 6 },
      { name: 'noHp', label: 'NO HP / WHATSAPP', type: 'tel', placeholder: '08xxxxxxxxxx', col: 6 },
      { name: 'pekerjaan', label: 'PEKERJAAN', placeholder: 'Mahasiswa / Karyawan / ...', col: 6 },
      { name: 'idUnit', label: 'UNIT YANG DISEWA', type: 'select', numeric: true, col: 6,
        hint: 'Hanya unit berstatus Kosong yang bisa dipilih.',
        optionsFn: function (row) {
          return DB.all('unit').filter(function (u) { return u.status === 'Kosong' || (row && u.id === row.idUnit); })
            .map(function (u) { return { value: u.id, label: u.nama + ' (' + u.jenis + ') - ' + K.rupiah(u.harga) }; });
        } },
      { name: 'tglMasuk', label: 'TANGGAL MASUK', type: 'date', col: 3 },
      { name: 'status', label: 'STATUS', type: 'select', options: ['Aktif', 'Keluar'], col: 3 }
    ],
    defaults: function () { return { tglMasuk: K.hariIni(), status: 'Aktif' }; },
    validate: function (d, lama) {
      if (!/^\d{16}$/.test(d.noKtp)) return 'No KTP harus 16 digit angka.';
      if (!/^[0-9+][0-9]{8,14}$/.test(d.noHp)) return 'No HP tidak valid (9-15 digit).';
      var unit = DB.get('unit', d.idUnit);
      if (!unit) return 'Pilih unit yang disewa.';
      if (d.status === 'Aktif') {
        var bentrok = DB.all('penghuni').some(function (p) {
          return p.status === 'Aktif' && p.idUnit === d.idUnit && (!lama || p.id !== lama.id);
        });
        if (bentrok) return 'Unit ' + unit.nama + ' sudah dihuni penghuni aktif lain.';
        if (unit.status === 'Perawatan') return 'Unit ' + unit.nama + ' sedang dalam perawatan.';
      }
      return null;
    },
    canDelete: function (r) {
      var ada = DB.all('pembayaran').some(function (b) { return b.idPenghuni === r.id; });
      return ada ? 'Penghuni masih punya riwayat pembayaran. Ubah statusnya menjadi "Keluar" saja.' : null;
    },
    after: function () { DB.syncUnits(); }
  });
})();
