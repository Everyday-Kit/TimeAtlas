import { el } from "./elements";
import { t } from "./dom";

type Options = {
  maxMinutes: number;
  compact?: boolean;
  relative?: boolean;
  change: (minutes: number) => void;
};

/** Clamp each component before combining. Minutes never carry into hours. */
export function durationMinutes(hours: string, minutes: string, max: number) {
  const part = (text: string, limit: number) =>
    /^\d+$/.test(text) ? Math.min(Number(text), limit) : 0;
  return Math.min(
    max,
    part(hours, Math.floor(max / 60)) * 60 + part(minutes, 59),
  );
}

/** One edit spans both inputs. Programmatic writes never notify the owner. */
export function inlineDuration(
  alignment: "left" | "center" | "right",
  { maxMinutes, compact, relative, change }: Options,
) {
  if (!Number.isSafeInteger(maxMinutes) || maxMinutes < 0) throw RangeError();
  const root = el("div", "", "inline-duration");
  root.dataset.durationAlign = alignment;
  if (compact) root.dataset.size = "compact";
  root.setAttribute("role", "group");
  root.setAttribute(
    "aria-label",
    t("Elapsed from Previous Point", "从上一时间点起算"),
  );
  const prefix = el("span");
  prefix.setAttribute("aria-hidden", "true");
  let value: number | undefined,
    dirty = false,
    composing = false;

  function unit(hour: boolean) {
    const label = el("label"),
      input = el("input"),
      suffix = el("span", hour ? "H" : "M");
    input.dataset.part = hour ? "hour" : "minute";
    input.inputMode = "numeric";
    input.autocomplete = "off";
    input.enterKeyHint = "done";
    input.setAttribute(
      "aria-label",
      hour ? t("Hours", "小时") : t("Minutes", "分钟"),
    );
    input.setAttribute(
      "aria-description",
      hour
        ? t("Maximum hours", "最大小时数") + " " + Math.floor(maxMinutes / 60)
        : t("Minutes from 00 to 59", "分钟范围为 00 至 59"),
    );
    suffix.setAttribute("aria-hidden", "true");
    if (hour) label.append(prefix);
    label.append(input, suffix);
    root.append(label);
    // Native label activation can blur the sibling before focusing its
    // target. Transfer directly so a tap on H or M stays in this session.
    label.onmousedown = (e) => {
      if (e.button || composing) return;
      e.preventDefault();
      input.focus();
      input.select();
    };
    input.onfocus = () => input.select();
    input.onclick = () => {
      if (!composing) input.select();
    };
    input.oninput = () => {
      dirty = true;
      resize();
    };
    return input;
  }
  const h = unit(true),
    m = unit(false);
  function resize() {
    // WebKit rounds ch and glyph advances differently at seven digits.
    h.style.width =
      0.5 +
      Math.min(
        Math.max(1, h.value.length),
        String(Math.floor(Math.max(value ?? 0, maxMinutes) / 60)).length,
      ) +
      "ch";
  }
  function setMinutes(n?: number) {
    if (n !== undefined && (!Number.isSafeInteger(n) || n < 0))
      throw RangeError();
    // Absolute anchors may be farther apart than the relative input cap.
    // Display their exact difference until the user actually changes it.
    value = n;
    dirty = false;
    h.value = n === undefined ? "" : String(Math.floor(n / 60));
    m.value = n === undefined ? "" : String(n % 60).padStart(2, "0");
    h.placeholder = n === undefined ? "—" : "";
    root.classList.toggle("duration-unknown", n === undefined);
    resize();
  }
  function commit() {
    if (!dirty || !root.isConnected || h.disabled) return;
    const original = value;
    if (
      original === undefined &&
      ![h, m].some((input) => /^\d+$/.test(input.value))
    ) {
      setMinutes();
      return;
    }
    if (
      original !== undefined &&
      original > maxMinutes &&
      /^\d+$/.test(h.value) &&
      /^\d+$/.test(m.value) &&
      +h.value === Math.floor(original / 60) &&
      +m.value === original % 60
    ) {
      setMinutes(original);
      return;
    }
    const next = durationMinutes(h.value, m.value, maxMinutes);
    setMinutes(next);
    if (original !== next) change(next);
  }
  root.addEventListener("compositionstart", () => (composing = true));
  root.addEventListener("compositionend", () => (composing = false));
  root.onkeydown = (event) => {
    if (composing || event.isComposing || event.keyCode === 229) return;
    if (event.key !== "Enter" && event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Escape") setMinutes(value);
    (event.target as HTMLInputElement).blur();
  };
  root.addEventListener("focusout", (e) => {
    if (root.contains(e.relatedTarget as Node | null)) return;
    composing = false;
    commit();
  });
  function setRelative(linked: boolean) {
    prefix.textContent = linked ? "+" : "";
    root.setAttribute(
      "aria-description",
      linked
        ? t("Linked to the previous point.", "已关联上一时间点。")
        : t(
            "Editing the duration links the endpoint.",
            "修改时长后将关联上一时间点。",
          ),
    );
  }
  setRelative(!!relative);
  setMinutes();
  return {
    root,
    setMinutes,
    setRelative,
    minutes: () => value,
    setDisabled(disabled: boolean) {
      if (disabled) setMinutes(value);
      h.disabled = m.disabled = disabled;
    },
  };
}
