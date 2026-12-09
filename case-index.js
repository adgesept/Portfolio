const caseIndex = document.querySelector(".case-index");
const caseIndexToggle = caseIndex.querySelector(".case-index-toggle");
const outline = caseIndex.querySelector(".case-index-links");
let sections = [];
function readSections() {
  sections = [...outline.querySelectorAll("a")].map(link => ({
    link, heading: document.getElementById(link.hash.slice(1)),
  }));
}
readSections();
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

function scrollToCaseHeading(heading, link) {
  stopSectionScroll();
  caseIndexToggle.setAttribute("aria-expanded", "false");
  if (link) selectSection(link);
  const start = window.scrollY;
  const destination = link ? Math.max(0, start + heading.getBoundingClientRect().top - sectionOffset()) : 0;
  const distance = Math.abs(destination - start);

  function finish() {
    window.scrollTo(0, destination);
    heading.focus({ preventScroll: true });
    const url = new URL(location.href);
    url.hash = link?.hash ?? "";
    history.replaceState(history.state, "", url);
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
}

outline.addEventListener("click", event => {
  const link = event.target.closest("a");
  const entry = sections.find(section => section.link === link);
  if (!entry || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  scrollToCaseHeading(entry.heading, link);
});

document.addEventListener("click", event => {
  if (!event.target.closest(".case-top-button")) return;
  const heading = document.querySelector(".canvas h1");
  heading.setAttribute("tabindex", "-1");
  scrollToCaseHeading(heading);
});

window.addEventListener("case-version-change", () => {
  cancelSectionJump();
  readSections();
  fitLastSection();
});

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
function alignCaseHeader() {
  if (!matchMedia("(min-width: 1024px)").matches) return;

  const shell = document.querySelector(".canvas-shell");
  const back = document.querySelector(".case-back-link");
  const heading = shell.querySelector("h1");
  const tabs = shell.querySelector(".case-version-tabs");
  const firstLink = outline.querySelector("a");
  if (!heading || !tabs || !back || !firstLink) return;

  const centerY = element => {
    const bounds = element.getBoundingClientRect();
    return bounds.top + bounds.height / 2;
  };
  const shellTop = shell.getBoundingClientRect().top;
  const headingShift = centerY(back) - (centerY(heading) - shellTop);
  const tabsCenter = centerY(tabs) - shellTop + headingShift;
  const linkOffset = centerY(firstLink) - caseIndex.getBoundingClientRect().top;

  shell.style.setProperty("--case-heading-shift", headingShift + "px");
  caseIndex.style.setProperty("--case-index-top", (tabsCenter - linkOffset) + "px");
}

function fitLastSection() {
  alignCaseHeader();
  if (!sections.length) return;
  const lastHeading = sections.at(-1).heading;
  const end = document.querySelector(".canvas").getBoundingClientRect().bottom;
  const remaining = end - lastHeading.getBoundingClientRect().top;
  const extra = Math.max(0, Math.ceil(innerHeight - sectionOffset() - remaining));
  document.body.style.setProperty("--case-index-tail-space", extra + "px");
  trackSection();
}

window.addEventListener("resize", fitLastSection, { passive: true });
window.addEventListener("wheel", cancelSectionJump, { passive: true });
window.addEventListener("touchstart", cancelSectionJump, { passive: true });
fitLastSection();
