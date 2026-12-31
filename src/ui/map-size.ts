import type { Viewport } from "../domain/projection";

// DPR can change without a ResizeObserver notification (moving to another
// display). Re-arm the query for the new density after each transition.
export function mapSize(
  canvas: HTMLCanvasElement,
  view: Viewport,
  request: () => void,
  signal: AbortSignal,
) {
  let width = canvas.clientWidth,
    height = canvas.clientHeight;
  const observer = new ResizeObserver(([entry]) => {
    if (!entry || signal.aborted) return;
    ({ width, height } = entry.contentRect);
    request();
  });
  observer.observe(canvas);
  function watch() {
    matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener(
      "change",
      () => {
        watch();
        request();
      },
      { once: true, signal },
    );
  }
  watch();
  signal.addEventListener("abort", () => observer.disconnect(), { once: true });
  const memory = (navigator as Navigator & { deviceMemory?: number })
    .deviceMemory;
  const budget = memory && memory <= 2 ? 600000 : 1500000;
  return () => {
    if (!view.resize(width, height, devicePixelRatio, budget)) return false;
    if (canvas.width !== view.pixelsX) canvas.width = view.pixelsX;
    if (canvas.height !== view.pixelsY) canvas.height = view.pixelsY;
    return true;
  };
}
