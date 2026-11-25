(() => {
  "use strict";
  const noop = () => {};
  const resolved = (v) => Promise.resolve(v);
  const sdk = {
    init: () => resolved(),
    ad: {
      requestAd: () => resolved(),
      hasAdblock: () => resolved(false),
      requestBanner: () => resolved(),
      requestResponsiveBanner: () => resolved(),
      clearBanner: noop,
      clearAllBanners: noop,
    },
    banner: {
      requestBanner: () => resolved(),
      requestResponsiveBanner: () => resolved(),
      clearBanner: noop,
      clearAllBanners: noop,
    },
    user: {
      getUser: () => resolved(null),
      getUserToken: () => resolved(null),
      showAuthPrompt: () => resolved(),
      showAccountLinkPrompt: () => resolved(),
      isUserAccountAvailable: () => resolved(false),
    },
    game: {
      happytime: noop,
      gameplayStart: noop,
      gameplayStop: noop,
      loadingStart: noop,
      loadingStop: noop,
    },
    data: {
      clear: () => resolved(),
      getItem: () => resolved(null),
      removeItem: () => resolved(),
      setItem: () => resolved(),
    },
    analytics: { trackOrder: noop },
  };
  window.CrazyGames = { SDK: sdk };
  window.CrazySDK = sdk;
  // Some Unity builds call this global after load
  window.unityGameInstance = null;
  console.log("[local] CrazyGames SDK stub active (offline)");
})();
