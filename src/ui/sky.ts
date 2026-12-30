import * as E from "../domain/engine";
import * as G from "../domain/planner";
import { type Clock } from "../domain/types";
import { $, t, zh, setText, svg } from "./dom";
import * as AtlasAstro from "../domain/astronomy";
import * as AtlasSky from "../domain/sky";
import type { Ports } from "./ports";
type DevicePoint = AtlasAstro.Location & { id: string };
interface View {
  at: number;
  key: string;
  styleKey: string;
  series: AtlasAstro.Series;
  c: Clock;
  site: AtlasAstro.Location;
  selected: number | null;
  cursor: SVGLineElement;
  sun: SVGCircleElement;
  moon: SVGCircleElement;
}
export interface CardRef {
  pendingTime?: boolean;
  c: Clock;
  a: HTMLElement;
  phase: HTMLButtonElement | null;
  solar: HTMLElement;
  time: HTMLElement;
  ampm: HTMLElement;
  date: HTMLElement;
  relation: HTMLElement;
  offset: HTMLElement;
  work: HTMLElement;
  changeLabel: HTMLElement;
  meetingEnd: HTMLElement;
  homeOffset: HTMLElement | null;
  visible?: boolean;
  layer?: Element;
  objects?: {
    sun: SVGGElement;
    moon: SVGGElement;
    disk: SVGGElement;
    stars: SVGGElement;
  };
  events?: AtlasAstro.Solar | null;
  eventFormat?: number;
  eventLang?: boolean;
  eventDst?: boolean;
  skyKey?: string | null;
  skyLang?: boolean;
  site?: AtlasAstro.ObserverInput;
}
type SkyPorts = Pick<
  Ports,
  | "state"
  | "instant"
  | "lockedShare"
  | "sharedView"
  | "canon"
  | "clockLabel"
  | "dateText"
  | "finishMotion"
  | "openDialog"
  | "selectTime"
  | "update"
  | "name"
