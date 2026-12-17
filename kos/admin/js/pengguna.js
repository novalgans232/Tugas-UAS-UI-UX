/* Modul Pengguna (padanan "Petugas"): akun yang bisa login ke aplikasi */
(function () {
  var K = KOS, DB = K.DB;

  K.crud({
    table: 'pengguna',
    title: 'Pengguna',
    columns: [
      { title: 'NO', render: function (r, no) { return no; } },
      { title: 'NAMA', render: function (r) { return K.esc(r.nama); } },
      { title: 'EMAIL', render: function (r) { return K.esc(r.email); } },
      { title: 'NO HP', render: function (r) { return K.esc(r.noHp || '-'); } },
      { title: 'LEVEL', render: function (r) {
        var cls = r.level === 'Admin' ? 'danger' : r.level === 'Pemilik' ? 'info' : 'success';
        return K.badge(r.level, cls);
      } }
    ],
    fields: [
      { name: 'nama', label: 'NAMA', placeholder: 'Masukkan nama', col: 6 },
      { name: 'email', label: 'EMAIL', type: 'email', placeholder: 'nama@email.com', col: 6 },
      { name: 'noHp', label: 'NO HP', type: 'tel', placeholder: '08xxxxxxxxxx', required: false, col: 6 },
      { name: 'pekerjaan', label: 'PEKERJAAN', placeholder: 'Mahasiswa / Karyawan / ...', required: false, col: 6 },
      { name: 'password', label: 'PASSWORD', type: 'password', required: false, col: 6,
        hint: 'Minimal 6 karakter. Saat mengubah data, kosongkan bila tidak ingin mengganti password.' },
      { name: 'level', label: 'LEVEL', type: 'select', options: ['Admin', 'Pemilik', 'User'], col: 6 }
    ],
    defaults: function () { return { level: 'Admin' }; },
    validate: function (d, lama) {
      var kembar = DB.all('pengguna').some(function (u) {
        return u.email.toLowerCase() === d.email.toLowerCase() && (!lama || u.id !== lama.id);
      });
      if (kembar) return 'Email ' + d.email + ' sudah terdaftar.';
      if (!lama && d.password.length < 6) return 'Password minimal 6 karakter.';
      if (lama && d.password === '') { delete d.password; }
      else if (d.password.length < 6) return 'Password minimal 6 karakter.';
      return null;
    },
    canDelete: function (r) {
      var me = K.Auth.user();
      if (me && me.id === r.id) return 'Akun yang sedang dipakai login tidak bisa dihapus.';
      return null;
    }
  });
})();
