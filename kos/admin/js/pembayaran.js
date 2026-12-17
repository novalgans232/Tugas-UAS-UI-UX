/* Modul Pembayaran sewa bulanan */
(function () {
  var K = KOS, DB = K.DB;
  var now = new Date();

  function penghuni(id) { return DB.get('penghuni', id); }
  function unitDari(idPenghuni) { var p = penghuni(idPenghuni); return p ? DB.get('unit', p.idUnit) : null; }

  K.crud({
    table: 'pembayaran',
    title: 'Pembayaran',
    exportable: true,
    columns: [
      { title: 'NO', render: function (r, no) { return no; } },
      { title: 'PENGHUNI', render: function (r) { var p = penghuni(r.idPenghuni); return K.esc(p ? p.nama : '-'); } },
      { title: 'UNIT', render: function (r) { var u = unitDari(r.idPenghuni); return K.esc(u ? u.nama : '-'); } },
      { title: 'PERIODE', render: function (r) { return K.BULAN[r.bulan - 1] + ' ' + r.tahun; } },
      { title: 'TGL BAYAR', render: function (r) { return K.tgl(r.tglBayar); } },
      { title: 'JUMLAH', render: function (r) { return K.rupiah(r.jumlah); } },
      { title: 'METODE', render: function (r) { return K.esc(r.metode); } },
      { title: 'KETERANGAN', render: function (r) { return K.esc(r.ket || '-'); } }
    ],
    fields: [
      { name: 'idPenghuni', label: 'PENGHUNI', type: 'select', numeric: true, col: 12,
        hint: 'Hanya penghuni aktif yang tampil.',
        optionsFn: function (row) {
          return DB.all('penghuni').filter(function (p) { return p.status === 'Aktif' || (row && p.id === row.idPenghuni); })
            .map(function (p) { var u = DB.get('unit', p.idUnit); return { value: p.id, label: p.nama + ' - ' + (u ? u.nama : '-') }; });
        } },
      { name: 'bulan', label: 'BULAN', type: 'select', numeric: true, col: 4,
        options: K.BULAN.map(function (b, i) { return { value: i + 1, label: b }; }) },
      { name: 'tahun', label: 'TAHUN', type: 'number', min: 2000, max: 2100, col: 4 },
      { name: 'tglBayar', label: 'TANGGAL BAYAR', type: 'date', col: 4 },
      { name: 'jumlah', label: 'JUMLAH (Rp)', type: 'number', min: 1, col: 6, hint: 'Terisi otomatis sesuai harga unit, boleh diubah.' },
      { name: 'metode', label: 'METODE', type: 'select', options: ['Tunai', 'Transfer', 'E-Wallet'], col: 6 },
      { name: 'ket', label: 'KETERANGAN', type: 'textarea', required: false, placeholder: 'Opsional, mis. bayar lewat BCA' }
    ],
    defaults: function () {
      return { bulan: now.getMonth() + 1, tahun: now.getFullYear(), tglBayar: K.hariIni(), metode: 'Transfer' };
    },
    onOpen: function (form, row) {
      var pilih = form.querySelector('#f_idPenghuni'), jml = form.querySelector('#f_jumlah');
      pilih.addEventListener('change', function () {
        var u = unitDari(Number(pilih.value));
        if (u) jml.value = u.harga;
      });
    },
    validate: function (d, lama) {
      if (!penghuni(d.idPenghuni)) return 'Pilih penghuni.';
      if (d.jumlah <= 0) return 'Jumlah pembayaran harus lebih dari 0.';
      var kembar = DB.all('pembayaran').some(function (b) {
        return b.idPenghuni === d.idPenghuni && b.bulan === d.bulan && b.tahun === d.tahun && (!lama || b.id !== lama.id);
      });
      if (kembar) return 'Pembayaran ' + K.BULAN[d.bulan - 1] + ' ' + d.tahun + ' untuk penghuni ini sudah tercatat.';
      return null;
    }
  });
})();
