(() => {
  const menu = document.querySelector(".contact-menu");
  const rail = document.querySelector(".sticky-tabs-rail");
  const tabs = rail.querySelector(".sections");
  const indicator = tabs.querySelector(".section-indicator");
  function alignIndicator() {
    const active = tabs.querySelector("[aria-current]");
    if (!active || !indicator) return;
    tabs.style.setProperty("--section-indicator-x", active.offsetLeft + "px");
    tabs.style.setProperty("--section-indicator-width", active.offsetWidth + "px");
  }
  tabs.addEventListener("transitionrun", event => {
    if (event.target === tabs && event.propertyName === "width") tabs.classList.add("is-morphing");
  });
  for (const name of ["transitionend","transitioncancel"]) {
    tabs.addEventListener(name, event => {
      if (event.target === tabs && event.propertyName === "width") tabs.classList.remove("is-morphing");
    });
  }
  new ResizeObserver(alignIndicator).observe(tabs);
  document.addEventListener("click", event => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.open) {
      menu.open = false;
      menu.querySelector("summary").focus();
    }
  });
  alignIndicator();
})();
