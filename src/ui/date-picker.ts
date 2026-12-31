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
  async function openDate(c: Clock, custom?: Editor, trigger?: HTMLElement) {
    if (lockedShare || dialog.open) return;
    cleanup();
    const id = ticket,
      at = instant(),
      dst = state.dst;
    const active =
      trigger ??
      (document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null);
    restore = custom?.trigger ?? (() => active);
    city = c;
    localizeDate();
    $("date-apply").disabled = $("date-reset").disabled = true;
    $("date-reset").textContent = t("Now", "现在");
    showDialogStatus(body);
    openDialog("date-dialog");
    try {
      const [ui, domain] = await Promise.all([
        import("./picker"),
        import("../domain/picker"),
        pickerStyle(),
      ]);
      if (!dialog.open || ticket !== id) return;
      const zone = custom ?? domain.projection(c, dst);
      const source: Source = {
        mode: "datetime",
        zone,
        value: custom?.value ?? zone.wall(at),
        at: custom ? custom.at : at,
      };
      const accept = custom?.accept ?? selectTime;
      dispose = ui.modal(body, source, (v: Selection) => {
        if (v.mode === "datetime") accept(v.at);
      });
    } catch (err) {
      if (!dialog.open || ticket !== id) return;
      console.error(err);
      body.textContent = t("Close and retry.", "请关闭后重试。");
    }
  }
  return { openDate, localizeDate };
}
