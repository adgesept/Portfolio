const canvas = document.querySelector(".canvas");
const canvasWidth = Number.parseFloat(canvas.style.width);
const tabKey = "portfolio-section-position";
const track = document.querySelector(".carousel-track");
const tabsRail = document.querySelector(".sticky-tabs-rail");
const sectionHash = "#portfolio-section";

function updateStickyTabs() {
  if (tabsRail) tabsRail.classList.toggle("is-stuck", tabsRail.getBoundingClientRect().top <= 0);
}

function fitCanvas() {
  const viewport = document.documentElement.clientWidth;
  const caseOffset = document.body.classList.contains("doctor-case") && viewport >= 1024
    ? canvas.parentElement.getBoundingClientRect().left : 0;
  const zoom = Math.min(1, (viewport - caseOffset) / canvasWidth);
  canvas.style.zoom = zoom;
  if (tabsRail) canvas.style.setProperty("--canvas-gutter", canvas.getBoundingClientRect().left / zoom + "px");
  if (track) {
    const left = track.parentElement.getBoundingClientRect().left;
    track.style.setProperty("--carousel-inset", left / zoom + "px");
  }
  updateStickyTabs();
}

fitCanvas();
window.addEventListener("resize", fitCanvas);
if (tabsRail) window.addEventListener("scroll", updateStickyTabs, { passive: true });

function restoreSectionPosition() {
  try {
    const state = JSON.parse(sessionStorage.getItem(tabKey));
    if (state?.path === location.pathname) {
      sessionStorage.removeItem(tabKey);
      window.scrollTo(0, state.y * Number(canvas.style.zoom));
    }
  } catch {}
}

if (tabsRail && location.hash === sectionHash) document.querySelector(sectionHash).scrollIntoView();
else restoreSectionPosition();
updateStickyTabs();

function rememberSectionPosition(target) {
  try {
    sessionStorage.setItem(tabKey, JSON.stringify({
      path: target.pathname,
      y: window.scrollY / Number(canvas.style.zoom),
    }));
  } catch {}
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
  const tab = event.target.closest(".section-tab, .version-tab");
  if (!tab || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const target = new URL(tab.href);
  if (target.pathname === location.pathname) event.preventDefault();
  else if (tab.classList.contains("section-tab") && tabsRail.classList.contains("is-stuck")) {
    event.preventDefault();
    target.hash = sectionHash;
    location.assign(target.href);
  }
  else if (tab.classList.contains("section-tab")) rememberSectionPosition(target);
});

for (const dialog of document.querySelectorAll("dialog")) {
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
}

