import type { Schedule } from "../domain/calendar";
import type { Ports } from "./ports";
import { $, svg, t, zh } from "./dom";
import { dropdown } from "./dropdown";
import { timeError, inlineTime } from "./picker-panels";

function overnight(hint: HTMLElement, show: boolean) {
  if (!show) {
    hint.replaceChildren();
    return;
  }
  if (hint.hasChildNodes()) return;
  const moon = svg("svg", {
    width: 15,
    height: 15,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": 1.8,
    "stroke-linejoin": "round",
    "aria-hidden": true,
  });
  moon.append(
    svg("path", { d: "M20.8 13.5A9 9 0 0 1 10.5 3.2a9 9 0 1 0 10.3 10.3Z" }),
  );
  hint.replaceChildren(moon, t("Overnight", "跨夜"));
}

export function scheduleFields(
  pr: Schedule,
  twelve: boolean,
  clockLabel: Ports["clockLabel"],
) {
  const mode = twelve ? "12-time-center" : "24-center";
  const start = inlineTime(mode, validate, { id: "work-start" });
  const end = inlineTime(mode, validate, { id: "work-end" });
  start.setMinutes(pr.start);
  end.setMinutes(pr.end);
  $("work-start").replaceChildren(start.root);
  $("work-end").replaceChildren(end.root);
  const workAll = $("work-all-day");
  workAll.checked = pr.workAllDay ?? false;
  // Keep a restorable interval even if All Day is selected mid-edit.
  let previousStart = pr.start,
    previousEnd = pr.end;
  function validate() {
    const a = start.minutes(),
      b = end.minutes();
    const valid = a !== undefined && b !== undefined && a !== b;
    if (valid) {
      previousStart = a;
      previousEnd = b;
    }
    const workError =
      valid || workAll.checked
        ? ""
        : a === undefined || b === undefined
          ? timeError(twelve)
          : t("Work start and end times must differ.", "上下班时间不能相同。");
    const contactError =
      !all.checked && from.value === until.value
        ? t(
            "Contact start and end times must differ.",
            "可联系起止时间不能相同。",
          )
        : "";
    const equal = !workAll.checked && a !== undefined && a === b;
    for (const group of [$("work-start"), $("work-end")])
      group.setAttribute("aria-invalid", String(equal));
    for (const control of [from, until])
      control.setAttribute("aria-invalid", String(!!contactError));
    $("work-error").textContent = workError;
    $("contact-error").textContent = contactError;
    $("profile-save").disabled = !!(workError || contactError);
    overnight($("work-overnight"), !workAll.checked && valid && a > b);
    overnight(
      $("contact-overnight"),
      !all.checked && +until.value < +from.value,
    );
  }
  function syncWork() {
    if (workAll.checked) {
      start.setMinutes(previousStart);
      end.setMinutes(previousEnd);
    }
    start.setDisabled(workAll.checked);
    end.setDisabled(workAll.checked);
  }
  workAll.onchange = () => {
    syncWork();
    validate();
  };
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
  function syncContact() {
    link(from, until);
    link(until, from);
    validate();
  }
  from.onchange = until.onchange = all.onchange = syncContact;
  $("work-overnight").replaceChildren();
  $("contact-overnight").replaceChildren();
  syncWork();
  syncContact();
  return () => ({
    start: start.minutes() ?? NaN,
    end: end.minutes() ?? NaN,
    workAllDay: workAll.checked,
    contactStart: +from.value,
    contactEnd: +until.value,
    contactAllDay: all.checked,
  });
}
