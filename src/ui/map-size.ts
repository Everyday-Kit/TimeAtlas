import type { Viewport } from "../domain/projection";

// DPR can change without a ResizeObserver notification (moving to another
// display). Re-arm the query for the new density after each transition.
export function mapSize(
  canvas: HTMLCanvasElement,
  view: Viewport,
  request: () => void,
  signal: AbortSignal,
  deferResize = false,
) {
  let width = canvas.clientWidth,
    height = canvas.clientHeight;
  const observer = new ResizeObserver(([entry]) => {
    if (!entry || signal.aborted) return;
    ({ width, height } = entry.contentRect);
    request();
  });
  observer.observe(canvas);
  // Window size can change on display transfer while the map has a fixed
  // CSS width. Some engines delay media-query notifications in that case.
  window.addEventListener("resize", request, { signal });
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
  // Full density for discrete input. Bound readback and lighting work only
  // when view changes arrive in succession. A final request is independent
  // of pointerup so wheel, keyboard and cancelled gestures settle too.
  let revision = -1,
    lastMotion = -Infinity,
    settle = 0;
  signal.addEventListener("abort", () => clearTimeout(settle), { once: true });
  return () => {
    // The solar worker already waits for quiet input. Changing its backing
    // density here would schedule a second identical refinement.
    if (!deferResize && revision >= 0 && revision !== view.revision) {
      const now = performance.now();
      if (now - lastMotion < 140 || settle) {
        clearTimeout(settle);
        settle = window.setTimeout(() => {
          settle = 0;
          request();
        }, 140);
      }
      lastMotion = now;
    }
    if (
      !view.resize(
        width,
        height,
        devicePixelRatio,
        settle ? Math.min(480000, budget) : budget,
      )
    )
      return false;
    revision = view.revision;
    if (deferResize) return true;
    if (canvas.width !== view.pixelsX) canvas.width = view.pixelsX;
    if (canvas.height !== view.pixelsY) canvas.height = view.pixelsY;
    return true;
  };
}
