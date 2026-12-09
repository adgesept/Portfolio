const canvas = document.querySelector(".canvas");
const canvasWidth = Number.parseFloat(canvas.style.width);
const sections = document.querySelector(".portfolio-sections");
const tabsRail = sections.querySelector(".sticky-tabs-rail");
const tabsNav = tabsRail.querySelector("#portfolio-tabs");
const tabs = new Map([...tabsNav.querySelectorAll(".section-tab")].map(tab => [tab.dataset.section, tab]));
const panels = new Map([...sections.querySelectorAll(".portfolio-panel")].map(panel => [panel.dataset.section, panel]));
const conceptsPanel = panels.get("ui-concepts");
const track = conceptsPanel.querySelector(".carousel-track");
const sectionHash = "#portfolio-section";
let activeSection;
let carousel;
let setPortraitEntrance;

function updateStickyTabs() {
  if (tabsRail) tabsRail.classList.toggle("is-stuck", tabsRail.getBoundingClientRect().top <= 0);
}

function fitCanvas() {
  const { clientWidth, clientHeight } = document.documentElement;
  const zoom = Math.min(1, clientWidth / canvasWidth);
  canvas.style.zoom = zoom;
  canvas.style.setProperty("--portfolio-canvas-zoom", zoom);
  canvas.style.setProperty("--portfolio-viewport-height", clientHeight / zoom + "px");
  if (tabsRail) canvas.style.setProperty("--canvas-gutter", canvas.getBoundingClientRect().left / zoom + "px");
  if (activeSection === "ui-concepts") {
    const left = track.parentElement.getBoundingClientRect().left;
    track.style.setProperty("--carousel-inset", left / zoom + "px");
    carousel?.layout();
  }
  updateStickyTabs();
}

function sectionFromLocation() {
  const section = new URLSearchParams(location.search).get("section");
  return panels.has(section) ? section : "cases";
}

function showSection(section, animate = false) {
  if (section === activeSection) return;
  const previous = panels.get(activeSection);
  const restoreFocus = previous?.contains(document.activeElement);
  const panel = panels.get(section);
  const tab = tabs.get(section);

  if (previous === conceptsPanel) carousel.leave(animate);
  if (activeSection === "about") setPortraitEntrance?.(false);
  if (panel === conceptsPanel) carousel?.cancelExit();
  const waitForExit = conceptsPanel.hasAttribute("data-carousel-exiting");
  for (const [key, item] of panels) {
    item.hidden = !item.hasAttribute("data-carousel-exiting") && (key !== section || waitForExit);
  }
  activeSection = section;

  for (const link of tabs.values()) link.removeAttribute("aria-current");
  tab.setAttribute("aria-current", "page");
  const label = tab.getAttribute("aria-label");
  canvas.closest("main").setAttribute("aria-label", label);
  document.title = label + " — Ваге Цатурян";

  if (animate) sections.classList.add("has-switched-section");
  tabsNav.style.setProperty("--section-indicator-x", tab.style.left);
  tabsNav.style.setProperty("--section-indicator-width", tab.style.width);
  canvas.style.setProperty("--portfolio-panel-height", panel.style.height);
  fitCanvas();

  function showPanel() {
    if (activeSection !== section) return;
    panel.hidden = false;
    if (section === "ui-concepts") {
      carousel ??= setupCarousel();
      carousel.start();
    } else if (section === "about") {
      if (!setPortraitEntrance) {
        setupToolGrid(panel.querySelector(".tool-grid"));
        setPortraitEntrance = setupPortrait(panel.querySelector(".portrait-card"));
      }
      setPortraitEntrance(animate);
      if (animate) panel.dispatchEvent(new Event("about-panel-enter"));
    } else if (animate) {
      panel.dispatchEvent(new Event("case-panel-enter"));
    }
  }

  if (waitForExit) carousel.afterExit(showPanel);
  else showPanel();
  if (restoreFocus) tab.focus({ preventScroll: true });
}

function navigateSection(section, goHome) {
  if (section === activeSection && !goHome) return;
  const railTop = tabsRail.getBoundingClientRect().top;
  const scrollTarget = goHome ? 0 : Math.ceil(scrollY + railTop);
  if (section !== activeSection) {
    history.pushState(null, "", tabs.get(section).href);
    showSection(section, true);
  }
  if (goHome || railTop <= 0) window.scrollTo({ top: scrollTarget, behavior: "instant" });
  updateStickyTabs();
}

