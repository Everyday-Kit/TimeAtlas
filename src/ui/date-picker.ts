import type { Ports } from "./ports";
import type { Clock } from "../domain/types";
import type { Projection, Selection, Source } from "../domain/picker";
import { $, t } from "./dom";
import { showDialogStatus } from "./dialogs";
import pickerCSS from "../styles/atlas/picker.css?url";
import { toolStyle } from "../services/tool-style";
export const pickerStyle = () => toolStyle(pickerCSS);

type Editor = Projection & {
  value: string;
  at?: number;
  accept: (ms: number) => void;
  trigger: () => HTMLElement | null;
};
export function mountDatePicker({
  lockedShare,
  name,
  state,
  instant,
  openDialog,
  selectTime,
}: Pick<
  Ports,
  "lockedShare" | "name" | "state" | "instant" | "openDialog" | "selectTime"
>) {
  const dialog = $("date-dialog"),
    body = $("date-body");
  let dispose: (() => void) | undefined,
    ticket = 0,
    city: Clock | undefined;
  let restore: (() => HTMLElement | null) | undefined;
  function localizeDate() {
    if (city) $("date-title").textContent = name(city);
  }
  function cleanup() {
    ticket++;
    dispose?.();
    dispose = undefined;
    city = undefined;
  }
  $("date-close").onclick = () => dialog.close();
  dialog.onclose = () => {
    if (dialog.open) return;
    cleanup();
    restore?.()?.focus({ preventScroll: true });
    restore = undefined;
  };
  // Resolve clock projections only after the dialog shell is visible.
  async function openPicker(
    source: Source | ((domain: typeof import("../domain/picker")) => Source),
    accept: (selection: Selection) => void,
    returnTo?: () => HTMLElement | null,
    context?: Clock,
  ) {
    if (lockedShare || dialog.open) return;
    cleanup();
    const id = ticket;
    const active =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    restore = returnTo ?? (() => active);
    city = context;
    $("date-title").textContent = city ? name(city) : t("Loading…", "加载中…");
    $("date-apply").disabled = $("date-reset").disabled = true;
    $("date-reset").textContent =
      typeof source !== "function" && source.mode === "date"
        ? t("Today", "今天")
        : t("Now", "现在");
    showDialogStatus(body);
    openDialog("date-dialog");
    try {
      const [ui, domain] = await Promise.all([
        import("./picker"),
        import("../domain/picker"),
        pickerStyle(),
      ]);
      if (!dialog.open || ticket !== id) return;
      const draft = typeof source === "function" ? source(domain) : source;
      dispose = ui.modal(body, draft, accept, city ? name(city) : undefined);
    } catch (err) {
      if (!dialog.open || ticket !== id) return;
      console.error(err);
      body.textContent = t("Close and retry.", "请关闭后重试。");
    }
  }
  function openDate(c: Clock, custom?: Editor, trigger?: HTMLElement) {
    const at = instant(),
      dst = state.dst;
    void openPicker(
      (domain) => {
        const zone = custom ?? domain.projection(c, dst);
        return {
          mode: "datetime",
          zone,
          value: custom?.value ?? zone.wall(at),
          at: custom ? custom.at : at,
        };
      },
      (value) => {
        if (value.mode === "datetime") (custom?.accept ?? selectTime)(value.at);
      },
      custom?.trigger ?? (trigger ? () => trigger : undefined),
      c,
    );
  }
  return { openDate, openPicker, localizeDate };
}
