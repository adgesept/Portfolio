(() => {
  function setupCrmCover(video) {
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const visibilityThreshold = .18;
    let visible = false;

    function updatePlayback() {
      if (visible && !document.hidden && !reduceMotion.matches) {
        if (!video.hasAttribute("src")) video.src = video.dataset.src;
        void video.play().catch(() => {});
      } else {
        video.pause();
      }
    }

    video.addEventListener("playing", () => video.classList.add("is-ready"), { once: true });
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= visibilityThreshold;
      updatePlayback();
    }, { threshold: visibilityThreshold }).observe(video);
    document.addEventListener("visibilitychange", updatePlayback);
    reduceMotion.addEventListener("change", updatePlayback);
  }

  for (const video of document.querySelectorAll("[data-crm-cover-motion]")) setupCrmCover(video);
})();