const message = document.querySelector(".message-dialog");
const contactAnnouncement = document.querySelector(".contact-announcement");
const copyTimers = new WeakMap();

function showContactMessage(title, text) {
  message.querySelector("h2").textContent = title;
  message.querySelector("p").textContent = text;
  message.showModal();
}

async function writeMail(button) {
  const email = button.dataset.copyMail;
  try {
    await navigator.clipboard.writeText(email);
    return true;
  } catch {
    // Support browsers that restrict clipboard access in file:// previews.
    const field = document.createElement("textarea");
    field.value = email;
    field.style.cssText = "position:fixed;left:0;top:0;opacity:0";
    document.body.append(field);
    try {
      field.select();
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      field.remove();
      button.focus({ preventScroll: true });
    }
  }
}

async function copyMail(button) {
  if (!(await writeMail(button))) {
    showContactMessage("Mail", button.dataset.copyMail);
    return;
  }
  button.setAttribute("data-copied", "");
  contactAnnouncement.textContent = "Адрес почты скопирован.";
  clearTimeout(copyTimers.get(button));
  copyTimers.set(button, setTimeout(() => {
    button.removeAttribute("data-copied");
    contactAnnouncement.textContent = "";
    copyTimers.delete(button);
  }, 1600));
}

document.addEventListener("click", event => {
  const close = event.target.closest("[data-close]");
  if (close) {
    close.closest("dialog").close();
    return;
  }
  const mail = event.target.closest("[data-copy-mail]");
  if (mail) {
    void copyMail(mail);
    return;
  }
  const missing = event.target.closest("[data-missing]");
  if (missing) {
    showContactMessage(missing.dataset.missing, "В макете для этой ссылки пока не указан адрес.");
    return;
  }
  const link = event.target.closest(".section-tab, .brand-link");
  if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigateSection(link.dataset.section ?? "cases", link.classList.contains("brand-link"));
});

for (const dialog of document.querySelectorAll("dialog")) {
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
}