> & {
  renderCards: () => void;
  getCards: () => CardRef[];
  getPoint: () => DevicePoint | null;
  setPoint: (p: DevicePoint | null) => void;
};
export function mountSky(
  signal: AbortSignal,
  {
    state,
    instant,
    lockedShare,
    sharedView,
    canon,
    clockLabel,
    dateText,
    finishMotion,
    openDialog,
    selectTime,
    update,
    name,
    renderCards,
    getCards,
    getPoint,
    setPoint,
  }: SkyPorts,
) {
  let skyFrame = 0;
  const cardGrid = $("cards");
  const M = E.MIN;
  const darkSky = matchMedia("(prefers-color-scheme: dark)");
  function point(c: Clock) {
    return getPoint()?.id === c.id && state.home === c.id ? getPoint()! : c;
  }
  function queueSky() {
    if (!window.Astronomy || skyFrame || document.hidden) return;
    skyFrame = requestAnimationFrame(() => {
      skyFrame = 0;
      const ms = instant(),
        theme = document.documentElement.dataset.theme;
      const dark = theme ? theme === "dark" : darkSky.matches;
      for (const ref of getCards())
        if (ref.visible !== false) paintSky(ref, ms, dark);
    });
  }
  const observed = new Map<Element, CardRef>();
  const visibleSky =
    window.IntersectionObserver &&
    new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const ref = observed.get(entry.target);
          if (ref) ref.visible = entry.isIntersecting;
        }
        if (getCards().some((r) => r.pendingTime && r.visible)) update();
        else queueSky();
      },
      { rootMargin: "100px" },
    );
  function observeCards() {
    const active = new Set(getCards());
    for (const [node, ref] of observed) {
      if (!active.has(ref)) {
        visibleSky?.unobserve(node);
        observed.delete(node);
      }
    }
    for (const ref of active) {
      if (observed.has(ref.a)) continue;
      observed.set(ref.a, ref);
      ref.visible = !visibleSky;
      visibleSky?.observe(ref.a);
    }
    queueSky();
  }
  function diskIcon() {
    const icon = svg("svg", {
      class: "atlas-phase",
      viewBox: "-12 -12 24 24",
      "aria-hidden": "true",
    });
    icon.append(
      svg("circle", {
        r: 10,
        fill: "currentColor",
        "fill-opacity": 0.12,
        stroke: "currentColor",
        "stroke-width": 1.3,
      }),
      svg("path", { fill: "currentColor" }),
    );
    return icon;
  }
  function drawDisk(icon: SVGElement, phase: AtlasAstro.Phase, angle: number) {
    const path = icon.lastElementChild!;
    const d = AtlasSky.disk(phase.light);
    if (d) path.setAttribute("d", d);
    else path.removeAttribute("d");
    path.setAttribute("transform", "rotate(" + angle + ")");
  }
  function phaseText(phase: AtlasAstro.Phase) {
    return (
      AtlasSky.phaseLabel(phase.angle, zh()) +
      " · " +
      (phase.light * 100).toFixed(1) +
      "%"
    );
  }
  function drawPhase(ref: CardRef, ms: number, site: AtlasAstro.ObserverInput) {
    const phase = AtlasAstro.phase(ms),
      pos = AtlasAstro.hasPoint(site) ? AtlasAstro.position(ms, site) : null;
    const angle = pos ? pos.limb : phase.angle > 180 ? 180 : 0;
    if (ref.phase) {
      drawDisk(ref.phase.querySelector("svg")!, phase, angle);
      const phaseName = AtlasSky.phaseLabel(phase.angle, zh());
      if (ref.phase.lastChild!.textContent !== phaseName)
        ref.phase.lastChild!.textContent = phaseName;
      ref.phase.title = phaseText(phase);
      ref.phase.setAttribute(
        "aria-label",
        name(ref.c) + t(" · Sun & Moon · ", " · 日月详情 · ") + ref.phase.title,
      );
      ref.solar.dataset.phaseReady = "true";
    }
    return { phase, pos };
  }
  function drawObjects(
    ref: CardRef,
    pos: AtlasAstro.Position,
    phase: AtlasAstro.Phase,
  ) {
    const { a } = ref;
    const layer = a.querySelector(".atlas-outline > g[mask]");
    if (!layer) return;
    if (layer !== ref.layer) {
      ref.layer = layer;
      const sun = svg("g", {
        class: "atlas-day-art",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": 1.4,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      });
      sun.style.opacity = "0";
      sun.append(svg("circle", { r: 7 }));
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        sun.append(
          svg("line", {
            x1: Math.cos(a) * 10,
            y1: Math.sin(a) * 10,
            x2: Math.cos(a) * 12,
            y2: Math.sin(a) * 12,
          }),
        );
      }
      const stars = layer.querySelector<SVGGElement>(".atlas-night-art")!;
      // Separate the animated mode offset from the astronomical position.
      // Use ordinary groups instead of transforming a nested SVG viewport
      // (which can be positioned inconsistently in WebKit).
      const solarOffset = svg("g", { class: "atlas-celestial-offset" });
      layer.append(solarOffset);
      solarOffset.append(sun);
      const moon = svg("g", { class: "atlas-sky-moon" });
      const disk = svg("g", { transform: "scale(.75)" });
      const icon = diskIcon();
      disk.append(...icon.childNodes);
      disk.firstElementChild!.setAttribute("stroke", "none");
      moon.append(disk);
      const lunarLayer = svg("g", {
        class: "atlas-lunar-layer atlas-celestial-offset",
      });
      lunarLayer.append(moon);
      layer.append(lunarLayer);
      ref.objects = { sun, moon, disk, stars };
    }
    const { sun, moon, disk, stars } = ref.objects!;
    function place(
      node: SVGElement,
      body: AtlasAstro.Horizontal,
      weight: number,
      kind = "sun",
    ) {
      const v = AtlasSky.project(body, kind);
      node.setAttribute("transform", "translate(" + v.x + " " + v.y + ")");
      node.style.opacity = String(weight * v.opacity);
    }
    place(sun, pos.sun, 0.96);
    place(
      moon,
      pos.moon,
      (0.55 + 0.45 * AtlasSky.smooth(-pos.sun.alt / 8)) *
        AtlasSky.smooth(phase.light / 0.035),
      "moon",
    );
    drawDisk(disk, phase, pos.limb);
    stars.style.opacity = String(
      0.92 * AtlasSky.smooth((-pos.sun.alt - 3) / 9),
    );
  }
  function solarTime(at: number, c: Clock) {
    return clockLabel(E.local(Math.round(at / M) * M, c, true));
  }
  function civilTimeNote() {
    return t(
      "These times use local civil time. With DST off, your card may differ.",
      "这里显示当地实际民用时间，关闭夏令时后可能与卡片时间不同。",
    );
  }
  function addSolarRows(slot: HTMLElement, c: Clock) {
    for (const arrow of ["M12 9V2m-3 3 3-3 3 3", "M12 2v7m-3-3 3 3 3-3"]) {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "atlas-sky-details";
      row.onclick = () => openSky(c);
      const icon = svg("svg", {
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": 1.8,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "aria-hidden": "true",
      });
      icon.append(
        svg("path", {
          d:
            arrow +
            " M2 18h20M6 18a6 6 0 0 1 12 0M5 21h14M2 14l1.5.5M22 14l-1.5.5M5 9l1.5 1.5M19 9l-1.5 1.5",
        }),
      );
      row.append(icon, document.createTextNode(""));
      slot.append(row);
    }
  }
  function paintSolar(
    ref: CardRef,
    ms: number,
    site: AtlasAstro.ObserverInput,
    force = false,
  ) {
    if (!force && !state.showSolar) return;
    const { c, solar } = ref;
    if (!AtlasAstro.hasPoint(site) || !AtlasAstro.valid(ms)) {
      if (ref.events) {
        solar.removeAttribute("data-ready");
        ref.events = null;
      }
      return;
    }
    // The returned civil-day interval includes short and long DST days.
    // Keep one result per card; AtlasAstro owns the bounded multi-day cache.
    let e = ref.events;
    if (!e || site !== ref.site || ms < e.start || ms >= e.end) {
      const day = G.dateKey(E.local(ms, c, true));
      if (day < "1900-01-01" || day > "2100-12-31") {
        solar.removeAttribute("data-ready");
        ref.events = null;
        return;
      }
      e = ref.events = AtlasAstro.solar(day, site);
      ref.site = site;
    } else if (
      ref.eventFormat === state.format &&
      ref.eventDst === state.dst &&
      ref.eventLang === zh()
    )
      return;
    ref.eventFormat = state.format;
    ref.eventDst = state.dst;
    ref.eventLang = zh();
    const missing =
      e.state === "always-above"
        ? t("Polar day", "极昼")
        : e.state === "always-below"
          ? t("Polar night", "极夜")
          : t("No crossing today", "当日无此事件");
    const note = state.dst ? "" : " · " + civilTimeNote();
    function fill(row: HTMLElement, label: string, at: number | null) {
      const time = at === null ? "—" : solarTime(at, c);
      row.lastChild!.textContent = time;
      row.title = label + " · " + (at === null ? missing : time) + note;
      row.setAttribute(
        "aria-label",
        row.title + t(" · Sun & Moon details", " · 日月详情"),
      );
    }
    fill(solar.querySelectorAll("button")[0]!, t("Sunrise", "日出"), e.rise);
    fill(solar.querySelectorAll("button")[1]!, t("Sunset", "日落"), e.set);
    solar.dataset.ready = "true";
  }
  function paintSky(ref: CardRef, ms: number, dark: boolean, exporting = false) {
    const { c, a } = ref,
      site = exporting ? c : point(c);
    paintSolar(ref, ms, site, exporting);
    const key = [ms, site.lat, site.lon, dark, state.dst].join("/");
    if (
      key === ref.skyKey &&
      ref.skyLang !== zh() &&
      ref.phase &&
      AtlasAstro.valid(ms)
    )
      drawPhase(ref, ms, site);
    ref.skyLang = zh();
    if (key === ref.skyKey) return;
    ref.skyKey = key;
    if (!AtlasAstro.valid(ms)) {
      delete ref.solar.dataset.phaseReady;
      return;
    }
    const { phase, pos } = drawPhase(ref, ms, site);
    if (!pos) return;
    drawObjects(ref, pos, phase);
    const tone = AtlasSky.palette(pos.sun.alt, pos.motion, dark);
    const color = (rgb: number[]) => "rgb(" + rgb.join(",") + ")";
    a.dataset.solar = "true";
    a.style.setProperty("--atlas-card-rgb", tone.bg.join(","));
    a.style.color = color(tone.ink);
    a.style.borderColor = color(tone.line);
    a.style.setProperty("--sky-cloud", String(0.18 + 0.45 * tone.twilight));
  }
  window.addEventListener("atlas-astronomy", queueSky, { signal });
  cardGrid.addEventListener(
    "atlas-art",
    (event) => {
      const ref = event.target instanceof Element ? observed.get(event.target) : undefined;
      if (ref) ref.skyKey = null;
      queueSky();
    },
    { signal },
  );
  darkSky.addEventListener("change", queueSky, { signal });
  const observer = new MutationObserver(queueSky);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  let detailCity: Clock | null = null,
    locationRequest = 0;
  const altitudeChart = $("sky-altitude-chart"),
    altitudeBox = $("sky-altitude-section");
  const chartLeft = 34,
    chartRight = 330,
    chartTop = 10,
    chartBottom = 140;
  let altitudeView: View | null = null,
    altitudePointer: number | null = null;
  const altitudeY = (angle: number) =>
    chartTop + ((90 - angle) / 180) * (chartBottom - chartTop);
  function chartX(at: number, series: AtlasAstro.Series) {
    return (
      chartLeft +
      ((at - series.start) / (series.end - series.start)) *
        (chartRight - chartLeft)
    );
  }
  function altitudeText(value: number) {
    const v = Math.round(value * 10) / 10;
    return (v > 0 ? "+" : "") + v.toFixed(1) + "°";
  }
  function renderAltitudeChart(
    c: Clock,
    site: AtlasAstro.Location,
    day: string,
    ms: number,
  ) {
    const series = AtlasAstro.altitudeSeries(day, site),
      key = [c.id, site.lat, site.lon, site.zone, day].join("/");
    const styleKey = key + "/" + zh() + "/" + state.format;
    if (!altitudeView || altitudeView.styleKey !== styleKey) {
      const prior = altitudeView?.key === key ? altitudeView.selected : null;
      altitudeChart.replaceChildren();
      const plot = svg("g", { class: "atlas-altitude-plot" });
      plot.append(
        svg("rect", {
          x: chartLeft,
          y: altitudeY(0),
          width: chartRight - chartLeft,
          height: chartBottom - altitudeY(0),
          class: "atlas-altitude-below",
        }),
      );
      const text = (x: number, y: number, value: string, anchor = "middle") => {
        const n = svg("text", { x, y, "text-anchor": anchor });
        n.textContent = value;
        return n;
      };
      for (const h of [90, 45, 0, -45, -90]) {
        const y = altitudeY(h);
        plot.append(
          svg("line", {
            x1: chartLeft,
            x2: chartRight,
            y1: y,
            y2: y,
            class: h === 0 ? "atlas-altitude-horizon" : "atlas-altitude-grid",
          }),
          text(chartLeft - 6, y + 3, h + "°", "end"),
        );
      }
      const ticks = [series.start];
      for (
        let at = series.start + 6 * 3600000;
        at < series.end - 3 * 3600000;
        at += 6 * 3600000
      )
        ticks.push(at);
      ticks.push(series.end);
      for (const at of ticks) {
        const x = chartX(at, series),
          p = E.local(at, c, true),
          endpoint = at === series.end;
        const label =
          endpoint && p.hour === 0 && p.minute === 0 && state.format === 24
            ? "24:00"
            : clockLabel(p);
        plot.append(
          svg("line", {
            x1: x,
            x2: x,
            y1: chartTop,
            y2: chartBottom,
            class: "atlas-altitude-grid",
          }),
          text(
            x,
            157,
            label,
            at === series.start ? "start" : endpoint ? "end" : "middle",
          ),
        );
      }
      for (const body of ["sun", "moon"] as const) {
        const d = series.samples
          .map(
            (sample, i) =>
              (i ? "L" : "M") +
              chartX(sample.at, series).toFixed(2) +
              " " +
              altitudeY(sample[body]).toFixed(2),
          )
          .join(" ");
        plot.append(
          svg("path", {
            d,
            class: "atlas-altitude-line atlas-altitude-" + body,
            fill: "none",
          }),
        );
      }
      const cursor = svg("line", {
        y1: chartTop,
        y2: chartBottom,
        class: "atlas-altitude-cursor",
      });
      const sun = svg("circle", {
          r: 3.5,
          class: "atlas-altitude-dot atlas-altitude-sun",
        }),
        moon = svg("circle", {
          r: 3.5,
          class: "atlas-altitude-dot atlas-altitude-moon",
        });
      altitudeChart.append(plot, cursor, sun, moon);
      altitudeView = {
        at: ms,
        key,
        styleKey,
        series,
        c,
        site,
        selected: prior,
        cursor,
        sun,
        moon,
      };
    }
    const view = altitudeView;
    view.site = site;
    view.c = c;
    const hours = (series.end - series.start) / 3600000;
    setText(
      $("sky-altitude-duration"),
      hours === 24 ? "" : hours + t(" h civil day", "小时民用日"),
    );
    $("sky-altitude-use").hidden = !!lockedShare;
    altitudeChart.setAttribute(
      "aria-label",
      t("Preview daily sun and moon altitude", "预览全天日月高度"),
    );
    altitudeBox.hidden = false;
    showAltitudeAt(view.selected ?? ms, false);
  }
  function showAltitudeAt(at: number, user = true) {
    const v = altitudeView;
    if (!v) return;
    at = Math.max(v.series.start, Math.min(v.series.end - 1, at));
    // The plot is sampled every five minutes; the cursor uses the exact ephemeris.
    at = Math.max(v.series.start, Math.floor(at / M) * M);
    if (user) v.selected = at;
    v.at = at;
    const { sun, moon } = AtlasAstro.position(at, v.site),
      x = chartX(at, v.series);
    v.cursor.setAttribute("x1", String(x));
    v.cursor.setAttribute("x2", String(x));
    for (const [node, body] of [
      [v.sun, sun],
      [v.moon, moon],
    ] as const) {
      node.setAttribute("cx", String(x));
      node.setAttribute("cy", String(altitudeY(body.alt)));
    }
    const local = E.local(at, v.c, true),
      time =
        clockLabel(local) +
        " · UTC" +
        E.offsetLabel(E.effective(at, v.c, true));
    setText($("sky-altitude-time"), time);
    setText($("sky-altitude-sun"), t("Sun ", "太阳 ") + altitudeText(sun.alt));
    setText(
      $("sky-altitude-moon"),
      t("Moon ", "月亮 ") + altitudeText(moon.alt),
    );
    altitudeChart.setAttribute(
      "aria-valuemax",
      String(Math.ceil((v.series.end - v.series.start) / M) - 1),
    );
    altitudeChart.setAttribute(
      "aria-valuenow",
      String(Math.floor((at - v.series.start) / M)),
    );
    altitudeChart.setAttribute(
      "aria-valuetext",
      time +
        " · " +
        $("sky-altitude-sun").textContent +
        " · " +
        $("sky-altitude-moon").textContent,
    );
  }
  function altitudeFromPointer(event: PointerEvent) {
    if (!altitudeView) return;
    const rect = altitudeChart.getBoundingClientRect();
    if (!rect.width) return;
    const x = ((event.clientX - rect.left) * 340) / rect.width;
    const f = Math.max(
      0,
      Math.min(1, (x - chartLeft) / (chartRight - chartLeft)),
    );
    showAltitudeAt(
      altitudeView.series.start +
        f * (altitudeView.series.end - altitudeView.series.start),
    );
  }
  altitudeChart.addEventListener(
    "pointerdown",
    (event) => {
      if (!altitudeView || event.button !== 0 || event.isPrimary === false)
        return;
      altitudePointer = event.pointerId;
      try {
        altitudeChart.setPointerCapture(event.pointerId);
      } catch {}
      altitudeFromPointer(event);
    },
    { signal },
  );
  altitudeChart.addEventListener(
    "pointermove",
    (event) => {
      if (altitudePointer === event.pointerId) altitudeFromPointer(event);
    },
    { signal },
  );
  for (const type of [
    "pointerup",
    "pointercancel",
    "lostpointercapture",
  ] as const)
    altitudeChart.addEventListener(
      type,
      (event) => {
        if (altitudePointer === event.pointerId) {
          if (type === "pointerup") altitudeFromPointer(event);
          altitudePointer = null;
        }
      },
      { signal },
    );
  altitudeChart.addEventListener(
    "keydown",
    (event) => {
      const v = altitudeView;
      if (!v) return;
      const offsets: Record<string, number> = {
        ArrowLeft: -5,
        ArrowDown: -5,
        ArrowRight: 5,
        ArrowUp: 5,
        PageDown: -60,
        PageUp: 60,
      };
      if (event.key in offsets) {
        event.preventDefault();
        showAltitudeAt(v.at + offsets[event.key]! * M);
      } else if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        showAltitudeAt(
          event.key === "Home" ? v.series.start : v.series.end - 1,
        );
      }
    },
    { signal },
  );
  $("sky-altitude-use").onclick = () => {
    if (!altitudeView || lockedShare) return;
    const at = altitudeView.at;
    $("sky-dialog").close();
    selectTime(at);
  };

  function skyDetails() {
    if (!detailCity) return;
    const c = detailCity,
      site = point(c),
      ms = instant(),
      list = $("sky-events"),
      summary = $("sky-summary");
    const info = $("sky-context"),
      date = $("sky-date"),
      loc = $("sky-location");
    $("sky-title").textContent = name(c) + t(" · Sun & Moon", " · 日月详情");
    list.replaceChildren();
    $("sky-moon-events").replaceChildren();
    summary.replaceChildren();
    loc.hidden = true;
    date.textContent = "";
    $("sky-phase-option").hidden = sharedView;
    $("sky-show-phase").checked = state.showPhase;
    $("sky-solar-option").hidden = sharedView;
    $("sky-show-solar").checked = state.showSolar;
    if (!window.Astronomy) {
      altitudeBox.hidden = true;
      info.textContent = t(
        "Preparing astronomy data. Reconnect if the download was interrupted.",
        "正在准备天文数据。如下载中断，请重新联网。",
      );
      return;
    }
    const A = AtlasAstro;
    const local = E.local(ms, c, true),
      has = AtlasAstro.hasPoint(site);
    const day = G.dateKey(local);
    if (!A.valid(ms) || local.year < 1900 || local.year > 2100) {
      altitudeBox.hidden = true;
      info.textContent = t(
        "Supported dates: 1900–2100.",
        "仅支持 1900 至 2100 年。",
      );
      return;
    }
    date.textContent = dateText(local) + " · " + clockLabel(local);
    const phase = A.phase(ms),
      icon = diskIcon(),
      label = document.createElement("strong");
    drawDisk(
      icon,
      phase,
      has ? A.position(ms, site).limb : phase.angle > 180 ? 180 : 0,
    );
    label.textContent = AtlasSky.phaseLabel(phase.angle, zh());
    const fraction = document.createElement("span");
    fraction.textContent =
      t("", "亮面 ") + (phase.light * 100).toFixed(1) + t("% illuminated", "%");
    summary.append(icon, label, fraction);
    loc.hidden =
      sharedView ||
      c.type === "zone" ||
      c.type === "fixed" ||
      c.id !== state.home ||
      state.homeMode === "location" ||
      E.canonical(c.zone) !== canon;
    $("sky-locate").textContent =
      getPoint() === site
        ? t("Stop using location", "停止使用定位")
        : t("Use my location", "使用我的位置");
    $("sky-privacy").textContent = t(
      "For this home clock only. Coordinates stay in this tab and are never shared.",
      "仅用于当前主时钟。坐标只保留在此页面，不会随链接分享。",
    );
    const notes = [];
    if (!has) {
      altitudeBox.hidden = true;
      altitudeView = null;
    }
    if (!has)
      notes.push(
        t(
          "No location for this clock. Sky colors follow approximate local hours. Choose a city for rise and set times.",
          "此时钟没有坐标，配色按当地钟点估算。请选择具体城市查看日月升落。",
        ),
      );
    else {
      renderAltitudeChart(c, site, day, ms);
      const e = A.solar(day, site);
      const eventTime = (at: number | null) =>
        at === null ? t("No crossing", "当日无此事件") : solarTime(at, c);
      const add = (title: string, value: string) => {
        const term = document.createElement("dt"),
          data = document.createElement("dd");
        term.textContent = title;
        data.textContent = value;
        list.append(term, data);
      };
      if (e.state !== "crossing")
        add(
          t("Sun", "太阳"),
          e.state === "always-above"
            ? t("Polar day", "极昼")
            : t("Polar night", "极夜"),
        );
      const lunar = A.lunar(day, site);
      for (const [title, at] of [
        [t("Moonrise", "月升"), lunar.rise],
        [t("Moonset", "月落"), lunar.set],
      ] as const) {
        const term = document.createElement("dt"),
          data = document.createElement("dd");
        term.textContent = title;
        data.textContent = eventTime(at);
        $("sky-moon-events").append(term, data);
      }
      add(t("Civil dawn", "民用晨光始"), eventTime(e.dawn));
      add(t("Sunrise", "日出"), eventTime(e.rise));
      add(
        t("Solar noon", "太阳正午"),
        e.noon === null ? "—" : eventTime(e.noon),
      );
      add(t("Sunset", "日落"), eventTime(e.set));
      add(t("Civil dusk", "民用昏影终"), eventTime(e.dusk));
      const minutes = Math.round(e.duration / M);
      add(
        t("Daylight", "白昼时长"),
        Math.floor(minutes / 60) +
          t(" h ", " 小时 ") +
          (minutes % 60) +
          t(" min", " 分钟"),
      );
      notes.push(
        site === getPoint()
          ? t("Using your device location.", "使用设备定位。")
          : t("Using city reference coordinates.", "使用城市参考坐标。"),
      );
      notes.push(
        t(
          "Standard horizon estimates. Terrain, elevation and weather affect visibility.",
          "按标准地平线估算，实际可见性受地形、海拔和天气影响。",
        ),
      );
    }
    if (!state.dst && !Number.isInteger(c.fixedOffset))
      notes.unshift(civilTimeNote());
    info.textContent = notes.join(" ");
  }
  function openSky(c: Clock) {
    finishMotion();
    altitudeView = null;
    detailCity = c;
    $("sky-result").textContent = "";
    skyDetails();
    openDialog("sky-dialog");
  }
  $("sky-dialog").addEventListener(
    "close",
    () => {
      detailCity = null;
      altitudeView = null;
      altitudePointer = null;
      locationRequest++;
      $("sky-locate").disabled = false;
    },
    { signal },
  );
  window.addEventListener("atlas-astronomy", skyDetails, { signal });
  $("sky-locate").onclick = () => {
    const c = detailCity,
      serial = ++locationRequest,
      button = $("sky-locate");
    if (!c || $("sky-location").hidden) return;
    const done = (value: DevicePoint | null) => {
      if (locationRequest !== serial || c !== detailCity) return;
      setPoint(value);
      button.disabled = false;
      $("sky-result").textContent = "";
      AtlasAstro.clear();
      renderCards();
      update();
      skyDetails();
    };
    function unavailable() {
      if (locationRequest !== serial) return;
      button.disabled = false;
      $("sky-result").textContent = t(
        "Location unavailable. The original clock is unchanged.",
        "无法获取定位，保留原时钟设置。",
      );
    }
    if (getPoint() === point(c)) return done(null);
    if (!navigator.geolocation) return unavailable();
    button.disabled = true;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const value = {
          id: c.id,
          lat: coords.latitude,
          lon: coords.longitude,
          zone: c.zone,
        };
        if (AtlasAstro.hasPoint(value)) done(value);
        else unavailable();
      },
      unavailable,
      { maximumAge: 60000, timeout: 12000 },
    );
  };

  function localizeSky() {
    if (!window.Astronomy) return;
    for (const ref of getCards()) {
      if (!ref.visible) continue;
      const ms = instant(),
        site = point(ref.c);
      paintSolar(ref, ms, site);
      if (ref.phase && AtlasAstro.valid(ms)) drawPhase(ref, ms, site);
      ref.skyLang = zh();
    }
  }
  function paintExport(ref: CardRef, ms: number) {
    if (!window.Astronomy || !AtlasAstro.valid(ms)) return;
    const theme = document.documentElement.dataset.theme;
    paintSky(ref, ms, theme ? theme === "dark" : darkSky.matches, true);
  }
  return {
    paintExport,
    observeCards,
    queueSky,
    skyDetails,
    diskIcon,
    openSky,
    addSolarRows,
    localizeSky,
    disposeSky() {
      observer.disconnect();
      visibleSky?.disconnect();
      observed.clear();
      cancelAnimationFrame(skyFrame);
      locationRequest++;
    },
  };
}
