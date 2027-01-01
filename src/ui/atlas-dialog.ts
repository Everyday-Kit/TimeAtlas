import { svg, t } from "./dom";
import { el } from "./elements";

export function closeIcon() {
  const icon = svg("svg", {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": 1.8,
    "stroke-linecap": "round",
    "aria-hidden": true,
  });
  icon.append(svg("path", { d: "m6 6 12 12M18 6 6 18" }));
  return icon;
}

// Shared, accessible placeholder for lazily loaded dialog content.
export function showDialogStatus(
  container: HTMLElement,
  kind: "loading" | "calculating" | "error" = "loading",
) {
  const status = document.createElement("div");
  status.className = "atlas-dialog-status";
  status.setAttribute("role", kind === "error" ? "alert" : "status");
  status.textContent =
    kind === "loading"
      ? t("Loading…", "加载中…")
      : kind === "error"
        ? t("Close and retry.", "请关闭后重试。")
        : t("Calculating…", "计算中…");
  container.replaceChildren(status);
  return status;
}

export type DialogPreset = {
  size?: "normal" | "wide" | "tool";
  closeButton?: boolean;
  /** Explicit dialogs route cancel to the feature, never to implicit dismissal. */
  dismiss?: "outside" | "escape" | "explicit";
};

type Options = DialogPreset & {
  id: string;
  title: string | HTMLHeadingElement;
  header?: boolean;
  left?: HTMLElement[];
  right?: HTMLElement[];
};
export type AtlasDialog = ReturnType<typeof createDialog>;

/** Adopt trusted template slots in place or create a detached, single-use shell.
 * Moving existing nodes keeps IDs, form state and listeners intact. */
export function createDialog(options: Options, element = el("dialog")) {
  const {
    id,
    title,
    size = "normal",
    dismiss = "outside",
    left,
    right,
  } = options;
  element.id = id;
  element.classList.add("atlas-dialog");
  element.dataset.size = size;
  const body =
    element.querySelector<HTMLElement>(":scope > .atlas-dialog-body") ??
    el("div", "", "atlas-dialog-body");
  if (!body.parentElement) element.append(body);
  const heading = typeof title === "string" ? el("h2", title) : title;
  heading.id ||= id.replace(/-dialog$/, "") + "-title";
  heading.tabIndex = -1;
  heading.autofocus = true;
  element.setAttribute("aria-labelledby", heading.id);
  let close: HTMLButtonElement | undefined;
  if (options.header === false) {
    // Retain an accessible name and a non-input initial focus target.
    heading.classList.add("atlas-dialog-hidden-title");
    element.prepend(heading);
  } else {
    const header = el("div", "", "atlas-dialog-header");
    header.append(heading);
    if (options.closeButton !== false && dismiss !== "explicit") {
      close = el("button", "", "atlas-btn atlas-dialog-x");
      close.type = "button";
      close.dataset.dialogClose = "";
      close.append(closeIcon());
      header.append(close);
    }
    element.prepend(header);
  }
  function localize() {
    if (!close) return;
    close.title = t("Close", "关闭");
    close.setAttribute("aria-label", close.title);
  }
  localize();
  let footer = element.querySelector<HTMLElement>(":scope > [data-footer]");
  if (left?.length || right?.length) {
    footer ??= el("div");
    for (const items of [left, right]) {
      if (!items?.length) continue;
      if (items.length === 1) footer.append(...items);
      else {
        const group = el("div", "", "atlas-footer-group");
        group.append(...items);
        footer.append(group);
      }
    }
    element.append(footer);
  }
  if (footer) {
    footer.classList.add("atlas-fixed-footer");
    if (left?.length || footer.dataset.footer === "split")
      footer.classList.add("atlas-footer-split");
  }
  return { element, heading, body, footer, dismiss, localize };
}
