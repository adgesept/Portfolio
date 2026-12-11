(() => {
  const root = document.documentElement;
  const storageKey = "portfolio-theme";
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let toggle;
  let transition;

  function storedTheme() {
    try {
      return localStorage.getItem(storageKey);
    } catch {
      return null;
    }
  }

  function applyTheme(theme) {
    root.dataset.theme = theme;
    toggle?.setAttribute("aria-label", theme === "dark"
      ? "Включить светлую тему"
      : "Включить тёмную тему");
  }

  function switchTheme() {
    if (transition) return;

    const next = root.dataset.theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      // The active page can still switch themes if storage is disabled.
    }

    if (!document.startViewTransition || reducedMotion.matches) {
      applyTheme(next);
      return;
    }

    const bounds = toggle.getBoundingClientRect();
    const x = bounds.left + bounds.width / 2;
    const y = bounds.top + bounds.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.style.setProperty("--theme-origin-x", x + "px");
    root.style.setProperty("--theme-origin-y", y + "px");
    root.style.setProperty("--theme-radius", Math.ceil(radius) + "px");
    root.classList.add("theme-changing");

    transition = document.startViewTransition(() => applyTheme(next));
    transition.ready.catch(() => {});
    transition.finished.finally(() => {
      transition = undefined;
      root.classList.remove("theme-changing");
    }).catch(() => {});
  }

  applyTheme(storedTheme() === "light" ? "light" : "dark");

  document.addEventListener("DOMContentLoaded", () => {
    toggle = document.querySelector(".theme-toggle");
    if (!toggle) return;

    toggle.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path class="theme-icon theme-icon-moon" d="M20.4 15.3A8.8 8.8 0 0 1 8.7 3.6a8.8 8.8 0 1 0 11.7 11.7Z"/><g class="theme-icon theme-icon-sun"><circle cx="12" cy="12" r="4"/><path d="M12 2.4v2m0 15.2v2m9.6-9.6h-2m-15.2 0h-2m16.39-6.79-1.42 1.42M6.63 17.37l-1.42 1.42m13.58 0-1.42-1.42M6.63 6.63 5.21 5.21"/></g></svg>';
    applyTheme(root.dataset.theme);
    toggle.hidden = false;
    toggle.addEventListener("click", switchTheme);
  });

  window.addEventListener("storage", (event) => {
    if (event.key === storageKey) applyTheme(event.newValue === "light" ? "light" : "dark");
  });
  window.addEventListener("pageshow", () => {
    const theme = storedTheme();
    if (theme) applyTheme(theme);
  });
})();
