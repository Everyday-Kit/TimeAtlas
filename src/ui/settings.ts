import { dialogSignal } from "./dialogs";
import { dropdown } from "./dropdown";
import type { Ports, Commands } from "./ports";
import { $, t } from "./dom";

import * as P from "../domain/preferences";
export function mountSettings(
  signal: AbortSignal,
  {
    state,
    lockedShare,
    openDialog,
    actions,
    update,
    finishMotion,
    syncCompactView,
    syncDock,
    syncSky,
    measureDock,
    openReset,
    ensureTools,
    ensureBackup,
  }: Pick<
    Ports,
    "state" | "lockedShare" | "openDialog" | "update" | "finishMotion"
  > &
    Commands<"preferences"> & {
      syncCompactView: () => void;
      syncDock: () => void;
      syncSky: () => void;
      measureDock: () => void;
      ensureTools: () => Promise<void>;
      ensureBackup: () => void;
      openReset: () => void;
    },
) {
  function localizeOptions() {
    $("sort-label").textContent = t("Done", "完成");
    $("sort").title = t("Finish Reordering", "完成排序");
    $("sort").setAttribute("aria-label", $("sort").title);
    $("step").setAttribute("aria-label", t("Ruler Step", "刻度步长"));
    dropdown(
      $("step"),
      [
        { value: "1", label: t("1 Min", "1 分钟") },
        { value: "5", label: t("5 Mins", "5 分钟") },
        { value: "10", label: t("10 Mins", "10 分钟") },
        { value: "15", label: t("15 Mins", "15 分钟") },
        { value: "30", label: t("30 Mins", "30 分钟") },
        { value: "60", label: t("60 Mins", "60 分钟") },
        { value: "120", label: t("2 Hours", "2 小时") },
        { value: "240", label: t("4 Hours", "4 小时") },
        { value: "360", label: t("6 Hours", "6 小时") },
        { value: "480", label: t("8 Hours", "8 小时") },
        { value: "720", label: t("12 Hours", "12 小时") },
        { value: "1440", label: t("24 Hours", "24 小时") },
      ],
      String(state.step),
      { width: "fit" },
    );
  }
  function syncTypography() {
    const mode = P.typography(state.typography);
    document.documentElement.dataset.atlasTypography = mode;
    for (const radio of $(
      "typography-options",
    ).querySelectorAll<HTMLInputElement>('input[name="atlas-typography"]'))
      radio.checked = radio.value === mode;
  }
  function syncRadio(id: "hour-format" | "offset-mode", value: string) {
    for (const input of $(id).querySelectorAll<HTMLInputElement>('input[type="radio"]'))
      input.checked = input.value === value;
  }
  function radioValue(id: "hour-format" | "offset-mode") {
    return $(id).querySelector<HTMLInputElement>("input:checked")?.value;
  }
  function syncSettings() {
    syncTypography();
    syncCompactView();
    syncDock();
    localizeOptions();
    syncSky();
    $("minimal-cards").checked = !!state.minimalCards;
    $("show-work").checked = state.showWork;
    $("show-solar").checked = state.showSolar;
    $("show-phase").checked = state.showPhase;
    $("show-dst").checked = state.showDst;
    $("animate-sky").checked = state.animateSky;
    syncRadio("hour-format", String(state.format));
    $("dst").checked = state.dst;
    syncRadio("offset-mode", state.offsetMode);
  }
  function openSettings() {
    if (lockedShare || $("settings-dialog").open) return;
    finishMotion();
    ensureBackup();
    syncSettings();
    for (const section of $(
      "settings-dialog",
    ).querySelectorAll<HTMLDetailsElement>(".atlas-settings-fold"))
      section.open = false;
    openDialog("settings-dialog", () => $("settings"));
  }
  $("sky-show-phase").onchange = () => {
    actions.preferences({ showPhase: $("sky-show-phase").checked });
    $("show-phase").checked = state.showPhase;
    syncSky();
    update();
  };
  $("sky-show-solar").onchange = () => {
    actions.preferences({ showSolar: $("sky-show-solar").checked });
    $("show-solar").checked = state.showSolar;
    syncSky();
    update();
  };
  for (const section of $(
    "settings-dialog",
  ).querySelectorAll<HTMLDetailsElement>(".atlas-settings-fold"))
    section.addEventListener(
      "toggle",
      () => {
        const session = dialogSignal($("settings-dialog"));
        if (!section.open || !session) return;
        requestAnimationFrame(() => {
          if (!section.open || session.aborted) return;
          const body =
              $("settings-dialog").querySelector(".atlas-dialog-body")!,
            b = body.getBoundingClientRect(),
            s = section.getBoundingClientRect();
          if (s.height > b.height - 16) body.scrollTop += s.top - b.top - 8;
          else if (s.bottom > b.bottom - 8)
            body.scrollTop += s.bottom - b.bottom + 8;
          else if (s.top < b.top + 8) body.scrollTop += s.top - b.top - 8;
        });
      },
      { signal },
    );
  $("settings").onclick = openSettings;
  for (const id of [
    "step",
    "hour-format",
    "dst",
    "offset-mode",
    "show-work",
    "minimal-cards",
    "show-solar",
    "show-phase",
    "show-dst",
    "animate-sky",
  ] as const) {
    $(id).onchange = () => {
      actions.preferences({
        step: Number($("step").value),
        format: radioValue("hour-format") === "12" ? 12 : 24,
        offsetMode: radioValue("offset-mode") === "utc" ? "utc" : "home",
        dst: $("dst").checked,
        minimalCards: $("minimal-cards").checked,
        showWork: $("show-work").checked,
        showSolar: $("show-solar").checked,
        showPhase: $("show-phase").checked,
        showDst: $("show-dst").checked,
        animateSky: $("animate-sky").checked,
      });
      syncCompactView();
      syncSky();
      update();
    };
  }

  $("typography-options").addEventListener(
    "change",
    (event) => {
      const input = event.target;
      if (
        !(input instanceof HTMLInputElement) ||
        input.name !== "atlas-typography" ||
        !input.checked ||
        !P.typographyModes.includes(input.value)
      )
        return;
      actions.preferences({ typography: input.value });
      syncTypography();
      update();
      // Re-measure after the selected local font has finished loading.
      if (document.fonts?.ready)
        document.fonts.ready.then(() => {
          measureDock();
          update();
        });
    },
    { signal },
  );
  $("reset-cities").onclick = async () => {
    const parent = dialogSignal($("settings-dialog"));
    if (!parent) return;
    try {
      await ensureTools();
    } catch {
      if (parent.aborted) return;
      $("reset-cities").textContent = t("Retry Reset", "重试重置");
      return;
    }
    if (parent.aborted || $("reset-dialog").open) return;
    openReset();
  };
  return { syncSettings, localizeOptions };
}
