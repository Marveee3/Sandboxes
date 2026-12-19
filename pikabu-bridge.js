/* pikabu-bridge.js — official Pikabu Games SDK integration for Sandboxels.
 * Docs: https://games.pikabu.ru/sdk/docs/intro/quick-start
 *
 * Exposes window.PIKABU with:
 *   - ready:  boolean, true once SDK init resolved (or offline fallback fired)
 *   - sdk:    raw SDK object
 *   - lang:   'ru' (Pikabu is RU-first; the SDK exposes no locale API)
 *   - ads:    { canShow, showFullscreen() }
 *
 * Dispatches events on document:
 *   pikabu:preloader { shown, offline }
 *   pikabu:ready     { offline }
 *   pikabu:adstart   - before a fullscreen ad
 *   pikabu:adend     - after a fullscreen ad
 */
(function () {
  "use strict";

  var PIKABU = (window.PIKABU = {
    ready: false,
    sdk: null,
    lang: "ru",
    ads: {
      canShow: false,
      showFullscreen: function () { return Promise.resolve({ shown: false }); }
    }
  });

  function emit(name, detail) {
    try {
      document.dispatchEvent(new CustomEvent(name, { detail: detail }));
    } catch (e) {
      document.dispatchEvent(new Event(name));
    }
  }

  function applyLang() {
    try {
      if (typeof window.settings === "undefined") {
        window.settings = JSON.parse(localStorage.getItem("settings") || "{}");
      }
      window.settings.lang = PIKABU.lang;
      localStorage.setItem("settings", JSON.stringify(window.settings));
    } catch (e) {
      /* storage may be blocked; ignore */
    }
  }

  function init() {
    applyLang();

    if (typeof PkbSDK === "undefined" || typeof PkbSDK.init !== "function") {
      /* Local / offline preview: keep the game fully playable. */
      PIKABU.ready = true;
      emit("pikabu:ready", { offline: true });
      emit("pikabu:preloader", { offline: true });
      return;
    }

    PkbSDK.init()
      .then(function (sdk) {
        PIKABU.sdk = sdk;
        PIKABU.ready = true;

        var ads = sdk && sdk.ads;

        /* --- Preloader ad, then start the game ------------------------- */
        var preloaderDone;
        if (ads && typeof ads.showPreloader === "function") {
          preloaderDone = Promise.resolve()
            .then(function () { return ads.showPreloader(); })
            .catch(function () {});
        } else {
          preloaderDone = Promise.resolve();
        }

        preloaderDone.then(function () {
          emit("pikabu:preloader", { shown: !!(ads && ads.showPreloader) });

          /* Advertise fullscreen capability and helper. */
          PIKABU.ads.canShow = !!(
            ads &&
            typeof ads.canShow === "function" &&
            ads.canShow("fullscreen")
          );
          PIKABU.ads.showFullscreen = function () {
            return new Promise(function (resolve) {
              if (
                !ads ||
                typeof ads.showFullscreen !== "function" ||
                !PIKABU.ads.canShow
              ) {
                return resolve({ shown: false });
              }
              emit("pikabu:adstart");
              Promise.resolve()
                .then(function () { return ads.showFullscreen(); })
                .then(function () {
                  emit("pikabu:adend");
                  resolve({ shown: true });
                })
                .catch(function () {
                  emit("pikabu:adend");
                  resolve({ shown: false });
                });
            });
          };

          emit("pikabu:ready", { offline: false });

          /* Required by the SDK: signal that gameplay has started. */
          try {
            if (sdk && typeof sdk.gameStarted === "function") sdk.gameStarted();
            else if (typeof PkbSDK.gameStarted === "function") PkbSDK.gameStarted();
          } catch (e) { /* ignore */ }
        });
      })
      .catch(function (err) {
        console.error("[Pikabu] SDK init failed:", err);
        PIKABU.ready = true;
        emit("pikabu:ready", { offline: true });
        emit("pikabu:preloader", { offline: true });
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();