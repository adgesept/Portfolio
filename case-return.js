(() => {
  const positionKey = "from-cases";
  const homeMarker = "#return-to-cases=";
  const canvas = document.querySelector(".canvas");
  const zoom = () => Number(canvas.style.zoom) || 1;
  const validPosition = value => /^\d+(?:\.\d+)?$/.test(value) && Number.isFinite(Number(value));
  const back = document.querySelector(".case-back-link");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  function isPlainClick(event) {
    return !event.defaultPrevented && event.button === 0 &&
      !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey);
  }

  function setupCaseControls() {
    const up = document.createElement("button");
    up.type = "button";
    up.className = "case-top-button";
    up.setAttribute("aria-label", "К началу кейса");
    up.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 20V4m-6 6 6-6 6 6" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    document.body.append(up);

    const nav = canvas.querySelector(".case-version-tabs");
    if (!nav) return;
    const tabs = [...nav.querySelectorAll(".version-tab")];
    const body = canvas.querySelector(".case-version-body");
    const outline = document.querySelector(".case-index-links");
    const alternate = document.querySelector("#case-alternate-body");
    const alternateOutline = document.querySelector("#case-alternate-outline");
    if (!body || !alternate || !alternateOutline || !outline) return;

    const initial = body.dataset.version;
    const variants = new Map([
      [initial, { style: { ...body.dataset } }],
      [alternate.dataset.version, {
        style: { ...alternate.dataset }, content: alternate.content, outline: alternateOutline.content,
      }],
    ]);
    const versions = ["short", "detail"];
    const indicator = document.createElement("span");
    indicator.className = "case-version-indicator";
    indicator.setAttribute("aria-hidden", "true");
    nav.prepend(indicator);
    nav.classList.add("is-enhanced");

    let active = initial;
    let selected = initial;
    let fades = [];
    const versionLayers = [body, outline];

    function align() {
      const current = tabs[versions.indexOf(selected)];
      nav.style.setProperty("--case-tab-left", current.offsetLeft + "px");
      nav.style.setProperty("--case-tab-width", current.offsetWidth + "px");
    }

    function select(version) {
      selected = version;
      tabs.forEach((tab, index) => {
        if (versions[index] === version) tab.setAttribute("aria-current", "page");
        else tab.removeAttribute("aria-current");
      });
      align();
    }

    function detachChildren(element) {
      const content = document.createDocumentFragment();
      content.append(...element.childNodes);
      return content;
    }

    function mount(version) {
      const previous = variants.get(active);
      previous.content = detachChildren(body);
      previous.outline = detachChildren(outline);
      const next = variants.get(version);
      body.append(next.content);
      outline.append(next.outline);
      body.dataset.version = version;
      body.parentElement.style.height = next.style.bodyHeight;
      canvas.style.height = next.style.canvasHeight;
      canvas.lastElementChild.style.top = next.style.footerTop;
      document.title = next.style.title;
      active = version;
      const position = new URLSearchParams(location.search).get(positionKey);
      if (validPosition(position)) {
        for (const link of body.querySelectorAll(".case-card")) {
          const url = new URL(link.href);
          url.searchParams.set(positionKey, position);
          link.href = url.href;
        }
      }
      window.dispatchEvent(new Event("case-version-change"));
    }

    async function switchVersion(version, animate) {
      const opacity = versionLayers.map(layer => getComputedStyle(layer).opacity);
      fades.forEach(fade => fade.cancel());
      fades = [];
      select(version);
      if (!animate || reducedMotion.matches || typeof body.animate !== "function") {
        if (active !== version) mount(version);
        return;
      }
      const fadingOut = active !== version;
      if (fadingOut) {
        const outgoing = versionLayers.map((layer, index) => layer.animate(
          [{ opacity: opacity[index] }, { opacity: 0 }], { duration: 110, fill: "forwards" },
        ));
        fades = outgoing;
        try { await Promise.all(outgoing.map(fade => fade.finished)); } catch { return; }
        if (fades !== outgoing) return;
        mount(version);
        outgoing.forEach(fade => fade.cancel());
      }
      fades = versionLayers.map((layer, index) => layer.animate(
        [{ opacity: fadingOut ? 0 : opacity[index] }, { opacity: 1 }],
        { duration: 260, easing: "cubic-bezier(.2, .75, .25, 1)" },
      ));
    }

    const locationVersion = () => {
      const query = new URLSearchParams(location.search).get("version");
      return versions.includes(query) ? query : (location.pathname.endsWith("-detail.html") ? "detail" : "short");
    };
    select(initial);
    new ResizeObserver(align).observe(nav);
    window.addEventListener("popstate", () => {
      const version = locationVersion();
      if (selected !== version) void switchVersion(version, true);
    });
    const requested = locationVersion();
    if (requested !== initial) switchVersion(requested, false);

    nav.addEventListener("click", event => {
      const next = event.target.closest(".version-tab");
      if (!next || !isPlainClick(event)) return;
      event.preventDefault();
      const version = versions[tabs.indexOf(next)];
      if (version === selected) return;
      const destination = new URL(next.href);
      destination.hash = "";
      try {
        history.pushState(null, "", destination);
      } catch {
        const local = new URL(location.href);
        local.hash = "";
        local.searchParams.set("version", version);
        history.pushState(null, "", local);
      }
      void switchVersion(version, true);
    });
  }

  const cards = [...document.querySelectorAll(".case-preview > .case-card")];
  const routePath = url => new URL(url).pathname.replace(/\/index\.html$/, "/").replace(/-detail\.html$/, ".html");
  const transitionRoutes = new Set((back ? [back] : cards).map(link => routePath(link.href)));
  window.addEventListener("pageswap", event => {
    if (event.viewTransition && event.activation?.entry?.url &&
        !transitionRoutes.has(routePath(event.activation.entry.url))) {
      event.viewTransition.skipTransition();
    }
  });

  if (back) {
    setupCaseControls();
    const position = new URLSearchParams(location.search).get(positionKey);
    const home = new URL(back.href);
    home.hash = homeMarker + (validPosition(position) ? position : "0");
    back.href = home.href;

    if (!validPosition(position)) return;

    for (const link of document.querySelectorAll(".version-tab, .case-card")) {
      const next = new URL(link.href);
      next.searchParams.set(positionKey, position);
      link.href = next.href;
    }
    return;
  }

  const footerLogo = document.querySelector("footer [data-scroll-top]");
  if (footerLogo) {
    footerLogo.addEventListener("click", event => {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      pageScroll.move(0, {
        onFinish() {
          document.querySelector(".hero-signature").focus({ preventScroll: true });
          if (location.hash) {
            const url = new URL(location.href);
            url.hash = "";
            history.replaceState(history.state, "", url);
          }
        },
      });
    });
    window.addEventListener("wheel", pageScroll.cancel, { passive: true });
    window.addEventListener("touchstart", pageScroll.cancel, { passive: true });
  }

  if (location.hash.startsWith(homeMarker)) {
    const position = location.hash.slice(homeMarker.length);
    if (validPosition(position)) {
      const restorePosition = () => window.scrollTo({ top: Number(position) * zoom(), behavior: "instant" });
      restorePosition();
      // Restore again before the browser captures the incoming view.
      window.addEventListener("pagereveal", restorePosition, { once: true });
      const clean = new URL(location.href);
      clean.hash = "";
      history.replaceState(history.state, "", clean.href);
    }
  }

  for (const link of cards) {
    link.addEventListener("click", event => {
      if (!isPlainClick(event)) return;
      const next = new URL(link.href);
      next.searchParams.set(positionKey, (Math.max(0, window.scrollY) / zoom()).toFixed(2));
      event.preventDefault();
      location.assign(next.href);
    });
  }
})();
