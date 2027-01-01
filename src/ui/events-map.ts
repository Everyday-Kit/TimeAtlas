import { grid, Tiles, tileBytes } from "../domain/eclipse-grid";
import pathURL from "../worker/events-path.ts?worker&url";
import { moonFrame, rowLimits } from "../domain/events-lunar";
import type { EventRow } from "../domain/events";
import type { Site } from "../domain/types";
import { mapInput, mapToolsMarkup } from "./map-input";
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
      select = el("button");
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
    toolbar.insertAdjacentHTML("beforeend", mapToolsMarkup);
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
      pending = -1,
      timer = 0,
      painted = -1;
    let line: [number, number, boolean][] = [];
    type Frame = {
      image: HTMLCanvasElement;
      left: number;
      top: number;
      zoom: number;
    };
    let latest: Frame | undefined, worldImage: Frame | undefined;
    const date = new Date(e.peak).toISOString().slice(0, 10);
    const tiles = new Tiles<Frame>(
      (view.width || canvas.clientWidth) < 600 ? 1048576 : 2097152,
    );
    let tilePending = false;
    const preview = el(
      "span",
      t("Preview · Refining…", "预览 · 正在细化…"),
      "event-preview",
    );
    preview.hidden = true;
    function blit({ image, left, top, zoom }: Frame) {
      const { pixelsX: w, pixelsY: h, bounds } = view;
      const x = left - bounds.left,
        y = (top - bounds.top) * h * view.zoom;
      for (const i of [-1, 0, 1]) {
        const l = Math.round((x + i) * w * view.zoom),
          r = Math.round((x + i + 1 / zoom) * w * view.zoom);
        if (l < w && r > 0)
          ctx.drawImage(image, l, y, r - l, (h * view.zoom) / zoom);
      }
    }
    const shades = solar
      ? ["#172944", "#7076ae", "#ff916c", "#f6d260", "#ffffff"]
      : colors;
    if (solar) {
      const loading = showDialogStatus(el("div"), "calculating");
      world.append(loading, preview);
      const fail = () => {
        controller.abort();
        map.textContent = t(
          "Path calculation unavailable.",
          "路径计算暂不可用。",
        );
      };
      worker = new Worker(pathURL + "?v=" + import.meta.env.VITE_VERSION);
      signal.addEventListener(
        "abort",
        () => {
          clearTimeout(timer);
          worker?.terminate();
          tiles.clear();
          latest = worldImage = undefined;
        },
        {
          once: true,
        },
      );
      worker.onerror = fail;
      worker.onmessage = ({ data }) => {
        pending = -1;
        if (signal.aborted) return;
        if (!data.pixels) return fail();
        if (data.line) line = data.line;
        if (data.tile) {
          tilePending = false;
          const image = el("canvas");
          image.width = 128;
          image.height = 64;
          image
            .getContext("2d")!
            .putImageData(
              new ImageData(new Uint8ClampedArray(data.pixels.buffer), 128),
              0,
              0,
            );
          tiles.add(data.tile.id, { image, ...data.tile });
          return;
        }
        if (data.revision !== view.revision) return;
        loading.remove();
        const image =
          latest && latest !== worldImage ? latest.image : el("canvas");
        image.width = view.pixelsX;
        image.height = view.pixelsY;
        image
          .getContext("2d")!
          .putImageData(
            new ImageData(
              new Uint8ClampedArray(data.pixels.buffer),
              image.width,
            ),
            0,
            0,
          );
        latest = { image, ...view.bounds, zoom: view.zoom };
        if (view.zoom === 1) worldImage = latest;
        ctx.drawImage(image, 0, 0);
        delete canvas.dataset.preview;
        preview.hidden = true;
        overlay(line);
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
        if (painted === view.revision) return;
        painted = view.revision;
        if (canvas.width !== w) canvas.width = w;
        if (canvas.height !== h) canvas.height = h;
        clearTimeout(timer);
        if (pending >= 0 && !tilePending) {
          worker.postMessage({ cancel: true });
          pending = -1;
        }
        // Reserve destination, world, last exact, transferred buffer and tile staging.
        canvas.dataset.bytes = String(
          4 *
            (2 * w * h +
              (worldImage
                ? worldImage.image.width * worldImage.image.height
                : w * h) +
              (latest ? latest.image.width * latest.image.height : w * h)) +
            tiles.bytes +
            2 * tileBytes,
        );
        const exact = [latest, worldImage].find(
          (f) =>
            f &&
            f.zoom === zoom &&
            f.left === view.bounds.left &&
            f.top === view.bounds.top &&
            f.image.width === w &&
            f.image.height === h,
        );
        if (exact) {
          ctx.drawImage(exact.image, 0, 0);
          delete canvas.dataset.preview;
          preview.hidden = true;
          overlay(line);
          return;
        }
        // Reproject immutable coverage only. Coast, axis and observer stay sharp.
        if (latest) {
          ctx.fillStyle = "#59636c";
          ctx.fillRect(0, 0, w, h);
          ctx.imageSmoothingEnabled = false;
          if (worldImage) blit(worldImage);
          if (zoom > 1) {
            // At most one small tile in flight. Retain it across reversals.
            for (const cell of grid(date, view)) {
              const hit = tiles.get(cell.id);
              if (hit) blit(hit);
              else if (!tilePending) {
                tilePending = true;
                pending = view.revision;
                worker.postMessage({
                  ...cell,
                  w: 128,
                  h: 64,
                  palette,
                  key: date,
                  tile: cell,
                  revision: pending,
                });
              }
            }
          }
          if (latest !== worldImage || zoom === 1) blit(latest);
          canvas.dataset.preview = String(view.revision);
          preview.hidden = false;
          overlay(line);
        }
        const revision = view.revision;
        const send = () => {
          if (
            signal.aborted ||
            revision !== view.revision ||
            (pending === revision && !tilePending)
          )
            return;
          tilePending = false;
          pending = revision;
          worker!.postMessage({
            w,
            h,
            zoom,
            palette,
            revision,
            ...view.bounds,
            key: date,
          });
        };
        if (latest || pending >= 0) timer = window.setTimeout(send, 140);
        else send();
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
        for (const shift of [-w * zoom, 0, w * zoom]) {
          ctx.beginPath();
          let prev = Infinity;
          const { left, top } = view.bounds;
          for (const [u, v] of line) {
            const x = (u - left) * w * zoom,
              y = (v - top) * h * zoom;
            if (Math.abs(x - prev) > (w * zoom) / 2) ctx.moveTo(x + shift, y);
            else ctx.lineTo(x + shift, y);
            prev = x;
          }
          ctx.strokeStyle = "white";
          ctx.stroke();
        }
      }
      if (!canvas.dataset.preview) canvas.dataset.drawn = String(view.revision);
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
