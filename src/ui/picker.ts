import type { Ports } from "./ports";
import { offsetLabel } from "../domain/engine";
import { dateText } from "../domain/preferences";
import {
  bounds,
  civilDate,
  current,
  minuteFloor,
  resolveWall,
  step,
  validDay,
  type Selection,
  type Source,
} from "../domain/picker";
import { calendarPanel, timePanel } from "./picker-panels";
import { $, t, zh } from "./dom";
import { el, button } from "./elements";

type ClockDisplay = { twelve: boolean; clockLabel: Ports["clockLabel"] };
type Change = (value: Selection | undefined) => void;
const resetLabel = (s: Source) =>
  s.mode === "date" ? t("Today", "今天") : t("Now", "现在");
const title = (mode: Source["mode"]) =>
  mode === "date"
    ? t("Select Date", "选择日期")
    : mode === "time"
      ? t("Select Time", "选择时间")
      : t("Select Date and Time", "选择日期与时间");

// Keep incomplete input and DST choices local until Set.
function content(
  root: HTMLElement,
  s: Source,
  label: string,
  { twelve, clockLabel }: ClockDisplay,
  change: Change,
) {
  const box = el("section", "", "atlas-picker"),
    error = el("div", "", "picker-error"),
    options = el("div", "", "picker-options");
  box.setAttribute("aria-label", label);
  error.setAttribute("role", "status");
  let day = "",
    prior: number | undefined,
    value: Selection | undefined;
  const today = () =>
    s.mode === "date"
      ? s.today()
      : s.mode === "datetime"
        ? s.zone.wall(s.now?.() ?? Date.now()).slice(0, 10)
        : "";
  const calendar =
    s.mode === "time"
      ? undefined
      : calendarPanel(s, today(), (date) => {
          if (date) {
            day = date;
            calendar!.select(date);
          }
          refresh();
        });
  const time =
    s.mode === "date" ? undefined : timePanel(twelve, adjust, refresh);
  if (calendar) box.append(calendar.root);
  if (time) box.append(time.root);
  box.append(error, options);
  root.replaceChildren(box);
  function resolve(): Selection | undefined {
    options.replaceChildren();
    error.textContent = "";
    if (calendar && !calendar.valid()) {
      const { min, max } = bounds(s);
      error.textContent =
        t("Enter a valid year", "请输入有效年份") +
        " (" +
        min.slice(0, 4) +
        "–" +
        max.slice(0, 4) +
        ")";
      return;
    }
    if (s.mode !== "time" && !validDay(day, s)) {
      error.textContent = t(
        "Select a date within the allowed range.",
        "请选择范围内的日期。",
      );
      return;
    }
    if (s.mode === "date") return { mode: "date", date: day };
    const clock = time!.read();
    if (!clock) {
      error.textContent = twelve
        ? t(
            "Use hours 01–12 and minutes 00–59.",
            "小时范围为 01–12，分钟范围为 00–59。",
          )
        : t(
            "Use hours 00–23 and minutes 00–59.",
            "小时范围为 00–23，分钟范围为 00–59。",
          );
      return;
    }
    if (s.mode === "time") return { mode: "time", time: clock };
    const zone = s.zone,
      wall = day + "T" + clock;
    const { at, choices, gap } = resolveWall(zone, wall, prior);
    if (at === undefined || choices.length > 1) {
      error.textContent = gap
        ? t(
            "This local time was skipped. Choose a valid time.",
            "该当地时间因时区切换被跳过，请选择有效时间。",
          )
        : t(
            "This time occurs twice. Choose the UTC offset.",
            "该时间出现两次，请选择 UTC 偏移。",
          );
      for (const ms of choices) {
        const local = zone.wall(ms);
        if (!validDay(local.slice(0, 10), s)) continue;
        const clockText = clockLabel({
          hour: +local.slice(11, 13),
          minute: +local.slice(14, 16),
        });
        const alt = local.startsWith(day)
          ? clockText
          : dateText(civilDate(local), zh()) + " " + clockText;
        const b = button(
          (gap ? alt + " · " : "") + "UTC" + offsetLabel(zone.offset(ms)),
          () => write({ mode: "datetime", at: ms }),
        );
        b.classList.toggle("primary", ms === at);
        b.setAttribute("aria-pressed", String(ms === at));
        options.append(b);
      }
    }
    if (at !== undefined) {
      prior = at;
      return { mode: "datetime", at };
    }
  }
  function refresh() {
    value = resolve();
    change(value);
  }
  function load(local: string, at?: number) {
    prior = at === undefined ? undefined : minuteFloor(at);
    day = local.slice(0, 10);
    calendar?.select(day);
    time?.write(local.slice(-5));
    refresh();
  }
  function write(v: Selection) {
    if (s.mode !== v.mode) throw Error("Unexpected picker mode");
    if (v.mode === "datetime" && s.mode === "datetime")
      load(s.zone.wall(v.at), v.at);
    else if (v.mode === "date") load(v.date);
    else if (v.mode === "time") load(v.time);
  }
  function adjust(n: number) {
    const next = value && step(s, value, n);
    if (next) write(next);
  }
  load(
    s.mode === "time" && !s.value ? "00:00" : s.value,
    s.mode === "datetime" ? s.at : undefined,
  );
  return {
    read: () => value,
    reset: () => write(current(s)),
    dispose() {
      time?.stop();
      box.remove();
    },
  };
}

