import * as E from "../domain/engine";
import * as Q from "../domain/meeting";
import { type Metadata } from "../domain/types";
import { $, t } from "./dom";
import type { Ports, Selection } from "./ports";
export function mountSharing({
  state,
  instant,
  lockedShare,
  shareParam,
  clock,
  openDialog,
  finishMotion,
  clockLabel,
  dateText,
  name,
}: Pick<
  Ports,
  | "state"
  | "instant"
  | "lockedShare"
  | "shareParam"
  | "clock"
  | "openDialog"
  | "finishMotion"
  | "clockLabel"
  | "dateText"
  | "name"
> & {}) {
  const M = E.MIN;
  let shareInstant = 0,
    shareIds: readonly string[] = [],
    sharedDuration: number | null = null,
    sharedMetadata: Metadata = {},
    selectedMeeting: Selection | null = null,
    shareFixedDuration = false;
  function publicURL(kind: string) {
    const url = new URL("./", location.href);
    url.hash = "";
    if (lockedShare) {
      url.searchParams.set("atlas", shareParam!);
      return url.href;
    }
    if (kind !== "tool")
      url.searchParams.set(
        "atlas",
        JSON.stringify(
          Q.sharePayload(
            state,
            shareInstant,
            clock("browser-local"),
            kind,
            shareIds,
            Q.shareOptions(kind, sharedDuration, shareFixedDuration).duration,
            sharedMetadata,
          ),
        ),
      );
    return url.href;
  }
  function syncShareOptions() {
    const config = Q.shareOptions(
      $("share-kind").value,
      sharedDuration,
      shareFixedDuration,
    );
    $("share-duration-field").hidden = !config.choose;
    $("share-duration-summary").hidden = !config.summary;
    $("share-duration-summary").textContent = config.summary
      ? t("Meeting Duration: ", "会议时长：") +
        config.duration +
        t(" Mins", " 分钟")
      : "";
    $("share-calendar").hidden = !config.calendar;
    return config;
  }
  function refreshShare() {
    syncShareOptions();
    const field = $("share-url"),
      status = $("share-dialog-status");
    try {
      field.value = publicURL($("share-kind").value);
      status.textContent = "";
    } catch {
      field.value = "";
      status.textContent = t("Unable to create link.", "无法生成链接。");
    }
  }
  function localLabel(ms: number, id: string) {
    const c = clock(id),
      p = E.local(ms, c, state.dst);
    return (
      dateText(p) +
      " " +
      clockLabel(p) +
      " (UTC" +
      E.offsetLabel(E.effective(ms, c, state.dst)) +
      ")"
    );
  }
  function selectedCityText(
    ms: number,
    ids: readonly string[],
    end: number | null = null,
  ) {
    return ids
      .map(
        (id) =>
          name(clock(id)) +
          ": " +
          localLabel(ms, id) +
          (end === null ? "" : " – " + localLabel(end, id)),
      )
      .join("\n");
  }
  function downloadCalendar(
    start: number,
    end: number,
    ids: readonly string[],
    metadata: Metadata = {},
  ) {
    const meta = Q.meetingMetadata(metadata);
    const data = Q.calendar({
      start,
      end,
      title: meta.title || "TimeAtlas Meeting",
      description: [meta.description, selectedCityText(start, ids, end)]
        .filter(Boolean)
        .join("\n\n"),
      uid:
        (globalThis.crypto?.randomUUID?.() ||
          Date.now() + "-" + Math.random()) + "@timeatlas",
      now: Date.now(),
    });
    const url = URL.createObjectURL(
        new Blob([data], { type: "text/calendar;charset=utf-8" }),
      ),
      a = document.createElement("a");
    a.href = url;
    a.download = "TimeAtlas-meeting.ics";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  async function copyOrShow(value: string, status: HTMLElement) {
    try {
      await navigator.clipboard.writeText(value);
      status.textContent = t("Copied", "已复制");
    } catch {
      const field = $("share-url");
      field.value = value;
      field.focus();
      field.select();
      status.textContent = t(
        "Select and copy the text above.",
        "请选择并复制上方文字。",
      );
    }
  }
  function openShare(
    ms: number,
    ids: readonly string[],
    kind = "tool",
    duration: number | null = null,
    metadata: Metadata = {},
  ) {
    finishMotion();
    if (lockedShare) {
      ms = lockedShare.instant;
      ids = lockedShare.ids;
      kind = "time";
      duration = lockedShare.duration;
      metadata = lockedShare;
    }
    shareInstant = lockedShare ? ms : Math.floor(ms / M) * M;
    shareIds = [...ids];
    sharedDuration = duration;
    sharedMetadata = Q.meetingMetadata(metadata);
    shareFixedDuration = !!lockedShare || duration !== null;
    $("share-kind").disabled = !!lockedShare;
    $("share-duration").querySelector<HTMLInputElement>(
      'input[value="none"]',
    )!.checked = true;
    $("share-kind").value = kind;
    refreshShare();
    openDialog("share-dialog");
  }
  $("share").onclick = () => {
    const current = instant(),
      selection = selectedMeeting;
    if (
      selection &&
      selection.start === current &&
      selection.home === state.home &&
      selection.ids.every(
        (id) => id === state.home || state.others.includes(id),
      )
    )
      openShare(
        current,
        selection.ids,
        "time",
        selection.duration,
        selection.meta,
      );
    else openShare(current, [state.home, ...state.others], "tool", null);
  };
  $("share-kind").onchange = refreshShare;
  $("share-duration").onchange = () => {
    if (shareFixedDuration) return;
    const value =
        $("share-duration").querySelector<HTMLInputElement>(
          "input:checked",
        )?.value,
      d = Number(value);
    sharedDuration = [15, 30, 60, 120].includes(d) ? d : null;
    refreshShare();
  };
  $("share-send").onclick = async () => {
    refreshShare();
    const url = $("share-url").value;
    if (!url) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title:
            $("share-kind").value === "time"
              ? sharedMetadata.title || "TimeAtlas"
              : "TimeAtlas",
          url,
        });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    await copyOrShow(url, $("share-dialog-status"));
  };
  $("share-copy-times").onclick = () => {
    const d = Q.shareOptions(
      $("share-kind").value,
      sharedDuration,
      shareFixedDuration,
    ).duration;
    return copyOrShow(
      selectedCityText(
        shareInstant,
        shareIds,
        d === null ? null : shareInstant + d * M,
      ),
      $("share-dialog-status"),
    );
  };
  $("share-calendar").onclick = () => {
    const duration = Q.shareOptions(
      $("share-kind").value,
      sharedDuration,
      shareFixedDuration,
    ).duration;
    if (duration === null) return;
    downloadCalendar(
      shareInstant,
      shareInstant + duration * M,
      shareIds,
      sharedMetadata,
    );
  };
  $("share-close").onclick = () => $("share-dialog").close();
  $("shared-calendar").onclick = () => {
    if (lockedShare?.duration)
      downloadCalendar(
        lockedShare.instant,
        lockedShare.instant + lockedShare.duration * M,
        lockedShare.ids,
        lockedShare,
      );
  };
  $("shared-reshare").onclick = () => {
    if (lockedShare)
      openShare(
        lockedShare.instant,
        lockedShare.ids,
        "time",
        lockedShare.duration,
      );
  };

  function choose(selection: Selection | null) {
    selectedMeeting = selection;
  }

  return { localLabel, downloadCalendar, openShare, choose };
}
