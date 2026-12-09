(() => {
  const brand = document.querySelector(".hero-signature");
  if (!brand || !document.documentElement.classList.contains("hero-arrival")) return;
  const portrait = brand.querySelector("img");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const svgNS = "http://www.w3.org/2000/svg";

  // Centerlines traced over the existing 293 × 112 px signature, in pen order.
  const strokes = [
    [8, "M 6 23 C 2 44 0 71 7 83 C 12 88 16 62 25 45 C 33 27 43 7 51 3 Q 53 2 55 5"],
    [7, "M 42 53 C 38 46 32 54 30 62 C 27 71 38 62 44 56 C 45 60 40 67 47 65 Q 52 63 56 57"],
    [7, "M 66 52 C 62 46 57 55 56 62 C 55 70 63 64 70 51 C 73 52 73 67 71 79 C 68 96 61 108 52 107 C 46 107 45 99 48 91 C 52 80 60 72 70 67 C 77 63 81 66 82 71"],
    [7, "M 82 56 C 93 56 94 44 88 49 C 82 52 77 62 82 64 C 87 67 96 61 100 56"],
    [8, "M 106 32 C 120 27 143 20 162 20 Q 178 21 153 25"],
    [5, "M 112 31 C 125 30 127 51 124 63"],
    [7, "M 138 23 C 132 36 124 63 120 82"],
    [7, "M 142 50 C 136 47 135 60 139 70 C 143 81 130 85 131 77 C 134 69 145 65 154 55"],
    [7, "M 162 53 C 159 47 151 54 151 62 C 149 71 162 62 166 56 C 166 60 162 66 169 65 Q 175 63 179 57"],
    [7, "M 181 75 C 173 70 179 45 184 24 C 187 14 191 10 192 16 C 192 27 185 49 178 58"],
    [6, "M 174 36 C 183 34 200 34 206 35"],
    [7, "M 191 51 C 188 60 186 67 191 66 Q 197 63 201 56 C 202 60 200 65 206 63 Q 211 61 216 56"],
    [7, "M 216 52 C 218 54 213 63 214 66 C 219 58 223 48 229 50"],
    [7, "M 231 52 C 230 58 227 63 233 62 C 238 59 241 55 242 50 C 244 47 240 70 237 85 C 234 99 228 110 220 110 C 214 110 217 98 220 91 C 227 76 242 64 250 57"],
    [7, "M 261 52 C 257 47 250 54 250 62 C 249 70 261 61 264 56 C 266 54 261 66 267 65 Q 272 64 278 57"],
    [7, "M 279 52 C 282 51 276 64 278 64 C 282 62 287 46 290 50 C 293 53 288 62 292 63"],
  ];

  document.documentElement.addEventListener("hero-arrival-finished", () => {
    if (motion.matches) return;

    if (motion.matches || !brand.isConnected || document.hidden) return;

    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 293 112");
    svg.setAttribute("aria-hidden", "true");
    const mask = document.createElementNS(svgNS, "mask");
    mask.id = "hero-signature-mask";
    mask.setAttribute("maskUnits", "userSpaceOnUse");
    mask.setAttribute("x", "0");
    mask.setAttribute("y", "0");
    mask.setAttribute("width", "293");
    mask.setAttribute("height", "112");
    svg.append(mask);

    const paths = strokes.map(([width, data]) => {
      const path = document.createElementNS(svgNS, "path");
      path.setAttribute("d", data);
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", "white");
      path.setAttribute("stroke-width", width);
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
      mask.append(path);
      return path;
    });
    const ink = document.createElementNS(svgNS, "image");
    ink.setAttribute("href", portrait.getAttribute("src"));
    ink.setAttribute("width", "293");
    ink.setAttribute("height", "112");
    ink.setAttribute("filter", "url(#signature-clear)");
    ink.setAttribute("mask", "url(#hero-signature-mask)");
    svg.append(ink);
    brand.append(svg);
    brand.classList.add("is-writing");

    let delay = 0;
    const animations = paths.map(path => {
      const length = path.getTotalLength();
      path.style.strokeDasharray = length + " " + length;
      const duration = Math.max(32, length * 1.74);
      const animation = path.animate([
        { strokeDashoffset: length + "px", opacity: 0, offset: 0 },
        { strokeDashoffset: length + "px", opacity: 1, offset: 0.004 },
        { strokeDashoffset: "0px", opacity: 1, offset: 1 },
      ], { duration, delay, fill: "both" });
      delay += duration;
      return animation;
    });

    function finish() {
      brand.classList.remove("is-writing");
      svg.remove();
      motion.removeEventListener("change", onMotionChange);
      window.removeEventListener("pagehide", finish);
      animations.forEach(animation => animation.cancel());
    }

    function onMotionChange() {
      if (motion.matches) finish();
    }

    motion.addEventListener("change", onMotionChange);
    window.addEventListener("pagehide", finish, { once: true });
    Promise.all(animations.map(animation => animation.finished)).then(finish, () => {});
  }, { once: true });
})();