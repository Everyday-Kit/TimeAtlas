import url from "../worker/conditions.ts?worker&url";
import { conditions } from "../domain/conditions";
import { Tiles, grid } from "../domain/eclipse-grid";
import type { Viewport } from "../domain/projection";
import type { EventRow } from "../domain/events-model";
import { assess } from "../domain/observation-rating";
import type { Series } from "../domain/event-series";
import { blit } from "./map-paths";
import { el } from "./elements";
import { t } from "./dom";

export function conditionLayer(
  e: EventRow,
  data: Series,
  view: Viewport,
  ctx: CanvasRenderingContext2D,
  caption: HTMLElement,
  request: () => void,
  signal: AbortSignal,
) {
  const labels = [
    t("Pending / Unknown", "待计算或未知"),
    "0–1 ★",
    "2–3 ★",
    "4–5 ★",
  ];
  const colors = ["#6a7078", "#172944", "#7076ae", "#f5ca76"];
  const palette = colors.map((hex) =>
    parseInt("ff" + hex.slice(5) + hex.slice(3, 5) + hex.slice(1, 3), 16),
  );
  const legend = el("div", "", "view-legend"),
    score = el("div");
  colors.forEach((color, i) => {
    const item = el("span", labels[i]),
      dot = el("i");
    dot.style.background = color;
    item.prepend(dot);
    legend.append(item);
  });
  caption.append(
    score,
    legend,
    el(
      "p",
      t(
        "At this instant only. Grid centers use the same geometric rating. Boundaries are approximate. No weather, skyglow or probability forecast.",
        "仅表示所选时刻，网格中心沿用几何评分，边界近似。不预测天气、光污染或概率。",
      ) +
        (e.type === "meteor"
          ? t(
              " Typical dates and fixed radiant only. No peak or count prediction.",
              " 仅采用典型日期与固定辐射点，不预测极大时刻或数量。",
            )
          : ""),
      "event-reference",
    ),
  );
  const worker = new Worker(url + "?v=" + import.meta.env.VITE_VERSION);
  const tiles = new Tiles<HTMLCanvasElement>(4 * 1024 * 1024);
  let frame: ReturnType<typeof conditions> | undefined,
    id = "",
    busy = false,
    inflight = "",
    failed = false;
  let missing: ReturnType<typeof grid> = [];
  function next() {
    const cell = missing.shift();
    if (!cell || busy || failed || signal.aborted) return;
    busy = true;
    inflight = cell.id;
    worker.postMessage({ cell, frame, event: e, palette });
  }
  worker.onmessage = ({ data: { cell, pixels } }) => {
    if (signal.aborted) return;
    busy = false;
    inflight = "";
    if (cell.id.startsWith(id + "/")) {
      const tile = el("canvas");
      tile.width = 128;
      tile.height = 64;
      tile
        .getContext("2d")!
        .putImageData(
          new ImageData(new Uint8ClampedArray(pixels.buffer), 128),
          0,
          0,
        );
      tiles.add(cell.id, tile);
      request();
    }
    next();
  };
  worker.onerror = () => {
    failed = true;
    score.textContent = t("Map unavailable.", "地图不可用。");
    worker.terminate();
  };
  signal.addEventListener(
    "abort",
    () => {
      worker.terminate();
      tiles.clear();
    },
    { once: true },
  );
  return (at: number) => {
    if (frame?.at !== at) {
      id = [e.id, e.source, "instant1", at].join("/");
      frame = conditions(e, at);
      tiles.clear();
      const s = data.at(at);
      if (!failed)
        score.textContent =
          t("Observer", "观测点") +
          " · " +
          (s ? (assess(e, s).stars ?? "—") : "—") +
          " ★";
    }
    ctx.fillStyle = colors[0]!;
    ctx.fillRect(0, 0, view.pixelsX, view.pixelsY);
    ctx.imageSmoothingEnabled = false;
    missing = [];
    // At most 9×9 visible cells even just above a zoom boundary.
    const level = 4 * 2 ** Math.ceil(Math.log2(view.zoom));
    for (const cell of grid(id, view, level)) {
      const image = tiles.get(cell.id);
      if (image) blit(view, ctx, { image, ...cell });
      else if (inflight !== cell.id) missing.push(cell);
    }
    if (!busy) next();
    return missing.length === 0 && !busy;
  };
}
