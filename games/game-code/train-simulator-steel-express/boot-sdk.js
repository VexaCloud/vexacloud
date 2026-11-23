// v27.6 — bridge.initialize() as early as possible: right after playgama-bridge.js, before the
// 1.45 MB game bundle is executed. SDKManager.init() reuses window.__bridgeInit (never a second
// initialize). Plain classic script, no Cyrillic, never throws.
(function () {
  try {
    var b = window.bridge;
    if (!b || typeof b.initialize !== 'function') return;
    var p = Promise.resolve().then(function () { return b.initialize(); });
    p.catch(function () { /* SDKManager handles the error and the timeout */ });
    window.__bridgeInit = p;
    window.__bridgeInitAt = performance.now();
  } catch (e) {
    window.__bridgeInit = undefined;
  }
})();
