(() => {
  const tv = document.querySelector(".hero-tv");
  const root = document.documentElement;
  const turnCanvas = tv.querySelector(".hero-tv-turn");
  const arrivalStatus = document.querySelector(".hero-arrival-status");
  const body = tv.querySelector(".hero-tv-body");
  const channels = [...tv.querySelectorAll("img.hero-tv-channel")];
  let video = tv.querySelector(".hero-tv-video");
  let standbyVideo = video.cloneNode();
  const power = tv.querySelector(".hero-tv-power");
  const noise = tv.querySelector(".hero-tv-noise");
  const signalSnow = tv.querySelector(".hero-tv-static");
  const snowContext = signalSnow.getContext("2d", { alpha: false });
  const snowImage = snowContext?.createImageData(signalSnow.width, signalSnow.height);
  const channelNumber = tv.querySelector(".hero-tv-channel-number");
  const remoteToggle = document.querySelector(".hero-remote-toggle");
  const remotePanel = document.querySelector(".hero-remote-panel");
  const remotePower = remotePanel.querySelector("[data-tv-power]");
  const remoteSound = remotePanel.querySelector("[data-tv-sound]");
  const soundControls = [remoteSound, document.querySelector(".hero-tv-sound")];
  const remoteKeys = [...remotePanel.querySelectorAll("[data-tv-channel], [data-tv-step]")];
  const volumeKeys = [...remotePanel.querySelectorAll("[data-tv-volume]")];
  const playbackKeys = [remoteSound, ...remoteKeys, ...volumeKeys];
  const announcement = remotePanel.querySelector("[data-tv-announcement]");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const powerTime = 850;
  const tuningTime = 240;
  const channelTime = 3000;
  const videoPreviewTime = 15000;
  const bufferingTime = 10000;
  const remoteDelay = 180;
  const snowPeriod = 1000 / 30;
  const volumeStep = 0.1;
  const warmupDelay = 160;

  let remoteArrivalPending =
    !root.classList.contains("mobile-home") && !window.location.hash && performance.getEntriesByType("navigation")[0]?.type !== "back_forward";
  let activeChannel = 1;
  let pendingChannel = null;
  let timer;
  let numberTimer;
  let tvVisible = true;
  let videoTimer;
  let warmupTimer;
  let hoveredKey;
  let videoFailed = false;
  let previewVideoFailed = false;
  let previewChannels = true;
  let soundEnabled = false;
  let snowRequest = 0;
  let lastSnowTime = 0;

  video.volume = 0.5;
  tv.style.setProperty("--tv-power-time", `${powerTime}ms`);
  tv.style.setProperty("--tv-tuning-time", `${tuningTime}ms`);

  function clearArrival() {
    root.classList.remove("hero-arrival", "hero-arrival-running", "hero-arrival-reveal", "hero-arrival-signed");
  }

  async function prepareRenderedTurn(onReady) {
    const turn = window.heroTvTurn;
    const context = turnCanvas.getContext("2d");
    if (!turn || !context) return null;

    const results = await Promise.allSettled(turn.sheets.map(async (sheet) => {
      const image = new Image();
      image.src = sheet.src;
      await image.decode();
      if (image.naturalWidth !== turn.columns * sheet.width ||
          image.naturalHeight !== Math.ceil(sheet.count / turn.columns) * sheet.height) {
        throw new Error("Unexpected TV animation atlas size");
      }
      const bitmap = typeof window.createImageBitmap === "function"
        ? await window.createImageBitmap(image).catch(() => image)
        : image;
      onReady();
      return { ...sheet, image: bitmap };
    }));
    const sheets = results.filter(({ status }) => status === "fulfilled").map(({ value }) => value);
    const release = () => sheets.forEach(({ image }) => image.close?.());
    if (sheets.length !== turn.sheets.length) {
      release();
      return null;
    }
    return { ...turn, context, sheets, release };
  }

  async function prepareArrival() {
    const progress = arrivalStatus;
    const value = progress?.querySelector(".hero-arrival-gauge-value");
    const initialImages = [body, channels[0]];
    const total = (window.heroTvTurn?.sheets.length ?? 0) + initialImages.length;
    let completed = 0;
    let tracking = true;

    function onReady() {
      if (!tracking || !value) return;
      const percent = Math.round(++completed * 100 / total);
      progress.style.setProperty("--arrival-progress", String(percent));
      progress.setAttribute("aria-valuenow", String(percent));
      value.textContent = String(percent);
    }

    const turn = prepareRenderedTurn(onReady);
    const images = Promise.all(initialImages.map(async image => {
      await image.decode();
      onReady();
    }));
    let timer;
    const deadline = new Promise(resolve => { timer = window.setTimeout(() => resolve(null), 8000); });
    const ready = Promise.all([turn, images]).then(([rendered]) => rendered, () => null);
    const rendered = await Promise.race([ready, deadline]);
    window.clearTimeout(timer);
    tracking = false;
    if (!rendered) void turn.then(late => late?.release(), () => {});
    return rendered;
  }

  function playRenderedTurn({ context, columns, frameCount, sheets, release }, growth, duration) {
    const { width, height } = turnCanvas;
    let displayedFrame = -1;
    let frameRequest;
    function draw() {
      const progress = Math.min(1, (growth.currentTime ?? 0) / duration);
      const index = Math.round(progress * (frameCount - 1));
      if (index !== displayedFrame) {
        const sheet = sheets.findLast(({ start }) => start <= index);
        const tile = index - sheet.start;
        const scaleX = width / sheet.stageWidth;
        const scaleY = height / sheet.stageHeight;
        context.clearRect(0, 0, width, height);
        context.drawImage(
          sheet.image,
          (tile % columns) * sheet.width, Math.floor(tile / columns) * sheet.height,
          sheet.width, sheet.height,
          sheet.left * scaleX, sheet.top * scaleY,
          sheet.width * scaleX, sheet.height * scaleY,
        );
        displayedFrame = index;
      }

      if (progress < 1) frameRequest = window.requestAnimationFrame(drawSafely);
    }

    function drawSafely() {
      try {
        draw();
        return true;
      } catch {
        growth.cancel();
        return false;
      }
    }

    if (drawSafely()) tv.classList.add("is-playing-turn");
    return () => {
      window.cancelAnimationFrame(frameRequest);
      tv.classList.remove("is-playing-turn");
      context.clearRect(0, 0, width, height);
      release();
    };
  }

  function revealArrival() {
    root.classList.add("hero-arrival-running", "hero-arrival-reveal");
    window.setTimeout(clearArrival, 1194);
  }

  function waitUntilVisible() {
    if (!document.hidden) return Promise.resolve();
    return new Promise(resolve => {
      const listeners = new AbortController();
      function finish() {
        listeners.abort();
        resolve();
      }
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) finish();
      }, { signal: listeners.signal });
      window.addEventListener("pagehide", finish, { once: true, signal: listeners.signal });
    });
  }

  async function fadeArrivalStatus() {
    if (!arrivalStatus || typeof arrivalStatus.getAnimations !== "function") return;
    const opacity = Number(getComputedStyle(arrivalStatus).opacity);
    if (opacity <= 0) return;
    arrivalStatus.style.setProperty("--arrival-status-opacity", opacity);
    arrivalStatus.classList.add("is-fading");
    const fade = arrivalStatus.getAnimations().find(animation => animation.animationName === "hero-arrival-status-out");
    if (fade) await fade.finished.catch(() => {});
  }

  async function animateArrival(renderedTurn) {
    await waitUntilVisible();
    if (!reducedMotion.matches && !document.hidden && window.scrollY <= 16) await fadeArrivalStatus();
    if (reducedMotion.matches || window.scrollY > 16 || document.hidden) {
      clearArrival();
      renderedTurn?.release();
      return;
    }
    if (!renderedTurn || typeof tv.animate !== "function") {
      renderedTurn?.release();
      revealArrival();
      return;
    }

    const duration = (renderedTurn.frameCount - 1) * 1000 / renderedTurn.frameRate;
    let growth;
    let finishTurn;
    const listeners = new AbortController();
    try {
      growth = tv.animate(
        [{ transform: "scale(.07)" }, { transform: "scale(1)" }],
        { duration, easing: "cubic-bezier(.38, .06, .24, 1)" },
      );
      finishTurn = playRenderedTurn(renderedTurn, growth, duration);
      root.classList.add("hero-arrival-running");

      function skip() {
        clearArrival();
        growth.cancel();
      }
      window.addEventListener("scroll", () => {
        if (window.scrollY > 16) skip();
      }, { passive: true, signal: listeners.signal });
      window.addEventListener("pagehide", skip, { signal: listeners.signal });
      document.addEventListener("visibilitychange", () => {
        if (growth.playState === "idle") return;
        if (document.hidden) growth.pause();
        else growth.play();
      }, { signal: listeners.signal });
      reducedMotion.addEventListener("change", () => {
        if (reducedMotion.matches) skip();
      }, { signal: listeners.signal });

      await growth.finished.catch(() => {});
    } finally {
      listeners.abort();
      growth?.cancel();
      if (finishTurn) finishTurn();
      else renderedTurn.release();
    }

    if (root.classList.contains("hero-arrival")) revealArrival();
  }

  function generateStatic() {
    const context = noise.getContext("2d", { alpha: false });
    if (!context) return;

    const frame = context.createImageData(noise.width, noise.height);
    for (let y = 0; y < noise.height; y++) {
      const rowShift = (Math.random() - .5) * 52;
      for (let x = 0; x < noise.width; x++) {
        const offset = (y * noise.width + x) * 4;
        const shade = 28 + Math.random() * 160 + rowShift;
        frame.data[offset] = shade;
        frame.data[offset + 1] = shade;
        frame.data[offset + 2] = shade + 5;
        frame.data[offset + 3] = 255;
      }
    }
    context.putImageData(frame, 0, 0);
  }

  function drawSignalSnow(time) {
    const { width, height } = signalSnow;
    const pixels = snowImage.data;
    let offset = 0;
    for (let y = 0; y < height; y++) {
      // Change the luminance of soft horizontal bands without moving the raster.
      const row = y / height;
      const band = 11 * Math.sin(row * 12 - time * .0021)
        + 6 * Math.sin(row * 27 + time * .0013) + (Math.random() - .5) * 13;
      let previous = Math.random();
      for (let x = 0; x < width; x++) {
        const sample = Math.random();
        const grain = sample + .55 * previous + .18 * Math.random() - .865;
        const light = 135 + grain * 204 + band;
        previous = sample;
        pixels[offset++] = light - 52;
        pixels[offset++] = light;
        pixels[offset++] = light + 45;
        pixels[offset++] = 255;
      }
    }
    snowContext.putImageData(snowImage, 0, 0);
  }

  function animateSignalSnow(time) {
    const elapsed = time - lastSnowTime;
    if (elapsed >= snowPeriod) {
      lastSnowTime = time - elapsed % snowPeriod;
      drawSignalSnow(time);
    }
    snowRequest = window.requestAnimationFrame(animateSignalSnow);
  }

  function updateSignalSnow() {
    if (snowRequest) window.cancelAnimationFrame(snowRequest);
    snowRequest = 0;
    if (!snowImage || !tvVisible || document.hidden || tv.dataset.state !== "playing" ||
        !tv.hasAttribute("data-no-signal")) return;

    lastSnowTime = performance.now();
    drawSignalSnow(lastSnowTime);
    if (!reducedMotion.matches) snowRequest = window.requestAnimationFrame(animateSignalSnow);
  }

  function setSound(enabled) {
    if (enabled && video.volume === 0) video.volume = volumeStep;
    soundEnabled = enabled;
    video.muted = !enabled;
    for (const control of soundControls) control.setAttribute("aria-pressed", String(enabled));
  }

  function adjustVolume(direction) {
    const volume = Math.round((video.volume + direction * volumeStep) * 10) / 10;
    video.volume = Math.max(0, Math.min(1, volume));
    setSound(video.volume > 0);
    syncVideoPlayback();
    announcement.textContent = `Громкость: ${Math.round(video.volume * 100)}%`;
  }

  function pauseVideo() {
    window.clearTimeout(videoTimer);
    video.pause();
  }

  function unloadVideo(element) {
    if (element.hasAttribute("src")) {
      element.removeAttribute("src");
      element.load();
    }
  }

  function releaseVideo() {
    pauseVideo();
    video.hidden = true;
    unloadVideo(video);
  }

  function getChannelSource(number, preview) {
    const channel = channels[number - 1]?.dataset;
    return preview ? channel?.tvPreviewSrc ?? channel?.tvVideoSrc : channel?.tvVideoSrc;
  }

  function nextChannelNumber() {
    return activeChannel < channels.length ? activeChannel + 1 : 1;
  }

  function remoteChannelNumber(key) {
    const { tvChannel, tvStep } = key.dataset;
    return tvChannel === undefined
      ? ((pendingChannel ?? activeChannel) + Number(tvStep) + 10) % 10
      : Number(tvChannel);
  }

  function stopWarmup() {
    window.clearTimeout(warmupTimer);
    unloadVideo(standbyVideo);
  }

  function scheduleWarmup() {
    window.clearTimeout(warmupTimer);
    const connection = navigator.connection;
    if (!tvVisible || document.hidden || connection?.saveData || /2g$/.test(connection?.effectiveType) ||
        tv.dataset.state === "off" || tv.dataset.state === "stopping") {
      stopWarmup();
      return;
    }
    // Wait for the current channel before spending bandwidth on another one.
    if (tv.dataset.state !== "playing" || pendingChannel !== null ||
        (video.hasAttribute("src") && video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA)) return;
    warmupTimer = window.setTimeout(() => {
      if (tv.dataset.state !== "playing" || pendingChannel !== null) return;
      const currentSource = video.getAttribute("src");
      const hoverSource = hoveredKey && !remotePanel.inert && getChannelSource(remoteChannelNumber(hoveredKey), false);
      const source = hoverSource && hoverSource !== currentSource ? hoverSource : getChannelSource(nextChannelNumber(), previewChannels);
      if (source && standbyVideo.getAttribute("src") === source) return;
      unloadVideo(standbyVideo);
      if (!source || currentSource === source) return;
      standbyVideo.preload = "metadata";
      standbyVideo.src = source;
    }, warmupDelay);
  }

  function useVideoSource(source) {
    if (standbyVideo.getAttribute("src") === source && !standbyVideo.error) {
      // Play the buffered element itself so its media buffer is retained.
      const previous = video;
      video = standbyVideo;
      standbyVideo = previous;
      video.volume = previous.volume;
      video.muted = !soundEnabled;
      previous.replaceWith(video);
    } else {
      unloadVideo(standbyVideo);
      video.src = source;
    }
  }

  function failVideo() {
    if (!video.hasAttribute("src") || tv.dataset.state !== "playing") return;
    const channel = channels[activeChannel - 1]?.dataset;
    const wasPreview = previewChannels && channel?.tvPreviewSrc === video.getAttribute("src");
    releaseVideo();
    if (wasPreview && pendingChannel === null) {
      previewVideoFailed = true;
      syncVideoPlayback();
      return;
    }
    videoFailed = true;
    if (!previewChannels && pendingChannel === null) {
      window.clearTimeout(timer);
      timer = window.setTimeout(tuneNextChannel, channelTime);
    }
  }

  function watchBuffering() {
    window.clearTimeout(videoTimer);
    if (tvVisible && !document.hidden && tv.dataset.state === "playing") {
      videoTimer = window.setTimeout(failVideo, bufferingTime);
    }
  }

  function syncVideoPlayback() {
    if (!tvVisible || document.hidden || tv.dataset.state !== "playing") {
      pauseVideo();
      return;
    }

    const source = getChannelSource(activeChannel, previewChannels && !previewVideoFailed);
    if (!source || videoFailed || !video.paused || video.ended || pendingChannel !== null) return;
    if (!video.hasAttribute("src")) useVideoSource(source);
    const playingVideo = video;
    watchBuffering();
    playingVideo.play().catch((error) => {
      if (video !== playingVideo || error.name === "AbortError" || video.getAttribute("src") !== source ||
          !tvVisible || document.hidden || tv.dataset.state !== "playing") return;
      if (error.name === "NotAllowedError" && soundEnabled) {
        setSound(false);
        announcement.textContent = "Чтобы включить звук, нажмите кнопку на пульте.";
        syncVideoPlayback();
      } else {
        failVideo();
      }
    });
  }

  function selectChannel(number) {
    releaseVideo();
    videoFailed = false;
    previewVideoFailed = false;
    const previous = channels[activeChannel - 1];
    const next = channels[number - 1];
    if (previous) previous.hidden = true;
    if (next) next.hidden = false;
    tv.toggleAttribute("data-no-signal", !next);
    tv.dataset.channel = String(number);
    activeChannel = number;
  }

  function showChannelNumber() {
    window.clearTimeout(numberTimer);
    channelNumber.textContent = String(activeChannel);
    channelNumber.hidden = false;
    numberTimer = window.setTimeout(() => {
      channelNumber.hidden = true;
    }, 2200);
  }

  function playChannel() {
    tv.dataset.state = "playing";
    updateSignalSnow();
    playbackKeys.forEach((key) => { key.disabled = false; });
    showChannelNumber();
    if (remoteArrivalPending) {
      remoteArrivalPending = false;
      if (activeChannel === 1 && !document.hidden && window.scrollY <= 16) setRemoteOpen(true);
    }
    if (root.classList.contains("hero-arrival-reveal") && !root.classList.contains("hero-arrival-signed")) {
      root.dispatchEvent(new Event("hero-arrival-finished"));
      root.classList.add("hero-arrival-signed");
    }
    const hasVideo = Boolean(channels[activeChannel - 1]?.dataset.tvVideoSrc);
    if (previewChannels || !hasVideo) {
      const delay = hasVideo ? videoPreviewTime : channelTime;
      timer = window.setTimeout(tuneNextChannel, delay);
    }
    if (hasVideo) syncVideoPlayback();
    else scheduleWarmup();
  }

  function tuneNextChannel() {
    const nextChannel = nextChannelNumber();
    if (reducedMotion.matches) {
      selectChannel(nextChannel);
      playChannel();
      return;
    }

    channelNumber.hidden = true;
    tv.dataset.state = "tuning";
    pauseVideo();
    updateSignalSnow();
    timer = window.setTimeout(() => {
      selectChannel(nextChannel);
      playChannel();
    }, tuningTime);
  }

  function changeRemoteChannel(number) {
    const state = tv.dataset.state;
    if (state !== "playing" && state !== "tuning") return;

    window.clearTimeout(timer);
    if (state === "tuning") {
      tv.dataset.state = "playing";
      updateSignalSnow();
    }
    previewChannels = false;
    pendingChannel = number;
    window.clearTimeout(warmupTimer);
    timer = window.setTimeout(() => {
      pendingChannel = null;
      selectChannel(number);
      playChannel();
      announcement.textContent = tv.hasAttribute("data-no-signal")
        ? `Канал ${number}. Нет сигнала.`
        : `Канал ${number}`;
    }, remoteDelay);
  }

  function turnOn() {
    previewChannels = true;
    selectChannel(1);
    for (const button of [power, remotePower]) button.setAttribute("aria-pressed", "true");
    if (reducedMotion.matches) {
      playChannel();
      return;
    }

    tv.dataset.state = "starting";
    timer = window.setTimeout(playChannel, powerTime);
  }

  function turnOff() {
    window.clearTimeout(timer);
    window.clearTimeout(numberTimer);
    pendingChannel = null;
    stopWarmup();
    channelNumber.hidden = true;
    announcement.textContent = "";
    for (const button of [power, remotePower]) button.setAttribute("aria-pressed", "false");
    playbackKeys.forEach((key) => { key.disabled = true; });
    pauseVideo();
    if (reducedMotion.matches) {
      finishPowerOff();
      return;
    }

    tv.dataset.state = "stopping";
    updateSignalSnow();
    timer = window.setTimeout(finishPowerOff, powerTime);
  }

  function finishPowerOff() {
    tv.dataset.state = "off";
    releaseVideo();
    updateSignalSnow();
  }

  function togglePower() {
    const state = tv.dataset.state;
    if (state === "off") turnOn();
    else if (state === "playing" || state === "tuning") turnOff();
  }

  let lastRemoteScrollY = Math.max(0, window.scrollY);

  function setRemoteOpen(open) {
    remoteArrivalPending = false;
    if (open) lastRemoteScrollY = Math.max(0, window.scrollY);
    remoteToggle.setAttribute("aria-expanded", String(open));
    remotePanel.toggleAttribute("data-open", open);
    remotePanel.inert = !open;
    if (!open) {
      hoveredKey = undefined;
      scheduleWarmup();
    }
  }

  power.addEventListener("click", togglePower);
  remotePower.addEventListener("click", togglePower);
  for (const control of soundControls) {
    control.addEventListener("click", () => {
      setSound(!soundEnabled);
      syncVideoPlayback();
    });
  }
  for (const element of [video, standbyVideo]) {
    element.addEventListener("playing", () => {
      if (element !== video) return;
      window.clearTimeout(videoTimer);
      if (tv.dataset.state === "playing") video.hidden = false;
      scheduleWarmup();
    });
    element.addEventListener("waiting", () => {
      if (element !== video || !video.hasAttribute("src") || video.paused) return;
      stopWarmup();
      watchBuffering();
    });
    element.addEventListener("ended", () => {
      if (element !== video) return;
      window.clearTimeout(videoTimer);
      if (!previewChannels && video.ended && pendingChannel === null && tv.dataset.state === "playing") {
        tuneNextChannel();
      }
    });
    element.addEventListener("error", () => {
      if (element === video) failVideo();
    });
  }
  remoteToggle.addEventListener("click", () => setRemoteOpen(remotePanel.inert));

  if (remotePanel.classList.contains("mobile-remote")) {
    window.addEventListener("wheel", event => {
      if (event.deltaY > 0 && !event.ctrlKey && !remotePanel.inert) setRemoteOpen(false);
    }, { passive: true });
    window.addEventListener("scroll", () => {
      const currentY = Math.max(0, window.scrollY);
      if (currentY > lastRemoteScrollY && !remotePanel.inert) setRemoteOpen(false);
      lastRemoteScrollY = currentY;
    }, { passive: true });
  }

  remoteToggle.closest(".hero-remote").addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || remotePanel.inert) return;
    event.preventDefault();
    setRemoteOpen(false);
    remoteToggle.focus();
  });

  for (const key of remoteKeys) {
    key.addEventListener("click", () => changeRemoteChannel(remoteChannelNumber(key)));
    key.addEventListener("pointerenter", event => {
      if (event.pointerType === "touch") return;
      hoveredKey = key;
      scheduleWarmup();
    });
    key.addEventListener("pointerleave", () => {
      if (hoveredKey !== key) return;
      hoveredKey = undefined;
      scheduleWarmup();
    });
  }

  for (const key of volumeKeys) {
    key.addEventListener("click", () => adjustVolume(Number(key.dataset.tvVolume)));
  }

  if (typeof IntersectionObserver === "function") {
    new IntersectionObserver(([entry]) => {
      tvVisible = entry.isIntersecting;
      updateSignalSnow();
      syncVideoPlayback();
      scheduleWarmup();
    }).observe(tv);
  }
  document.addEventListener("visibilitychange", () => {
    updateSignalSnow();
    syncVideoPlayback();
    scheduleWarmup();
  });
  window.addEventListener("pagehide", () => {
    pauseVideo();
    stopWarmup();
  });
  window.addEventListener("pageshow", syncVideoPlayback);
  reducedMotion.addEventListener("change", updateSignalSnow);

  root.setAttribute("data-hero-start-managed", "");
  async function start() {
    try {
      if (root.classList.contains("hero-arrival")) {
        await animateArrival(await prepareArrival());
      }
    } catch {
      clearArrival();
    }
    try {
      generateStatic();
    } finally {
      power.hidden = false;
      remotePower.disabled = false;
      turnOn();
    }
  }

  void start();
})();
