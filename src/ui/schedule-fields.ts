import type { Schedule } from "../domain/calendar";
import type { Ports } from "./ports";
import { $, t, zh } from "./dom";
import { dropdown } from "./dropdown";
import { timeError, inlineTime } from "./picker-panels";

export function scheduleFields(
  pr: Schedule,
  twelve: boolean,
  clockLabel: Ports["clockLabel"],
) {
  const start = inlineTime(twelve, validate, "work-start");
  const end = inlineTime(twelve, validate, "work-end");
  start.setMinutes(pr.start);
  end.setMinutes(pr.end);
  $("work-start").replaceChildren(start.root);
  $("work-end").replaceChildren(end.root);
  function validate() {
    const a = start.minutes(),
      b = end.minutes();
    const message =
      a === undefined || b === undefined
        ? timeError(twelve)
        : a === b
          ? t("Work start and end times must differ.", "上下班时间不能相同。")
          : "";
    $("work-error").textContent = message;
    $("profile-save").disabled = !!message;
  }

  const from = $("contact-start"),
    until = $("contact-end"),
    all = $("contact-all-day");
  from.value = String(pr.contactStart);
  until.value = String(pr.contactEnd);
  all.checked = pr.contactAllDay ?? false;
  const choice = (n: number) => ({
    value: String(n),
    label: clockLabel({ hour: Math.floor(n / 60), minute: n % 60 }),
  });
  const slots = Array.from({ length: 48 }, (_, i) => choice(i * 30));
  function link(control: HTMLButtonElement, other: HTMLButtonElement) {
    const items = slots.map((item) => ({
      ...item,
      disabled: !all.checked && item.value === other.value,
    }));
    // Only this endpoint's current off-grid minute survives as an extra option.
    const n = +control.value;
    if (n % 30)
      items.splice(Math.ceil(n / 30), 0, { ...choice(n), disabled: false });
    control.setAttribute(
      "aria-label",
      control.labels![0]!.querySelector(zh() ? ".zh" : ".en")!.textContent!,
    );
    dropdown(control, items, control.value, { width: "fit" });
    control.disabled = all.checked;
    control.setAttribute("aria-disabled", String(all.checked));
  }
  function sync() {
    link(from, until);
    link(until, from);
    $("contact-overnight").textContent =
      !all.checked && +until.value < +from.value ? t("Overnight", "跨夜") : "";
  }
  from.onchange = until.onchange = all.onchange = sync;
  sync();
  validate();
  return () => ({
    start: start.minutes() ?? NaN,
    end: end.minutes() ?? NaN,
    contactStart: +from.value,
    contactEnd: +until.value,
    contactAllDay: all.checked,
  });
}
