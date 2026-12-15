(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  for (const cover of document.querySelectorAll('.avito-cover-art')) {
    const preload = cover.hasAttribute('data-avito-preload');
    const screen = preload ? cover.querySelector('.avito-cover-scroll') : null;
    const standardDensity = screen?.getAnimations ? matchMedia('(max-resolution: 1.05dppx)') : null;
    let restTimer;
    let visible = false;
    let nearby = false;
    let loading = false;
    let ready = false;

    function updateVacanciesRest() {
      if (!standardDensity) return;
      clearTimeout(restTimer);

      const scroll = standardDensity.matches && cover.classList.contains('is-playing')
        ? screen.getAnimations().find(animation => animation.animationName === 'avito-scroll')
        : null;
      if (!scroll || scroll.currentTime === null) {
        cover.classList.remove('avito-vacancies-rest');
        return;
      }

      // Keep the keyframe position, but draw text without an animated transform during the hold.
      const duration = scroll.effect.getComputedTiming().duration;
      const phase = scroll.currentTime % duration;
      const start = duration * .345404;
      const end = duration * .376045;
      const holding = phase >= start && phase < end;
      if (holding) {
        const height = parseFloat(getComputedStyle(screen).height);
        screen.style.setProperty('--avito-vacancies-top', (-height * .56168) + 'px');
      }
      cover.classList.toggle('avito-vacancies-rest', holding);

      const boundary = holding ? end : phase < start ? start : duration + start;
      restTimer = setTimeout(updateVacanciesRest, Math.max(16, boundary - phase));
    }

    async function update() {
      const shouldPlay = () => visible && !document.hidden && !reducedMotion.matches;
      if (!ready && !loading && (visible || nearby) && !document.hidden && !reducedMotion.matches) {
        loading = true;
        const layers = [...cover.querySelectorAll('img[data-src]')];
        for (const layer of layers) layer.src = layer.dataset.src;
        ready = await Promise.all(layers.map(layer => layer.decode())).then(() => true, () => false);
        loading = false;
        cover.classList.toggle('is-ready', ready);
      }
      cover.classList.toggle('is-playing', ready && shouldPlay());
      updateVacanciesRest();
    }

    const threshold = preload ? 0 : .15;
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= threshold;
      void update();
    }, { threshold }).observe(cover);

    if (preload) {
      new IntersectionObserver(([entry]) => {
        nearby = entry.isIntersecting;
        void update();
      }, { rootMargin: '360px 0px' }).observe(cover);
    }

    document.addEventListener('visibilitychange', update);
    reducedMotion.addEventListener('change', update);
    standardDensity?.addEventListener('change', updateVacanciesRest);
  }
})();
