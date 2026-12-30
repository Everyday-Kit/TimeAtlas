import type { Ports } from "./ports";
import { $, t } from "./dom";
import * as G from "../domain/planner";
import type { Group } from "../domain/types";
export function mountGroups(
  signal: AbortSignal,
  {
    state,
    lockedShare,
    finishMotion,
    browserHomeId,
    clean,
    persist,
    openDialog,
    finishCardRemovals,
    clearLocation,
    resetLocation,
    refreshGroup,
    refreshHomeLocation,
  }: Pick<
    Ports,
    | "state"
    | "lockedShare"
    | "finishMotion"
    | "browserHomeId"
    | "clean"
    | "persist"
    | "openDialog"
  > & {
    finishCardRemovals: () => void;
    clearLocation: () => void;
    resetLocation: () => void;
    refreshGroup: () => void;
    refreshHomeLocation: () => void;
  },
) {
  let groupBarOpen = false,
    renamingGroup: string | null = null;
  function syncGroupBar() {
    $("group-bar").hidden = !groupBarOpen;
    $("groups-toggle").setAttribute("aria-expanded", String(groupBarOpen));
    const label = groupBarOpen
      ? t("Hide Groups", "隐藏分组")
      : t("Show Groups", "显示分组");
    $("groups-toggle").title = label;
    $("groups-toggle").setAttribute("aria-label", label);
    for (const [id, en, cn] of [
      ["profiles-open", "City Details", "城市设置"],
      ["meeting-open", "Plan Meeting", "会议规划"],
    ] as const) {
      $(id).title = t(en, cn);
      $(id).setAttribute("aria-label", t(en, cn));
    }
  }
  $("groups-toggle").onclick = () => {
    if (lockedShare) return;
    groupBarOpen = !groupBarOpen;
    syncGroupBar();
  };
  function syncGroups() {
    const select = $("group-select"),
      tabs = $("group-tabs");
    select.replaceChildren();
    tabs.replaceChildren();
    const quick = state.groups.length <= 5;
    select.hidden = quick;
    tabs.hidden = !quick;
    tabs.setAttribute("aria-label", t("City Group", "城市分组"));
    for (const g of state.groups) {
      const o = document.createElement("option");
      o.value = g.id;
      o.textContent = g.name;
      select.append(o);
      if (quick) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "atlas-btn atlas-group-tab";
        b.textContent = g.name;
        b.title = g.name;
        b.setAttribute("aria-pressed", String(g.id === state.activeGroup));
        b.disabled = select.disabled;
        b.onclick = () => {
          if (!select.disabled && !lockedShare) switchGroup(g.id);
        };
        tabs.append(b);
      }
    }
    select.value = state.activeGroup;
    select.setAttribute("aria-label", t("City Group", "城市分组"));
    syncGroupBar();
  }
  function switchGroup(id: string) {
    if (id === state.activeGroup) return;
    finishMotion();
    finishCardRemovals();
    G.syncGroup(state);
    G.applyGroup(state, id);
    clearLocation();
    if (state.homeMode === "browser") {
      state.home = browserHomeId(state.home);
      clean();
    }
    persist();
    refreshGroup();
    refreshHomeLocation();
  }
  $("group-select").onchange = () => switchGroup($("group-select").value);
  function groupError(message: string) {
    $("group-status").textContent = message;
  }
  function groupButton(
    parent: HTMLElement,
    label: string,
    action: () => void,
    { danger = false, disabled = false, primary = false } = {},
  ) {
    const b = document.createElement("button");
    b.type = "button";
    b.className =
      "atlas-btn" +
      (danger ? " atlas-danger" : "") +
      (primary ? " primary" : "");
    b.textContent = label;
    b.disabled = disabled;
    b.onclick = action;
    parent.append(b);
    return b;
  }
  function groupForm() {
    G.syncGroup(state);
    const list = $("group-list");
    list.replaceChildren();
    $("group-new").disabled = state.groups.length >= 30;
    for (const g of state.groups) {
      const active = g.id === state.activeGroup,
        row = document.createElement("article"),
        head = document.createElement("div"),
        actions = document.createElement("div");
      row.className = "atlas-group-row";
      row.classList.toggle("is-active", active);
      head.className = "atlas-group-row-head";
      actions.className = "atlas-group-row-actions";
      if (renamingGroup === g.id) {
        const input = document.createElement("input");
        input.type = "text";
        input.maxLength = 60;
        input.value = g.name;
        input.setAttribute("aria-label", t("Group Name", "分组名称"));
        head.append(input);
        const save = () => {
          const label = input.value.trim();
          if (!label) {
            groupError(t("Enter a group name.", "请输入分组名称。"));
            return;
          }
          g.name = label;
          renamingGroup = null;
          persist();
          syncGroups();
          groupError("");
          groupForm();
        };
        groupButton(actions, t("Save", "保存"), save, { primary: true });
        groupButton(actions, t("Cancel", "取消"), () => {
          renamingGroup = null;
          groupError("");
          groupForm();
        });
        input.addEventListener(
          "keydown",
          (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              save();
            }
          },
          { signal },
        );
      } else {
        const label = document.createElement("div");
        label.className = "atlas-group-row-name";
        const title = document.createElement("strong");
        title.textContent = g.name;
        const count = document.createElement("small");
        count.textContent =
          1 +
          g.config.others.length +
          t(1 + g.config.others.length === 1 ? " city" : " cities", " 个城市");
        label.append(title, count);
        head.append(label);
        if (active) {
          const current = document.createElement("span");
          current.className = "atlas-group-current";
          current.textContent = t("Current", "当前");
          head.append(current);
        } else
          groupButton(head, t("Switch", "切换"), () => {
            switchGroup(g.id);
            renamingGroup = null;
            groupError("");
            groupForm();
          });
        groupButton(actions, t("Rename", "重命名"), () => {
          renamingGroup = g.id;
          groupError("");
          groupForm();
          list.querySelector<HTMLInputElement>("input")?.focus();
        });
        groupButton(actions, t("Duplicate", "复制"), () => addGroup(g), {
          disabled: state.groups.length >= 30,
        });
        groupButton(actions, t("Delete", "删除"), () => deleteGroup(g), {
          danger: true,
          disabled: state.groups.length < 2,
        });
      }
      row.append(head, actions);
      list.append(row);
    }
  }
  $("group-manage").onclick = () => {
    finishMotion();
    renamingGroup = null;
    $("group-name").value = "";
    groupError("");
    groupForm();
    openDialog("group-dialog");
  };
  $("group-close").onclick = () => $("group-dialog").close();
  function addGroup(source: Group | null = null) {
    if (state.groups.length >= 30) return;
    const suffix = t(" copy", " 副本"),
      label = source
        ? source.name.slice(0, 60 - suffix.length) + suffix
        : $("group-name").value.trim();
    if (!label) {
      groupError(t("Enter a group name.", "请输入分组名称。"));
      return;
    }
    G.syncGroup(state);
    const config = source ? G.snapshot(source.config) : G.snapshot(state);
    if (!source) {
      config.others = [];
      config.profiles = {};
      config.showDst = true;
      config.showSolar = true;
      config.showPhase = false;
      config.animateSky = true;
    }
    const id =
      "g-" +
      Date.now().toString(36) +
      "-" +
      Math.random().toString(36).slice(2, 9);
    state.groups.push({ id, name: label, config });
    switchGroup(id);
    renamingGroup = null;
    $("group-name").value = "";
    groupError("");
    groupForm();
  }
  $("group-new").onclick = () => addGroup();
  $("group-name").addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        addGroup();
      }
    },
    { signal },
  );
  function deleteGroup(g: Group) {
    if (
      state.groups.length < 2 ||
      !window.confirm(
        t(
          "Delete group " + g.name + " and its city settings?",
          "删除分组「" + g.name + "」及其城市设置？",
        ),
      )
    )
      return;
    finishMotion();
    G.syncGroup(state);
    state.groups = state.groups.filter((item) => item.id !== g.id);
    if (state.activeGroup === g.id) {
      resetLocation();
      G.applyGroup(state, state.groups[0]!.id);
      if (state.homeMode === "browser") {
        state.home = browserHomeId(state.home);
        clean();
      }
      refreshHomeLocation();
    }
    persist();
    refreshGroup();
    renamingGroup = null;
    groupError("");
    groupForm();
  }
  return { syncGroups };
}
