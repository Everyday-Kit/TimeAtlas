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
          fill: i < a.stars ? "currentColor" : "none",
          stroke: "currentColor",
          class: i < a.stars ? "obs-gold" : "obs-empty",
        }),
      );
    score.append(stars, a.stars + "/5 · " + label);
    row.append(score);
  }
  row.append(el("div", a.reasons.map((key) => t(...messages[key])).join(" ")));
  return row;
}
