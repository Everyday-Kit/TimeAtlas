import { conditionLayer } from "./condition-layer";
import type { EventRow } from "../domain/events-model";
import type { Series } from "../domain/event-series";
import { subsolar } from "../domain/astronomy";
import { sunlight } from "../domain/solar-light";
import { mapInput, mapToolsMarkup } from "./map-input";
import { mapSize } from "./map-size";
import { coastlines, paintCoast, marker } from "./map-paths";
import { el } from "./elements";
import { t } from "./dom";
import type { Site } from "../domain/types";
import { showDialogStatus } from "./dialogs";

export function earth(
  box: HTMLElement,
  caption: HTMLElement,
  site: Site | undefined,
  signal: AbortSignal,
  e: EventRow,
  data: Series,
) {
  const season = e.type === "season";
  const toolbar = el("div", "", "event-bar"),
    world = el("div", "", "event-world"),
    canvas = el("canvas"),
    output = el("div");
  toolbar.innerHTML = mapToolsMarkup;
  canvas.setAttribute("role", "img");
  canvas.setAttribute(
    "aria-label",
    season
      ? t("Geometric Daylight", "几何昼夜")
      : t("Instant Conditions", "当前时刻观测条件"),
  );
  world.append(canvas);
  box.append(toolbar, world);
  const loading = showDialogStatus(el("div"), "calculating");
  world.append(loading);
  if (season)
    caption.append(
      output,
      el(
        "p",
        t(
          "Gold · Sun above 0°. Lines · Equator and approximate tropics (±23.44°). Polar day or night where a parallel stays entirely lit or dark over one rotation at fixed declination. Refraction and the solar disk can make observed equinox daylight longer than 12 hours.",
          "金色为太阳中心高于 0°。横线为赤道和近似回归线（±23.44°）。固定赤纬下，整条纬线全亮或全暗对应极昼或极夜。折射与太阳视圆面会使二分日实测白昼超过 12 小时。",
        ),
        "event-reference",
      ),
    );
  let at = 0,
    frame = 0,
    visible: Awaited<ReturnType<typeof coastlines>> | undefined;
  const request = () => {
    if (!frame && !signal.aborted) frame = requestAnimationFrame(draw);
  };
  const { view } = mapInput(box, canvas, request, () => {}, signal);
  const measure = mapSize(canvas, view, request, signal);
  signal.addEventListener("abort", () => cancelAnimationFrame(frame), {
    once: true,
  });
  coastlines(signal)
    .then((paths) => {
      visible = paths;
      request();
    })
    .catch(() => {
      if (!signal.aborted)
        world.textContent = t("Map unavailable.", "地图不可用。");
    });
  const ctx = canvas.getContext("2d")!;
  const layer = season
    ? undefined
    : conditionLayer(e, data, view, ctx, caption, request, signal);
  function draw() {
    frame = 0;
    if (!visible || !measure()) return;
    loading.remove();
    if (layer) {
      const ready = layer(at);
      paintCoast(ctx, view, visible);
      if (site) marker(ctx, view, site);
      if (ready) canvas.dataset.drawn = String(at);
      else delete canvas.dataset.drawn;
      return;
    }
    const sun = subsolar(at),
      light = sunlight(sun);
    output.textContent =
      t("Subsolar Point", "太阳直射点") +
      " · " +
      sun.lat.toFixed(2) +
      "° " +
      t("Lat", "纬度") +
      " · " +
      sun.lon.toFixed(2) +
      "° " +
      t("Lon", "经度");
    const { pixelsX: w, pixelsY: h } = view;
    const image = ctx.createImageData(w, h),
      pixels = new Uint32Array(image.data.buffer);
    const cols = Float64Array.from({ length: w }, (_, x) =>
      light.column(view.at((x + 0.5) / w, 0).lon),
    );
    for (let y = 0; y < h; y++) {
      const { base, scale } = light.row(view.at(0, (y + 0.5) / h).lat);
      for (let x = 0; x < w; x++)
        pixels[y * w + x] =
          base + cols[x]! * scale > 0 ? 0xff76caf5 : 0xff442917;
    }
    ctx.putImageData(image, 0, 0);
    paintCoast(ctx, view, visible);
    for (const lat of [-23.44, 0, 23.44]) {
      const y = view.locate({ lat, lon: 0 }).y * h;
      ctx.fillStyle = "#ffffffbc";
      ctx.fillRect(0, y, w, view.ratio);
    }
    marker(ctx, view, sun, "#d16a00");
    if (site) marker(ctx, view, site);
    canvas.dataset.drawn = String(at);
  }
  return (time: number) => {
    at = time;
    request();
  };
}
