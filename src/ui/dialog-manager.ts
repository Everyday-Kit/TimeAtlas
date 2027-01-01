import type { AtlasDialog } from "./atlas-dialog";

type Trigger = () => HTMLElement | null;
type Session = {
  shell: AtlasDialog;
  restore: Trigger;
  parentScroll: number;
  controller: AbortController;
  close: () => void;
};
const active = new WeakMap<HTMLDialogElement, Session>();

export function dialogSignal(dialog: HTMLDialogElement) {
  return active.get(dialog)?.controller.signal;
}

/** Finish synchronously before a commit callback may open another dialog. */
export function closeDialog(dialog: HTMLDialogElement) {
  active.get(dialog)?.close();
}

/** Native modal order is authoritative. Each open owns only its stack suffix. */
export function createDialogManager(lifetime: AbortSignal) {
  const stack: Session[] = [];
  const top = () => stack.at(-1);
  let generation = 0;
  let unlock: (() => void) | undefined;
  function lock() {
    const body = document.body.style;
    const { top, left } = body;
    const x = window.scrollX,
      y = window.scrollY;
    body.top = -y + "px";
    body.left = -x + "px";
    document.documentElement.classList.add("atlas-modal-open");
    return () => {
      body.top = top;
      body.left = left;
      document.documentElement.classList.remove("atlas-modal-open");
      window.scrollTo({ left: x, top: y, behavior: "instant" });
    };
  }

  // Native close is queued and removing a dialog need not fire it at all.
  // Watch only the open elements and their ancestor chains, not panel renders.
  const observer = new MutationObserver(reconcile);
  function watch() {
    observer.disconnect();
    for (const {
      shell: { element },
    } of stack) {
      observer.observe(element, {
        attributes: true,
        attributeFilter: ["open"],
      });
      for (let p = element.parentElement; p; p = p.parentElement)
        observer.observe(p, {
          childList: true,
          ...(p instanceof HTMLDialogElement
            ? { attributes: true, attributeFilter: ["open"] }
            : {}),
        });
    }
  }
  function reconcile() {
    stack
      .find(({ shell: { element } }) => !element.open || !element.isConnected)
      ?.close();
  }
  function finish(session: Session) {
    const index = stack.indexOf(session);
    if (index < 0) return;
    for (const entry of stack.splice(index).reverse()) {
      const dialog = entry.shell.element;
      active.delete(dialog);
      if (dialog.open) dialog.close();
      entry.controller.abort();
    }
    watch();
    if (!stack.length) {
      unlock?.();
      unlock = undefined;
    }
    if (lifetime.aborted) return;
    const owner = top();
    const restore = () => {
      const target = session.restore();
      if (
        target?.isConnected &&
        (!owner || owner.shell.element.contains(target))
      )
        target.focus({ preventScroll: true });
      if (owner && (!target || document.activeElement !== target))
        owner.shell.heading.focus({ preventScroll: true });
      // Native focus restoration may scroll an inert parent before our own
      // preventScroll focus runs. Keep the viewport at the point of entry.
      if (owner && owner.shell.body.scrollTop !== session.parentScroll)
        owner.shell.body.scrollTop = session.parentScroll;
      return target;
    };
    const target = restore();
    const closedAt = generation;
    // A commit can replace its own trigger (for example, a duration row).
    // Resolve again only if that node disappeared and focus has not moved on.
    if (target?.isConnected && owner)
      queueMicrotask(() => {
        if (
          generation === closedAt &&
          owner === top() &&
          !target.isConnected &&
          document.activeElement === document.body
        )
          restore();
      });
  }
  lifetime.addEventListener("abort", () => stack[0]?.close(), { once: true });
  window.addEventListener(
    "dwk-language",
    () => {
      for (const { shell } of stack) shell.localize();
    },
    { signal: lifetime },
  );

  function open(shell: AtlasDialog, returnTo?: Trigger) {
    lifetime.throwIfAborted();
    reconcile();
    const { element, heading, body, dismiss } = shell;
    const existing = dialogSignal(element);
    if (existing) return existing;
    const trigger = document.activeElement;
    const controller = new AbortController(),
      signal = controller.signal;
    const session: Session = {
      shell,
      controller,
      parentScroll: top()?.shell.body.scrollTop ?? 0,
      restore:
        returnTo ?? (() => (trigger instanceof HTMLElement ? trigger : null)),
      close: () => finish(session),
    };
    unlock ??= lock();
    generation++;
    stack.push(session);
    active.set(element, session);
    const current = () => top() === session;
    const outside = (e: MouseEvent) => {
      if (e.target !== element) return false;
      const r = element.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX >= r.right ||
        e.clientY < r.top ||
        e.clientY >= r.bottom
      );
    };
    let backdrop = false;
    element.addEventListener(
      "pointerdown",
      (e) => {
        backdrop =
          current() &&
          dismiss === "outside" &&
          e.isPrimary &&
          e.button === 0 &&
          outside(e);
      },
      { signal },
    );
    element.addEventListener(
      "pointercancel",
      () => {
        backdrop = false;
      },
      { signal },
    );
    element.addEventListener(
      "click",
      (e) => {
        const release = backdrop && e.button === 0 && outside(e);
        backdrop = false;
        if (!current() || e.defaultPrevented) return;
        const button =
          e.target instanceof Element &&
          e.target.closest("[data-dialog-close]");
        if (release || (button && button.closest("dialog") === element))
          session.close();
      },
      { signal },
    );
    element.addEventListener(
      "cancel",
      (e) => {
        if (e.target !== element || e.defaultPrevented) return;
        e.preventDefault();
        if (current() && dismiss !== "explicit") session.close();
      },
      { signal },
    );
    element.addEventListener(
      "close",
      (e) => {
        if (e.target === element && !element.open) session.close();
      },
      { signal },
    );
    try {
      shell.localize();
      element.showModal();
      body.scrollTop = 0;
      heading.focus({ preventScroll: true });
      watch();
    } catch (error) {
      session.close();
      throw error;
    }
    return signal;
  }
  return { open };
}
