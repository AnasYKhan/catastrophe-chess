// First visit: install the helper, then reload once so it takes effect. Everything still works without it.
if (!window.crossOriginIsolated && window.isSecureContext && navigator.serviceWorker) {
  navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => {
    if (sessionStorage.isolated) return;
    sessionStorage.isolated = '1'; location.reload();
  }).catch(() => {});
}
