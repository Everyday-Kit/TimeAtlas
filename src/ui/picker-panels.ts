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
  const year = numeric(t("Year", "年份"), "year"),
    years = el("select"),
    months = el("select"),
    group = el("div", "", "picker-year");
  const { min, max } = bounds(source),
    lo = min.slice(0, 7),
    hi = max.slice(0, 7);
  let view = "",
    selected = "",
    valid = true;
  const prev = arrow(false, t("Previous Month", "上个月"), () => move(-1)),
    next = arrow(true, t("Next Month", "下个月"), () => move(1));
  for (let y = +min.slice(0, 4); y <= +max.slice(0, 4); y++)
    years.add(new Option(y + t("", "年"), String(y)));
  years.setAttribute("aria-label", t("Choose Year", "选择年份"));
  months.setAttribute("aria-label", t("Month", "月份"));
  for (let m = 1; m <= 12; m++)
    months.add(new Option(zh() ? m + "月" : monthName(m), pad(m)));
  const down = svg("svg", {
    viewBox: "0 0 24 24",
    width: 18,
    height: 18,
    fill: "none",
    stroke: "currentColor",
    "stroke-width": 1.8,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": true,
  });
  down.append(svg("path", { d: "m6 9 6 6 6-6" }));
  group.append(year, years, down);
  nav.append(prev, group, months, next);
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
    valid = true;
    year.setAttribute("aria-invalid", "false");
    view = month < lo ? lo : month > hi ? hi : month;
    years.value = year.value = view.slice(0, 4);
    months.value = view.slice(5);
    for (const opt of months.options) {
      const key = year.value + "-" + opt.value;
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
    if (valid) show(addMonths(view + "-01", delta).slice(0, 7));
  }
  years.onchange = months.onchange = () => {
    const recovering = !valid;
    show(years.value + "-" + months.value);
    if (recovering) change();
  };
  year.oninput = () => {
    const wasValid = valid,
      n = year.value;
    if (/^\d{4}$/.test(n) && n >= lo.slice(0, 4) && n <= hi.slice(0, 4))
      show(n + "-" + months.value);
    else {
      year.setAttribute("aria-invalid", "true");
      valid = false;
      prev.disabled = next.disabled = months.disabled = true;
      for (const b of cells) b.disabled = true;
    }
    if (valid !== wasValid) change();
  };
  root.append(nav, days);
  return {
    root,
    valid: () => valid,
    select(day: string) {
      selected = day;
      if (!valid || !view || !day.startsWith(view)) show(day.slice(0, 7));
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
  mode: "time" | "datetime",
  twelve: boolean,
  adjust: (delta: number) => void,
  change: () => void,
) {
  const root = el("div", "", "picker-time");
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
    if (mode === "time") {
      const select = el("select");
      select.dataset.part = part;
      select.setAttribute("aria-label", label);
      for (let i = hour ? firstHour : 0; i <= (hour ? lastHour : 59); i++)
        select.add(new Option(pad(i), pad(i)));
      select.onchange = change;
      root.append(select);
      return select;
    }
    const input = numeric(label, part);
    const by = hour ? 60 : 1;
    function side(right: boolean) {
      const act = () => adjust(right ? by : -by);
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
    input.oninput = change;
    input.onblur = () => {
      if (/^\d$/.test(input.value)) input.value = pad(+input.value);
    };
    input.onkeydown = (e) => {
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        adjust(e.key === "ArrowUp" ? by : -by);
      }
    };
    const group = el("div", "", "picker-unit");
    group.append(side(false), input, side(true));
    root.append(group);
    return input;
  }
  const h = unit(true);
  root.append(el("strong", ":"));
  const m = unit(false);
  const period = el("div", "", "atlas-duration-options picker-period");
  function radio(value: string, text: string) {
    const label = el("label"),
      input = el("input");
    input.type = "radio";
    input.name = "picker-period";
    input.value = value;
    input.onchange = change;
    label.append(input, el("span", text));
    period.append(label);
    return input;
  }
  const am = twelve && radio("am", t("AM", "上午")),
    pm = twelve && radio("pm", t("PM", "下午"));
  if (twelve) {
    period.setAttribute("role", "radiogroup");
    period.setAttribute("aria-label", t("AM or PM", "上午或下午"));
    root.append(period);
  }
  function read(
    input: HTMLInputElement | HTMLSelectElement,
    min: number,
    max: number,
  ) {
    const n = +input.value;
    const ok = /^\d{1,2}$/.test(input.value) && n >= min && n <= max;
    input.setAttribute("aria-invalid", String(!ok));
    return ok ? n : undefined;
  }
  return {
    root,
    read() {
      const hour = read(h, firstHour, lastHour),
        minute = read(m, 0, 59);
      if (hour === undefined || minute === undefined) return;
      const canonical = pm ? (hour % 12) + (pm.checked ? 12 : 0) : hour;
      return pad(canonical) + ":" + pad(minute);
    },
    write(time: string) {
      const hour = +time.slice(0, 2);
      h.value = pad(twelve ? hour % 12 || 12 : hour);
      m.value = time.slice(3);
      if (am && pm) (hour < 12 ? am : pm).checked = true;
    },
    stop: () => stops.forEach((stop) => stop()),
  };
}