function setupCarousel() {
  const strip = track.querySelector(".carousel-strip");
  const videos = [...strip.querySelectorAll("video.shot")];
  const gap = parseFloat(getComputedStyle(track).getPropertyValue("--carousel-gap"));
  const playing = new Set();
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const autoSpeed = 36;
  const arrivalDuration = 940;
  const continuationDuration = 400;
  const continuationDistance = autoSpeed * continuationDuration / 1000;
  const exitDuration = 430;
  const friction = 6;
  let cardWidth;
  let viewWidth;
  let pitch;
  let active = false;
  let visible = false;
  let pausedByKeyboard = false;
  let entrance;
  let entranceMediaReady = false;
  let exit;
  let position = 0;
  let velocity = autoSpeed;
  let frame = 0;
  let lastTime;
  let drag;

  function wrappedOffset(value) {
    const cycle = pitch * videos.length;
    const half = cycle / 2;
    return ((value + half) % cycle + cycle) % cycle - half;
  }

  function controlVideo(video, shouldPlay) {
    if (shouldPlay === playing.has(video)) return;
    if (shouldPlay) {
      playing.add(video);
      void video.play().catch(() => {});
    } else {
      playing.delete(video);
      video.pause();
    }
  }

  function translation(offset) {
    return "translate3d(" + offset + "px, 0, 0)";
  }

  function reachesLeftEdge(offset) {
    return offset + cardWidth / 2 > -viewWidth / 2;
  }

  function render() {
    for (const [index, video] of videos.entries()) {
      const offset = wrappedOffset(index * pitch - position);
      const shown = exit ? exit.cards.has(video) : !entrance || reachesLeftEdge(offset);
      video.style.visibility = shown ? "" : "hidden";
      video.style.transform = translation(offset);
      controlVideo(video, shown && (active || exit) && visible && !document.hidden && (!entrance || entranceMediaReady || drag) &&
        Math.abs(offset) < (viewWidth + cardWidth) / 2 + 72);
    }
  }

  function shouldMove() {
    return active && visible && !document.hidden && !reduceMotion.matches && !pausedByKeyboard && !drag;
  }

  function syncMotion() {
    const moving = shouldMove();
    if (entrance) {
      if (moving && entrance.playState === "paused") entrance.play();
      if (!moving && entrance.playState === "running") entrance.pause();
    }
    if (moving && !frame && (!entrance || !entranceMediaReady)) {
      frame = requestAnimationFrame(update);
    }
  }

  function update(now) {
    frame = 0;
    if (!shouldMove()) {
      lastTime = undefined;
      return;
    }
    if (entrance) {
      if (entrance.currentTime >= arrivalDuration + 80) {
        entranceMediaReady = true;
        render();
      }
      syncMotion();
      return;
    }
    const elapsed = lastTime === undefined ? 0 : Math.max(0, Math.min(.064, (now - lastTime) / 1000));
    lastTime = now;
    const decay = Math.exp(-friction * elapsed);
    const difference = velocity - autoSpeed;
    position += autoSpeed * elapsed + difference * (1 - decay) / friction;
    velocity = autoSpeed + difference * decay;
    render();
    syncMotion();
  }

  function makeEntrance(currentTime = 0) {
    entrance?.cancel();
    const offsets = videos.map((_, index) => wrappedOffset(index * pitch - position)).filter(reachesLeftEdge);
    const start = (viewWidth + cardWidth) / 2 - Math.min(...offsets);
    const duration = arrivalDuration + continuationDuration;
    const endControl = 1 - .6 * autoSpeed * (arrivalDuration / 1000) / start;
    // Both segments move at the same speed through the starting layout.
    const animation = strip.animate(
      [
        { transform: translation(start), easing: "cubic-bezier(.2, .74, .4, " + endControl + ")" },
        { transform: translation(0), offset: arrivalDuration / duration, easing: "linear" },
        { transform: translation(-continuationDistance) },
      ],
      { duration, fill: "both" }
    );
    entrance = animation;
    entranceMediaReady = false;
    animation.pause();
    animation.currentTime = currentTime;
    animation.onfinish = () => {
      if (entrance !== animation) return;
      const now = performance.now();
      lastTime = animation.startTime === null ? now : Math.min(now, animation.startTime + duration);
      // Transfer the linear travel to the ring before removing the strip transform.
      position += continuationDistance;
      entrance = undefined;
      animation.cancel();
      render();
      syncMotion();
    };
  }

  function cancelExit() {
    if (!exit) return;
    exit.animation.cancel();
    exit = undefined;
    conceptsPanel.removeAttribute("data-carousel-exiting");
    conceptsPanel.inert = false;
  }

  function finishExit() {
    const onComplete = exit.onComplete;
    conceptsPanel.hidden = true;
    cancelExit();
    render();
    onComplete?.();
  }

  function leave(animate) {
    const bounds = track.getBoundingClientRect();
    const shift = (strip.getBoundingClientRect().left - bounds.left) / Number(canvas.style.zoom);
    const cards = new Set();
    let rightmost = -Infinity;
    if (animate && !reduceMotion.matches && !document.hidden && bounds.bottom > 0 && bounds.top < innerHeight) {
      for (const [index, video] of videos.entries()) {
        const offset = wrappedOffset(index * pitch - position);
        if (entrance && !reachesLeftEdge(offset)) continue;
        const left = offset + shift - cardWidth / 2;
        const right = left + cardWidth;
        if (right <= -viewWidth / 2 || left >= viewWidth / 2) continue;
        cards.add(video);
        rightmost = Math.max(rightmost, offset + cardWidth / 2);
      }
    }

    active = false;
    entrance?.cancel();
    entrance = undefined;
    cancelAnimationFrame(frame);
    frame = 0;
    if (drag) {
      const { id } = drag;
      drag = undefined;
      track.classList.remove("is-dragging");
      if (track.hasPointerCapture(id)) track.releasePointerCapture(id);
    }
    if (cards.size) {
      conceptsPanel.dataset.carouselExiting = "";
      conceptsPanel.inert = true;
      const target = -viewWidth / 2 - rightmost;
      const animation = strip.animate(
        [{ transform: translation(shift) }, { transform: translation(target) }],
        { duration: exitDuration, easing: "cubic-bezier(.28, .04, .65, .4)", fill: "both" }
      );
      exit = { animation, cards };
      animation.onfinish = () => {
        if (exit?.animation === animation) finishExit();
      };
    }
    render();
  }

  track.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !event.isPrimary || drag) return;
    const zoom = Number(canvas.style.zoom);
    const x = event.clientX / zoom;
    drag = { id: event.pointerId, zoom, x, position, samples: [[performance.now(), x]] };
    lastTime = undefined;
    track.classList.add("is-dragging");
    track.setPointerCapture(event.pointerId);
    render();
    syncMotion();
  });

  track.addEventListener("pointermove", event => {
    if (drag?.id !== event.pointerId) return;
    const x = event.clientX / drag.zoom;
    const movement = drag.x - x;
    if (!drag.moved && Math.abs(movement) < 4) return;
    drag.moved = true;
    const now = performance.now();
    drag.samples = drag.samples.filter(([time]) => now - time <= 115);
    drag.samples.push([now, x]);
    position = drag.position + movement;
    render();
  });

  function finishDrag(event) {
    if (drag?.id !== event.pointerId) return;
    const { samples, moved } = drag;
    drag = undefined;
    track.classList.remove("is-dragging");
    const now = performance.now();
    velocity = moved ? 0 : autoSpeed;
    if (moved && event.type === "pointerup" && samples.length > 1) {
      const [firstTime, firstX] = samples[0];
      const [lastSampleTime, lastX] = samples.at(-1);
      const idle = now - lastSampleTime;
      const duration = lastSampleTime - firstTime;
      if (idle < 110 && duration > 0) {
        const release = (firstX - lastX) * 1000 / duration * (1 - idle / 110);
        velocity = Math.max(-1450, Math.min(1450, release));
      }
    }
    lastTime = now;
    syncMotion();
  }

  track.addEventListener("pointerup", finishDrag);
  track.addEventListener("pointercancel", finishDrag);
  track.addEventListener("lostpointercapture", finishDrag);
  track.addEventListener("keydown", event => {
    if (event.key !== " ") return;
    event.preventDefault();
    if (event.repeat) return;
    pausedByKeyboard = !pausedByKeyboard;
    lastTime = undefined;
    syncMotion();
  });

  const visibleThreshold = .14;
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= visibleThreshold;
    lastTime = visible ? performance.now() : undefined;
    render();
    syncMotion();
  }, { threshold: visibleThreshold }).observe(track);

  document.addEventListener("visibilitychange", () => {
    lastTime = undefined;
    render();
    syncMotion();
  });
  reduceMotion.addEventListener("change", () => {
    if (reduceMotion.matches && exit) finishExit();
    if (reduceMotion.matches && entrance) {
      entrance.cancel();
      entrance = undefined;
    }
    lastTime = undefined;
    render();
    syncMotion();
  });

  function layout(playEntrance = false) {
    const previousPitch = pitch;
    cardWidth = parseFloat(getComputedStyle(videos[0]).width);
    pitch = cardWidth + gap;
    if (previousPitch && pitch !== previousPitch) position *= pitch / previousPitch;
    const previousWidth = viewWidth;
    viewWidth = track.clientWidth;
    if (playEntrance) makeEntrance();
    else if (entrance && previousWidth !== viewWidth) makeEntrance(entrance.currentTime);
    render();
    syncMotion();
  }

  return {
    layout,
    start() {
      active = true;
      position = 0;
      velocity = autoSpeed;
      lastTime = performance.now();
      const { top, bottom, height } = track.getBoundingClientRect();
      visible = Math.min(innerHeight, bottom) - Math.max(0, top) >= height * visibleThreshold;
      for (const video of videos) {
        if (video.currentTime > 0) video.currentTime = 0;
      }
      layout(!reduceMotion.matches && !pausedByKeyboard);
    },
    leave,
    cancelExit,
    afterExit(callback) {
      exit.onComplete = callback;
    },
  };
}

