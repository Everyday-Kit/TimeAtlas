import { dialogSignal } from "./dialog-manager";
import { controlIcon, svg } from "./dom";
import { el } from "./elements";
import { placement, type PanelSize } from "./dropdown-placement";

type Icon = () => SVGElement;
type Choice = {
  icon?: Icon;
  value: string;
  label: string;
  disabled?: boolean;
  short?: string;
};
type Settings = PanelSize & {
  input?: HTMLInputElement;
  divider?: boolean;
  icon?: Icon;
  compact?: boolean;
};
function decoration(factory: Icon) {
  const icon = factory();
  icon.classList.add("drop-icon");
  icon.setAttribute("aria-hidden", "true");
  icon.setAttribute("focusable", "false");
  return icon;
}
let dismiss: (() => void) | undefined;

function chevron() {
  const icon = controlIcon({
    width: 18,
    height: 18,
    "stroke-linejoin": "round",
  });
  icon.append(svg("path", { d: "m6 9 6 6 6-6" }));
  const end = el("span", "", "drop-end");
  end.append(icon);
  return end;
}

// Keep the machine value on a real button. Only an explicit selection
// dispatches change, so host refreshes never commit a draft.
export function dropdown(
  trigger: HTMLButtonElement,
  items: Choice[],
  value: string,
  settings: Settings = {},
) {
  const { input } = settings;
  const anchor = input ? input.parentElement! : trigger;
  const caption = el("span", "", "drop-caption");
  trigger.type = "button";
  anchor.classList.add("atlas-drop");
  anchor.classList.toggle("drop-divided", !!input || !!settings.divider);
  anchor.classList.toggle("drop-compact", !!settings.compact);
  if (input) {
    const label = el("label", "", "drop-edit");
    input.before(label);
    label.append(input);
    input.addEventListener("focus", () => input.select());
    // WebKit may blur to body before a button click. Move focus inside
    // the combo first, so focusout cannot commit pending free text.
    trigger.onpointerdown = () => {
      if (!input.disabled && !trigger.disabled)
        trigger.focus({ preventScroll: true });
    };
    trigger.classList.add("drop-toggle");
    trigger.replaceChildren(chevron());
  } else trigger.replaceChildren(caption, chevron());
  const control = input ?? trigger;
  control.setAttribute("role", "combobox");
  control.setAttribute("aria-expanded", "false");
  control.setAttribute("aria-haspopup", "listbox");
  if (input) {
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
  }
  const empty = !items.some((i) => !i.disabled);
  trigger.setAttribute("aria-disabled", String(empty));
  function write(next: string, text?: string, icon?: Icon) {
    trigger.value = next;
    const item = items.find((i) => i.value === next);
    const host = input?.parentElement ?? anchor;
    host.querySelector(":scope > .drop-icon")?.remove();
    const factory = icon ?? settings.icon ?? item?.icon;
    if (factory) host.prepend(decoration(factory));
    if (input) input.value = text ?? item?.label ?? input.value;
    else {
      caption.textContent = item?.short ?? item?.label ?? "";
      trigger.title = item?.label ?? "";
      trigger.setAttribute("aria-description", trigger.title);
    }
  }
  write(value);
  let close: ((focus?: boolean) => void) | undefined;
  trigger.onclick = () => (close ? close(true) : open());
  function start(e: KeyboardEvent) {
    if (e.isComposing || e.keyCode === 229 || e.ctrlKey || e.metaKey || empty)
      return;
    const type = !input && e.key.length === 1 && e.key !== " ";
    if (
      type ||
      ["ArrowDown", "ArrowUp"].includes(e.key) ||
      (e.currentTarget === trigger && [" ", "Enter"].includes(e.key))
    ) {
      e.preventDefault();
      e.stopPropagation();
      open(type ? e.key : "");
    }
  }
  trigger.onkeydown = start;
  if (input) input.onkeydown = start;
  function open(prefix = "") {
    if (empty || trigger.disabled || input?.disabled) return;
    dismiss?.();
    const life = new AbortController();
    const { signal } = life,
      capture = { capture: true, signal };
    const dialog = anchor.closest("dialog");
    const panel = el("div", "", "drop-panel");
    panel.id = "atlas-listbox";
    panel.setAttribute("role", "listbox");
    panel.setAttribute("aria-label", control.getAttribute("aria-label") ?? "");
    if (settings.compact) panel.classList.add("drop-compact");
    // Display text can be localized, edited, or equal to an unrelated preset.
    const selected = trigger.value;
    const rows = items.map((item, i) => {
      const row = el("div", item.label);
      if (item.icon) row.prepend(decoration(item.icon));
      row.id = "atlas-choice-" + i;
      row.dataset.value = item.value;
      row.title = item.label;
      row.setAttribute("role", "option");
      row.setAttribute("aria-selected", String(item.value === selected));
      if (item.disabled) row.setAttribute("aria-disabled", "true");
      else row.onclick = () => choose(i);
      return row;
    });
    panel.append(...rows);
    if ("showPopover" in panel) panel.popover = "manual";
    (dialog ?? document.body).append(panel);
    panel.showPopover?.();
    const owner = document.activeElement === input ? input : trigger;
    owner.focus({ preventScroll: true });
    for (const node of new Set([control, trigger])) {
      node.setAttribute("aria-expanded", "true");
      node.setAttribute("aria-controls", panel.id);
    }
    const natural = panel.getBoundingClientRect();
    const style = getComputedStyle(panel);
    const inset = (side: string) =>
      8 + (parseFloat(style.getPropertyValue("--safe-" + side)) || 0);
    const viewport = window.visualViewport;
    let active = items.findIndex((i) => !i.disabled && i.value === selected);
    if (active < 0) active = items.findIndex((i) => !i.disabled);
    function reveal() {
      const row = rows[active]!;
      const top = row.offsetTop,
        bottom = top + row.offsetHeight;
      if (top < panel.scrollTop) panel.scrollTop = top;
      else if (bottom > panel.scrollTop + panel.clientHeight)
        panel.scrollTop = bottom - panel.clientHeight;
    }
    let lastHeight = 0;
    function position() {
      const x = viewport?.offsetLeft ?? 0,
        y = viewport?.offsetTop ?? 0;
      const rect = placement(
        anchor.getBoundingClientRect(),
        {
          left: x + inset("left"),
          top: y + inset("top"),
          right:
            x +
            (viewport?.width ?? document.documentElement.clientWidth) -
            inset("right"),
          bottom: y + (viewport?.height ?? innerHeight) - inset("bottom"),
        },
        natural,
        settings,
      );
      if (
        !rect ||
        !anchor.isConnected ||
        !anchor.getClientRects().length ||
        trigger.disabled ||
        input?.disabled ||
        (dialog && !dialog.open)
      ) {
        close?.();
        return;
      }
      for (const [key, n] of Object.entries(rect))
        panel.style.setProperty(key, n + "px");
      if (rect.height !== lastHeight) {
        if (!lastHeight)
          panel.scrollTop =
            rows[active]!.offsetTop -
            (rect.height - rows[active]!.offsetHeight) / 2;
        lastHeight = rect.height;
        reveal();
      }
    }
    const observer = new ResizeObserver(position);
    const visible = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) close?.();
    });
    close = (focus = false) => {
      life.abort();
      observer.disconnect();
      visible.disconnect();
      panel.remove();
      for (const node of new Set([control, trigger])) {
        node.setAttribute("aria-expanded", "false");
        node.removeAttribute("aria-controls");
        node.removeAttribute("aria-activedescendant");
      }
      dismiss = close = undefined;
      if (focus && owner.isConnected) owner.focus({ preventScroll: true });
    };
    dismiss = close;
    function choose(i: number) {
      const item = items[i]!;
      if (item.disabled || trigger.disabled || input?.disabled || !close)
        return;
      close(true);
      if (item.value === selected && (!input || input.value === item.label))
        return;
      write(item.value);
      trigger.dispatchEvent(new Event("change", { bubbles: true }));
    }
    function move(i: number) {
      if (i < 0 || i >= items.length) return;
      rows[active]!.classList.remove("active");
      active = i;
      rows[i]!.classList.add("active");
      owner.setAttribute("aria-activedescendant", rows[i]!.id);
      reveal();
    }
    let query = "",
      last = 0;
    function search(key: string) {
      const now = performance.now();
      query = (now - last > 750 ? "" : query) + key.toLocaleLowerCase();
      last = now;
      for (let n = 1; n <= items.length; n++) {
        const i = (active + n) % items.length,
          item = items[i]!;
        if (
          !item.disabled &&
          item.label.toLocaleLowerCase().startsWith(query)
        ) {
          move(i);
          break;
        }
      }
    }
    function consume(e: Event) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
    window.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Tab") {
          close?.();
          return;
        }
        if (e.isComposing || e.keyCode === 229 || e.ctrlKey || e.metaKey)
          return;
        if (e.key === "Escape") close?.(true);
        else if (e.key === "Enter" || e.key === " ") choose(active);
        else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
          const dir = e.key === "ArrowDown" || e.key === "Home" ? 1 : -1;
          let i =
            e.key === "Home"
              ? 0
              : e.key === "End"
                ? items.length - 1
                : active + dir;
          while (items[i]?.disabled) i += dir;
          move(i);
        } else if (e.key.length === 1 && !input) search(e.key);
        else {
          if (input) close?.();
          return;
        }
        consume(e);
      },
      capture,
    );
    // Consume the entire outside activation, including a parent backdrop click.
    const outside = (e: Event) =>
      !e.composedPath().includes(panel) && !e.composedPath().includes(trigger);
    window.addEventListener(
      "pointerdown",
      (e) => {
        if (outside(e)) consume(e);
      },
      capture,
    );
    function dismissOutside(e: Event) {
      if (!outside(e)) return;
      consume(e);
      close?.(true);
    }
    // WebKit may omit click on the modal backdrop. Cancel the touch here
    // to prevent a synthesized click reaching the underlying dialog.
    window.addEventListener("touchstart", dismissOutside, {
      ...capture,
      passive: false,
    });
    window.addEventListener("click", dismissOutside, capture);
    panel.onmousedown = (e) => e.preventDefault();
    dialog?.addEventListener(
      "cancel",
      (e) => {
        consume(e);
        close?.(true);
      },
      capture,
    );
    if (dialog)
      dialogSignal(dialog)?.addEventListener("abort", () => close?.(), {
        signal,
      });
    window.addEventListener(
      "scroll",
      (e) => {
        if (e.target !== panel) position();
      },
      capture,
    );
    window.addEventListener("resize", position, { signal });
    viewport?.addEventListener("resize", position, { signal });
    viewport?.addEventListener("scroll", position, { signal });
    window.addEventListener(
      "focusin",
      (e) => {
        if (outside(e) && e.target !== input) close?.();
      },
      capture,
    );
    window.addEventListener("pagehide", () => close?.(), { signal });
    observer.observe(anchor);
    visible.observe(anchor);
    position();
    move(active);
    if (prefix) search(prefix);
  }
  return write;
}

export function yearChoices() {
  return Array.from({ length: 201 }, (_, i) => {
    const value = String(1900 + i);
    return { value, label: value };
  });
}
