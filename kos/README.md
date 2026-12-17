# SIM Pengelolaan Kos & Kontrakan (versi HTML)

Aplikasi web statis (HTML + CSS + JavaScript, template AdminLTE 3 & halaman publik KosKita). **Tanpa PHP/MySQL/XAMPP** –
cukup ekstrak folder lalu buka `index.html` (atau `user/index.html`) untuk landing page.

**Akun contoh pengelola:** `admin@kos.com` / `admin123`  (atau `pemilik@kos.com` / `pemilik123`)

## Isi aplikasi
| Halaman | Padanan di proyek parkir | Fungsi |
|---|---|---|
| `user/index.html` | — | Landing page publik untuk user (katalog unit live, filter, detail, alur sewa, FAQ) |
| `user/register.html` | — | Pembuatan akun baru (`User / Penghuni` atau `Pemilik Kos`) |
| `user/login.html` | `login/login.php` | Halaman login untuk User maupun Admin/Pemilik |
| `user/portal.html` | — | Portal User setelah login (ajukan sewa unit, pantau pengajuan, riwayat pembayaran, profil) |
| `admin/dashboard.html` | `pages/dashboard.php` | Ringkasan unit, okupansi, pemasukan, grafik, daftar belum bayar, persetujuan pengajuan sewa |
| `admin/unit.html` | `area_parkir` | CRUD kamar kos & rumah kontrakan (harga, fasilitas, status) |
| `admin/penghuni.html` | `kendaraan` | CRUD penghuni (KTP, HP, unit yang disewa, tanggal masuk, status) |
| `admin/pembayaran.html` | (SPP / Pembayaran) | Catat sewa bulanan + export Salin/Excel/PDF/Cetak |
| `admin/pengguna.html` | Petugas | CRUD akun pengguna (`Admin`, `Pemilik`, `User`) |

## Aturan yang sudah berjalan
- Status unit **Terisi/Kosong otomatis** mengikuti penghuni aktif; unit "Perawatan" tidak bisa disewakan.
- Satu unit hanya boleh punya satu penghuni aktif.
- Pembayaran ganda untuk penghuni + bulan + tahun yang sama ditolak; jumlah terisi otomatis dari harga unit.
- Unit / penghuni yang sudah punya riwayat tidak bisa dihapus (ubah status penghuni jadi "Keluar").
- Validasi: nama unit unik, KTP 16 digit, email unik, No HP 9-15 digit, password min. 6 karakter.
- Akun `User` yang login diarahkan ke `user/portal.html`, sedangkan akun `Admin`/`Pemilik` diarahkan ke `admin/dashboard.html`.

## Struktur file
```
index.html        -> pengarah ke user/index.html
user/             -> landing page, registrasi, login, portal, dan js/ khusus user
admin/            -> dashboard, halaman pengelolaan, dan js/ khusus admin
js/app.js         -> data (localStorage), autentikasi, dan logika bersama
css/kos.css       -> gaya landing page, auth, portal user, dan penyesuaian AdminLTE
dist/, plugins/   -> AdminLTE, jQuery, Bootstrap, DataTables, Chart.js, FontAwesome
```

## Catatan penting
- Data disimpan di **localStorage browser** (per browser/perangkat), bukan di server. Data awal berupa contoh.
  Untuk mengembalikan ke data contoh: hapus data situs (DevTools > Application > Local Storage > hapus `kos_db_v1`).
- Login dan akun hanya disimpan serta dijaga di browser (demo/tugas), bukan layanan autentikasi aman. Untuk penggunaan sungguhan butuh backend + database.
- Font Google dimuat dari internet; tanpa internet tampilan tetap jalan memakai font bawaan.
