// Registers the service worker (see tools/make-sw.mjs) so the site can work offline and be installed.
// It only runs in the built site, not in the dev server, where an old cached copy would get in the way.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
