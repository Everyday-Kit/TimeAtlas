import { closeDialog } from "./dialogs";
import type { Ports, Commands } from "./ports";
import { $, t } from "./dom";

// Bind once, with the deferred tools template. Keep the parent dialog's
// cancellation check at the call site before showing the reset choices.
export function mountReset(
  signal: AbortSignal,
  {
    state,
    openDialog,
    actions,
    finishMotion,
    finishCardRemovals,
    resetLocation,
    resetSelection,
    refreshGroup,
  }: Pick<Ports, "state" | "openDialog" | "finishMotion"> &
    Commands<"reset"> & {
      finishCardRemovals: () => void;
      resetLocation: () => void;
      resetSelection: () => void;
      refreshGroup: () => void;
    },
) {
  const resetInputs = () =>
    Array.from(
      $("reset-options").querySelectorAll<HTMLInputElement>(
        'input[type="checkbox"]',
      ),
    );
  function syncReset() {
    $("reset-confirm").disabled = !resetInputs().some((b) => b.checked);
  }

  $("reset-options").addEventListener("change", syncReset, { signal });
  $("reset-select-all").onclick = () => {
    const boxes = resetInputs().filter(
        (b) => b.value !== "groups" && !b.disabled,
      ),
      all = boxes.every((b) => b.checked);
    for (const b of boxes) b.checked = !all;
    syncReset();
  };
  $("reset-confirm").onclick = () => {
    const selected = new Set(
      resetInputs()
        .filter((b) => b.checked && !b.disabled)
        .map((b) => b.value),
    );
    if (!selected.size) return;
    if (
      selected.has("groups") &&
      !window.confirm(
        t(
          "Permanently delete every other group?",
          "永久删除当前分组以外的所有分组？",
        ),
      )
    )
      return;
    finishMotion();
    finishCardRemovals();
    if (selected.has("home")) {
      resetLocation();
    }
    actions.reset(selected);
    if (selected.has("time")) {
      resetSelection();
    }
    refreshGroup();
    closeDialog($("reset-dialog"));
  };
  return () => {
    for (const b of resetInputs()) b.checked = false;
    $("reset-groups-choice").disabled = state.groups.length < 2;
    syncReset();
    openDialog("reset-dialog", () => $("reset-cities"));
  };
}
