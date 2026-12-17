/* Dashboard: ringkasan unit, penghuni, pemasukan, dan tunggakan bulan ini */
$(function () {
  var K = KOS, DB = K.DB;
  var now = new Date(), bln = now.getMonth() + 1, thn = now.getFullYear();

  var unit = DB.all('unit'), penghuni = DB.all('penghuni'), bayar = DB.all('pembayaran');
  var aktif = penghuni.filter(function (p) { return p.status === 'Aktif'; });
  var terisi = unit.filter(function (u) { return u.status === 'Terisi'; }).length;
  var kosong = unit.filter(function (u) { return u.status === 'Kosong'; }).length;
  var rawat = unit.filter(function (u) { return u.status === 'Perawatan'; }).length;
  var kos = unit.filter(function (u) { return u.jenis === 'Kamar Kos'; }).length;
  var okupansi = unit.length ? Math.round(terisi / unit.length * 100) : 0;

  function total(b, t) {
    return bayar.filter(function (x) { return x.bulan === b && x.tahun === t; })
      .reduce(function (a, x) { return a + x.jumlah; }, 0);
  }

  /* kotak statistik */
  var kotak = [
    { warna: 'info', angka: unit.length, ket: 'Total Unit (' + kos + ' kos, ' + (unit.length - kos) + ' kontrakan)', ikon: 'fa-door-open', href: 'unit.html' },
    { warna: 'success', angka: okupansi + '<sup style="font-size:20px">%</sup>', ket: 'Okupansi (' + terisi + ' terisi, ' + kosong + ' kosong)', ikon: 'fa-chart-pie', href: 'unit.html' },
    { warna: 'warning', angka: aktif.length, ket: 'Penghuni Aktif', ikon: 'fa-users', href: 'penghuni.html' },
    { warna: 'danger', angka: '<span style="font-size:26px">' + K.rupiah(total(bln, thn)) + '</span>', ket: 'Pemasukan ' + K.BULAN[bln - 1], ikon: 'fa-money-bill-wave', href: 'pembayaran.html' }
  ];
  $('#kotakStat').html(kotak.map(function (k) {
    return '<div class="col-lg-3 col-6"><div class="small-box bg-' + k.warna + '"><div class="inner"><h3>' + k.angka + '</h3><p>' + k.ket + '</p></div>' +
      '<div class="icon"><i class="fas ' + k.ikon + '"></i></div>' +
      '<a href="' + k.href + '" class="small-box-footer">Selengkapnya <i class="fas fa-arrow-circle-right"></i></a></div></div>';
  }).join(''));

  /* grafik pemasukan 6 bulan */
  var label = [], nilai = [];
  for (var m = 5; m >= 0; m--) {
    var d = new Date(thn, now.getMonth() - m, 1);
    label.push(K.BULAN[d.getMonth()].slice(0, 3) + ' ' + String(d.getFullYear()).slice(2));
    nilai.push(total(d.getMonth() + 1, d.getFullYear()));
  }
  new Chart(document.getElementById('chartPemasukan'), {
    type: 'bar',
    data: { labels: label, datasets: [{ label: 'Pemasukan', data: nilai, backgroundColor: '#17a2b8' }] },
    options: {
      maintainAspectRatio: false, legend: { display: false },
      scales: { yAxes: [{ ticks: { beginAtZero: true, callback: function (v) { return v >= 1e6 ? (v / 1e6) + ' jt' : v; } } }] },
      tooltips: { callbacks: { label: function (t) { return K.rupiah(t.yLabel); } } }
    }
  });

  new Chart(document.getElementById('chartUnit'), {
    type: 'doughnut',
    data: { labels: ['Terisi', 'Kosong', 'Perawatan'], datasets: [{ data: [terisi, kosong, rawat], backgroundColor: ['#007bff', '#28a745', '#ffc107'] }] },
    options: { maintainAspectRatio: false, legend: { position: 'bottom' } }
  });

  /* belum bayar bulan ini */
  var periode = thn + '-' + (bln < 10 ? '0' : '') + bln;
  $('#periodeIni').text('(' + K.BULAN[bln - 1] + ' ' + thn + ')');
  var belum = aktif.filter(function (p) {
    if (p.tglMasuk.slice(0, 7) > periode) return false;
    return !bayar.some(function (x) { return x.idPenghuni === p.id && x.bulan === bln && x.tahun === thn; });
  });
  $('#tbTunggakan').html(belum.length ? belum.map(function (p) {
    var u = DB.get('unit', p.idUnit);
    return '<tr><td>' + K.esc(p.nama) + '</td><td>' + K.esc(u ? u.nama : '-') + '</td><td>' + K.rupiah(u ? u.harga : 0) + '</td><td>' + K.esc(p.noHp) + '</td></tr>';
  }).join('') : '<tr><td colspan="4" class="text-center text-success py-3"><i class="fas fa-check-circle"></i> Semua penghuni sudah membayar bulan ini</td></tr>');

  /* pembayaran terbaru */
  var terbaru = bayar.slice().sort(function (a, b) {
    return a.tglBayar < b.tglBayar ? 1 : a.tglBayar > b.tglBayar ? -1 : b.id - a.id;
  }).slice(0, 5);
  $('#tbTerbaru').html(terbaru.length ? terbaru.map(function (x) {
    var p = DB.get('penghuni', x.idPenghuni);
    return '<tr><td>' + K.tgl(x.tglBayar) + '</td><td>' + K.esc(p ? p.nama : '-') + '</td><td>' + K.BULAN[x.bulan - 1] + ' ' + x.tahun +
      '</td><td class="text-right">' + K.rupiah(x.jumlah) + '</td></tr>';
  }).join('') : '<tr><td colspan="4" class="text-center text-muted py-3">Belum ada pembayaran</td></tr>');

  /* pengajuan sewa masuk dari user */
  function renderPengajuan() {
    var list = DB.all('pengajuan').slice().sort(function (a, b) { return b.id - a.id; });
    var pending = list.filter(function (x) { return x.status === 'Menunggu'; }).length;
    $('#jmlPengajuanPending').text(pending + ' menunggu');
    $('#tbPengajuan').html(list.length ? list.map(function (req) {
      var u = DB.get('unit', req.idUnit);
      var cls = req.status === 'Disetujui' ? 'success' : req.status === 'Menunggu' ? 'warning' : 'secondary';
      var aksi = req.status === 'Menunggu'
        ? '<button class="btn btn-xs btn-success mr-1 btn-setujui" data-id="' + req.id + '"><i class="fas fa-check"></i> Setujui</button>' +
          '<button class="btn btn-xs btn-outline-danger btn-tolak" data-id="' + req.id + '"><i class="fas fa-times"></i> Tolak</button>'
        : '<span class="text-muted small">Selesai</span>';
      return '<tr><td>' + K.tgl(req.tglAjukan) + '</td><td><strong>' + K.esc(req.nama) + '</strong><br><small class="text-muted">' + K.esc(req.noHp) + '</small></td>' +
        '<td>' + K.esc(u ? u.nama : '-') + '</td><td>' + K.tgl(req.tglMasuk) + '</td><td>' + K.esc(req.durasi) + ' bln</td>' +
        '<td>' + K.badge(req.status, cls) + '</td><td class="text-right">' + aksi + '</td></tr>';
    }).join('') : '<tr><td colspan="7" class="text-center text-muted py-3">Belum ada pengajuan sewa dari user</td></tr>');
  }

  $('#tbPengajuan').on('click', '.btn-setujui', function () {
    var req = DB.get('pengajuan', $(this).data('id'));
    if (!req || req.status !== 'Menunggu') return;
    var u = DB.get('unit', req.idUnit);
    if (!u || u.status !== 'Kosong') {
      K.notify('Unit tidak lagi tersedia untuk disetujui.', 'danger');
      return;
    }
    var bentrok = DB.all('penghuni').some(function (p) { return p.status === 'Aktif' && p.idUnit === u.id; });
    if (bentrok) {
      K.notify('Unit sudah ditempati penghuni aktif.', 'danger');
      return;
    }
    DB.insert('penghuni', {
      nama: req.nama,
      noKtp: req.noKtp,
      noHp: req.noHp,
      pekerjaan: req.pekerjaan || 'Lainnya',
      idUnit: req.idUnit,
      tglMasuk: req.tglMasuk || K.hariIni(),
      status: 'Aktif',
      idPengguna: req.idPengguna
    });
    DB.syncUnits();
    DB.update('pengajuan', req.id, { status: 'Disetujui' });
    K.notify('Pengajuan disetujui dan penghuni ditambahkan.');
    location.reload();
  });

  $('#tbPengajuan').on('click', '.btn-tolak', function () {
    var req = DB.get('pengajuan', $(this).data('id'));
    if (!req || req.status !== 'Menunggu') return;
    DB.update('pengajuan', req.id, { status: 'Ditolak' });
    K.notify('Pengajuan sewa ditolak.');
    renderPengajuan();
  });

  renderPengajuan();
});
