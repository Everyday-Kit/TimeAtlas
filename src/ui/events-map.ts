import pathURL from "../worker/events-path.ts?worker&url";
import { moonFrame, rowLimits } from "../domain/events-lunar";
import type { EventRow } from "../domain/events";
import type { Site } from "../domain/types";
import { mapInput } from "./map-input";
import { mapSize } from "./map-size";
import { mapPaths } from "./map-paths";
import { t } from "./dom";
import { dropdown } from "./dropdown";
import { el } from "./elements";
import { showDialogStatus } from "./dialogs";
const colors = ["#172944", "#9971ac", "#f5ca76"];
export function eclipseMap(root: HTMLElement, e: EventRow, site?: Site) {
  const solar = e.type === "solar";
  const controller = new AbortController(),
    { signal } = controller;
  const map = el("div", "", "event-map");
  root.append(map);
  showDialogStatus(map);
  async function mount() {
    const response = await fetch(
      "./coast.bin?v=" + import.meta.env.VITE_VERSION,
      { signal },
    );
    if (!response.ok) throw Error();
    const coast = new Uint8Array(await response.arrayBuffer());
    if (signal.aborted) return;
    const { visible } = mapPaths(coast);
    const start = e.start!,
      end = e.end!,
      n = Math.ceil((end - start) / 120000);
    const frames = solar
      ? []
      : Array.from({ length: n + 1 }, (_, i) =>
          moonFrame(start + ((end - start) * i) / n),
        );
    const toolbar = el("div", "", "event-bar"),
      select = el("button"),
      tools = el("div", "", "map-tools");
    for (const label of ["+", "−", "↺"])
      tools.append(el("button", label, "atlas-btn"));
    select.setAttribute("aria-label", t("Map Interval", "地图时段"));
    if (!solar)
      dropdown(
        select,
        [
          { value: "all", label: t("Whole Eclipse", "全程") },
          { value: String(e.peak), label: t("Greatest Eclipse", "食甚") },
          ...e.contacts!.map((c) => ({ value: String(c.at), label: c.name })),
        ],
        "all",
        { width: "fit" },
      );
    if (!solar) toolbar.append(select);
    toolbar.append(tools);
    const world = el("div", "", "event-world"),
      canvas = el("canvas"),
      key = el("div", "", "event-key");
    canvas.setAttribute("role", "img");
    world.append(canvas);
    map.replaceChildren(toolbar, world, key);
    const ctx = canvas.getContext("2d")!;
    let frame = 0;
    function request() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    signal.addEventListener("abort", () => cancelAnimationFrame(frame), {
      once: true,
    });
    const { view } = mapInput(map, canvas, request, () => {}, signal);
    const measure = mapSize(canvas, view, request, signal, solar);
    let times = frames;
    let worker: Worker | undefined,
      busy = false,
      queued = false;
    const shades = solar
      ? ["#172944", "#7076ae", "#ff916c", "#f6d260", "#ffffff"]
      : colors;
    if (solar) {
      const loading = showDialogStatus(el("div"), "calculating");
      world.append(loading);
      const fail = () => {
        controller.abort();
        map.textContent = t(
          "Path calculation unavailable.",
          "路径计算暂不可用。",
        );
      };
      worker = new Worker(pathURL + "?v=" + import.meta.env.VITE_VERSION);
      signal.addEventListener("abort", () => worker?.terminate(), {
        once: true,
      });
      worker.onerror = fail;
      worker.onmessage = ({ data }) => {
        busy = false;
        if (!data.pixels) {
          fail();
          return;
        }
        if (data.revision === view.revision) {
          loading.remove();
          if (canvas.width !== view.pixelsX) canvas.width = view.pixelsX;
          if (canvas.height !== view.pixelsY) canvas.height = view.pixelsY;
          ctx.putImageData(
            new ImageData(
              new Uint8ClampedArray(data.pixels.buffer),
              canvas.width,
            ),
            0,
            0,
          );
          overlay(data.line);
        }
        if (queued) {
          queued = false;
          request();
        }
      };
      map.append(
        el(
          "p",
          "Eclipse Predictions by Fred Espenak, NASA's GSFC",
          "event-reference",
        ),
      );
    }
    select.onchange = () => {
      times = solar
        ? []
        : select.value === "all"
          ? frames
          : [moonFrame(+select.value)];
      const legend = solar
        ? [
            t("Outside", "食区外"),
            t("Partial", "偏食"),
            t("Total", "全食"),
            t("Annular", "环食"),
            t("Centerline", "中心线"),
          ]
        : [
            t("Below", "不可见"),
            t("Part of the Event", "部分时段"),
            times === frames
              ? t("Entire Event", "全程可见")
              : t("Above", "可见"),
          ];
      key.replaceChildren();
      legend.forEach((text, i) => {
        if (!solar && i === 1 && times !== frames) return;
        if (
          solar &&
          i > 1 &&
          (e.subtype === "partial" ||
            (i === 2 && e.subtype === "annular") ||
            (i === 3 && e.subtype === "total"))
        )
          return;
        const item = el("span", text),
          icon = el("i");
        icon.style.background = shades[i]!;
        item.prepend(icon);
        key.append(item);
      });
      canvas.setAttribute(
        "aria-label",
        solar
          ? t("Solar eclipse visibility and path", "日食可见范围与路径")
          : t("Moon above the horizon", "月心在地平线上方") +
              " · " +
              select.title,
      );
      request();
    };
    select.dispatchEvent(new Event("change"));
    function draw() {
      frame = 0;
      if (!measure()) return;
      const { pixelsX: w, pixelsY: h, zoom } = view;
      const palette = shades.map((hex) =>
        parseInt("ff" + hex.slice(5) + hex.slice(3, 5) + hex.slice(1, 3), 16),
      );
      if (worker) {
        if (busy) {
          queued = true;
          return;
        }
        busy = true;
        worker.postMessage({
          w,
          h,
          zoom,
          palette,
          revision: view.revision,
          ...view.bounds,
          key: new Date(e.peak).toISOString().slice(0, 10),
        });
        return;
      }
      const image = ctx.createImageData(w, h),
        pixels = new Uint32Array(image.data.buffer);
      const changes = new Int16Array(w + 1),
        left = view.bounds.left * 360 - 180;
      // Add the visible longitude interval of every sample to a difference
      // array. Working in unwrapped longitude avoids seams when panning.
      for (let y = 0; y < h; y++) {
        changes.fill(0);
        const half = rowLimits(view.at(0, (y + 0.5) / h).lat);
        for (const m of times) {
          const span = half(m);
          const a = (((m.lon - left) % 360) + 360) % 360;
          for (const center of [a - 360, a, a + 360]) {
            const i = Math.max(
                0,
                Math.ceil(((center - span) * w * zoom) / 360 - 0.5),
              ),
              j = Math.min(
                w,
                Math.ceil(((center + span) * w * zoom) / 360 - 0.5),
              );
            if (i < j) {
              changes[i]!++;
              changes[j]!--;
            }
          }
        }
        let count = 0;
        for (let x = 0; x < w; x++) {
          count += changes[x]!;
          pixels[y * w + x] =
            palette[count === 0 ? 0 : count === times.length ? 2 : 1]!;
        }
      }
      ctx.putImageData(image, 0, 0);
      overlay([]);
    }
    function overlay(line: [number, number, boolean][]) {
      const { pixelsX: w, pixelsY: h, zoom } = view;
      view.paint(ctx, (bounds) => {
        ctx.lineWidth = 1 / (w * zoom);
        ctx.strokeStyle = "#ffffffbc";
        ctx.fillStyle = "#1425382b";
        for (const { path } of visible(bounds)) {
          ctx.fill(path, "evenodd");
          ctx.stroke(path);
        }
      });
      if (line.length) {
        ctx.lineWidth = 1.2 * view.ratio;
        for (const shift of [0, -w * zoom]) {
          ctx.beginPath();
          let prev = Infinity;
          for (const [x, y] of line) {
            if (Math.abs(x - prev) > (w * zoom) / 2) ctx.moveTo(x + shift, y);
            else ctx.lineTo(x + shift, y);
            prev = x;
          }
          ctx.strokeStyle = "white";
          ctx.stroke();
        }
      }
      canvas.dataset.drawn = String(view.revision);
      if (site) {
        const { x, y } = view.locate(site);
        ctx.beginPath();
        ctx.arc(x * w, y * h, 5 * view.ratio, 0, Math.PI * 2);
        ctx.fillStyle = "#1749b2";
        ctx.fill();
        ctx.lineWidth = 2 * view.ratio;
        ctx.strokeStyle = "white";
        ctx.stroke();
      }
    }
  }
  mount().catch(() => {
    if (!signal.aborted)
      map.textContent = t("Map unavailable.", "地图暂不可用。");
  });
  return () => controller.abort();
}
