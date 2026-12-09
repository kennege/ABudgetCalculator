import './pwa.js';

// Behaviour for the Calculators menu: close it on Escape, on a click outside, or when focus leaves it.
const menu = document.getElementById('calc-menu');
if (menu) {
  const close = () => { if (menu.open) menu.open = false; };
  document.addEventListener('click', (e) => { if (!menu.contains(e.target)) close(); });
  document.addEventListener('focusin', (e) => { if (!menu.contains(e.target)) close(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary')?.focus();
    }
  });
}
