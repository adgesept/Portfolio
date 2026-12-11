const pageScroll = (() => {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;

  function cancel() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function move(destination, { onStart, onFinish } = {}) {
    cancel();
    const start = window.scrollY;
    const distance = Math.abs(destination - start);

    function finish() {
      window.scrollTo(0, destination);
      onFinish?.();
    }

    if (reducedMotion.matches || distance < 2) {
      finish();
      return;
    }

    onStart?.();
    const duration = Math.min(1200, 500 + .024 * distance);
    const started = performance.now();

    function advance(now) {
      const elapsed = Math.min(1, (now - started) / duration);
      if (elapsed === 1) {
        frame = 0;
        finish();
        return;
      }

      // Peak speed comes one third into the scroll, leaving more time to brake.
      const remaining = (1 - elapsed) ** 5 * (1 + 5 * elapsed + 15 * elapsed ** 2);
      window.scrollTo(0, start + (destination - start) * (1 - remaining));
      frame = requestAnimationFrame(advance);
    }

    frame = requestAnimationFrame(advance);
  }

  return { move, cancel, get active() { return frame !== 0; } };
})();
