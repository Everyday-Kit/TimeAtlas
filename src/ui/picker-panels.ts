import { dropdown } from "./dropdown";
import {
  addMonths,
  bounds,
  civilDate,
  grid,
  pad,
  type Source,
} from "../domain/picker";
import { dateText, monthName } from "../domain/preferences";
import { button, el } from "./elements";
import { svg, t, zh } from "./dom";

function numeric(label: string, role: string) {
  const input = el("input");
  input.inputMode = "numeric";
  input.autocomplete = "off";
  input.dataset.part = role;
  input.setAttribute("aria-label", label);
  input.onfocus = () => input.select();
  return input;
}
function arrow(right: boolean, title: string, run: () => void) {
  const b = button("", run, title);
  const icon = svg("svg", {
    viewBox: "0 0 24 24",
    width: 18,
    height: 18,
    stroke: "currentColor",
    "stroke-width": 1.8,
    fill: "none",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": true,
  });
  icon.append(svg("path", { d: right ? "m9 5 7 7-7 7" : "m15 5-7 7 7 7" }));
  b.append(icon);
  return b;
}

export function calendarPanel(
  source: Source,
  today: string,
  change: (date: string) => void,
) {
  const root = el("div", "", "picker-calendar"),
    nav = el("div", "", "picker-nav"),
    days = el("div", "", "picker-days");
  const years = el("button", "", "picker-year"),
    months = el("button", "", "picker-month");
  const { min, max } = bounds(source),
    lo = min.slice(0, 7),
    hi = max.slice(0, 7);
  let view = "",
    selected = "";
  const prev = arrow(false, t("Previous Month", "上个月"), () => move(-1)),
    next = arrow(true, t("Next Month", "下个月"), () => move(1));
  years.dataset.part = "year";
  years.setAttribute("aria-label", t("Choose Year", "选择年份"));
  months.setAttribute("aria-label", t("Month", "月份"));
  const yearItems = Array.from(
    { length: +hi.slice(0, 4) - +lo.slice(0, 4) + 1 },
    (_, i) => {
      const value = String(+lo.slice(0, 4) + i);
      return { value, label: value + t("", "年"), short: value };
    },
  );
  const monthItems = Array.from({ length: 12 }, (_, i) => ({
    value: pad(i + 1),
    label: zh() ? i + 1 + "月" : monthName(i + 1),
    disabled: false,
  }));
  const setYear = dropdown(years, yearItems, "", {
    divider: true,
    width: "fit",
  });
  const setMonth = dropdown(months, monthItems, "", {
    divider: true,
    width: "fit",
  });
  nav.append(prev, years, months, next);
  for (const day of zh()
    ? "一二三四五六日"
    : ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"])
    days.append(el("span", day));
  const cells = Array.from({ length: 42 }, () => {
    const b = button("", () => change(b.dataset.day!));
    days.append(b);
    return b;
  });
  function mark() {
    for (const b of cells) {
      const active = b.dataset.day === selected;
      b.setAttribute("aria-pressed", String(active));
      b.classList.toggle("primary", active);
    }
  }
  function show(month: string) {
    view = month < lo ? lo : month > hi ? hi : month;
    setYear(view.slice(0, 4));
    setMonth(view.slice(5));
    for (const opt of monthItems) {
      const key = years.value + "-" + opt.value;
      opt.disabled = key < lo || key > hi;
    }
    prev.disabled = view === lo;
    next.disabled = view === hi;
    months.disabled = false;
    grid(view).forEach((day, i) => {
      const b = cells[i]!;
      b.dataset.day = day;
      b.textContent = String(+day.slice(8));
      b.setAttribute("aria-label", dateText(civilDate(day), zh()));
      b.classList.toggle("outside", !day.startsWith(view));
      if (day === today) b.setAttribute("aria-current", "date");
      else b.removeAttribute("aria-current");
      b.disabled = day < min || day > max;
    });
    mark();
  }
  function move(delta: number) {
    show(addMonths(view + "-01", delta).slice(0, 7));
  }
  function selectMonth(month: string) {
    show(month);
    const delta =
      (+view.slice(0, 4) - +selected.slice(0, 4)) * 12 +
      +view.slice(5) -
      +selected.slice(5, 7);
    const date = addMonths(selected, delta);
    change(date < min ? min : date > max ? max : date);
  }
  years.onchange = months.onchange = () =>
    selectMonth(years.value + "-" + months.value);
  root.append(nav, days);
  return {
    root,
    select(day: string) {
      selected = day;
      if (!view || !day.startsWith(view)) show(day.slice(0, 7));
      else mark();
    },
  };
}

// The software keyboard can shrink only the visual viewport. Scroll the
// dialog body, leaving the header, footer and document in place.
function revealInput(input: HTMLInputElement) {
  const viewport = window.visualViewport;
  const body = input.closest<HTMLElement>(".atlas-dialog-body")!;
  function reveal() {
    if (document.activeElement !== input) return;
    const box = body.getBoundingClientRect(),
      field = input.getBoundingClientRect();
    const top = Math.max(box.top, viewport?.offsetTop ?? 0) + 6;
    const bottom =
      Math.min(
        box.bottom,
        viewport ? viewport.offsetTop + viewport.height : innerHeight,
      ) - 6;
    if (field.bottom > bottom) body.scrollTop += field.bottom - bottom;
    else if (field.top < top) body.scrollTop += field.top - top;
  }
  requestAnimationFrame(reveal);
  viewport?.addEventListener("resize", reveal);
  input.addEventListener(
    "blur",
    () => viewport?.removeEventListener("resize", reveal),
    { once: true },
  );
}

export type InlineTimeMode =
  | "24-center"
  | "24-left"
  | "24-right"
  | "12-time-center"
  | "12-full-center"
  | "12-left"
  | "12-right"
  | "12-space-between";

export function inlineTime(
  mode: InlineTimeMode,
  change: () => void,
  options: { id?: string; periodPadding?: number; compact?: boolean } = {},
) {
  const { id, periodPadding, compact } = options;
  const twelve = mode.startsWith("12-");
  const root = el("div", "", "inline-time");
  root.dataset.timeMode = mode;
  if (compact) root.dataset.size = "compact";
  if (periodPadding !== undefined)
    root.style.setProperty("--inline-time-period-padding", periodPadding + "px");
  const firstHour = twelve ? 1 : 0,
    lastHour = twelve ? 12 : 23;
  function unit(hour: boolean) {
    const part = hour ? "hour" : "minute",
      label = hour
        ? twelve
          ? t("Hour (01–12)", "小时（01–12）")
          : t("Hour (00–23)", "小时（00–23）")
        : t("Minute (00–59)", "分钟（00–59）");
    const input = numeric(label, part);
    if (id) input.id = id + "-" + part;
    input.addEventListener("focus", () => revealInput(input));
    const max = hour ? lastHour : 59,
      zero = hour && twelve ? "12" : "00";
    input.oninput = () => {
      // Keep a single leading zero editable; normalize a complete zero hour.
      if (/\D/.test(input.value)) {
        input.value = zero;
        input.select();
      } else if (+input.value > max || input.value.length > 2) {
        input.value = +input.value === 0 ? zero : pad(Math.min(max, +input.value));
        input.select();
      } else if (input.value === "00" && hour && twelve) {
        input.value = zero;
        input.select();
      }
      change();
    };
    input.onblur = () => {
      if (/^\d$/.test(input.value)) {
        input.value = +input.value === 0 ? zero : pad(+input.value);
        change();
      }
    };
    const group = el("div", "", "inline-half");
    group.append(input);
    root.append(group);
    return input;
  }
  const h = unit(true);
  const colon = el("strong", ":");
  colon.setAttribute("aria-hidden", "true");
  root.append(colon);
  const m = unit(false);
  let pm = false;
  const period = button("", () => {
    setPeriod(!pm);
    change();
  });
  function setPeriod(next: boolean) {
    pm = next;
    const text = pm ? t("PM", "下午") : t("AM", "上午");
    period.textContent = period.title = text;
    period.setAttribute("aria-label", text);
    period.dataset.period = pm ? "pm" : "am";
  }
  if (twelve) {
    period.className = "picker-period";
    root.dataset.periodSide = zh() ? "start" : "end";
    if (zh()) h.parentElement!.prepend(period);
    else m.parentElement!.append(period);
  }
  function read(input: HTMLInputElement, min: number, max: number) {
    // Interpret a pending leading zero as 12 without interrupting 01–09 entry.
    const n = min === 1 && input.value === "0" ? 12 : +input.value;
    const ok = /^\d{1,2}$/.test(input.value) && n >= min && n <= max;
    input.setAttribute("aria-invalid", String(!ok));
    return ok ? n : undefined;
  }
  function minutes() {
    const hour = read(h, firstHour, lastHour),
      minute = read(m, 0, 59);
    if (hour === undefined || minute === undefined) return;
    const canonical = twelve ? (hour % 12) + (pm ? 12 : 0) : hour;
    return canonical * 60 + minute;
  }
  return {
    root,
    minutes,
    setDisabled(disabled: boolean) {
      h.disabled = m.disabled = period.disabled = disabled;
    },
    setMinutes(n: number) {
      const hour = Math.floor(n / 60);
      h.value = pad(twelve ? hour % 12 || 12 : hour);
      m.value = pad(n % 60);
      if (twelve) setPeriod(hour >= 12);
    },
  };
}

export function timeError(twelve: boolean) {
  return twelve
    ? t(
        "Use hours 01–12 and minutes 00–59.",
        "小时范围为 01–12，分钟范围为 00–59。",
      )
    : t(
        "Use hours 00–23 and minutes 00–59.",
        "小时范围为 00–23，分钟范围为 00–59。",
      );
}
