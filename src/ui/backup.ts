import { downloadBlob } from "./elements";
import { closeDialog, dialogSignal } from "./dialogs";
import type { Ports, Commands } from "./ports";
import { $, t } from "./dom";
import * as G from "../domain/planner";
import { validateCalendars } from "../domain/calendar";
import type { Groups } from "../domain/types";
export function mountBackup(
  signal: AbortSignal,
  {
    state,
    byId,
    ensureCities,
    sharedView,
    openDialog,
    finishMotion,
    actions,
    clearLocation,
    refreshGroup,
    refreshHomeLocation,
  }: Pick<
    Ports,
    "state" | "ensureCities" | "byId" | "sharedView" | "openDialog" | "finishMotion"
  > &
    Commands<"restore"> & {
      clearLocation: () => void;
      refreshGroup: () => void;
      refreshHomeLocation: () => void;
    },
) {
  let pendingBackup: Groups | null = null;
  const backupStatus = $("backup-status");
  backupStatus.textContent = "";
  $("backup-export").disabled = $("backup-file").disabled = false;
  $("backup-export").onclick = () => {
    try {
      const data = {
        app: "TimeAtlas",
        schemaVersion: 3,
        calendars: state.calendars ?? {},
        groups: state.groups,
        activeGroup: state.activeGroup,
      };
      downloadBlob(
        new Blob([JSON.stringify(data, null, 2) + "\n"], {
          type: "application/json",
        }),
        "TimeAtlas-settings-" + new Date().toISOString().slice(0, 10) + ".json",
      );
      backupStatus.textContent = t(
        "Settings export requested.",
        "已发起设置文件导出。",
      );
    } catch {
      backupStatus.textContent = t(
        "Could not export settings.",
        "无法导出设置。",
      );
    }
  };
  $("backup-import").disabled = sharedView;
  $("backup-import").onclick = () => {
    if (sharedView) return;
    $("backup-file").value = "";
    $("backup-file").click();
  };
  $("backup-file").onchange = async () => {
    const parent = dialogSignal($("settings-dialog"));
    const file = $("backup-file").files?.[0];
    if (!file) return;
    pendingBackup = null;
    backupStatus.textContent = "";
    try {
      if (file.size > 8 * 1024 * 1024) throw new Error("size");
      const text=await file.text();
      if(text.includes("loc-"))await ensureCities();
      const raw = JSON.parse(text),
        has = (id: string) => byId.has(id);
      if (signal.aborted || parent?.aborted) return;
      if (raw?.app !== "TimeAtlas" || ![2, 3].includes(raw.schemaVersion))
        throw Error("schema");
      const validated = G.validateGroups(raw, has);
      pendingBackup =
        raw.schemaVersion === 2
          ? validated
          : {
              ...validated,
              calendarVersion: 1,
              calendars: validateCalendars(
                raw.calendars,
                (id) => byId.get(id)?.type === "city",
              ),
            };
      $("backup-summary").textContent =
        t("Groups: ", "分组：") +
        validated.groups.length +
        t(" · Active: ", " · 当前：") +
        validated.groups.find((g) => g.id === validated.activeGroup)!.name;
      openDialog("backup-dialog", () => $("backup-import")).addEventListener("abort", () => { pendingBackup = null; }, { once: true });
    } catch {
      if (signal.aborted || parent?.aborted) return;
      backupStatus.textContent = t(
        "Invalid or unsupported TimeAtlas backup. Existing settings were not changed.",
        "无效或不受支持的 TimeAtlas 备份，现有设置未改变。",
      );
    }
  };
  $("backup-confirm").onclick = () => {
    if (!pendingBackup || sharedView) return;
    finishMotion();
    if (!actions.restore(pendingBackup)) {
      backupStatus.textContent = t(
        "Browser storage is unavailable. Settings were not restored.",
        "浏览器存储不可用，设置未恢复。",
      );
      closeDialog($("backup-dialog"));
      return;
    }
    clearLocation();
    refreshGroup();
    closeDialog($("backup-dialog"));
    refreshHomeLocation();
    backupStatus.textContent = t("Settings restored.", "设置已恢复。");
  };
}
