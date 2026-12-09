(() => {
  const initialized = new WeakSet();
  function setup(comparison) {
    const comparisonRange = comparison.querySelector(".crm-comparison__range");
    const comparisonCanvas = comparison.closest(".canvas");

    function updateComparison() {
      const before = comparisonRange.valueAsNumber;
      comparison.style.setProperty("--comparison-position", before + "%");
      const description = before === 0
        ? "Только после редизайна"
        : before === 100
          ? "Только до редизайна"
          : `До редизайна — ${before} %, после — ${100 - before} %`;
      comparisonRange.setAttribute("aria-valuetext", description);
    }

    function scaleComparisonControls() {
      // The case layout scales as a whole. Keep the control readable and touchable.
      if (!comparison.isConnected) return;
      const scale = comparisonCanvas.offsetWidth / comparisonCanvas.getBoundingClientRect().width;
      comparisonCanvas.style.setProperty("--comparison-scale", scale);
    }

    comparisonRange.addEventListener("input", updateComparison);
    window.addEventListener("resize", scaleComparisonControls);
    window.addEventListener("pageshow", updateComparison);
    scaleComparisonControls();
    updateComparison();
  }
  function install() {
    const comparison = document.querySelector(".crm-comparison");
    if (!comparison || initialized.has(comparison)) return;
    initialized.add(comparison);
    setup(comparison);
  }
  install();
  window.addEventListener("case-version-change", install);
})();
