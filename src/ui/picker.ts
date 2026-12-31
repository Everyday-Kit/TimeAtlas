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
import { calendarPanel, timePanel, quickPanel } from "./picker-panels";
import { $, t, zh } from "./dom";
import { el, button } from "./elements";

type Change = (value: Selection | undefined) => void;
const resetLabel = (s: Source) =>
  s.mode === "date" ? t("Today", "今天") : t("Now", "现在");
export const title = (mode: Source["mode"]) =>
  mode === "date"
    ? t("Select Date", "选择日期")
    : mode === "time"
      ? t("Select Time", "选择时间")
      : t("Select Date and Time", "选择日期与时间");

// A local draft keeps intermediate text. An explicit host write replaces it without echoing a change.
function content(root: HTMLElement, s: Source, label: string, change: Change) {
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
    s.mode === "date" ? undefined : timePanel(adjust, () => refresh());
  const quick = quickPanel(s.mode, adjust);
  if (calendar) box.append(calendar.root);
  if (time) box.append(time.root);
  box.append(quick.root, error, options);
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
      error.textContent = t(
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
        const alt = local.startsWith(day)
          ? local.slice(11)
          : dateText(civilDate(local), zh()) + " " + local.slice(11);
        const b = button(
          (gap ? alt + " · " : "") + "UTC" + offsetLabel(zone.offset(ms)),
          () => write({ mode: "datetime", at: ms }, true),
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
  function refresh(notify = true) {
    value = resolve();
    // Use native form validity for embedded forms as well as host callbacks.
    const validator = box.querySelector("input");
    validator?.setCustomValidity(
      value ? "" : error.textContent || t("Check Input", "请检查输入"),
    );
    quick.enable((n) => !!value && !!step(s, value, n));
    if (notify) change(value);
  }
  function load(local: string, at?: number, notify = false) {
    prior = at === undefined ? undefined : minuteFloor(at);
    day = local.slice(0, 10);
    calendar?.select(day);
    time?.write(local.slice(-5));
    refresh(notify);
  }
  function write(v: Selection, notify = false) {
    if (s.mode !== v.mode) throw Error("Unexpected picker mode");
    if (v.mode === "datetime" && s.mode === "datetime")
      load(s.zone.wall(v.at), v.at, notify);
    else if (v.mode === "date") load(v.date, undefined, notify);
    else if (v.mode === "time") load(v.time, undefined, notify);
  }
  function adjust(n: number) {
    const next = value && step(s, value, n);
    if (next) write(next, true);
  }
  load(s.value, s.mode === "datetime" ? s.at : undefined);
  return {
    read: () => value,
    write,
    reset: () => write(current(s), true),
    stop: () => time?.stop(),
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
) {
  const dialog = $("date-dialog"),
    ok = $("date-apply"),
    reset = $("date-reset");
  const caption = title(s.mode);
  if (!$("date-title").textContent) $("date-title").textContent = caption;
  const picker = content(root, s, caption, (value) => {
    ok.disabled = !value;
  });
  ok.disabled = !picker.read();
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

export function inline(
  root: HTMLElement,
  s: Source,
  label: string,
  change: Change,
) {
  const picker = content(root, s, label, change);
  const reset = button(resetLabel(s), picker.reset);
  reset.classList.add("picker-reset");
  root.append(reset);
  return {
    ...picker,
    dispose() {
      picker.dispose();
      reset.remove();
    },
  };
}

// Compact hosts keep the summary visible while the editor expands in normal flow.
export function field(
  trigger: HTMLButtonElement,
  s: Source,
  label: string,
  format: (v: Selection) => string,
  change: Change,
) {
  const root = el("div", "", "picker-inline");
  root.hidden = true;
  root.id = trigger.id + "-panel";
  const pair = trigger.closest(".atlas-time-pair");
  (pair ?? trigger).after(root);
  trigger.classList.add("picker-trigger");
  trigger.setAttribute("aria-controls", root.id);
  trigger.setAttribute("aria-expanded", "false");
  function summary(v: Selection | undefined) {
    trigger.textContent = v ? format(v) : t("Check Input", "请检查输入");
    trigger.setAttribute("aria-label", label + " · " + trigger.textContent);
    trigger.setAttribute("aria-invalid", String(!v));
  }
  const picker = inline(root, s, label, (v) => {
    summary(v);
    change(v);
  });
  summary(picker.read());
  trigger.onclick = () => {
    const open = root.hidden;
    if (!open && !picker.read()) return;
    if (open && pair)
      for (const b of pair.querySelectorAll<HTMLButtonElement>(
        "button[aria-expanded=true][aria-invalid=false]",
      ))
        b.click();
    root.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
    if (open) root.scrollIntoView({ block: "nearest" });
    else picker.stop();
  };
  return {
    read: picker.read,
    write(v: Selection) {
      picker.write(v);
      summary(picker.read());
    },
    dispose() {
      trigger.onclick = null;
      picker.dispose();
      root.remove();
    },
  };
}
