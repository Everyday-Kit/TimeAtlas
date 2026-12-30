import type { ClockDraft, mountPicker } from "./city-picker";
import type { Ports, Commands } from "./ports";
import { $, t, zh } from "./dom";
import * as G from "../domain/planner";

export function mountProfiles({
  state,
  lockedShare,
  name,
  clock,
  pad,
  actions,
  openDialog,
  finishMotion,
  chooseClock,
  commitSelection,
  device,
  moveTo,
  instant,
  requestRemoval,
  onSaved,
}: Pick<
  Ports,
  | "instant"
  | "state"
  | "lockedShare"
  | "name"
  | "clock"
  | "pad"
  | "openDialog"
  | "finishMotion"
> &
  Commands<"saveCard"> &
  Pick<
    ReturnType<typeof mountPicker>,
    "chooseClock" | "commitSelection" | "device"
  > & {
    moveTo: (id: string, to: number) => void;
    requestRemoval: (id: string) => void;
    onSaved: (id: string) => void;
  }) {
  const timeField = (n: number) => pad(Math.floor(n / 60)) + ":" + pad(n % 60);
  function parseMinute(s: string) {
    return /^\d{2}:\d{2}$/.test(s)
      ? Number(s.slice(0, 2)) * 60 + Number(s.slice(3))
      : NaN;
  }
  const lines = (s: string) =>
    s
      .split(/\r?\n/)
      .map((v) => v.trim())
      .filter(Boolean);
  function fillProfile(id: string) {
    const pr = G.profile(state, id);
    $("profile-note").value = pr.note;
    $("profile-contacts").value = pr.contacts.join("\n");
    for (const [id, n] of [
      ["work-start", pr.start],
      ["work-end", pr.end],
      ["contact-start", pr.contactStart],
      ["contact-end", pr.contactEnd],
    ] as const)
      $(id).value = timeField(n);
    $("profile-days").replaceChildren();
    for (const day of [1, 2, 3, 4, 5, 6, 0] as const) {
      const l = document.createElement("label"),
        b = document.createElement("input");
      b.type = "checkbox";
      b.value = String(day);
      b.checked = pr.days.includes(day);
      l.append(
        b,
        document.createTextNode(
          (zh()
            ? ["日", "一", "二", "三", "四", "五", "六"]
            : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"])[day]!,
        ),
      );
      $("profile-days").append(l);
    }
    $("profile-rest").value = pr.restDates.join("\n");
    $("profile-status").textContent = "";
  }
  function showClock(draft: ClockDraft) {
    const c = clock(draft.id);
    document.querySelector("#city-clock-changes")?.remove();
    const details = document.createElement("details"),
      summary = document.createElement("summary"),
      body = document.createElement("div");
    details.id = "city-clock-changes";
    details.className = "clock-tools";
    summary.textContent = t("Clock Changes", "时钟变更");
    details.append(summary, body);
    $("profile-source").closest(".atlas-profile-clock")!.after(details);
    details.ontoggle = async () => {
      if (!details.open) return;
      try {
        const mod = await import("./forecast");
        if (details.isConnected) mod.cityYear(body, c, instant());
      } catch {
        body.textContent = t("Reopen to retry", "请重新打开重试");
      }
    };
    $("profile-city").textContent = name(c);
    const source =
      draft.mode === "browser"
        ? t("Browser", "浏览器")
        : draft.mode === "location"
          ? t("Location", "定位")
          : draft.mode === "manual"
            ? t("Manual", "手动")
            : "";
    const zone =
      c.type === "fixed"
        ? t("Fixed offset · No DST", "固定偏移 · 无夏令时")
        : c.zone;
    $("profile-source").textContent = [
      source,
      zh() ? c.regionZh : c.region,
      c.lat == null
        ? t("Estimated sky · 06:00–18:00", "天空按 06:00–18:00 估算")
        : "",
      zone,
    ]
      .filter(Boolean)
      .join(" · ");
  }
  function openProfile(original: string) {
    const home = original === state.home,
      group = state.activeGroup;
    if (lockedShare || (!home && !state.others.includes(original))) return;
    finishMotion();
    let draft: ClockDraft = {
      id: original,
      mode: home ? state.homeMode : null,
      point:
        home && state.homeMode === "location" && device.point?.id === original
          ? device.point
          : null,
    };
    let changed = false;
    fillProfile(original);
    showClock(draft);
    $("profile-delete").hidden = home;
    $("profile-delete").onclick = () => {
      if (!home && group === state.activeGroup) requestRemoval(original);
    };
    $("profile-change").onclick = () =>
      chooseClock({
        original,
        draft,
        accept(next) {
          // Profiles belong to clock IDs. Do not overwrite a returning city's saved settings.
          if (
            next.id !== draft.id &&
            (state.profiles[next.id] || next.id === original)
          )
            fillProfile(next.id);
          draft = next;
          changed = true;
          showClock(draft);
          $("profile-change").focus({ preventScroll: true });
        },
      });
    let pos = state.others.indexOf(original);
    const row = document.createElement("div");
    row.className = "atlas-position";
    row.hidden = home;
    document.querySelector(".atlas-position")?.remove();
    $("profile-source").closest(".atlas-profile-clock")!.after(row);
    const last = state.others.length - 1;
    const label = document.createElement("small");
    const buttons = [
      t("Top", "置顶"),
      t("Up", "上移"),
      t("Down", "下移"),
      t("Bottom", "置底"),
    ].map((title, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "atlas-btn";
      b.textContent = title;
      b.onclick = () => {
        pos = [0, pos - 1, pos + 1, last][i]!;
        refresh();
      };
      return b;
    });
    function refresh() {
      label.textContent = t("Order ", "排序 ") + (pos + 1) + "/" + (last + 1);
      buttons.forEach((b, i) => (b.disabled = pos === (i < 2 ? 0 : last)));
    }
    row.append(label, ...buttons);
    refresh();
    $("profile-save").onclick = () =>
      save(group, original, draft, changed, pos);
    openDialog("profile-dialog");
  }
  $("profile-cancel").onclick = () => $("profile-dialog").close();
  function save(
    group: string,
    original: string,
    draft: ClockDraft,
    changed: boolean,
    pos: number,
  ) {
    try {
      const pr = G.validateProfile({
        note: $("profile-note").value.trim(),
        contacts: lines($("profile-contacts").value),
        start: parseMinute($("work-start").value),
        end: parseMinute($("work-end").value),
        contactStart: parseMinute($("contact-start").value),
        contactEnd: parseMinute($("contact-end").value),
        days: Array.from(
          $("profile-days").querySelectorAll<HTMLInputElement>("input:checked"),
          (b) => +b.value,
        ),
        restDates: [...new Set(lines($("profile-rest").value))],
      });
      if (!actions.saveCard(group, original, draft.id, draft.mode, pr)) {
        $("profile-status").textContent = t(
          "Clock unavailable or already listed.",
          "时钟不可用或已在列表中。",
        );
        return;
      }
    } catch {
      $("profile-status").textContent = t(
        "Check the time ranges, contact lengths and dates.",
        "请检查时间范围、联系人长度和日期格式。",
      );
      return;
    }
    if (changed) commitSelection(draft);
    $("profile-dialog").close();
    onSaved(draft.id);
    if (pos >= 0) moveTo(draft.id, pos);
  }
  return { openProfile };
}
