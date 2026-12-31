import type { Schedule } from "../domain/calendar";
import type { Ports } from "./ports";
import { $, t, zh } from "./dom";
import { dropdown } from "./dropdown";
import { timeError, timePanel } from "./picker-panels";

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

function inlineTimeInput(
  host: HTMLElement,
  value: number,
  twelve: boolean,
  change: () => void,
) {
  const panel = timePanel(twelve, undefined, change);
  panel.setMinutes(value);
  for (const input of panel.root.querySelectorAll("input")) {
    input.id = host.id + "-" + input.dataset.part;
    input.addEventListener("focus", () => revealInput(input));
  }
  host.replaceChildren(panel.root);
  return panel.minutes;
}

export function scheduleFields(
  pr: Schedule,
  twelve: boolean,
  clockLabel: Ports["clockLabel"],
) {
  const start = inlineTimeInput($("work-start"), pr.start, twelve, validate);
  const end = inlineTimeInput($("work-end"), pr.end, twelve, validate);
  function validate() {
    const a = start(),
      b = end();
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
    start: start() ?? NaN,
    end: end() ?? NaN,
    contactStart: +from.value,
    contactEnd: +until.value,
    contactAllDay: all.checked,
  });
}
