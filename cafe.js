(() => {
  if (
    [
      "suchagreatdrink.com",
      "www.suchagreatdrink.com",
      "carajillo.me",
      "www.carajillo.me",
    ].includes(location.hostname)
  ) {
    window.va =
      window.va ||
      function () {
        (window.vaq = window.vaq || []).push(arguments);
      };
    const analytics = document.createElement("script");
    analytics.defer = true;
    analytics.src = "https://cdn.vercel-insights.com/v1/script.js";
    document.head.append(analytics);
  }
})();
