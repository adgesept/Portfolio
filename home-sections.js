(() => {
  const nav = document.querySelector("#portfolio-tabs");
  const rail = nav.closest(".sticky-tabs-rail");
  const bar = nav.closest(".sticky-tabs-bar") ?? nav;
  const canvas = nav.closest(".canvas");
  const sections = [...nav.querySelectorAll(".section-tab")].map(link => ({
    link,
    panel: document.getElementById(link.hash.slice(1)),
  }));
  const [cases, concepts, about] = sections;
  const carousel = concepts.panel.querySelector(".carousel-track");
  const bio = about.panel.querySelector(".about-bio");
  const signature = document.querySelector(".hero-signature");
  const footerContact = document.querySelector(".portfolio-footer .contact-control");
  const topButton = document.createElement("button");
  topButton.type = "button";
  topButton.className = "home-top-button";
  topButton.setAttribute("aria-label", "Наверх");
  topButton.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 20V4m-6 6 6-6 6 6" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  topButton.hidden = true;
  document.body.append(topButton);
  let selected;

  function select(entry) {
    if (entry === selected) return;
    if (selected) nav.closest(".portfolio-sections").classList.add("has-switched-section");
    selected?.link.removeAttribute("aria-current");
    entry.link.setAttribute("aria-current", "location");
    selected = entry;
    nav.style.setProperty("--section-indicator-x", entry.link.offsetLeft + "px");
    nav.style.setProperty("--section-indicator-width", entry.link.offsetWidth + "px");
  }

  function stickyOffset() {
    const top = parseFloat(getComputedStyle(bar === nav ? rail : bar).top) || 0;
    return top + bar.getBoundingClientRect().height + 14;
  }

  function startOf(panel) {
    const scale = Number(canvas.style.zoom) || 1;
    return panel.getBoundingClientRect().top + parseFloat(getComputedStyle(panel).paddingTop) * scale;
  }

  function trackSection() {
    topButton.hidden = scrollY <= 0;
    const viewportBottom = document.documentElement.clientHeight;
    if (footerContact && !topButton.hidden) {
      const contact = footerContact.getBoundingClientRect();
      topButton.style.setProperty("--home-footer-inset", (viewportBottom - contact.top - contact.height / 2) + "px");
    }
    const carouselBounds = carousel.getBoundingClientRect();
    const portraitTop = startOf(about.panel);
    const bioBottom = bio.getBoundingClientRect().bottom;
    // On short screens, use the longest portion of the introduction that fits below the sticky tabs.
    const visibleIntroHeight = Math.min(bioBottom - portraitTop, viewportBottom - stickyOffset());
    const introReady = portraitTop + visibleIntroHeight <= viewportBottom + .5;

    if (introReady) select(about);
    else if (carouselBounds.top + carouselBounds.height * .3 <= viewportBottom) select(concepts);
    else select(cases);
  }

  function setLocation(entry) {
    const url = new URL(location.href);
    url.searchParams.delete("section");
    url.hash = entry?.link.hash ?? "";
    history.replaceState(history.state, "", url);
  }

  function moveTo(entry) {
    const destination = entry ? Math.max(0, scrollY + startOf(entry.panel) - stickyOffset()) : 0;
    pageScroll.move(destination, {
      onFinish() {
        (entry?.panel ?? signature).focus({ preventScroll: true });
        setLocation(entry);
        trackSection();
      },
    });
  }

  const isPlainClick = event => !event.defaultPrevented && event.button === 0 &&
    !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;

  nav.addEventListener("click", event => {
    const entry = sections.find(({ link }) => link === event.target.closest("a"));
    if (!entry || !isPlainClick(event)) return;
    event.preventDefault();
    moveTo(entry);
  });

  topButton.addEventListener("click", () => moveTo());
  signature.addEventListener("click", event => {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    moveTo();
  });

  function cancelJump() {
    if (!pageScroll.active) return;
    pageScroll.cancel();
    trackSection();
  }

  function alignLinkedSection() {
    const hash = location.hash;
    const legacySection = new URLSearchParams(location.search).get("section");
    const entry = sections.find(({ link }) =>
      hash === link.hash || (!hash && legacySection === link.dataset.section));
    if (entry) {
      window.scrollTo(0, Math.max(0, scrollY + startOf(entry.panel) - stickyOffset()));
      if (!hash) setLocation(entry);
    }
    trackSection();
  }

  window.addEventListener("scroll", trackSection, { passive: true });
  window.addEventListener("resize", trackSection);
  window.addEventListener("wheel", cancelJump, { passive: true });
  window.addEventListener("touchstart", cancelJump, { passive: true });
  window.addEventListener("keydown", event => {
    if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) cancelJump();
  });
  window.addEventListener("hashchange", alignLinkedSection);

  trackSection();
  requestAnimationFrame(alignLinkedSection);
})();
