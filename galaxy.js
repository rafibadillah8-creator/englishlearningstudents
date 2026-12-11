(() => {
  const canvas = document.getElementById("galaxy-background");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const galaxy = document.createElement("canvas");
  const galaxyCtx = galaxy.getContext("2d");
  if (!galaxyCtx) return;

  const tilt = 0.45;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let rotation = 0;
  let lastFrameTime = 0;
  let animationFrame = 0;
  let stars = [];

  function seededRandom(seed) {
    let value = seed >>> 0;
    return () => {
      value += 0x6D2B79F5;
      let next = value;
      next = Math.imul(next ^ (next >>> 15), next | 1);
      next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
      return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
    };
  }

  function gaussian(random) {
    const first = Math.max(random(), Number.EPSILON);
    const second = random();
    return Math.sqrt(-2 * Math.log(first)) * Math.cos(2 * Math.PI * second);
  }

  function colorFromHsv(hue, saturation = 0.7, value = 1) {
    const h = ((hue % 1) + 1) % 1;
    const sector = h * 6;
    const chroma = value * saturation;
    const secondary = chroma * (1 - Math.abs((sector % 2) - 1));
    const match = value - chroma;
    let red = 0;
    let green = 0;
    let blue = 0;

    if (sector < 1) [red, green, blue] = [chroma, secondary, 0];
    else if (sector < 2) [red, green, blue] = [secondary, chroma, 0];
    else if (sector < 3) [red, green, blue] = [0, chroma, secondary];
    else if (sector < 4) [red, green, blue] = [0, secondary, chroma];
    else if (sector < 5) [red, green, blue] = [secondary, 0, chroma];
    else [red, green, blue] = [chroma, 0, secondary];

    return `rgb(${Math.round((red + match) * 255)} ${Math.round((green + match) * 255)} ${Math.round((blue + match) * 255)})`;
  }

  function drawDot(context, x, y, size, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, size / 2, 0, Math.PI * 2);
    context.fill();
  }

  function drawGalaxyArtwork(random) {
    galaxy.width = Math.round(width * pixelRatio);
    galaxy.height = Math.round(height * pixelRatio);
    galaxyCtx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    galaxyCtx.clearRect(0, 0, width, height);

    const range = (min, max) => min + random() * (max - min);
    const integer = (min, max) => Math.floor(range(min, max + 1));
    const scale = Math.max(width / 780, height / 480);
    galaxyCtx.save();
    galaxyCtx.translate(width / 2, height / 2);
    galaxyCtx.scale(scale, scale);

    const place = (x, y) => {
      const flattenedY = y * 0.55;
      return [
        x * Math.cos(tilt) - flattenedY * Math.sin(tilt),
        x * Math.sin(tilt) + flattenedY * Math.cos(tilt)
      ];
    };

    for (let i = 0; i < 700; i++) {
      const radius = gaussian(random) * 120;
      const angle = range(0, Math.PI * 2);
      const [x, y] = place(radius * Math.cos(angle), radius * Math.sin(angle));
      drawDot(galaxyCtx, x, y, integer(2, 4), colorFromHsv(0.62, 0.6, 0.35));
    }

    for (let i = 0; i < 900; i++) {
      for (let arm = 0; arm < 4; arm++) {
        const distance = i / 900;
        const angle = arm * Math.PI / 2 + distance * 5.5;
        const radius = 10 + distance * 290;
        const spread = 4 + distance * 26;
        const x = radius * Math.cos(angle) + gaussian(random) * spread;
        const y = radius * Math.sin(angle) + gaussian(random) * spread;
        const [placedX, placedY] = place(x, y);
        drawDot(
          galaxyCtx,
          placedX,
          placedY,
          integer(2, 4),
          colorFromHsv(distance < 0.4 ? 0.11 : 0.6, distance < 0.4 ? 0.75 : 0.65, range(0.6, 1))
        );
      }
    }

    for (let i = 0; i < 260; i++) {
      const radius = gaussian(random) * 26;
      const angle = range(0, Math.PI * 2);
      const [x, y] = place(radius * Math.cos(angle), radius * Math.sin(angle));
      drawDot(galaxyCtx, x, y, integer(2, 5), colorFromHsv(0.12));
    }

    for (let i = 0; i < 40; i++) {
      const radius = gaussian(random) * 150;
      const angle = range(0, Math.PI * 2);
      const [x, y] = place(radius * Math.cos(angle), radius * Math.sin(angle));
      drawDot(galaxyCtx, x, y, integer(5, 8), "#ffffff");
    }

    drawDot(galaxyCtx, 0, 0, 26, "#fff3c4");
    galaxyCtx.restore();
  }

  function drawFrame(timestamp) {
    const elapsed = lastFrameTime ? Math.min((timestamp - lastFrameTime) / 1000, 0.05) : 0;
    lastFrameTime = timestamp;
    if (!reducedMotion.matches) rotation += elapsed * 0.015;

    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.clearRect(0, 0, width, height);

    stars.forEach((star) => {
      const twinkle = reducedMotion.matches
        ? 0.8
        : 0.45 + (Math.sin(timestamp * star.speed + star.phase) + 1) * 0.275;
      ctx.globalAlpha = twinkle;
      drawDot(ctx, star.x, star.y, star.size, "#ffffff");
    });
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(rotation);
    ctx.drawImage(galaxy, -width / 2, -height / 2, width, height);
    ctx.restore();

    if (reducedMotion.matches || document.hidden) animationFrame = 0;
    else animationFrame = window.requestAnimationFrame(drawFrame);
  }

  function setupScene() {
    width = window.innerWidth;
    height = window.innerHeight;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);

    const random = seededRandom(7);
    stars = Array.from({ length: 140 }, () => ({
      x: random() * width,
      y: random() * height,
      size: 1 + Math.floor(random() * 3),
      phase: random() * Math.PI * 2,
      speed: 0.001 + random() * 0.003
    }));

    drawGalaxyArtwork(random);
    lastFrameTime = 0;
    if (reducedMotion.matches) drawFrame(performance.now());
    else if (!animationFrame) animationFrame = window.requestAnimationFrame(drawFrame);
  }

  setupScene();
  window.addEventListener("resize", setupScene);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      if (reducedMotion.matches) drawFrame(performance.now());
      else if (!animationFrame) animationFrame = window.requestAnimationFrame(drawFrame);
    }
  });
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches && animationFrame) {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      drawFrame(performance.now());
    } else if (!reducedMotion.matches && !animationFrame && !document.hidden) {
      animationFrame = window.requestAnimationFrame(drawFrame);
    }
  });
})();
