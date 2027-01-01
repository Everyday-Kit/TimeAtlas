import type { Assessment, Reason } from "../domain/observation-rating";
import { el } from "./elements";
import { t, svg } from "./dom";
import { eyeIcon } from "./event-icon";

const messages: Record<Reason, [string, string]> = {
  season: [
    "This marks a seasonal transition, not a visible flash.",
    "这是季节转换的时间标志，没有瞬间可见的景象。",
  ],
  new: [
    "The new Moon is not a direct target. Less moonlight helps dark-sky observing.",
    "新月本身不适合直接观测，月光少有利于观赏暗弱天体。",
  ],
  missing: [
    "This clock has no geographic coordinates.",
    "此时钟没有地理坐标。",
  ],
  edge: [
    "Too close to the horizon or a model limit to judge reliably.",
    "接近地平线或模型边界，无法可靠判断。",
  ],
  below: ["The target is below the horizon.", "观测目标在地平线下。"],
  low: [
    "Very low above the horizon. Find an unobstructed view.",
    "高度很低，需选择视野开阔处。",
  ],
  limited: ["Moderate altitude limits the rating.", "目标高度有限，影响评分。"],
  clear: ["High target with favorable geometry.", "目标位置高，几何条件有利。"],
  none: ["No eclipse at this location.", "此地没有这次日食。"],
  outside: [
    "The local eclipse is not in progress at this instant.",
    "该时刻当地不在食的过程中。",
  ],
  tiny: [
    "Only a very small part of the disk is affected.",
    "仅有极小部分进入食相。",
  ],
  partial: ["Only a partial phase at this time.", "此时只能看见偏食阶段。"],
  penumbra: ["Penumbral shading is hard to discern.", "半影变暗很难辨别。"],
  brief: ["The available interval is short.", "可用时段较短。"],
  twilight: ["Twilight reduces contrast.", "晨昏光降低了对比度。"],
  sun: [
    "The sky is too bright for this recommendation. Avoid looking near the Sun.",
    "天空过亮，不建议观测。切勿朝太阳附近观看。",
  ],
  bright: [
    "The sky is too bright for faint meteors.",
    "天空太亮，难以看清暗流星。",
  ],
  aid: ["Plan on optical aid under dark skies.", "建议在暗夜使用望远镜。"],
  mercury: [
    "Mercury is difficult in low twilight.",
    "水星在低空晨昏光中较难辨认。",
  ],
  wide: ["The planets are more than 1° apart.", "两颗行星相距超过 1°。"],
  nearSun: [
    "Small separation from the Sun. Never point optics near it.",
    "离太阳较近，切勿将光学设备对准太阳附近。",
  ],
  morning: ["Look before sunrise.", "适合日出前寻找。"],
  evening: ["Look after sunset.", "适合日落后寻找。"],
  moonlight: ["Moonlight may hide faint meteors.", "月光可能掩盖暗流星。"],
  dayMoon: ["Daylight reduces lunar contrast.", "白昼会降低月面对比度。"],
  data: ["Required geometry is unavailable.", "缺少必要的几何数据。"],
};
export function rating(a: Assessment) {
  const status = {
    visible: t("Visible", "可观测"),
    poor: t("Poor Conditions", "条件较差"),
    hidden: t("Not Visible", "无法观测"),
    unknown: t("Unable to Assess", "无法评估"),
    na: t("Not Applicable", "不适用"),
  };
  const row = el("div", "", "obs-rating"),
    heading = el("strong", status[a.status], "obs-line");
  heading.prepend(eyeIcon());
  row.append(heading);
  if (a.stars === undefined) heading.append(" · —");
  else {
    const label = [
      t("Not Recommended", "不推荐"),
      t("Poor", "较差"),
      t("Fair", "一般"),
      t("Suitable", "适宜"),
      t("Recommended", "推荐"),
      t("Excellent", "极佳"),
    ][a.stars];
    const score = el("span", "", "obs-line");
    const stars = starIcons(a.stars);
    score.append(stars, a.stars + "/5 · " + label);
    row.append(score);
  }
  row.append(el("div", a.reasons.map((key) => t(...messages[key])).join(" ")));
  return row;
}

export function starIcons(count: number) {
  const stars = svg("svg", {
    width: 93,
    height: 18,
    viewBox: "0 0 100 20",
    "aria-hidden": true,
  });
  for (let i = 0; i < 5; i++)
    stars.append(
      svg("path", {
        d: "M10 2l2.4 5 5.6.8-4 4 1 5.6-5-2.7-5 2.7 1-5.6-4-4 5.6-.8Z",
        transform: "translate(" + 20 * i + " 0)",
        fill: i < count ? "currentColor" : "none",
        stroke: "currentColor",
        class: i < count ? "obs-gold" : "obs-empty",
      }),
    );
  return stars;
}

export function calendarRating(root: HTMLElement, value: Assessment | Error | undefined) {
  root.replaceChildren();
  root.dataset.stars = "";
  if (!value) {
    // The rating row reserves its height; no hidden placeholder DOM is needed.
    root.dataset.status = "pending";
    root.removeAttribute("aria-label");
    return;
  }
  const failed = value instanceof Error;
  const stars = failed ? undefined : value.stars;
  root.dataset.status = failed ? "failed" : value.status;
  let label: string;
  if (stars !== undefined) {
    root.dataset.stars = String(stars);
    root.append(starIcons(stars));
    label = !failed && value.status === "hidden" ? t("Not Visible", "无法观测") : stars + "/5";
  } else {
    root.append(el("span", "—", "event-rating-placeholder"));
    label = failed ? t("Rating Unavailable", "评分失败")
      : value.status === "na" ? t("Not Applicable", "不适用") : t("Unable to Assess", "无法评估");
  }
  root.append(el("span", label));
  root.setAttribute("aria-label", t("Observing Rating", "观测推荐指数") + " · " + label);
}