function setupToolGrid(toolGrid) {
  const tiles = Array.from(toolGrid.querySelectorAll(".tool-tile"), element => ({
    element, scale: 1, target: 1, velocity: 0,
    center: element.offsetLeft + element.offsetWidth / 2,
    halfWidth: element.offsetWidth / 2,
    height: element.offsetHeight,
  }));
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const stiffness = 260;
  const damping = 20;
  const mass = 0.4;
  let frame;
  let lastTime;
  let pointerInside = false;
  let active;

  function activate(next) {
    if (active === next) return;
    active?.element.removeAttribute("data-tool-active");
    next?.element.setAttribute("data-tool-active", "");
    active = next;
  }

  function update(now) {
    const dt = Math.min(0.024, (now - lastTime) / 1000);
    lastTime = now;
    let moving = false;
    for (const tile of tiles) {
      const acceleration = (stiffness * (tile.target - tile.scale) - damping * tile.velocity) / mass;
      tile.velocity += acceleration * dt;
      tile.scale += tile.velocity * dt;
      if (Math.abs(tile.scale - tile.target) < 0.0006 && Math.abs(tile.velocity) < 0.01) {
        tile.scale = tile.target;
        tile.velocity = 0;
      } else moving = true;
      tile.element.style.setProperty("--tool-scale", tile.scale);
      tile.element.style.setProperty("--tool-lift", (tile.scale - 1) * tile.height + "px");
    }
    frame = moving ? requestAnimationFrame(update) : undefined;
    if (!moving && !pointerInside) toolGrid.classList.remove("has-wave");
  }

  function schedule() {
    if (frame !== undefined) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(update);
  }

  toolGrid.addEventListener("pointermove", event => {
    if (event.pointerType === "touch" || reduceMotion.matches) return;
    pointerInside = true;
    toolGrid.classList.add("has-wave");
    const bounds = toolGrid.getBoundingClientRect();
    const x = (event.clientX - bounds.left) * toolGrid.offsetWidth / bounds.width;
    const radius = tiles[0].halfWidth * 4.2;
    let closest;
    for (const tile of tiles) {
      const distance = Math.abs(x - tile.center);
      tile.target = 1 + 0.25 * Math.max(0, 1 - distance / radius);
      if (distance <= tile.halfWidth) closest = tile;
    }
    activate(closest);
    schedule();
  });

  function leave() {
    if (!pointerInside) return;
    pointerInside = false;
    activate(undefined);
    for (const tile of tiles) tile.target = 1;
    schedule();
  }
  toolGrid.addEventListener("pointerleave", leave);
  toolGrid.addEventListener("focusin", event => {
    if (event.target.matches(":focus-visible")) leave();
  });
  reduceMotion.addEventListener("change", () => {
    if (!reduceMotion.matches) return;
    cancelAnimationFrame(frame);
    frame = undefined;
    pointerInside = false;
    activate(undefined);
    toolGrid.classList.remove("has-wave");
    for (const tile of tiles) {
      tile.scale = tile.target = 1;
      tile.velocity = 0;
    }
  });
}

