const frame = document.querySelector(".landscape");
const image = frame.querySelector("img");
const clearSky = frame.querySelector(".clear-sky");
const hero = frame.querySelector("canvas.hero");
const runner = frame.querySelector(".hero-flight");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let clearEffect = 0;

function layerScene() {
  if (image.naturalWidth !== 1672 || image.naturalHeight !== 941 || frame.dataset.layered) return;
  const x = 1188;
  const y = 38;
  const { width, height } = hero;
  const bgX = 744;
  const context = clearSky.getContext("2d", { willReadFrequently: true });
  const sprite = hero.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const foreground = context.getImageData(x, y, width, height);
  const background = context.getImageData(bgX, y, width, height);
  const patch = new ImageData(new Uint8ClampedArray(foreground.data), width, height);
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      const i = (row * width + col) * 4;
      const f = foreground.data;
      const b = background.data;
      const border = Math.min(col, width - 1 - col, row, height - 1 - row);
      const margin = Math.min(1, border / 9);
      const bgLike = f[i] < 26 && f[i + 1] < 31 && f[i + 2] >= 37 && f[i + 2] > f[i] + 22;
      const difference = Math.max(Math.abs(f[i] - b[i]), Math.abs(f[i + 1] - b[i + 1]), Math.abs(f[i + 2] - b[i + 2]));
      const layer = bgLike ? 0 : Math.min(1, Math.max(0, (difference - 12) / 10)) * margin;
      f[i + 3] = Math.round(255 * layer);
      for (let c = 0; c < 3; c++) patch.data[i + c] = Math.round(b[i + c] * margin + patch.data[i + c] * (1 - margin));
    }
  }
  context.putImageData(patch, x, y);
  sprite.putImageData(foreground, 0, 0);
  frame.dataset.layered = "true";
}

if (image.complete) layerScene();
else image.addEventListener("load", layerScene, { once: true });

export function updateFlightScene(score, effect = "") {
  const ratio = Math.min(1, score / 600);
  runner.style.setProperty("--dx", reduced.matches ? "0px" : (-30 * ratio) + "px");
  runner.style.setProperty("--dy", reduced.matches ? "0px" : (-18 * ratio) + "px");
  runner.style.setProperty("--zoom", reduced.matches ? "1" : String(1 + 0.13 * ratio));
  if (!effect || reduced.matches) return;
  clearTimeout(clearEffect);
  frame.dataset.thrust = effect;
  clearEffect = setTimeout(() => { delete frame.dataset.thrust; }, 850);
}
