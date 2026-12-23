/// <reference lib="dom" />
(() => {
  const system = matchMedia("(prefers-color-scheme: dark)");
  const root = document.documentElement;
  const key = "pref-theme";
  try {
    const saved = localStorage.getItem(key);
    if (saved === "dark" || saved === "light") root.dataset.theme = saved;
  } catch {
    // Storage may be unavailable even for reads.
  }

  document.addEventListener("DOMContentLoaded", () => {
    const button = document.querySelector("#theme");
    const state = button?.querySelector("span");
    if (!button) return;
    const dark = () =>
      root.dataset.theme ? root.dataset.theme === "dark" : system.matches;
    const update = () => {
      button.setAttribute("aria-pressed", String(dark()));
      if (state) state.textContent = dark() ? "On" : "Off";
    };
    button.addEventListener("click", () => {
      const choice = dark() ? "light" : "dark";
      root.dataset.theme = choice;
      update();
      try {
        localStorage.setItem(key, choice);
      } catch {
        // Keep the override for this page.
      }
    });
    system.addEventListener("change", update);
    update();
  });
})();