if (track) {
  const prev = document.querySelector('[data-step="-1"]');
  const next = document.querySelector('[data-step="1"]');
  const slides = [...track.querySelectorAll(".shot")];
  const strip = track.querySelector(".carousel-strip");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const max = () => Math.max(0, strip.offsetWidth - track.clientWidth);
  const clamp = (position, min, max) => Math.max(min, Math.min(max, position));
  const maxStretch = 52;
  const stretchResistance = 108;
  const stops = () => {
    const last = max();
    const first = slides[0].offsetLeft;
    return [...new Set([0, ...slides.map(slide => Math.min(last, slide.offsetLeft - first)), last])];
  };
  let drag;
  let frame;
  let destination;
  let stretch = 0;

  function stopAnimation() {
    cancelAnimationFrame(frame);
    frame = undefined;
    destination = undefined;
  }

  function drawStretch(offset) {
    stretch = offset;
    strip.style.setProperty("--carousel-stretch", offset + "px");
  }

  function currentPosition() {
    return track.scrollLeft - stretchResistance * stretch / (maxStretch - Math.abs(stretch));
  }

  function displayPosition(position) {
    const inside = clamp(position, 0, max());
    track.scrollLeft = inside;
    const overshoot = position - inside;
    drawStretch(reduceMotion.matches ? 0 : -maxStretch * overshoot / (stretchResistance + Math.abs(overshoot)));
  }

  function bounceBack() {
    const first = stretch;
    stopAnimation();
    const started = performance.now();
    const damping = 12;
    const frequency = 23;
    function bounce(now) {
      const t = (now - started) / 1000;
      if (t >= 0.48 || reduceMotion.matches) {
        stopAnimation();
        drawStretch(0);
        updateButtons();
        return;
      }
      const wave = Math.cos(frequency * t) + damping / frequency * Math.sin(frequency * t);
      drawStretch(first * Math.exp(-damping * t) * wave);
      frame = requestAnimationFrame(bounce);
    }
    frame = requestAnimationFrame(bounce);
  }

  function animateTo(target, duration, finished) {
    const start = currentPosition();
    const distance = target - start;
    if (reduceMotion.matches || Math.abs(distance) < 1) {
      displayPosition(target);
      finished();
      return;
    }
    const started = performance.now();
    function animate(now) {
      const progress = Math.min(1, (now - started) / duration);
      displayPosition(start + distance * (1 - (1 - progress) ** 3));
      if (progress < 1) frame = requestAnimationFrame(animate);
      else finished();
    }
    frame = requestAnimationFrame(animate);
  }

  function settle(target, time) {
    stopAnimation();
    const end = max();
    destination = clamp(target, 0, end);
    const duration = time ?? Math.min(540, 240 + Math.abs(target - track.scrollLeft) * 0.4);
    function finish() {
      stopAnimation();
      updateButtons();
    }
    animateTo(target, duration, () => {
      if (stretch) bounceBack();
      else finish();
    });
  }

  function step(direction) {
    const offsets = stops();
    const x = destination ?? track.scrollLeft;
    const target = direction > 0 ? offsets.find(offset => offset > x + 4) : offsets.findLast(offset => offset < x - 4);
    if (target !== undefined) settle(target);
  }

  function updateButtons() {
    prev.disabled = track.scrollLeft < 2;
    next.disabled = track.scrollLeft >= max() - 2;
  }

  track.addEventListener("pointerdown", event => {
    if (event.pointerType !== "mouse" || event.button !== 0 || drag || max() < 2) return;
    stopAnimation();
    const zoom = Number(canvas.style.zoom);
    const position = event.clientX / zoom;
    drag = { id: event.pointerId, zoom, start: position, scroll: currentPosition(), samples: [[performance.now(), position]] };
    track.setPointerCapture(event.pointerId);
  });

  track.addEventListener("pointermove", event => {
    if (drag?.id !== event.pointerId) return;
    const position = event.clientX / drag.zoom;
    const delta = drag.start - position;
    if (!drag.moved && Math.abs(delta) < 4) return;
    drag.moved = true;
    track.classList.add("is-dragging");
    const now = performance.now();
    drag.samples = drag.samples.filter(([time]) => now - time <= 110);
    drag.samples.push([now, position]);
    displayPosition(drag.scroll + delta);
  });

  function finishDrag(event) {
    if (drag?.id !== event.pointerId) return;
    const { samples, moved } = drag;
    drag = undefined;
    track.classList.remove("is-dragging");
    if (!moved || event.type !== "pointerup") {
      if (stretch) bounceBack();
      return;
    }
    const [first, last] = [samples[0], samples.at(-1)];
    const elapsed = last[0] - first[0];
    const releaseDelay = performance.now() - last[0];
    if (elapsed <= 0 || releaseDelay >= 100) {
      if (stretch) bounceBack();
      return;
    }
    const velocity = (first[1] - last[1]) / elapsed * (1 - releaseDelay / 100);
    const duration = Math.min(510, 280 + Math.abs(velocity) * 45);
    const coast = Math.max(-340, Math.min(340, velocity * duration / 3));
    const position = currentPosition();
    settle(clamp(position + coast, -170, max() + 170), stretch ? Math.min(duration, 150) : duration);
  }

  track.addEventListener("pointerup", finishDrag);
  track.addEventListener("pointercancel", finishDrag);
  track.addEventListener("lostpointercapture", finishDrag);
  track.addEventListener("wheel", event => {
    if (event.ctrlKey || drag) return;
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : (event.shiftKey ? event.deltaY : 0);
    if (!delta) return;
    const nextPosition = track.scrollLeft + delta;
    const crossesEdge = delta > 0 ? nextPosition >= max() : nextPosition <= 0;
    if (crossesEdge && event.cancelable && !reduceMotion.matches) {
      event.preventDefault();
      settle(clamp(currentPosition() + delta, -150, max() + 150), 115);
    } else {
      stopAnimation();
      if (stretch) drawStretch(0);
    }
  }, { passive: false });
  track.addEventListener("touchstart", () => {
    stopAnimation();
    if (stretch) drawStretch(0);
  }, { passive: true });
  prev.addEventListener("click", () => step(-1));
  next.addEventListener("click", () => step(1));
  track.addEventListener("scroll", updateButtons, { passive: true });
  track.addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    if (event.key === "Home" || event.key === "End") settle(event.key === "Home" ? 0 : max());
    else step(event.key === "ArrowRight" ? 1 : -1);
  });
  window.addEventListener("resize", () => {
    stopAnimation();
    if (stretch) drawStretch(0);
    updateButtons();
  });
  updateButtons();
}

const toolGrid = document.querySelector(".tool-grid");
if (toolGrid) {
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

const portrait = document.querySelector(".portrait-card");
if (portrait) {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

  function resetTilt() {
    portrait.classList.remove("is-tilting");
    portrait.style.removeProperty("--portrait-pitch");
    portrait.style.removeProperty("--portrait-yaw");
  }

  portrait.addEventListener("pointermove", event => {
    if (event.pointerType === "touch" || reduceMotion.matches) return;
    const { left, top, width, height } = portrait.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, 2 * (event.clientX - left) / width - 1));
    const y = Math.max(-1, Math.min(1, 2 * (event.clientY - top) / height - 1));
    portrait.classList.add("is-tilting");
    portrait.style.setProperty("--portrait-pitch", -y * 5 + "deg");
    portrait.style.setProperty("--portrait-yaw", x * 5 + "deg");
  });
  portrait.addEventListener("pointerleave", resetTilt);
  portrait.addEventListener("pointercancel", resetTilt);
  reduceMotion.addEventListener("change", resetTilt);
}
