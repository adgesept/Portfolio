(() => {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const initialized = new WeakSet();
  function setup(sortingDemo) {
    const subject = sortingDemo.dataset.demoSubject ?? "о сортировке врачей";
    let resumeSortingDemo = true;

    let inView = false;

    function playDemo() {
      const lazySrc = sortingDemo.dataset.demoLazySrc;
      if (lazySrc && !sortingDemo.hasAttribute("src")) sortingDemo.src = lazySrc;
      sortingDemo.play().catch(() => {});
    }

    function updateDemoPlayback() {
      if (!inView) {
        if (!sortingDemo.paused) {
          resumeSortingDemo = true;
          sortingDemo.pause();
        }
        return;
      }
      const jumping = document.documentElement.hasAttribute("data-case-index-moving");
      if (resumeSortingDemo && !reducedMotion.matches && !jumping) {
        resumeSortingDemo = false;
        playDemo();
      }
    }

    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= .2;
      updateDemoPlayback();
    }, { threshold: .2 });
    window.addEventListener("case-index-settled", updateDemoPlayback);

    visibility.observe(sortingDemo);

    const sortingDemoToggle = sortingDemo.closest(".sorting-demo-frame").querySelector(".sorting-demo-toggle");
    const sortingDemoCaption = sortingDemoToggle.querySelector(".sorting-demo-caption");
    let hideSortingControls;

    function restoreSortingControls() {
      sortingDemoToggle.removeAttribute("data-controls-dismissed");
    }

    function updateSortingControls() {
      const playing = !sortingDemo.paused;
      sortingDemoToggle.toggleAttribute("data-playing", playing);
      sortingDemoToggle.setAttribute("aria-label", playing
        ? `Поставить на паузу ролик ${subject}`
        : `Воспроизвести ролик ${subject}`);
      sortingDemoCaption.textContent = playing ? "Пауза" : "Воспроизвести";
    }

    sortingDemoToggle.addEventListener("pointerenter", restoreSortingControls);
    sortingDemoToggle.addEventListener("focus", restoreSortingControls);
    sortingDemoToggle.addEventListener("click", () => {
      clearTimeout(hideSortingControls);
      restoreSortingControls();
      sortingDemoToggle.setAttribute("data-controls-pinned", "");
      resumeSortingDemo = false;
      if (!sortingDemo.paused) {
        sortingDemo.pause();
        return;
      }
      playDemo();
      hideSortingControls = setTimeout(() => {
        sortingDemoToggle.setAttribute("data-controls-dismissed", "");
        sortingDemoToggle.removeAttribute("data-controls-pinned");
      }, 1500);
    });
    sortingDemo.addEventListener("play", updateSortingControls);
    sortingDemo.addEventListener("pause", updateSortingControls);
  }
  function install() {
    for (const video of document.querySelectorAll("[data-sorting-demo]")) {
      if (initialized.has(video)) continue;
      initialized.add(video);
      // Resolve media URLs only after the case template joins the live document.
      for (const attribute of ["poster", "src"]) {
        const deferred = video.getAttribute("data-demo-" + attribute);
        if (deferred) {
          video.setAttribute(attribute, deferred);
          video.removeAttribute("data-demo-" + attribute);
        }
      }
      setup(video);
    }
  }
  install();
  window.addEventListener("case-version-change", install);
})();
