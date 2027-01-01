import { eyeIcon } from "./event-icon";
import { el, button } from "./elements";
import { t, zh } from "./dom";
import type { Ports } from "./ports";
import { createDialog, closeDialog, showDialogStatus } from "./dialogs";
import type { EventRow } from "../domain/events-model";

export function openEventEducation(
  openDialog: Ports["openDialog"],
  event: EventRow,
  title: string,
  trigger: HTMLButtonElement,
  signal: AbortSignal,
  visibility: () => void,
) {
  if (signal.aborted || document.getElementById("event-education-dialog")) return;
  const back = button(t("Back", "返回"), () => closeDialog(shell.element));
  const next = button(t("Local Visibility", "当地可见性"), () => {
    closeDialog(shell.element);
    if (!signal.aborted) visibility();
  });
  next.prepend(eyeIcon());
  next.classList.add("primary");
  const shell = createDialog({
    id: "event-education-dialog", title, size: "wide", left: [back], right: [next],
  });
  const content = shell.body;
  document.body.append(shell.element);
  const session = openDialog(shell, () => trigger);
  session.addEventListener("abort", () => shell.element.remove(), { once: true });
  // Keep the modal shell responsive; the independently cached content is loaded only on demand.
  function loadContent() {
    showDialogStatus(content);
    import("./event-education-content").then(({ education, eventDiagram }) => {
      if (session.aborted || signal.aborted) return;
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
      if (session.aborted || signal.aborted) return;
      content.replaceChildren(button(t("Loading Failed · Retry", "加载失败 · 重试"), loadContent));
    });
  }
  loadContent();
}
