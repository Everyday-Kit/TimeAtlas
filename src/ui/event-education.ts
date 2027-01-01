import { eyeIcon } from "./event-icon";
import { el, button } from "./elements";
import { svg, t, zh } from "./dom";
import { showDialogStatus } from "./dialogs";
import type { EventRow } from "../domain/events-model";

export function openEventEducation(
  event: EventRow,
  title: string,
  trigger: HTMLButtonElement,
  signal: AbortSignal,
  visibility: () => void,
) {
  if (signal.aborted || document.getElementById("event-education-dialog")) return;
  const dialog = el("dialog", "", "atlas-dialog");
  dialog.id = "event-education-dialog";
  dialog.setAttribute("aria-labelledby", "event-education-title");
  const header = el("div", "", "atlas-dialog-header");
  const heading = el("h2", title);
  heading.id = "event-education-title";
  heading.tabIndex = -1;
  heading.setAttribute("autofocus", "");
  const close = button("", () => dialog.close(), t("Close", "关闭"));
  close.classList.add("atlas-dialog-x");
  const x = svg("svg", { viewBox: "0 0 24 24", width: 20, height: 20, fill: "none", stroke: "currentColor", "stroke-width": 1.8, "stroke-linecap": "round", "aria-hidden": true });
  x.append(svg("path", { d: "m6 6 12 12M18 6 6 18" }));
  close.append(x);
  header.append(heading, close);
  const content = el("div", "", "atlas-dialog-body");
  // Keep the modal shell responsive; the independently cached content is loaded only on demand.
  function loadContent() {
    showDialogStatus(content);
    import("./event-education-content").then(({ education, eventDiagram }) => {
      if (!dialog.open || signal.aborted) return;
      content.replaceChildren();
      const figure = el("figure", "", "event-education-figure");
      figure.append(eventDiagram(event), el("figcaption", t("Conceptual illustration · Not to scale or a local prediction", "原理示意 · 非实际比例或当地预测")));
      content.append(figure);
      const info = education(event);
      const sections = [
        [t("What Is It?", "这是什么？"), info.what],
        [t("Why Observe It?", "为什么值得观测？"), info.value],
        [t("How to Observe", "如何观测？"), info.how],
        [t("Things to Know", "注意事项"), info.caution],
      ] as const;
      for (const [i, [name, copy]] of sections.entries()) {
        const section = el("section");
        if (i === 3 && event.type === "solar") section.classList.add("event-education-safety");
        section.append(el("h3", name), el("p", copy[zh() ? 1 : 0]));
        content.append(section);
      }
    }).catch(() => {
      if (!dialog.open || signal.aborted) return;
      content.replaceChildren(button(t("Loading Failed · Retry", "加载失败 · 重试"), loadContent));
    });
  }
  const footer = el("div", "", "atlas-fixed-footer");
  const back = button(t("Back", "返回"), () => dialog.close());
  let go = false;
  const next = button(t("Local Visibility", "当地可见性"), () => {
    go = true;
    dialog.close();
  });
  next.prepend(eyeIcon());
  next.classList.add("primary");
  footer.append(back, next);
  dialog.append(header, content, footer);
  const abort = () => { if (dialog.open) dialog.close(); dialog.remove(); };
  signal.addEventListener("abort", abort, { once: true });
  dialog.addEventListener("close", () => {
    signal.removeEventListener("abort", abort);
    dialog.remove();
    if (signal.aborted) return;
    if (go) visibility();
    else if (trigger.isConnected) trigger.focus({ preventScroll: true });
  }, { once: true });
  document.body.append(dialog);
  dialog.showModal();
  heading.focus({ preventScroll: true });
  loadContent();
}
