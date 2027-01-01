import type { Ports } from "./ports";
import type { Clock } from "../domain/types";
import { MIN } from "../domain/engine";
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
  clockLabel,
  lockedShare,
  name,
  state,
  instant,
  openDialog,
  selectTime,
  goNow,
}: Pick<
  Ports,
  | "clockLabel"
  | "lockedShare"
  | "name"
  | "state"
  | "instant"
  | "openDialog"
  | "selectTime"
> & { goNow: () => void }) {
  const dialog = $("date-dialog"),
    body = $("date-body");
  let city: Clock | undefined;
  function localizeDate() {
    if (city) $("date-title").textContent = name(city);
  }
  // Resolve clock projections only after the dialog shell is visible.
  async function openPicker(
    source: Source | ((domain: typeof import("../domain/picker")) => Source),
    accept: (selection: Selection) => void,
    returnTo?: () => HTMLElement | null,
    context?: Clock | string,
  ) {
    if (lockedShare || dialog.open) return;
    city = typeof context === "string" ? undefined : context;
    const mode = typeof source === "function" ? "datetime" : source.mode;
    const heading = typeof context === "string" ? context : city && name(city);
    dialog.dataset.mode = mode;
    $("date-title").textContent = heading ?? t("Loading…", "加载中…");
    $("date-apply").disabled = $("date-reset").disabled = true;
    $("date-reset").textContent =
      mode === "date" ? t("Today", "今天") : t("Now", "现在");
    showDialogStatus(body);
    const session = openDialog("date-dialog", returnTo);
    let dispose: (() => void) | undefined;
    session.addEventListener("abort", () => {
      dispose?.();
      city = undefined;
    }, { once: true });
    try {
      const [ui, domain] = await Promise.all([
        import("./picker"),
        import("../domain/picker"),
        pickerStyle(),
      ]);
      if (session.aborted) return;
      const draft = typeof source === "function" ? source(domain) : source;
      dispose = ui.modal(
        body,
        draft,
        accept,
        { twelve: state.format === 12, clockLabel },
        heading,
      );
    } catch (err) {
      if (session.aborted) return;
      console.error(err);
      showDialogStatus(body, "error");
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
        if (value.mode !== "datetime") return;
        if (custom) custom.accept(value.at);
        else if (Math.floor(value.at / MIN) === Math.floor(Date.now() / MIN))
          goNow();
        else selectTime(value.at);
      },
      custom?.trigger ?? (trigger ? () => trigger : undefined),
      c,
    );
  }
  return { openDate, openPicker, localizeDate };
}
