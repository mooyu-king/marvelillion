const landscape = document.querySelector(".landscape");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
let timer;

export function updateFlightScene(_score, effect) {
  if (!effect || reduce.matches) return;
  clearTimeout(timer);
  landscape.dataset.thrust = effect;
  timer = setTimeout(() => delete landscape.dataset.thrust, 850);
}
