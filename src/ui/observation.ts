import { closeDialog } from "./dialogs";
import { rating } from "./observation-rating";
export { createCalendarRatings } from "./calendar-ratings";
import { $, t, svg } from "./dom";
import { el, button } from "./elements";
import { iconFrame } from "./event-icon";
import { eclipseDetails, solarName } from "./events-eclipse";
import { context, planetTitle } from "./events-planets";
import { locate, type Fix } from "../services/observation-location";
import { observation } from "../services/observation";
import type { Sample } from "../domain/observation-sky";
import { showDialogStatus } from "./dialogs";
import type { EventRow } from "../domain/events-model";
import type { Clock } from "../domain/types";
import type { Ports } from "./ports";

const paths = {
  time: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 6v6l4 2",
  altitude: "M3 19h18M5 16 17 4M10 4h7v7",
  azimuth: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M16 8l-2 6-6 2 2-6z",
  sky: "M3 18h18M7 15a5 5 0 0 1 10 0M12 4v3M3 8l2 2M21 8l-2 2",
  location:
    "M19 10Q19 15 12 22Q5 15 5 10a7 7 0 1 1 14 0M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
};
function icon(key: keyof typeof paths) {
  const node = iconFrame();
  node.append(svg("path", { d: paths[key] }));
  return node;
}
function line(key: keyof typeof paths, label: string, value: string) {
  const row = el("div", "", "obs-line");
  row.append(icon(key), el("strong", label), el("span", value));
  return row;
}
function duration(minutes: number) {
  const n = Math.round(minutes),
    h = Math.floor(n / 60),
    m = n % 60;
  return (h ? h + t("h", "时") : "") + (m || !h ? m + t("m", "分") : "");
}
function degrees(v: number) {
  return v.toFixed(1) + "°";
}
function direction({
  altitude,
  azimuth,
}: Pick<Sample, "altitude" | "azimuth">) {
  if (Math.abs(altitude) > 89.99) return "—";
  return (
    degrees(azimuth) +
    " " +
    t("N NE E SE S SW W NW", "北 东北 东 东南 南 西南 西 西北").split(" ")[
      Math.round(azimuth / 45) % 8
    ]
  );
}
function quantities(root: HTMLElement, s: Sample, e: EventRow) {
  const name =
    e.type === "meteor"
      ? t("Radiant · ", "辐射点 · ")
      : s.second
        ? t("Venus · ", "金星 · ")
        : "";
  root.append(
    line("altitude", name + t("Altitude", "高度"), degrees(s.altitude)),
    line("azimuth", t("Azimuth", "方位角"), direction(s)),
  );
  if (s.second)
    root.append(
      line(
        "azimuth",
        t("Jupiter · Altitude / Azimuth", "木星 · 高度 / 方位角"),
        degrees(s.second.altitude) + " / " + direction(s.second),
      ),
    );
  if (e.type !== "solar")
    root.append(line("sky", t("Solar Altitude", "太阳高度"), degrees(s.sun)));
  if (s.solarGap !== undefined)
    root.append(
      line("sky", t("Nearest to Sun", "距太阳最近角距"), degrees(s.solarGap)),
    );
  if (s.angle !== undefined)
    root.append(line("sky", t("Angular Separation", "角距"), degrees(s.angle)));
  if (
    e.local?.status !== "uncertain" &&
    s.shadow &&
    s.shadow.magnitude !== undefined
  )
    root.append(
      line(
        "sky",
        s.shadow.kind === "penumbral"
          ? t("Penumbral Magnitude", "半影食分")
          : e.type === "lunar"
            ? t("Umbral Magnitude", "本影食分")
            : t("Magnitude", "食分"),
        s.shadow.magnitude.toFixed(3),
      ),
    );
  if (s.moon !== undefined)
    root.append(
      line(
        "sky",
        t("Moon · Altitude / Illumination", "月亮 · 高度 / 照明比例"),
        degrees(s.moon) + " / " + Math.round(100 * s.light!) + "%",
      ),
    );
}

