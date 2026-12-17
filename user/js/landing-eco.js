/* Tampilan eco (landing page): search bar di hero menyaring katalog unit yang sudah ada */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    var form = document.getElementById('ecoSearchForm');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var jenis = document.getElementById('ecoJenis').value;
      var keyword = document.getElementById('ecoKeyword').value;

      var pill = document.querySelector('#filterPills .kos-pill[data-filter="' + jenis + '"]');
      if (pill) pill.click();

      var cari = document.getElementById('cariUnit');
      if (cari) {
        cari.value = keyword;
        cari.dispatchEvent(new Event('input', { bubbles: true }));
      }

      var unit = document.getElementById('unit');
      if (unit) unit.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    // Header jadi lebih solid saat halaman digulir
    var wrap = document.querySelector('.kos-topbar-wrap');
    function onScroll() {
      if (wrap) wrap.classList.toggle('is-scrolled', window.scrollY > 40);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    initDashboardWelcome();
  });

  /* Setelah login, user mendarat di dashboard (beranda) ini dulu,
     lalu bisa lanjut ke Portal Saya lewat tombol sambutan / navbar. */
  function initDashboardWelcome() {
    if (!window.KOS || !KOS.Auth) return;
    var me = KOS.Auth.user();
    var params = new URLSearchParams(location.search);
    var justLoggedIn = params.get('login') === '1';
    var unitId = params.get('unit');

    if (me && (justLoggedIn || unitId)) {
      var home = KOS.Auth.homeUrl(me);
      var isUser = me.level === 'User';
      var label = isUser ? 'Portal Saya' : 'Buka Dashboard';
      var portalHref = (isUser && unitId) ? 'portal.html?unit=' + encodeURIComponent(unitId) : home;

      var box = document.createElement('div');
      box.className = 'eco-welcome-toast';
      box.setAttribute('role', 'status');
      box.innerHTML =
        '<span class="eco-welcome-toast-icon"><i class="fas fa-check"></i></span>' +
        '<div class="eco-welcome-toast-text"><strong>Halo, ' + KOS.esc(me.nama || 'User') + '! Anda berhasil masuk.</strong>' +
        '<span>' + (unitId ? 'Lanjutkan pengajuan sewa unit pilihan Anda di Portal Saya.' : 'Jelajahi unit di dashboard ini, lalu lanjut ke Portal Saya kapan saja.') + '</span></div>' +
        '<a class="eco-welcome-toast-btn" href="' + portalHref + '">' + label + ' <i class="fas fa-arrow-right"></i></a>' +
        '<button type="button" class="eco-welcome-toast-close" aria-label="Tutup">&times;</button>';
      document.body.appendChild(box);
      box.querySelector('.eco-welcome-toast-close').addEventListener('click', function () { box.remove(); });

      // Jika user tadi memilih unit tertentu, tampilkan detail unit tersebut
      if (unitId) {
        var detailBtn = document.querySelector('#unitGrid .btn-detail-unit[data-id="' + unitId + '"]');
        if (detailBtn) detailBtn.click();
      }
    }

    // Bersihkan parameter supaya refresh tidak memunculkan sambutan lagi
    if (justLoggedIn || unitId) {
      history.replaceState(null, '', location.pathname + location.hash);
    }
  }
})();