export function modal(
  root: HTMLElement,
  s: Source,
  commit: (value: Selection) => void,
  display: ClockDisplay,
  heading = title(s.mode),
) {
  const dialog = $("date-dialog"),
    ok = $("date-apply"),
    reset = $("date-reset");
  const caption = title(s.mode);
  $("date-title").textContent = heading;
  const picker = content(root, s, caption, display, (value) => {
    ok.disabled = !value;
  });
  reset.disabled = false;
  reset.textContent = resetLabel(s);
  reset.onclick = picker.reset;
  ok.onclick = () => {
    const value = picker.read();
    if (!value || !dialog.open) return;
    dialog.close();
    commit(value);
  };
  dialog.onkeydown = (e) => {
    if (
      e.key === "Enter" &&
      !e.isComposing &&
      (e.target instanceof HTMLInputElement || e.target === $("date-title"))
    ) {
      e.preventDefault();
      ok.click();
    }
  };
  return () => {
    picker.dispose();
    dialog.onkeydown = ok.onclick = reset.onclick = null;
  };
}

// The parent holds only committed values. Reopen from the latest summary,
// including host corrections such as meeting alignment and linked dates.
export function field(
  openPicker: Ports["openPicker"],
  trigger: HTMLButtonElement,
  source: Source &
    ({ mode: "time" | "date" } | { mode: "datetime"; at: number }),
  label: string,
  format: (v: Selection) => string,
  change: (v: Selection) => void,
) {
  trigger.classList.add("picker-trigger");
  trigger.setAttribute("aria-controls", "date-dialog");
  trigger.setAttribute("aria-haspopup", "dialog");
  let value: Selection | undefined;
  function write(v: Selection) {
    if (v.mode !== source.mode) throw Error("Unexpected picker mode");
    if (v.mode === "datetime" && source.mode === "datetime") {
      source.at = v.at;
      source.value = source.zone.wall(v.at);
    } else if (v.mode === "date") source.value = v.date;
    else if (v.mode === "time") source.value = v.time;
    value =
      source.mode === "time" || validDay(source.value.slice(0, 10), source)
        ? v
        : undefined;
    trigger.textContent = value
      ? format(value)
      : t("Check Input", "请检查输入");
    trigger.setAttribute("aria-label", label + " · " + trigger.textContent);
    trigger.setAttribute("aria-invalid", String(!value));
  }
  if (source.mode === "time") write({ mode: "time", time: source.value });
  else if (source.mode === "date") write({ mode: "date", date: source.value });
  else write({ mode: "datetime", at: source.at });
  trigger.onclick = () =>
    openPicker(
      source,
      (v) => {
        write(v);
        change(v);
      },
      () => trigger,
      label,
    );
  return {
    read: () => value,
    write,
    dispose() {
      trigger.onclick = null;
    },
  };
}
