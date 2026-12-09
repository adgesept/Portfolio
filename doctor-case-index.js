const caseIndex = document.querySelector(".case-index");
const caseIndexToggle = caseIndex.querySelector(".case-index-toggle");
const sections = [...caseIndex.querySelectorAll("a")].map(link => ({
  link,
  heading: document.getElementById(link.hash.slice(1)),
}));
const reduceSectionMotion = matchMedia("(prefers-reduced-motion: reduce)");
let sectionScroll = 0;

function sectionOffset() {
  return parseFloat(getComputedStyle(caseIndex).getPropertyValue("--section-offset"));
}

function selectSection(active) {
  for (const { link } of sections) {
    if (link === active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}

function trackSection() {
  if (sectionScroll) return;
  const offset = sectionOffset() + 4;
  const current = sections.findLast(({ heading }) => heading.getBoundingClientRect().top <= offset);
  selectSection((current ?? sections[0]).link);
}

function resumeSectionMedia() {
  if (!document.documentElement.hasAttribute("data-case-index-moving")) return;
  document.documentElement.removeAttribute("data-case-index-moving");
  window.dispatchEvent(new Event("case-index-settled"));
}

function stopSectionScroll() {
  cancelAnimationFrame(sectionScroll);
  sectionScroll = 0;
}

function cancelSectionJump() {
  stopSectionScroll();
  resumeSectionMedia();
}

for (const { link, heading } of sections) {
  link.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    stopSectionScroll();
    caseIndexToggle.setAttribute("aria-expanded", "false");
    selectSection(link);
    const start = window.scrollY;
    const destination = Math.max(0, start + heading.getBoundingClientRect().top - sectionOffset());
    const distance = Math.abs(destination - start);

    function finish() {
      window.scrollTo(0, destination);
      heading.focus({ preventScroll: true });
      history.replaceState(history.state, "", link.hash);
      trackSection();
      resumeSectionMedia();
    }

    if (reduceSectionMotion.matches || distance < 2) {
      finish();
      return;
    }

    document.documentElement.setAttribute("data-case-index-moving", "");
    const duration = Math.min(1200, 500 + .024 * distance);
    const started = performance.now();
    function advance(now) {
      const elapsed = Math.min(1, (now - started) / duration);
      if (elapsed === 1) {
        sectionScroll = 0;
        finish();
        return;
      }
      // Peak speed comes one third into the scroll, leaving more time to brake.
      const remaining = (1 - elapsed) ** 5 * (1 + 5 * elapsed + 15 * elapsed ** 2);
      const movement = 1 - remaining;
      window.scrollTo(0, start + (destination - start) * movement);
      sectionScroll = requestAnimationFrame(advance);
    }
    sectionScroll = requestAnimationFrame(advance);
  });
}

caseIndexToggle.addEventListener("click", () => {
  const expanded = caseIndexToggle.getAttribute("aria-expanded") === "true";
  caseIndexToggle.setAttribute("aria-expanded", String(!expanded));
});

caseIndex.addEventListener("keydown", event => {
  if (event.key === "Escape" && caseIndexToggle.getAttribute("aria-expanded") === "true") {
    caseIndexToggle.setAttribute("aria-expanded", "false");
    caseIndexToggle.focus();
  }
});

window.addEventListener("scroll", trackSection, { passive: true });
window.addEventListener("resize", trackSection, { passive: true });
window.addEventListener("wheel", cancelSectionJump, { passive: true });
window.addEventListener("touchstart", cancelSectionJump, { passive: true });
trackSection();