function setupPortrait(portrait) {
  const bio = portrait.nextElementSibling;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const visibleFraction = .15;
  const observer = new IntersectionObserver(entries => {
    if (portrait.dataset.reveal !== "waiting" ||
        !entries.some(entry => entry.intersectionRatio >= visibleFraction)) return;
    observer.disconnect();
    portrait.dataset.reveal = "running";
  }, { threshold: visibleFraction });

  function resetTilt() {
    portrait.classList.remove("is-tilting");
    portrait.style.removeProperty("--portrait-pitch");
    portrait.style.removeProperty("--portrait-yaw");
  }

  function setEntrance(animate) {
    observer.disconnect();
    delete portrait.dataset.reveal;
    resetTilt();
    if (animate && !reduceMotion.matches) {
      portrait.dataset.reveal = "waiting";
      observer.observe(portrait);
      observer.observe(bio);
    }
  }

  portrait.addEventListener("pointermove", event => {
    if (event.pointerType === "touch" || reduceMotion.matches || portrait.hasAttribute("data-reveal")) return;
    const { left, top, width, height } = portrait.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, 2 * (event.clientX - left) / width - 1));
    const y = Math.max(-1, Math.min(1, 2 * (event.clientY - top) / height - 1));
    portrait.classList.add("is-tilting");
    portrait.style.setProperty("--portrait-pitch", -y * 5 + "deg");
    portrait.style.setProperty("--portrait-yaw", x * 5 + "deg");
  });
  portrait.addEventListener("pointerleave", resetTilt);
  portrait.addEventListener("pointercancel", resetTilt);
  portrait.addEventListener("animationend", event => {
    if (event.target === portrait && event.animationName === "portrait-turn-in") {
      delete portrait.dataset.reveal;
    }
  });
  reduceMotion.addEventListener("change", () => {
    if (reduceMotion.matches) setEntrance(false);
  });
  return setEntrance;
}

showSection(sectionFromLocation());
if (location.hash === sectionHash) document.querySelector(sectionHash).scrollIntoView();
updateStickyTabs();
window.addEventListener("resize", fitCanvas);
window.addEventListener("scroll", updateStickyTabs, { passive: true });
window.addEventListener("popstate", () => showSection(sectionFromLocation(), true));
