import { Viewport, maxZoom } from "../domain/projection";
import type { Site } from "../domain/types";
import { t } from "./dom";

// One toolbar contract for world and eclipse maps; mapInput binds the buttons in this order.
export const mapToolsMarkup = `<div class="map-tools"><button type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.75"/><path d="M15.5 15.5 21 21 M7.5 10.5h6 M10.5 7.5v6"/></svg></button><button type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.75"/><path d="M15.5 15.5 21 21 M7.5 10.5h6"/></svg></button><button type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4.5 9A8.25 8.25 0 1 1 5.7 17.7M4.5 3.5V9H10"/></svg></button></div>`;
export function mapInput(
  panel: HTMLElement,
  canvas: HTMLCanvasElement,
  request: () => void,
  choose: (p: Site) => void,
  signal: AbortSignal,
) {
  const view = new Viewport();
  const controls = panel.querySelector<HTMLElement>(".map-tools")!;
  const buttons = Array.from(controls.querySelectorAll("button"));
  const world = canvas.parentElement!;
  const zoomLabel = () => Number(view.zoom.toFixed(2)) + "×";
  function sync() {
    world.style.touchAction = view.zoom === 1 ? "pan-y" : "none";
    buttons[0]!.disabled = view.zoom >= maxZoom;
    buttons[1]!.disabled = view.zoom === 1;
    buttons[2]!.title = t("Reset View", "重置视图") + " · " + zoomLabel();
    buttons[2]!.setAttribute(
      "aria-description",
      t("Current Zoom: ", "当前缩放：") + zoomLabel(),
    );
    request();
  }
  function labels() {
    [
      t("Zoom In", "放大"),
      t("Zoom Out", "缩小"),
      t("Reset View", "重置视图"),
    ].forEach((label, i) => {
      buttons[i]!.setAttribute("aria-label", label);
      buttons[i]!.title = i === 2 ? label + " · " + zoomLabel() : label;
    });
    buttons[2]!.setAttribute(
      "aria-description",
      t("Current Zoom: ", "当前缩放：") + zoomLabel(),
    );
  }
  function zoom(f: number) {
    view.move(0, 0, view.zoom * f);
    sync();
  }
  buttons[0]!.onclick = () => zoom(2);
  buttons[1]!.onclick = () => zoom(0.5);
  buttons[2]!.onclick = () => {
    view.reset();
    sync();
  };
  canvas.tabIndex = 0;
  canvas.onkeydown = (e) => {
    const step = 0.08 / view.zoom;
    switch (e.key) {
      case "+":
      case "=":
        zoom(2);
        break;
      case "-":
        zoom(0.5);
        break;
      case "Home":
        view.reset();
        break;
      case "ArrowLeft":
        view.move(-step, 0);
        break;
      case "ArrowRight":
        view.move(step, 0);
        break;
      case "ArrowUp":
        view.move(0, -step);
        break;
      case "ArrowDown":
        view.move(0, step);
        break;
      case "Enter":
      case " ":
        choose(view.at(0.5, 0.5));
        break;
      default:
        return;
    }
    e.preventDefault();
    sync();
  };
  const pointers = new Map<number, PointerEvent>();
  let moving = false;
  const relative = (x: number, y: number, r: DOMRect) => ({
    x: (x - r.left) / r.width,
    y: (y - r.top) / r.height,
  });
  world.addEventListener(
    "wheel",
    (e) => {
      if (!e.deltaY) return;
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const point = relative(e.clientX, e.clientY, r);
      const delta =
        e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? r.height : 1);
      const old = view.zoom;
      view.gesture(
        point,
        point,
        old * 2 ** Math.max(-1, Math.min(1, -delta / 240)),
      );
      if (old !== view.zoom || e.ctrlKey) e.preventDefault();
      if (old !== view.zoom) sync();
    },
    { passive: false, signal },
  );

  const capture = { capture: true, signal };
  world.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || pointers.size >= 2) return;
      if (!pointers.size) moving = false;
      else moving = true;
      pointers.set(e.pointerId, e);
      // Keep native button taps, including keyboard activation. Capture a
      // moving gesture on the surface so it can continue beyond its edges.
      if (e.isTrusted) (e.target as Element).setPointerCapture(e.pointerId);
    },
    capture,
  );
  world.addEventListener(
    "pointermove",
    (e) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.clientX,
        dy = e.clientY - prev.clientY;
      if (!moving && Math.hypot(dx, dy) < 5) return;
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      moving = true;
      pointers.set(e.pointerId, e);
      const other =
        pointers.size === 2
          ? [...pointers.values()].find((p) => p.pointerId !== e.pointerId)
          : undefined;
      if (other) {
        const center = (p: PointerEvent) =>
          relative(
            (p.clientX + other.clientX) / 2,
            (p.clientY + other.clientY) / 2,
            r,
          );
        const distance = (p: PointerEvent) =>
          Math.max(
            1,
            Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY),
          );
        view.gesture(
          center(prev),
          center(e),
          (view.zoom * distance(e)) / distance(prev),
        );
        sync();
      } else {
        view.move(-dx / r.width / view.zoom, -dy / r.height / view.zoom);
        request();
      }
    },
    capture,
  );
  function finish(e: PointerEvent) {
    if (!pointers.delete(e.pointerId)) return;
    if (!moving && e.type === "pointerup" && e.target === canvas) {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const p = relative(e.clientX, e.clientY, r);
      choose(view.at(p.x, p.y));
    }
  }
  world.addEventListener("pointerup", finish, capture);
  world.addEventListener("pointercancel", finish, capture);
  world.addEventListener("lostpointercapture", finish, capture);
  world.addEventListener(
    "click",
    (e) => {
      if (moving && e.detail) e.stopPropagation();
    },
    capture,
  );
  sync();
  labels();
  return { view, labels };
}
