/* pikabu-ads.js — wire Pikabu fullscreen ads into gameplay events.
 *
 * 1. Pause/resume on `pikabu:adstart` / `pikabu:adend` events
 *    (emitted by pikabu-bridge.js around every fullscreen ad).
 * 2. Wrap resetPrompt() so a fullscreen ad is offered before the reset
 *    confirmation dialog, if the SDK currently permits it.
 */
(function () {
  "use strict";

  /* ---------- Pause / resume around fullscreen ads ---------------- */
  document.addEventListener("pikabu:adstart", function () {
    try {
      window._pikabuPrevPaused = paused;
      paused = true;
      if (typeof checkPause === "function") checkPause();
    } catch (e) { /* paused is not in scope — ignore */ }
  });

  document.addEventListener("pikabu:adend", function () {
    try {
      if (typeof window._pikabuPrevPaused !== "undefined") {
        paused = window._pikabuPrevPaused;
        if (typeof checkPause === "function") checkPause();
      }
      delete window._pikabuPrevPaused;
    } catch (e) { /* ignore */ }
  });

  /* ---------- Ask the SDK whether a fullscreen ad is allowed now -- */
  function canShowAd() {
    try {
      var sdk = window.PIKABU && window.PIKABU.sdk;
      if (!sdk || !sdk.ads) return false;
      if (typeof sdk.ads.canShow !== "function") return false;
      return !!sdk.ads.canShow("fullscreen");
    } catch (e) {
      return false;
    }
  }

  /* ---------- Wrap resetPrompt(): ad, then the normal dialog ----- */
  function wrapReset() {
    if (typeof window.resetPrompt !== "function") return;
    if (window._pikabuResetWrapped) return;

    var orig = window.resetPrompt;
    window.resetPrompt = function () {
      if (canShowAd() && window.PIKABU && window.PIKABU.ads) {
        window.PIKABU.ads.showFullscreen().then(function () {
          orig.apply(this, arguments);
        }).catch(function () {
          orig.apply(this, arguments);
        });
      } else {
        orig.apply(this, arguments);
      }
    };
    window._pikabuResetWrapped = true;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", wrapReset);
  } else {
    wrapReset();
  }
})();