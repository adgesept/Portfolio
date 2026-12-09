(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  for (const cover of document.querySelectorAll('.avito-cover-art')) {
    let visible = false;
    let loading = false;
    let ready = false;

    async function update() {
      const shouldPlay = () => visible && !document.hidden && !reducedMotion.matches;
      if (!ready && !loading && shouldPlay()) {
        loading = true;
        const layers = [...cover.querySelectorAll('img[data-src]')];
        for (const layer of layers) layer.src = layer.dataset.src;
        ready = await Promise.all(layers.map(layer => layer.decode())).then(() => true, () => false);
        loading = false;
        cover.classList.toggle('is-ready', ready);
      }
      cover.classList.toggle('is-playing', ready && shouldPlay());
    }

    new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .15;
      void update();
    }, { threshold: .15 }).observe(cover);

    document.addEventListener('visibilitychange', update);
    reducedMotion.addEventListener('change', update);
  }
})();
