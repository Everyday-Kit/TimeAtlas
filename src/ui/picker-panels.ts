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
  change: (date?: string) => void,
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

function repeating(b: HTMLButtonElement, run: () => void) {
  let timer = 0,
    held = false;
  function stop() {
    clearTimeout(timer);
    window.removeEventListener("blur", stop);
    b.closest("dialog")?.removeEventListener("close", stop);
  }
  b.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    stop();
    held = false;
    b.setPointerCapture(e.pointerId);
    window.addEventListener("blur", stop);
    b.closest("dialog")?.addEventListener("close", stop);
    let n = 0;
    function repeat() {
      if (!b.isConnected || !b.getClientRects().length || b.disabled) {
        stop();
        return;
      }
      held = true;
      run();
      timer = window.setTimeout(repeat, ++n < 6 ? 135 : 60);
    }
    timer = window.setTimeout(repeat, 400);
  };
  b.onpointerup = b.onlostpointercapture = b.onpointercancel = b.onblur = stop;
  b.onclick = (e) => {
    if (!held || e.detail === 0) run();
    held = false;
  };
  return stop;
}

export function timePanel(
  twelve: boolean,
  adjust: ((delta: number) => void) | undefined,
  change: () => void,
) {
  const root = el("div", "", adjust ? "picker-time" : "inline-time");
  const stops: Array<() => void> = [];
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
    const by = hour ? 60 : 1;
    function side(right: boolean) {
      const act = () => adjust?.(right ? by : -by);
      const b = arrow(
        right,
        hour
          ? right
            ? t("Add an Hour", "加一时")
            : t("Subtract an Hour", "减一时")
          : right
            ? t("Add a Minute", "加一分钟")
            : t("Subtract a Minute", "减一分钟"),
        act,
      );
      stops.push(repeating(b, act));
      return b;
    }
    input.maxLength = 2;
    input.oninput = change;
    input.onblur = () => {
      if (/^\d$/.test(input.value)) input.value = pad(+input.value);
    };
    if (adjust)
      input.onkeydown = (e) => {
        if (e.key === "ArrowUp" || e.key === "ArrowDown") {
          e.preventDefault();
          adjust(e.key === "ArrowUp" ? by : -by);
        }
      };
    const group = el("div", "", adjust ? "picker-unit" : "inline-half");
    if (adjust) group.append(side(false), input, side(true));
    else group.append(input);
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
    if (zh()) h.parentElement!.prepend(period);
    else m.parentElement!.append(period);
  }
  function read(input: HTMLInputElement, min: number, max: number) {
    const n = +input.value;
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
  function setTime(hour: number, minute: string) {
    h.value = pad(twelve ? hour % 12 || 12 : hour);
    m.value = minute;
    if (twelve) setPeriod(hour >= 12);
  }
  return {
    root,
    minutes,
    write(time: string) {
      setTime(+time.slice(0, 2), time.slice(3));
    },
    read() {
      const n = minutes();
      if (n !== undefined) return pad(Math.floor(n / 60)) + ":" + pad(n % 60);
    },
    setMinutes(n: number) {
      setTime(Math.floor(n / 60), pad(n % 60));
    },
    stop: () => stops.forEach((stop) => stop()),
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
