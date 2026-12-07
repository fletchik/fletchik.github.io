// A quiet field of level curves behind the page: the kind of picture that comes
// out of a solver, drifting slowly enough to ignore.
const canvas = document.querySelector(".backdrop");
const context = canvas && canvas.getContext("2d");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

const LINES = 20;
const STEP = 7;            // pixels between sampled points
const FRAME_MS = 1000 / 24; // no need to be smooth, it barely moves

let width = 0;
let height = 0;
let time = 0;
let frame = 0;
let lastFrame = 0;
let lastDraw = 0;
let paused = reducedMotion.matches;

// three sine terms per curve, fixed once so the field stays the same field
let seed = 20261210;
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const terms = Array.from({ length: LINES }, () => [0, 1, 2].map(() => ({
  frequency: .6 + random() * 2.4,
  amplitude: .18 + random() * .85,
  phase: random() * Math.PI * 2,
  drift: .05 + random() * .16,
})));

function draw() {
  if (!width || !height) return;
  context.clearRect(0, 0, width, height);
  context.lineWidth = 1;

  const spacing = height / (LINES - 3);
  const swing = Math.min(spacing * 1.5, 46);

  for (let line = 0; line < LINES; line++) {
    const base = (line - 1) * spacing;
    const depth = line / (LINES - 1);
    context.beginPath();
    for (let x = -STEP; x <= width + STEP; x += STEP) {
      let offset = 0;
      for (const term of terms[line]) {
        offset += term.amplitude *
          Math.sin((x / width) * Math.PI * 2 * term.frequency + term.phase + time * term.drift);
      }
      const y = base + offset * swing;
      if (x < 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    // every fourth line is lilac, the rest olive: one part accent to three
    const accent = line % 4 === 0;
    const tint = accent
      ? `rgba(110, 72, 190, ${.1 + .03 * Math.sin(depth * 6)})`
      : `rgba(122, 134, 76, ${.062 + .022 * Math.sin(depth * 6)})`;
    context.strokeStyle = tint;
    context.stroke();
  }
}

function tick(now) {
  frame = 0;
  if (lastFrame) time += Math.min((now - lastFrame) / 1000, .1);
  lastFrame = now;
  if (now - lastDraw >= FRAME_MS) {
    lastDraw = now;
    draw();
  }
  schedule();
}

function schedule() {
  if (!frame && !paused && !document.hidden) frame = requestAnimationFrame(tick);
}

function sync() {
  if (paused || document.hidden) {
    cancelAnimationFrame(frame);
    frame = 0;
    lastFrame = 0;
  } else {
    schedule();
  }
}

function resize() {
  width = innerWidth;
  height = innerHeight;
  const density = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  context.setTransform(density, 0, 0, density, 0, 0);
  draw();
}

if (context) {
  reducedMotion.addEventListener("change", event => {
    paused = event.matches;
    sync();
  });
  document.addEventListener("visibilitychange", sync);
  addEventListener("resize", resize);
  resize();
  sync();
}

// Open the same paper from its clip or the visible abstract label.
for (const staple of document.querySelectorAll(".staple")) {
  const card = staple.closest(".card");
  const panel = document.getElementById(staple.getAttribute("aria-controls"));
  card.classList.add("has-disclosure");
  panel.setAttribute("aria-hidden", "true");
  staple.hidden = false;
  const toggle = () => {
    const open = card.classList.toggle("is-open");
    panel.setAttribute("aria-hidden", String(!open));
    staple.setAttribute("aria-expanded", String(open));
  };
  staple.addEventListener("click", toggle);

  // anywhere on the sheet works too, as long as it is not a link
  card.querySelector(".sheet-front").addEventListener("click", event => {
    if (event.target.closest("a, button")) return;
    if (getSelection().toString()) return;   // let people copy a title
    toggle();
  });
}
