(() => {
  const positionKey = "from-cases";
  const homeMarker = "#return-to-cases=";
  const canvas = document.querySelector(".canvas");
  const zoom = () => Number(canvas.style.zoom) || 1;
  const validPosition = value => /^\d+(?:\.\d+)?$/.test(value) && Number.isFinite(Number(value));
  const back = document.querySelector(".case-back-link");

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
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const indicator = document.createElement("span");
    indicator.className = "case-version-indicator";
    indicator.setAttribute("aria-hidden", "true");
    nav.prepend(indicator);
    nav.classList.add("is-enhanced");

    let active = initial;
    let selected = initial;
    let animation;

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
      const opacity = getComputedStyle(body).opacity;
      animation?.cancel();
      select(version);
      if (!animate || reducedMotion.matches) {
        if (active !== version) mount(version);
        return;
      }
      const fadingOut = active !== version;
      if (fadingOut) {
        const outgoing = body.animate([{ opacity }, { opacity: 0 }], { duration: 110, fill: "forwards" });
        animation = outgoing;
        try { await outgoing.finished; } catch { return; }
        if (animation !== outgoing) return;
        mount(version);
        outgoing.cancel();
      }
      animation = body.animate([{ opacity: fadingOut ? 0 : opacity }, { opacity: 1 }],
        { duration: 260, easing: "cubic-bezier(.2, .75, .25, 1)" });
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
      if (!next || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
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

  if (back) {
    setupCaseControls();
    const position = new URLSearchParams(location.search).get(positionKey);
    if (!validPosition(position)) return;

    const home = new URL(back.href);
    home.hash = homeMarker + position;
    back.href = home.href;

    for (const link of document.querySelectorAll(".version-tab, .case-card")) {
      const next = new URL(link.href);
      next.searchParams.set(positionKey, position);
      link.href = next.href;
    }
    return;
  }

  if (location.hash.startsWith(homeMarker)) {
    const position = location.hash.slice(homeMarker.length);
    if (validPosition(position)) {
      window.scrollTo({ top: Number(position) * zoom(), behavior: "instant" });
      const clean = new URL(location.href);
      clean.hash = "";
      history.replaceState(history.state, "", clean.href);
    }
  }

  for (const link of document.querySelectorAll(".case-preview > .case-card")) {
    link.addEventListener("click", event => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const next = new URL(link.href);
      next.searchParams.set(positionKey, (Math.max(0, window.scrollY) / zoom()).toFixed(2));
      event.preventDefault();
      location.assign(next.href);
    });
  }
})();
