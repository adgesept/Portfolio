(() => {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.querySelector("main > .canvas");
  if (!canvas || motion.matches || typeof IntersectionObserver !== "function") return;

  const textSelector = ".text-layer, .layer-list, .case-preview";
  const blockSelector = textSelector + ", [data-case-reveal-block], img.graphic, .sorting-demo-frame, .crm-comparison";
  const textAnimations = new WeakMap();
  const mainGallery = canvas.classList.contains("canvas-with-sticky-tabs");
  const collectBlocks = () => mainGallery
    ? [...canvas.querySelectorAll(".case-preview, [data-about-reveal]")]
    : [...canvas.firstElementChild.querySelectorAll(blockSelector)]
        .filter(block => !block.parentElement.closest(blockSelector));

  let blocks = collectBlocks();
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const block = entry.target;
      if (!entry.isIntersecting || block.dataset.caseReveal !== "waiting") continue;
      observer.unobserve(block);
      if (!revealText(block)) block.dataset.caseReveal = "running";
    }
  }, { rootMargin: mainGallery ? "0px 0px -28px 0px" : "0px 0px -56px 0px" });

  function revealText(block) {
    if (!block.matches(textSelector) || typeof block.animate !== "function") return false;

    const lines = new Set(block.querySelectorAll("li:not(.case-metric)"));
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.data.trim() && !node.parentElement.closest(".case-metrics")) lines.add(node.parentElement);
    }
    if (!lines.size) return false;

    const cover = mainGallery ? block.querySelector(".case-cover") : null;
    const timing = cover
      ? { duration: 860, easing: "cubic-bezier(.3, 0, .24, 1)", fill: "both" }
      : { duration: 700, easing: "cubic-bezier(.22, .61, .36, 1)", fill: "backwards" };
    // Fade the text color so the browser can rasterize the glyphs in place.
    const colors = [...lines].map(element => [element, getComputedStyle(element).color]);
    const animations = colors.map(([element, color]) => element.animate(
      [{ color: "transparent" }, { color }], timing,
    ));
    if (cover) {
      animations.push(cover.animate(
        [{ opacity: 0, translate: "0 8px" }, { opacity: 1, translate: "none" }], timing,
      ));
    }
    block.dataset.caseReveal = "text";
    textAnimations.set(block, animations);
    Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
      if (textAnimations.get(block) === animations) showBlock(block);
    });
    return true;
  }

  function showBlock(block) {
    observer.unobserve(block);
    const animations = textAnimations.get(block);
    textAnimations.delete(block);
    animations?.forEach(animation => animation.cancel());
    delete block.dataset.caseReveal;
  }

  function observeBlock(block) {
    const bounds = block.getBoundingClientRect();
    if (bounds.height && bounds.top < innerHeight) return;
    block.dataset.caseReveal = "waiting";
    observer.observe(block);
  }
  blocks.forEach(observeBlock);

  window.addEventListener("case-version-change", () => {
    if (motion.matches) return;
    const previous = new Set(blocks);
    const next = collectBlocks();
    for (const block of blocks) {
      if (!block.isConnected) showBlock(block);
    }
    blocks = next;
    for (const block of blocks) {
      if (!previous.has(block)) observeBlock(block);
    }
  });

  function replayPanel(event) {
    if (motion.matches) return;
    for (const block of blocks) {
      if (!event.currentTarget.contains(block)) continue;
      showBlock(block);
      block.dataset.caseReveal = "waiting";
      observer.observe(block);
    }
  }

  canvas.querySelector('.portfolio-panel[data-section="cases"]')?.addEventListener("case-panel-enter", replayPanel);
  canvas.querySelector('.portfolio-panel[data-section="about"]')?.addEventListener("about-panel-enter", replayPanel);

  document.addEventListener("animationend", event => {
    if (event.animationName === "case-scroll-fade" && event.target.dataset.caseReveal === "running") {
      showBlock(event.target);
    }
  });

  document.addEventListener("focusin", event => {
    const block = event.target.closest("[data-case-reveal]");
    if (block) showBlock(block);
  });

  motion.addEventListener("change", () => {
    if (!motion.matches) return;
    observer.disconnect();
    for (const block of blocks) showBlock(block);
  });
})();
