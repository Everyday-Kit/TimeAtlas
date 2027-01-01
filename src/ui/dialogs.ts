import { $, type DialogId } from "./dom";
import {
  createDialog,
  type AtlasDialog,
  type DialogPreset,
} from "./atlas-dialog";
import { createDialogManager } from "./dialog-manager";
export { closeIcon, showDialogStatus, createDialog } from "./atlas-dialog";
export { closeDialog, dialogSignal } from "./dialog-manager";

// Only exceptions live here. New templates inherit the date picker's defaults.
const presets: Partial<Record<DialogId, DialogPreset>> = {
  "location-review-dialog": { dismiss: "explicit" },
  "remove-dialog": { dismiss: "escape", closeButton: false },
  "reset-dialog": { dismiss: "escape" },
  "backup-dialog": { dismiss: "escape" },
  "events-dialog": { size: "tool" },
  "duration-dialog": { size: "tool" },
};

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
          ...presets[id as DialogId],
        },
        element,
      );
      shells.set(element, shell);
    }
  }
  adopt(document);
  // Only unmounted root requests compete. Mounted dialogs and their children
  // already have session signals. Never cancel a shared import or CSS promise.
  let generation = 0;
  const occupied = () => !!document.querySelector("dialog[open]");
  function requestRoot() {
    const ticket = ++generation;
    return () => ticket === generation && !signal.aborted && !occupied();
  }
  function openDialog(
    target: DialogId | AtlasDialog,
    returnTo?: () => HTMLElement | null,
  ) {
    // A synchronous root (including Settings) wins even if closed before
    // the pending module settles. Child opens leave their parent intact.
    if (!occupied()) generation++;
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
  return { openDialog, insertDialogs, requestRoot };
}