export function observe(
  root: HTMLElement,
  row: EventRow,
  city: Clock,
  p: Pick<Ports, "name" | "clockLabel" | "selectTime" | "lockedShare">,
  reference: number,
  stamp: (at: number, utc?: boolean) => string,
  when: (e: EventRow, utc?: boolean) => string,
  signal: AbortSignal,
) {
  const basis = el("div"),
    result = el("div"),
    location = el("div", "", "obs-location"),
    feedback = el("div", "", "event-reference");
  feedback.setAttribute("role", "status");
  const notice = el(
    "strong",
    t(
      "Allow Precise Location for More Accurate Local Observing Estimates.",
      "要获得你实际所在地更准确的观测结果，请授权精确地理定位。",
    ),
  );
  const find = button(t("Locate", "定位"), request);
  find.prepend(icon("location"));
  const use = button(t("Use Current Location", "使用当前位置"), () => {
    if (fix && Date.now() < fix.expires) {
      device = true;
      refresh();
      reset.focus();
    }
  });
  const reset = button(t("Use Selected Clock", "使用所选时钟"), () => {
    clear();
    refresh();
    find.focus();
  });
  use.prepend(icon("location"));
  reset.prepend(icon("location"));
  function controls() {
    location.replaceChildren();
    if (!device) location.append(notice);
    location.append(feedback, device ? reset : find);
    if (fix && !device) location.append(use);
  }
  let fix: Fix | undefined,
    device = false,
    stop = () => {},
    dispose = () => {},
    cancel = () => {};
  function clear() {
    stop();
    fix = undefined;
    device = false;
    feedback.textContent = "";
    find.disabled = false;
  }
  function request() {
    clear();
    controls();
    find.disabled = true;
    feedback.textContent = t("Locating…", "正在定位…");
    stop = locate((value) => {
      find.disabled = false;
      if (typeof value === "string") {
        const fallback = device;
        clear();
        feedback.textContent = {
          unavailable: t(
            "Location unavailable. A fresh fix may need device services.",
            "定位不可用，获取新位置可能需要系统定位服务。",
          ),
          stale: t("Location expired.", "定位已过期。"),
          timeout: t("Location timed out.", "定位超时。"),
          insecure: t(
            "Location requires a secure connection.",
            "定位需要安全连接。",
          ),
          denied: t("Location denied.", "定位权限被拒绝。"),
          revoked: t(
            "Location permission changed. Position discarded.",
            "定位权限已变更，已清除位置。",
          ),
        }[value];
        if (fallback) refresh();
        else controls();
      } else {
        fix = value;
        feedback.textContent =
          t("Device radius ≈ ", "设备定位半径约 ") +
          Math.ceil(value.accuracy) +
          " m" +
          (value.accuracy > 100 ? t(" · Approximate", " · 粗略定位") : "");
        controls();
      }
    });
  }
  root.replaceChildren(basis, location, result);
  if (row.type === "season" || row.subtype === "newMoon") location.remove();
  if (row.type === "solar")
    root.prepend(
      el(
        "strong",
        t(
          "Use ISO 12312-2 solar viewers throughout. Never use ordinary sunglasses or unfiltered optics. Never remove protection based on app timing.",
          "全程使用符合 ISO 12312-2 的日食观测镜。普通太阳镜无效，严禁使用未装专用太阳滤镜的光学设备，切勿依据应用计时摘下防护。",
        ),
        "event-education-safety",
      ),
    );
  const catalog =
    city.type === "city" ? { lat: city.lat, lon: city.lon } : undefined;
  function refresh() {
    cancel();
    dispose();
    dispose = () => {};
    controls();
    const site = device ? fix : catalog;
    basis.replaceChildren(
      line(
        "location",
        device
          ? t("Device Estimate", "设备位置估算")
          : catalog
            ? t("City Estimate", "城市坐标估算")
            : t("No Map Position", "时钟无地理坐标"),
        t("Display Clock · ", "显示时钟 · ") +
          p.name(city) +
          " · " +
          (city.fixedOffset === undefined ? city.zone : stamp(row.peak)),
      ),
    );
    showDialogStatus(result, "calculating");
    cancel = observation(row, site, city, device, (plan) => {
      if (plan instanceof Error) {
        result.replaceChildren(
          button(t("Calculation Failed · Retry", "计算失败 · 重试"), refresh),
        );
        return;
      }
      const { event: e, instant, best, visibleMinutes } = plan;
      const summary = el("div", "", "obs-summary"),
        actions = el("div", "", "obs-actions"),
        list = el("details"),
        map = el("div");
      list.append(el("summary", t("Calculation and Sources", "计算与来源")));
      result.replaceChildren(summary, actions, list, map);
      if (best) {
        const window = el("section", "", "obs-window");
        window.append(
          el(
            "strong",
            e.type === "meteor"
              ? t("Typical Observing Window", "典型观测时段")
              : t("Suggested Window", "建议观测时段"),
          ),
          rating(best.score),
          line(
            "time",
            t("Approximate Interval", "大致时段"),
            stamp(best.start) +
              " → " +
              stamp(best.end) +
              " · " +
              duration(
                Math.floor(best.end / 60000) - Math.floor(best.start / 60000),
              ),
          ),
          line("time", t("Suggested Time", "建议时刻"), stamp(best.point.at)),
        );
        quantities(window, best.point, e);
        summary.append(window);
        action(
          t("Use Observation Time", "使用观测时间"),
          best.point.at,
          window,
        );
      } else if (plan.searched) {
        summary.append(
          el(
            "strong",
            t("No suitable window found nearby.", "附近未找到合适观测时段。"),
            "obs-empty-window",
          ),
          el(
            "div",
            e.local
              ? t(
                  "No five-minute stretch reached two stars above the horizon.",
                  "地平线上没有连续五分钟达到两星的时段。",
                )
              : t(
                  "No ten-minute stretch met the observing criteria.",
                  "没有连续十分钟符合观测条件的时段。",
                ),
          ),
        );
      }
      if (e.local?.kind && e.type === "solar")
        summary.append(
          line(
            "sky",
            t("Local Geometry", "当地几何食象"),
            solarName(e.local.kind),
          ),
        );
      if (visibleMinutes !== undefined)
        summary.append(
          line(
            "time",
            t("Eclipse Above Horizon", "地平线上食程"),
            "≈ " + duration(visibleMinutes),
          ),
        );
      summary.append(
        line(
          "time",
          e.type === "meteor"
            ? t("Typical Date", "典型日期")
            : e.local
              ? t("Global Maximum", "全球食甚")
              : t("Event Time", "天象时刻"),
          e.precision === "hour" ? "≈ " + stamp(e.peak) : when(e),
        ),
      );
      const sky = instant.sample;
      if (e.type === "meteor")
        summary.append(
          line("time", t("Illustrative Sample", "示例时刻"), stamp(e.peak)),
        );
      summary.append(rating(instant));
      if (e.type === "meteor")
        summary.append(
          el(
            "div",
            t(
              "Typical date and fixed radiant only. No annual peak time or hourly rate is predicted.",
              "仅采用典型日期与固定辐射点，不预测当年极大时刻或每小时流星数。",
            ),
          ),
        );
      if (sky) quantities(summary, sky, e);
      if (e.type === "opposition" && ["Uranus", "Neptune"].includes(e.subtype))
        summary.append(
          el(
            "div",
            t(
              "Usually requires binoculars or a telescope.",
              "通常需要双筒望远镜或天文望远镜。",
            ),
          ),
        );
      summary.append(
        el(
          "p",
          t(
            "TimeAtlas estimates geometry only. This unofficial scale gives no probability or forecast. Location cannot predict weather, atmosphere, terrain, buildings or skyglow.",
            "TimeAtlas 仅按天文几何条件估算，星级为非官方建议，不代表概率或天气预报。定位无法判断天气、大气、地形、建筑遮挡或光污染。",
          ),
          "event-reference",
        ),
      );
      function action(text: string, at: number, target?: HTMLElement) {
        if (p.lockedShare) return;
        const b = button(text, () => {
          p.selectTime(at);
          closeDialog($("events-dialog"));
        });
        b.prepend(icon("time"));
        b.classList.add("obs-use");
        if (target) {
          b.classList.add("primary");
          target.append(b);
        } else actions.append(b);
      }
      if (e.local?.peak !== undefined)
        action(t("Use Local Maximum", "使用当地食甚"), e.local.peak);
      if (e.type !== "meteor")
        action(
          e.local
            ? t("Use Global Maximum", "使用全球食甚")
            : t("Use Event Time", "使用天象时间"),
          e.peak,
        );
      const diff = Math.round((e.peak - reference) / 60000);
      if (e.precision === "hour")
        list.append(
          el(
            "p",
            t(
              "Planet times may differ by about an hour. Angles use the modeled instant.",
              "行星时刻精度约为小时，角度按模型时刻计算。",
            ),
          ),
        );
      if (e.type === "meteor") list.append(el("p", when(e)));
      else
        list.append(
          el(
            "p",
            (e.local ? t("Global Maximum · ", "全球食甚 · ") : "") +
              (e.precision === "hour" ? "≈ " + stamp(e.peak) : when(e)),
          ),
          el(
            "p",
            e.precision === "hour" ? "≈ " + stamp(e.peak, true) : when(e, true),
            "event-reference",
          ),
          el(
            "p",
            t("From reference", "相对参考时刻") +
              " " +
              (diff >= 0 ? "+" : "−") +
              (e.precision === "hour"
                ? "≈ " + Math.round(Math.abs(diff) / 60) + t("h", "时")
                : Math.floor(Math.abs(diff) / 60) +
                  t("h", "时") +
                  String(Math.abs(diff) % 60).padStart(2, "0") +
                  t("m", "分")),
          ),
        );
      if (e.type === "lunar" || e.type === "solar")
        dispose = eclipseDetails(list, e, stamp, site, map);
      else if (planetTitle(e)) context(list, e);
      if (e.type === "phase")
        list.append(
          el(
            "p",
            t(
              "Instant of the geocentric phase, independent of the Moon’s current illumination.",
              "地心月相达到指定角度的时刻，与当前月面照明比例不同。",
            ),
          ),
        );
      if (e.distance)
        list.append(
          el(
            "p",
            Math.round(e.distance) +
              " km · " +
              t(
                "We use a round cutoff near perigee, full Moon at or within 360,000 km center to center. This convention is unofficial and does not guarantee a visible size difference.",
                "以接近近地点的整数距离为界，满月时地月中心距离不超过 360,000 公里称为超级月亮。此定义并非官方标准，肉眼未必看出大小差异。",
              ),
          ),
        );
      if (
        (site && instant.sample) ||
        e.type === "season" ||
        e.subtype === "newMoon"
      ) {
        const calculated = plan;
        const toggle = button(t("Explore Charts", "探索图表"), open),
          panel = el("section", "", "event-view");
        toggle.setAttribute("aria-expanded", "false");
        list.before(toggle, panel);
        let active: AbortController | undefined;
        function open() {
          if (active) {
            active.abort();
            active = undefined;
            panel.replaceChildren();
            toggle.setAttribute("aria-expanded", "false");
            return;
          }
          const controller = (active = new AbortController());
          toggle.setAttribute("aria-expanded", "true");
          showDialogStatus(panel, "calculating");
          import("./event-view")
            .then(({ explore }) => {
              if (!controller.signal.aborted)
                explore(
                  panel,
                  calculated,
                  site,
                  device,
                  city,
                  p,
                  stamp,
                  controller.signal,
                );
            })
            .catch(() => {
              if (!controller.signal.aborted)
                panel.textContent = t("Chart unavailable.", "图表不可用。");
            });
        }
        const previous = dispose;
        dispose = () => {
          active?.abort();
          previous();
        };
      }
      list.append(el("p", e.source + " · " + e.coverage, "event-reference"));
    });
  }
  signal.addEventListener(
    "abort",
    () => {
      clear();
      cancel();
      dispose();
    },
    { once: true },
  );
  refresh();
}
