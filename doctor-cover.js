(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  for (const cover of document.querySelectorAll('.doctor-cover-art')) {
    const phones = Array.from(cover.querySelectorAll('.doctor-cover-phone'));
    const videos = Array.from(cover.querySelectorAll('video'));
    const layers = Array.from(cover.querySelectorAll('.doctor-cover-image:not(.doctor-cover-fallback)'));
    let visible = false;
    let nearby = false;
    let ready = false;
    let hasEntered = false;
    let preparing = false;

    const updatePlayback = () => {
      const shouldPlay = visible && hasEntered && !document.hidden && !reducedMotion.matches;
      for (const video of videos) {
        if (shouldPlay) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      }
    };

    const finishEntrance = () => {
      cover.classList.remove('is-entering');
      hasEntered = true;
      updatePlayback();
    };

    const startWhenVisible = () => {
      if (!visible || !ready || document.hidden || reducedMotion.matches || cover.classList.contains('is-active')) return;

      const density = window.devicePixelRatio * cover.getBoundingClientRect().width / cover.offsetWidth;
      const resolution = density >= 1.4 ? 'srcRetina' : 'src';
      for (const video of videos) {
        video.preload = 'auto';
        const sources = video.querySelectorAll('source[data-src]');
        if (!sources.length) {
          video.src = video.dataset.src;
          continue;
        }

        // The browser can fall back to the MP4 source if it cannot play WebM.
        for (const source of sources) source.src = source.dataset[resolution];
        video.load();
      }
      cover.classList.add('is-active', 'is-entering');
    };

    const prepareLayers = async () => {
      if (ready || preparing || (!nearby && !visible) || document.hidden || reducedMotion.matches) return;

      preparing = true;
      for (const layer of layers) layer.src = layer.dataset.src;
      ready = await Promise.all(layers.map(layer => layer.decode())).then(() => true, () => false);
      preparing = false;
      cover.classList.toggle('has-layer-error', !ready);
      startWhenVisible();
    };

    phones[0].addEventListener('animationend', finishEntrance);
    for (const video of videos) {
      video.addEventListener('playing', () => video.classList.add('is-playing'));
    }

    const refresh = () => {
      if (reducedMotion.matches && cover.classList.contains('is-entering')) finishEntrance();
      prepareLayers();
      startWhenVisible();
      updatePlayback();
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      refresh();
    });
    observer.observe(cover);

    // Decode the phone layers before the cover reaches the viewport.
    const preloadObserver = new IntersectionObserver(([entry]) => {
      nearby = entry.isIntersecting;
      prepareLayers();
    }, { rootMargin: '480px 0px' });
    preloadObserver.observe(cover);

    document.addEventListener('visibilitychange', refresh);
    reducedMotion.addEventListener('change', refresh);
  }
})();
