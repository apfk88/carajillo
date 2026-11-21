(() => {
  const motionButton = document.querySelector("#motion-toggle");
  const root = document.documentElement;
  motionButton.addEventListener("click", () => {
    const paused = root.classList.toggle("motion-paused");
    const action = paused ? "Resume motion" : "Pause motion";
    motionButton.setAttribute("aria-pressed", String(paused));
    motionButton.title = action;
    motionButton.querySelector("span").textContent = action;
    window.dispatchEvent(new Event("cafe-motion-change"));
  });

  const figure = document.querySelector(".step-art");
  const tabs = [...document.querySelectorAll("[data-select]")];
  function showStep(current) {
    figure.dataset.step = current.dataset.select;
    for (const tab of tabs) {
      const selected = tab === current;
      const step = tab.dataset.select;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      document.getElementById("method-" + step).hidden = !selected;
      document
        .getElementById("step-" + step)
        .setAttribute("aria-hidden", String(!selected));
    }
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => showStep(tab));
    tab.addEventListener("keydown", (event) => {
      const last = tabs.length - 1;
      const next = {
        ArrowLeft: (i + last) % tabs.length,
        ArrowRight: (i + 1) % tabs.length,
        Home: 0,
        End: last,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      tabs[next].focus();
      showStep(tabs[next]);
    });
  });

  const mini = document.querySelector(".mini-player");
  let heroPlayerVisible = true;
  function updateMini() {
    mini.hidden =
      heroPlayerVisible || !document.body.classList.contains("has-listened");
  }
  new IntersectionObserver(([entry]) => {
    heroPlayerVisible = entry.isIntersecting;
    updateMini();
  }).observe(document.querySelector(".song-button"));
  document.getElementById("song").addEventListener("playing", () => {
    document.body.classList.add("has-listened");
    updateMini();
  });
  document.addEventListener("visibilitychange", () => {
    root.classList.toggle("page-inactive", document.hidden);
  });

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
