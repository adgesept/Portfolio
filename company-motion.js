(() => {
  const size = 68;
  const center = size / 2;
  const durations = { rocket: 4, avito: 4, counter: 3 };
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
  const mix = (a, b, amount) => a + (b - a) * amount;
  const phase = (time, start, end) => clamp((time - start) / (end - start));
  function ease(time, start, end) {
    const t = phase(time, start, end);
    return t * t * (3 - 2 * t);
  }

  function original(ctx, image, opacity = 1, scale = 1) {
    if (opacity <= 0) return;
    const width = 44 * scale;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.drawImage(image, center - width / 2, center - width / 2, width, width);
    ctx.restore();
  }

  const rocketBody = new Path2D(
    "M19.8 29.4 C27.6 25.3 39.4 20.9 47.2 18.6 Q51.4 17.4 50.6 21.7 " +
    "C49.1 30.7 44.7 42.7 41.1 49.1 Q39.5 52.3 37.9 49.2 L34.1 39.5 " +
    "Q33.5 37.7 31.6 37 L20.1 33.7 Q16.8 32.6 19.8 29.4 Z"
  );

  function flame(ctx, time) {
    const pulse = .72 + .19 * Math.sin(time * 40) + .09 * Math.cos(time * 66);
    const length = 11 + 6 * pulse;
    ctx.save();
    ctx.translate(32.1, 38.6);
    ctx.rotate(2.28 + Math.sin(time * 26) * .055);
    ctx.shadowColor = "#ff9333";
    ctx.shadowBlur = 4;
    const fire = ctx.createLinearGradient(0, 0, length, 0);
    fire.addColorStop(0, "#fff6a9");
    fire.addColorStop(.28, "#ffbc46");
    fire.addColorStop(.72, "#ff6243");
    fire.addColorStop(1, "rgb(255 71 57 / .22)");
    ctx.fillStyle = fire;
    ctx.beginPath();
    ctx.moveTo(-1, -3.7);
    ctx.bezierCurveTo(5, -5.2, length * .66, -4 + pulse, length, -.45);
    ctx.bezierCurveTo(length * .68, 1, 6, 5.5, -1, 3.7);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#fff0a5";
    ctx.beginPath();
    ctx.moveTo(-1.2, -2.4);
    ctx.quadraticCurveTo(length * .36, -2.6, length * .69, -.24);
    ctx.quadraticCurveTo(length * .43, 2.6, -1.2, 2.4);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      const trail = (time * (3.5 + i * .35) + i * .31) % 1;
      ctx.globalAlpha *= 1 - trail * .28;
      ctx.fillStyle = i === 1 ? "#f66349" : "#ffad47";
      ctx.beginPath();
      ctx.arc(length * .65 + trail * 7, Math.sin(i * 2.3 + time * 16) * (1.6 + trail * 2), .8 - .45 * trail, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function rocket(ctx, time, image) {
    const lift = ease(time, 0, .54) * (1 - ease(time, 3.10, 3.95));
    original(ctx, image, 1 - lift);
    if (lift <= 0) return;

    ctx.save();
    ctx.globalAlpha = lift;
    ctx.translate(center + lift * (2.6 + Math.sin(time * 6) * 1.25),
      center + lift * (-2.1 + Math.cos(time * 7) * 1.9));
    ctx.rotate(lift * (.07 * Math.sin(time * 5) - .035));
    ctx.scale(1 + lift * .15, 1 + lift * .15);
    ctx.translate(-center, -center);

    flame(ctx, time);
    ctx.save();
    ctx.translate(-1, 2.2);
    ctx.shadowColor = "rgb(24 62 126 / .32)";
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1;
    ctx.fillStyle = "#1e58ab";
    ctx.fill(rocketBody);
    ctx.restore();

    const enamel = ctx.createLinearGradient(23, 22, 43, 48);
    enamel.addColorStop(0, "#8dd1ff");
    enamel.addColorStop(.39, "#53a3f7");
    enamel.addColorStop(.65, "#3b82ed");
    enamel.addColorStop(1, "#2459bc");
    ctx.fillStyle = enamel;
    ctx.fill(rocketBody);
    ctx.strokeStyle = "rgb(29 83 169 / .45)";
    ctx.lineWidth = .6;
    ctx.stroke(rocketBody);

    ctx.beginPath();
    ctx.moveTo(23.1, 29.9);
    ctx.quadraticCurveTo(37, 22.7, 47, 20.4);
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgb(215 242 255 / .86)";
    ctx.lineWidth = 1.25;
    ctx.stroke();

    const glass = ctx.createRadialGradient(37.8, 28.1, .5, 39.6, 30.2, 5.7);
    glass.addColorStop(0, "#fff");
    glass.addColorStop(.64, "#e1f6ff");
    glass.addColorStop(1, "#86c8fa");
    ctx.beginPath();
    ctx.ellipse(39.6, 30.6, 5.85, 5.5, -.2, 0, Math.PI * 2);
    ctx.fillStyle = "#2263b9";
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(39.3, 30.2, 4.95, 4.7, -.2, 0, Math.PI * 2);
    ctx.fillStyle = glass;
    ctx.fill();
    ctx.restore();
  }

  const ballDesigns = [
    { x: 28.9, y: 24.5, r: 4.0,  vx: -39, vy: -49, light: "#e7c8ff", mid: "#b47bef", dark: "#7341c2", core: "#a980ec" },
    { x: 42.4, y: 26.5, r: 8.3,  vx: 47,  vy: -43, light: "#abedff", mid: "#37b5f3", dark: "#0874c2", core: "#2d9ce5" },
    { x: 26.8, y: 39.8, r: 10.4, vx: 61, vy: 44,  light: "#b5faac", mid: "#45d678", dark: "#138542", core: "#31c762" },
    { x: 44.4, y: 42.4, r: 6.2,  vx: 36,  vy: 51,  light: "#ffc3a5", mid: "#ff7766", dark: "#d13745", core: "#ff6157" },
  ];
  const bounceSizes = [.78, 1.23, .92, 1.13, 1.04];
  const ballSpeed = 1.12;
  function ballState() {
    return {
      steps: 0,
      balls: ballDesigns.map((home, index) => ({
        ...home, home, vx: home.vx * ballSpeed, vy: home.vy * ballSpeed,
        target: home.r, bounces: index, squash: 0, axis: "x",
      })),
    };
  }

  function stepBalls(balls, step) {
    const radiusEase = 1 - Math.exp(-15 * step);
    for (const ball of balls) {
      ball.r += (ball.target - ball.r) * radiusEase;
      ball.squash *= Math.exp(-17 * step);
      ball.x += ball.vx * step;
      ball.y += ball.vy * step;
      const wall = 4 + ball.r;
      let axis;
      if (ball.x < wall || ball.x > size - wall) {
        if (ball.x < wall ? ball.vx < 0 : ball.vx > 0) {
          ball.vx = -ball.vx;
          axis = "x";
        }
        ball.x = clamp(ball.x, wall, size - wall);
      }
      if (ball.y < wall || ball.y > size - wall) {
        if (ball.y < wall ? ball.vy < 0 : ball.vy > 0) {
          ball.vy = -ball.vy;
          axis = "y";
        }
        ball.y = clamp(ball.y, wall, size - wall);
      }
      if (axis) {
        ball.bounces++;
        ball.target = ball.home.r * bounceSizes[ball.bounces % bounceSizes.length];
        ball.squash = .23;
        ball.axis = axis;
      }
    }
    for (let i = 0; i < balls.length; i++) {
      for (let j = i + 1; j < balls.length; j++) {
        const a = balls[i], b = balls[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const distance = Math.hypot(dx, dy);
        const overlap = a.r + b.r - distance;
        if (overlap <= 0 || distance < .001) continue;
        const nx = dx / distance, ny = dy / distance;
        const aMass = a.r ** 2, bMass = b.r ** 2;
        const aShare = bMass / (aMass + bMass);
        const bShare = 1 - aShare;
        a.x -= nx * overlap * aShare;
        a.y -= ny * overlap * aShare;
        b.x += nx * overlap * bShare;
        b.y += ny * overlap * bShare;
        const closing = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (closing < 0) {
          const impulse = -1.96 * closing;
          a.vx -= nx * impulse * aShare;
          a.vy -= ny * impulse * aShare;
          b.vx += nx * impulse * bShare;
          b.vy += ny * impulse * bShare;
        }
      }
    }
  }

  function sphere(ctx, ball, relief, radiusScale) {
    const { x, y, squash } = ball;
    const r = ball.r * radiusScale;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(ball.axis === "x" ? 1 - squash : 1 + squash * .53,
      ball.axis === "y" ? 1 - squash : 1 + squash * .53);
    ctx.shadowColor = "rgb(31 43 57 / " + (.18 * relief) + ")";
    ctx.shadowBlur = 2.7;
    ctx.shadowOffsetY = 1.4 * relief;
    const color = ctx.createRadialGradient(-r * .32, -r * .43, r * .08, 0, 0, r);
    color.addColorStop(0, ball.light);
    color.addColorStop(.38, ball.mid);
    color.addColorStop(.69, ball.core);
    color.addColorStop(1, ball.dark);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const avitoStep = 1 / 120;
  const avitoStart = .28;
  const freeFlightSteps = 232;
  const freeFlightEnd = avitoStart + freeFlightSteps * avitoStep;
  const avitoLanding = 3.42;
  // One last wall per ball keeps their landing paths clear of each other.
  const lastBounces = [
    { side: "left", along: 32, hit: 2.63 },
    { side: "top", along: 15, hit: 2.44 },
    { side: "bottom", along: 40, hit: 2.53 },
    { side: "right", along: 30, hit: 2.56 },
  ];

  function cubicAt(fraction, start, firstControl, secondControl, end) {
    const remaining = 1 - fraction;
    return remaining ** 3 * start + 3 * remaining ** 2 * fraction * firstControl +
      3 * remaining * fraction ** 2 * secondControl + fraction ** 3 * end;
  }

  function lastBounce(ball, bounce, time) {
    const { home } = ball;
    const horizontalWall = bounce.side === "top" || bounce.side === "bottom";
    const nearWall = bounce.side === "left" || bounce.side === "top";
    const inset = 4 + home.r;
    const edge = nearWall ? inset : size - inset;
    const wallX = horizontalWall ? bounce.along : edge;
    const wallY = horizontalWall ? edge : bounce.along;
    const reboundDuration = avitoLanding - bounce.hit;

    if (time < bounce.hit) {
      const travel = bounce.hit - freeFlightEnd;
      const fraction = phase(time, freeFlightEnd, bounce.hit);
      // Match the incoming speed to the rebound, reflecting the wall-normal component.
      const incomingX = (home.x - wallX) * (horizontalWall ? 1 : -1) * 2 / reboundDuration;
      const incomingY = (home.y - wallY) * (horizontalWall ? -1 : 1) * 2 / reboundDuration;
      return {
        ...ball,
        x: cubicAt(fraction, ball.x, ball.x + ball.vx * travel / 3, wallX - incomingX * travel / 3, wallX),
        y: cubicAt(fraction, ball.y, ball.y + ball.vy * travel / 3, wallY - incomingY * travel / 3, wallY),
        r: mix(ball.r, home.r, ease(time, freeFlightEnd, bounce.hit)),
        squash: ball.squash * Math.exp(-17 * (time - freeFlightEnd)),
      };
    }

    const fraction = phase(time, bounce.hit, avitoLanding);
    const progress = fraction * (2 - fraction);
    return {
      ...ball,
      x: mix(wallX, home.x, progress),
      y: mix(wallY, home.y, progress),
      r: home.r * (1 + .13 * Math.sin(Math.PI * fraction) * Math.exp(-2 * fraction)),
      axis: horizontalWall ? "y" : "x",
      squash: .23 * Math.exp(-24 * (time - bounce.hit)) * (1 - fraction),
    };
  }

  function avito(ctx, time, image, state) {
    const targetSteps = clamp(Math.floor((time - avitoStart) / avitoStep), 0, freeFlightSteps);
    while (state.steps < targetSteps) {
      stepBalls(state.balls, avitoStep);
      state.steps++;
    }
    const relief = ease(time, 0, .38) * (1 - ease(time, avitoLanding, 3.98));
    original(ctx, image, 1 - relief);
    ctx.save();
    ctx.globalAlpha = relief;
    const pulseAmount = .23 * ease(time, .08, .39) * (1 - ease(time, 2.87, avitoLanding));
    for (const [index, ball] of state.balls.entries()) {
      const flyingBall = time < freeFlightEnd ? ball : lastBounce(ball, lastBounces[index], time);
      const { x, y, r } = flyingBall;
      const wallGap = Math.min(x, size - x, y, size - y) - r;
      const pulse = .5 - .5 * Math.cos(2 * Math.PI * (time / .48 + index * .22));
      // Keep the contact radius intact when a ball reaches a wall.
      const radiusScale = 1 - pulseAmount * pulse * ease(wallGap, 4, 9);
      sphere(ctx, flyingBall, relief, radiusScale);
    }
    ctx.restore();
  }

  const roundedTen = new Path2D(
    "M-21 -5.8 Q-21 -7.05 -19.9 -7.45 L-16.2 -8.9 Q-15.65 -9.1 -15.1 -9.1 " +
    "H-13.35 Q-12.1 -9.1 -12.1 -7.85 V7.85 Q-12.1 9.1 -13.35 9.1 H-15.65 " +
    "Q-16.9 9.1 -16.9 7.85 V-4.55 L-19.55 -3.55 Q-21 -3.05 -21 -4.45 Z " +
    "M-2.35 -9.35 C2.55 -9.35 5.15 -5.95 5.15 0 C5.15 5.95 2.55 9.35 -2.35 9.35 " +
    "C-7.25 9.35 -9.85 5.95 -9.85 0 C-9.85 -5.95 -7.25 -9.35 -2.35 -9.35 Z " +
    "M-2.35 -5.3 C-4.2 -5.3 -5 -3.55 -5 0 C-5 3.55 -4.2 5.3 -2.35 5.3 " +
    "C-.5 5.3 .3 3.55 .3 0 C.3 -3.55 -.5 -5.3 -2.35 -5.3 Z " +
    "M7.8 -9.1 H10.8 Q11.7 -9.1 12.15 -8.3 L14.6 -4.0 L17.05 -8.3 " +
    "Q17.5 -9.1 18.4 -9.1 H21.15 Q22.65 -9.1 21.9 -7.85 L17.25 -.25 " +
    "L22.2 7.85 Q22.95 9.1 21.5 9.1 H18.55 Q17.7 9.1 17.22 8.3 " +
    "L14.55 3.65 L11.9 8.3 Q11.42 9.1 10.55 9.1 H7.65 Q6.2 9.1 6.95 7.85 " +
    "L11.9 -.25 L7.1 -7.85 Q6.35 -9.1 7.8 -9.1 Z"
  );

  function plasticScore(ctx, points) {
    ctx.font = "850 24px 'Inter Variable', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const fillScore = color => {
      ctx.fillStyle = color;
      if (points === 10) ctx.fill(roundedTen, "evenodd");
      else ctx.fillText(points + "X", 0, 0, 52);
    };

    const shell = ctx.createLinearGradient(-22, -7, 22, 7);
    shell.addColorStop(0, "#2683ed");
    shell.addColorStop(.38, "#5653de");
    shell.addColorStop(.66, "#9942d1");
    shell.addColorStop(1, "#dc3181");
    fillScore(shell);

    const gloss = ctx.createLinearGradient(-4, -9.5, 3, 9.5);
    gloss.addColorStop(0, "rgb(209 230 255 / .65)");
    gloss.addColorStop(.28, "rgb(216 199 255 / .38)");
    gloss.addColorStop(.43, "rgb(180 170 255 / .18)");
    gloss.addColorStop(.52, "rgb(150 113 247 / .04)");
    gloss.addColorStop(.81, "rgb(63 23 123 / .30)");
    gloss.addColorStop(1, "rgb(178 92 240 / .19)");
    fillScore(gloss);
  }

  function counter(ctx, time, image, state) {
    if (time < .25) {
      const shrink = ease(time, 0, .25);
      original(ctx, image, 1 - shrink, mix(1, .13, shrink));
      return;
    }

    const spinEnd = 2.18;
    if (time >= spinEnd) {
      const restore = ease(time, spinEnd, 2.81);
      original(ctx, image, ease(time, spinEnd, 2.54), mix(.018, 1, restore));
      return;
    }

    const counts = phase(time, .48, 1.19) * 11;
    const target = Math.min(10, Math.floor(counts));
    // After a slow frame, catch up one number at a time before the final spin.
    const points = time >= 1.37 ? 10 : Math.min(target, state.points + 1);
    state.points = points;
    const pop = ease(time, .25, .55);
    const beat = time >= .55 && points < 10 ? Math.exp(-10 * (counts % 1)) : 0;
    const angle = 2.5 * Math.PI * ease(time, 1.49, spinEnd);
    const collapse = mix(1, .018, ease(time, 1.57, spinEnd));
    const scale = mix(.18, 1, pop) * (1 + .052 * beat) * collapse;

    ctx.save();
    ctx.globalAlpha = pop * (1 - ease(time, 2.05, spinEnd));
    ctx.translate(center, center);
    ctx.scale(scale, scale);
    // Project the turn around the vertical axis onto the canvas.
    ctx.transform(Math.cos(angle), .16 * Math.sin(angle), 0, 1, 0, 0);
    plasticScore(ctx, points);
    ctx.restore();
  }

  const renderers = { rocket, avito, counter };

  for (const tile of document.querySelectorAll("[data-company-motion]")) {
    const image = tile.querySelector("img");
    const panel = tile.closest(".portfolio-panel");
    const type = tile.dataset.companyMotion;
    const duration = durations[type];
    const canvas = document.createElement("canvas");
    canvas.className = "company-motion-canvas";
    canvas.hidden = true;
    canvas.setAttribute("aria-hidden", "true");
    tile.append(canvas);
    const ctx = canvas.getContext("2d");
    if (!ctx) continue;

    let frame;
    let playing = false;

    function stop() {
      cancelAnimationFrame(frame);
      playing = false;
      canvas.hidden = true;
      tile.removeAttribute("data-company-playing");
    }

    function play(event) {
      if (event.pointerType !== "mouse" || playing || reducedMotion.matches ||
          !image.complete || !image.naturalWidth) return;

      playing = true;
      const dpr = Math.min(devicePixelRatio || 1, 3);
      canvas.width = canvas.height = Math.round(size * dpr);
      const ratio = canvas.width / size;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const state = type === "avito" ? ballState() : { points: 0 };
      const start = performance.now();
      const draw = time => {
        ctx.clearRect(0, 0, size, size);
        renderers[type](ctx, time, image, state);
      };
      draw(0);
      canvas.hidden = false;
      tile.setAttribute("data-company-playing", "");

      function tick(now) {
        const time = Math.max(0, (now - start) / 1000);
        if (time >= duration || panel.hidden || reducedMotion.matches) {
          stop();
          return;
        }
        draw(time);
        frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }

    const companyText = tile.parentElement.querySelectorAll("[data-company-motion-labels] .text-layer > span");
    for (const trigger of [tile, ...companyText]) {
      trigger.addEventListener("pointerenter", play);
    }

    reducedMotion.addEventListener("change", stop);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && playing) stop();
    });
  }
})();
