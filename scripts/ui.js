// Dropdown behaviour for the deposit frequency menu
document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('.dropdown').forEach(function (dd) {
    var btn = dd.querySelector('button');
    function set(open) {
      dd.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    btn.addEventListener('click', function (e) { e.stopPropagation(); set(!dd.classList.contains('open')); });
    dd.querySelector('.dropdown-menu').addEventListener('click', function (e) {
      if (e.target.tagName === 'INPUT') { set(false); }
    });
    document.addEventListener('click', function (e) { if (!dd.contains(e.target)) { set(false); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { set(false); btn.focus(); } });
  });
});
