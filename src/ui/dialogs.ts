import { $, type DialogId } from "./dom";
import { createDialog, type AtlasDialog } from "./atlas-dialog";
import { createDialogManager } from "./dialog-manager";
export { closeIcon, showDialogStatus, createDialog } from "./atlas-dialog";
export { closeDialog, dialogSignal } from "./dialog-manager";

export function mountDialogs(signal: AbortSignal) {
  const manager = createDialogManager(signal);
  const shells = new WeakMap<HTMLDialogElement, AtlasDialog>();
  function adopt(root: ParentNode) {
    for (const element of root.querySelectorAll("dialog")) {
      const { id } = element;
      const shell = createDialog(
        {
          id,
          title: element.querySelector<HTMLHeadingElement>(":scope > h2")!,
          closeButton: id !== "remove-dialog",
          dismiss:
            id === "location-review-dialog"
              ? "explicit"
              : ["remove-dialog", "reset-dialog", "backup-dialog"].includes(id)
                ? "escape"
                : "outside",
          size:
            id === "events-dialog" || id === "duration-dialog"
              ? "tool"
              : "normal",
        },
        element,
      );
      shells.set(element, shell);
    }
  }
  adopt(document);
  function openDialog(
    target: DialogId | AtlasDialog,
    returnTo?: () => HTMLElement | null,
  ) {
    return manager.open(
      typeof target === "string" ? shells.get($(target))! : target,
      returnTo,
    );
  }
  function insertDialogs(html: string) {
    const template = document.createElement("template");
    template.innerHTML = html;
    adopt(template.content);
    document.body.append(template.content);
  }
  return { openDialog, insertDialogs };
}
