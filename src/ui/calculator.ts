import { closeDialog, createDialog, dialogSignal } from "./dialogs";
import { saveDrafts, restore } from "../state/duration";
import { importText, exportText } from "../domain/itinerary";
import { encryptItinerary, transferLimit } from "../domain/itinerary-cipher";
import { dropdown } from "./dropdown";
import { inlineDuration } from "./inline-duration";
import * as D from "../domain/duration";
import * as C from "../domain/civil";
import * as E from "../domain/engine";
import { elapsedText } from "../domain/elapsed";
import type { Ports } from "./ports";
import type { mountPicker } from "./city-picker";
import type { mountDatePicker } from "./date-picker";
import { el, button, download } from "./elements";
import { $, svg, t, zh } from "./dom";

type Input = Pick<
  Ports,
  "byId" | "home" | "instant" | "clockLabel" | "openDialog"
> &
  Pick<ReturnType<typeof mountPicker>, "chooseClock"> &
  Pick<ReturnType<typeof mountDatePicker>, "openDate">;
// One consistent, dependency-free outline set for both calculator modes.
const iconPaths = {
  general: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 6.5V12l3.5 2",
  flight:
    "M21 12l-7-3V4q-2-3-4 0v5l-7 3v3l7-1.5V18l-2.5 2v1l4.5-1 4.5 1v-1L14 18v-4.5l7 1.5Z",
  layover: "M3 7h18l-4-4m4 4-4 4M21 17H3l4-4m-4 4 4 4",
  transport:
    "M8 3h8a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM5 7h14M5 13h14M8 19l-2 3m10-3 2 3M9 16h.1M15 16h.1",
  waiting:
    "M5 3h14M5 21h14M7 3v3q0 3 5 6 5-3 5-6V3M7 21v-3q0-3 5-6 5 3 5 6v3M9 18h6",
  rest: "M20.8 15.2A9.2 9.2 0 1 1 8.8 3.2a9.2 9.2 0 0 0 12 12Z",
  custom:
    "M14.5 5.5l4 4M4 20l1.5-5.5L16 4q1.5-1.5 3 0l1 1q1.5 1.5 0 3L9.5 18.5Z",
  chevron: "m5 9 7 7 7-7",
  up: "m6 14 6-6 6 6",
  down: "m6 10 6 6 6-6",
  remove: "m6 6 12 12M18 6 6 18",
} satisfies Record<D.Kind | "chevron" | "up" | "down" | "remove", string>;
function durationIcon(kind: keyof typeof iconPaths) {
  const icon = svg("svg", {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.9",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true",
    focusable: "false",
    class: kind === "chevron" ? "duration-chevron" : "duration-icon",
  });
  icon.append(svg("path", { d: iconPaths[kind] }));
  return icon;
}
// Compare against what a single-line input actually displayed. An untouched
// label may have contained escaped line breaks in an imported v1 file.
function editLabel(
  input: HTMLInputElement,
  root: HTMLElement,
  save: (value: string) => void,
) {
  input.maxLength = 160;
  input.autocomplete = "off";
  input.enterKeyHint = "done";
  let original = input.value,
    composing = false;
  const sync = () => {
    original = input.value;
  };
  input.addEventListener("compositionstart", () => (composing = true));
  input.addEventListener("compositionend", () => (composing = false));
  root.addEventListener("keydown", (e) => {
    if (composing || e.isComposing || e.keyCode === 229 || e.defaultPrevented)
      return;
    if (e.key === "Escape") {
      if (e.target !== input && original === input.value) return;
      input.value = original;
    } else if (e.key !== "Enter" || e.target !== input) return;
    e.preventDefault();
    e.stopPropagation();
    (e.target as HTMLElement).blur();
  });
  root.addEventListener("focusout", (e) => {
    if (root.contains(e.relatedTarget as Node | null)) return;
    composing = false;
    if (root.isConnected && original !== input.value) {
      save(input.value);
      sync();
    }
  });
  return sync;
}

export function calculator({
  byId,
  home,
  instant,
  clockLabel,
  chooseClock,
  openDate,
  openDialog,
}: Input) {
  const body = $("duration-body"),
    tools = $("duration-tools");
  // Mobile keyboards can resize the visual viewport without resizing the
  // dialog. Scroll just its body and release the listener with the session.
  body.addEventListener("focusin", ({ target }) => {
    if (!(target instanceof HTMLInputElement)) return;
    const signal = dialogSignal($("duration-dialog"));
    const viewport = window.visualViewport;
    if (!signal || !viewport) return;
    const reveal = () => {
      if (signal.aborted || document.activeElement !== target) return;
      const rect = target.getBoundingClientRect(),
        box = body.getBoundingClientRect();
      const top = Math.max(box.top, viewport.offsetTop);
      const bottom = Math.min(box.bottom, viewport.offsetTop + viewport.height);
      if (rect.bottom > bottom) body.scrollTop += rect.bottom - bottom;
      else if (rect.top < top) body.scrollTop += rect.top - top;
    };
    requestAnimationFrame(reveal);
    viewport.addEventListener("resize", reveal, { signal });
    target.addEventListener(
      "blur",
      () => viewport.removeEventListener("resize", reveal),
      { once: true, signal },
    );
  });
  const fresh = () => [
    D.initial(home(), instant()),
    D.initial(home(), instant(), true),
  ];
  const saved = restore(byId);
  let drafts = saved?.drafts ?? fresh(),
    mode = saved?.mode ?? 0;
  const current = () => drafts[mode]!;
  const duration = (m?: number) =>
    m === undefined ? "—" : elapsedText(m, zh(), true);
  const row = () => el("div", "", "duration-actions");
  const clock = (p: D.Point) => byId.get(p.city)!;
  const label = (p: D.Point) => (zh() ? clock(p).zh : clock(p).en);
  const persist = () => {
    tools.querySelector("small")?.remove();
    if (!saveDrafts(mode, drafts))
      tools.append(el("small", t("Storage unavailable", "无法本地保存")));
  };
  const commit = () => {
    render();
    persist();
  };
  function confirmReset() {
    // Capture the mode at confirmation time; reset only that persisted draft.
    // The other mode and the active tab must survive unchanged.
    if (!dialogSignal($("duration-dialog"))) return;
    const targetMode = mode,
      independent = current().independent;
    const cancel = button(t("Cancel", "取消"), () =>
      closeDialog(shell.element),
    );
    const reset = button(t("Reset", "重置"), () => {
      closeDialog(shell.element);
      drafts[targetMode] = D.initial(home(), instant(), independent);
      commit();
    });
    reset.classList.add("primary");
    const shell = createDialog({
      id: "duration-reset-dialog",
      title: independent
        ? t("Reset Independent Intervals?", "重置独立时段？")
        : t("Reset Continuous Timeline?", "重置连续时间轴？"),
      dismiss: "escape",
      closeButton: false,
      right: [cancel, reset],
    });
    shell.body.append(
      el(
        "p",
        independent
          ? t(
              "This clears the current calculation data without affecting Continuous Timeline.",
              "将清除当前模式的计算数据，不影响连续时间轴。",
            )
          : t(
              "This clears the current calculation data without affecting Independent Intervals.",
              "将清除当前模式的计算数据，不影响独立时段。",
            ),
      ),
    );
    document.body.append(shell.element);
    const session = openDialog(shell, () =>
      tools.querySelector("#duration-reset"),
    );
    session.addEventListener("abort", () => shell.element.remove(), {
      once: true,
    });
  }
  function transfer(importing: boolean) {
    if (!dialogSignal($("duration-dialog"))) return;
    const id = importing ? "duration-import-dialog" : "duration-export-dialog";
    if (document.getElementById(id)) return;
    const text = el("textarea"), status = el("div"),
      summary = el("div", "", "duration-transfer-summary");
    summary.hidden = true;
    text.rows = 10;
    text.setAttribute("aria-label", t("Itinerary", "行程文本"));
    status.setAttribute("role", "status");
    const cancel = button(t("Cancel", "取消"), () => closeDialog(shell.element));
    const copy = button(t("Copy", "复制"), async () => {
      if (copy.disabled || session.aborted) return;
      const value = text.value;
      try {
        await navigator.clipboard.writeText(value);
        if (!session.aborted && text.value === value) status.textContent = t("Copied", "已复制");
      } catch {
        if (session.aborted || copy.disabled || text.value !== value) return;
        text.select();
        status.textContent = document.execCommand("copy")
          ? t("Copied", "已复制")
          : t("Select and copy manually", "请手动复制选中文字");
      }
    });
    const save = button(t("Download", "下载"), () => {
      if (!session.aborted && !save.disabled)
        download("TimeAtlas.txt", text.value, "text/plain");
    }, t("Download .txt", "下载 .txt"));
    const cipher = el("input");
    cipher.type = "checkbox";
    cipher.id = "duration-export-cipher";
    cipher.disabled = true;
    const cipherLabel = el("label", "", "duration-cipher-option");
    cipherLabel.append(cipher, el("span", t("Encrypted", "密文")));
    cipherLabel.title = t("Uses a public built-in key; not private.", "使用公开内置密钥，不提供隐私保护。");
    const input = el("input");
    input.type = "file";
    input.accept = ".txt,text/plain";
    input.setAttribute("aria-label", t("Open File", "打开文件"));
    let accepted: D.Draft | undefined;
    const replace = button(t("Replace This Mode", "替换该模式"), () => {
      if (!accepted || session.aborted) return;
      mode = +accepted.independent;
      drafts[mode] = accepted;
      closeDialog(shell.element);
      commit();
    });
    replace.classList.add("primary");
    replace.hidden = true;
    const preview = button(t("Preview", "预览"), async () => {
      text.readOnly = input.disabled = preview.disabled = true;
      try {
        const result = await importText(text.value, byId, zh());
        if (session.aborted) return;
        const d = result.draft;
        accepted = d;
        input.hidden = true;
        // Keep the submitted checksum status independent of canonical preview.
        text.value = result.preview;
        const integrity = {
          valid: t("Checksum Valid", "校验通过"),
          mismatch: t("Text Modified", "文本已修改"),
          invalid: t("Invalid checksum format. Cannot determine whether the text was modified.", "校验码格式错误，无法确认是否被修改。"),
          missing: t("No Checksum Provided", "未提供校验码"),
          unavailable: t("Checksum could not be verified; you can still import.", "无法验证校验码，仍可导入。"),
        }[result.integrity];
        summary.textContent = D.modeName(d, zh()) +
          " · " + result.count + t(" points · ", " 个时间点 · ") +
          duration(D.calculate(d, byId).summary!.sum) +
          (result.changed ? t(" · Derived values recalculated", " · 已重新计算衍生值") : "");
        summary.hidden = false;
        const shape = result.integrity === "mismatch" || result.integrity === "invalid"
          ? "M12 3 2.5 20h19L12 3ZM12 9v5m0 3h.01"
          : result.integrity === "valid"
            ? "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM8 12l3 3 5-6"
            : "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 11v5m0-8h.01";
        const icon = svg("svg", {
          viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
          "stroke-width": "1.9", "stroke-linecap": "round",
          "stroke-linejoin": "round", "aria-hidden": "true",
          focusable: "false",
        });
        icon.append(svg("path", { d: shape }));
        status.classList.add("duration-integrity");
        status.dataset.integrity = result.integrity;
        status.replaceChildren(icon, el("span", integrity));
        preview.hidden = true;
        replace.hidden = false;
      } catch (e) {
        if (session.aborted) return;
        status.textContent = (e as Error).message;
        text.readOnly = input.disabled = preview.disabled = false;
      }
    });
    preview.classList.add("primary");
    const shell = createDialog({
      id,
      title: importing ? t("Import Itinerary", "导入行程") : t("Export Current Mode", "导出当前模式"),
      size: "wide",
      left: importing ? [cancel] : [cancel, cipherLabel],
      right: importing ? [preview, replace] : [copy, save],
    });
    shell.body.classList.add("duration-transfer");
    shell.body.append(...(importing ? [input, text, summary, status] : [text, status]));
    document.body.append(shell.element);
    const session = openDialog(shell, () => tools.querySelector("#" +
      (importing ? "duration-import" : "duration-export")));
    session.addEventListener("abort", () => shell.element.remove(), { once: true });
    if (!importing) {
      text.readOnly = copy.disabled = save.disabled = true;
      status.textContent = t("Calculating…", "计算中…");
      let plain = "", revision = 0;
      // A later toggle supersedes any in-flight encryption. Never expose a
      // plaintext copy/download while the encrypted view is being generated.
      cipher.onchange = async () => {
        const ticket = ++revision;
        copy.disabled = save.disabled = true;
        text.value = "";
        status.textContent = "";
        try {
          const value = cipher.checked ? await encryptItinerary(plain) : plain;
          if (session.aborted || ticket !== revision) return;
          text.value = value;
          status.textContent = cipher.checked
            ? t("Public built-in key; not private.", "使用公开内置密钥，不提供隐私保护。")
            : "";
          copy.disabled = save.disabled = false;
        } catch {
          if (session.aborted || ticket !== revision) return;
          status.textContent = t("Encryption failed. Uncheck or retry.", "加密失败，请取消勾选或重试。");
        }
      };
      void exportText(current(), byId, zh()).then(value => {
        if (session.aborted) return;
        plain = text.value = value;
        status.textContent = "";
        cipher.disabled = copy.disabled = save.disabled = false;
      }).catch(() => {
        if (!session.aborted) status.textContent = t("Could not generate export checksum. Close and retry.", "无法生成导出校验码，请关闭后重试。");
      });
      return;
    }
    let revision = 0;
    text.addEventListener("input", () => {
      revision++;
      status.textContent = "";
      preview.disabled = false;
    });
    input.onchange = async () => {
      const f = input.files?.[0];
      if (!f) return;
      const ticket = ++revision;
      text.value = "";
      preview.disabled = true;
      try {
        if (f.size > transferLimit) throw Error();
        const buffer = await f.arrayBuffer();
        if (session.aborted || ticket !== revision) return;
        text.value = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
        status.textContent = "";
      } catch {
        if (session.aborted || ticket !== revision) return;
        status.textContent = t("Use UTF-8 itinerary text within the size limit.", "请使用大小符合限制的 UTF-8 行程文本。");
      } finally {
        if (!session.aborted && ticket === revision) preview.disabled = false;
      }
    };
  }
  function panel(title: string) {
    const box = el("section", "", "duration-panel");
    box.append(el("strong", title));
    body.querySelector(".duration-panel")?.remove();
    body.prepend(box);
    requestAnimationFrame(() => box.scrollIntoView({ block: "nearest" }));
    return box;
  }
  function categoryField(line: HTMLElement, p: D.Point, update: () => void) {
    const combo = el("div", "", "duration-category"),
      input = el("input"),
      arrow = el("button");
    input.setAttribute("aria-label", t("Category", "分类"));
    arrow.setAttribute("aria-label", t("Choose Category", "选择分类"));
    combo.append(input, arrow);
    const write = dropdown(
      arrow,
      D.presets.map((kind) => ({
        value: kind,
        label: D.labels[kind][+zh()]!,
        icon: () => durationIcon(kind),
      })),
      p.kind,
      { input, width: "fit" },
    );
    function show() {
      line.dataset.kind = p.kind;
      write(
        p.kind,
        D.category(p, zh()),
        p.kind === "custom" ? () => durationIcon("custom") : undefined,
      );
    }
    show();
    const sync = editLabel(input, combo, (text) => {
      D.setCategory(p, text);
      show();
      update();
    });
    arrow.onchange = () => {
      p.kind = arrow.value as D.Kind;
      p.custom = "";
      line.dataset.kind = p.kind;
      sync();
      update();
    };
    return combo;
  }
  function editTime(r: D.Result) {
    const p = r.p,
      c = clock(p);
    openDate(c, {
      value: r.at === undefined ? p.time : D.timeAt(c, r.at),
      at: r.at,
      choices: (v) => D.choices(c, v),
      offset: (at) => D.offset(c, at),
      wall: (at) => D.timeAt(c, at),
      trigger: () => document.getElementById("duration-point-" + p.id),
      accept: (at) => {
        D.absolute(p, c, at);
        commit();
      },
    });
  }
  function editCity(r: D.Result) {
    const p = r.p;
    chooseClock({
      trigger: () =>
        document
          .getElementById("point-" + p.id)
          ?.querySelector<HTMLElement>(".duration-city-trigger") ?? null,
      original: p.city,
      draft: { id: p.city, mode: null, point: null },
      calculator: (c) => "UTC" + E.offsetLabel(D.offset(c, r.at ?? instant())),
      accept: ({ id }) => {
        if (id !== p.city) {
          p.city = id;
          delete p.fold;
        }
        commit();
      },
    });
  }
  function render() {
    const d = current(),
      ind = d.independent;
    let result = D.calculate(d, byId);
    const refreshRows: (() => void)[] = [];
    const exportButton = button(t("Export", "导出"), () => transfer(false));
    exportButton.id = "duration-export";
    // A blur often occurs between pointerdown and click on another control.
    // Keep that target (and the open combo) mounted while recalculating.
    function update() {
      result = D.calculate(d, byId);
      body.querySelector(".duration-panel")?.remove();
      showTotal();
      for (const refresh of refreshRows) refresh();
      persist();
    }
    const list = d.blocks.flat(),
      id = Math.max(...list.map((p) => p.id)) + 1,
      full = list.length >= D.maxPoints;
    const tabs = el("div", "", "astro-tabs duration-tabs");
    drafts.forEach((v, i) => {
      const b = button(D.modeName(v, zh()), () => {
        mode = i;
        commit();
        body.scrollTop = 0;
      });
      b.classList.remove("atlas-btn");
      b.setAttribute("aria-pressed", String(i === mode));
      tabs.append(b);
    });
    const total = el("div", "", "duration-total");
    function showTotal() {
      const s = result.summary;
      exportButton.disabled = !s;
      total.replaceChildren(
        el("small", ind ? t("Total", "累计时长") : t("Total", "总耗时")),
        el("strong", duration(s?.sum)),
      );
      if (s) {
        const groups = row();
        for (const g of s.totals)
          groups.append(
            el("span", D.category(g.p, zh()) + " · " + duration(g.minutes)),
          );
        total.append(groups);
        if (ind)
          total.append(
            el(
              "small",
              t("Overall Span ", "完整跨度 ") +
                duration(s.span) +
                t(" · Idle ", " · 空闲 ") +
                duration(s.idle) +
                (s.overlap
                  ? t(" · Overlaps counted twice", " · 重叠时段重复计入")
                  : ""),
            ),
          );
      }
    }
    showTotal();
    body.replaceChildren(
      tabs,
      el(
        "p",
        ind
          ? t(
              "Calculate and sum individual time intervals.",
              "独立计算各时段的耗时并累加。",
            )
          : t(
              "Calculate elapsed time between consecutive time points.",
              "计算相邻时间点之间的间隔及总耗时。",
            ),
        "hint",
      ),
      total,
    );
    function insert(i: number) {
      const prev = result.rows.at(-1)![i - 1]!,
        p = D.point(id, prev.p.city, prev.p.time);
      if (prev.at !== undefined) D.absolute(p, clock(p), prev.at);
      if (ind) d.blocks.push([p, { ...p, id: id + 1, plus: 60 }]);
      else {
        const items = [...list];
        items.splice(i, 0, p);
        D.rearrange(d, items, byId);
      }
      commit();
      $("point-" + id).scrollIntoView({ block: "nearest" });
    }
    function controls(i: number) {
      const bar = row(),
        n = ind ? d.blocks.length : list.length;
      bar.classList.add("duration-reorder");
      function move(delta: number) {
        const dest = i + delta;
        if (ind) {
          const a = [...d.blocks];
          const [item] = a.splice(i, 1);
          if (delta) a.splice(dest, 0, item!);
          d.blocks = a;
        } else {
          const a = [...list];
          const [item] = a.splice(i, 1);
          if (delta) a.splice(dest, 0, item!);
          if (!D.rearrange(d, a, byId)) {
            panel(
              t(
                "Resolve the linked time before moving it to the start.",
                "请先修正关联时刻，再将它移到首位。",
              ),
            );
            return;
          }
        }
        commit();
      }
      const actions = [
        [button("", () => move(-1), t("Move Up", "上移"), i === 0), "up"],
        [
          button("", () => move(1), t("Move Down", "下移"), i === n - 1),
          "down",
        ],
        [
          button("", () => move(0), t("Remove", "移除"), n <= (ind ? 1 : 2)),
          "remove",
        ],
      ] as const;
      for (const [control, kind] of actions) {
        control.setAttribute("aria-label", control.title);
        control.append(durationIcon(kind));
        bar.append(control);
      }
      return bar;
    }
    const faults: Record<D.Fault, string> = {
      date: t("Check date", "请检查日期"),
      duration: t("Duration out of range", "时长超出范围"),
      negative: t("End precedes start", "结束时间早于开始时间"),
      gap: t("Skipped local time · edit time", "当地时间不存在，请修改"),
      fold: t("Repeated time · choose offset", "重复时刻，请选择偏移"),
      custom: t("Enter a category", "请输入分类"),
      anchor: t("Check preceding point", "请检查上一个时间点"),
      zone: t("Unknown zone", "未知时区"),
    };
    for (const [j, block] of result.rows.entries()) {
      const group = el(
        "section",
        "",
        ind ? "duration-block" : "duration-track",
      );
      if (ind) {
        const head = row();
        head.append(el("strong", "#" + (j + 1)), controls(j));
        group.append(head);
      }
      for (const [i, r] of block.entries()) {
        const { p } = r,
          c = clock(p);
        const latest = () => result.rows[j]![i]!;
        if (i) {
          const line = row();
          line.classList.add("duration-link");
          const editor = inlineDuration("right", {
            compact: true,
            maxMinutes: D.maxMinutes,
            change(minutes) {
              p.plus = minutes;
              delete p.fold;
              update();
            },
          });
          function refreshDuration() {
            const minutes = p.plus ?? latest().elapsed;
            if (editor.minutes() !== minutes) editor.setMinutes(minutes);
            editor.setRelative(p.plus !== undefined);
          }
          refreshDuration();
          refreshRows.push(refreshDuration);
          const endpoint = row();
          endpoint.append(editor.root);
          line.append(categoryField(line, p, update), endpoint);
          if (!ind)
            endpoint.append(
              button(
                "＋",
                () => insert(i),
                t("Insert Point", "插入时间点"),
                full,
              ),
            );
          group.append(line);
        }
        const card = el("div", "", "duration-point");
        card.id = "point-" + p.id;
        const head = row(),
          data = row();
        const name = el("input", "", "duration-name");
        name.placeholder = t("Add Label", "添加名称");
        name.setAttribute("aria-label", t("Point Label", "时间点名称"));
        name.value = p.name;
        editLabel(name, name, (value) => {
          p.name = value;
          body.querySelector(".duration-panel")?.remove();
          persist();
        });
        head.append(
          el(
            "b",
            ind ? (i ? t("End", "结束") : t("Start", "开始")) : String(i + 1),
          ),
          name,
        );
        if (!ind) head.append(controls(i));
        const city = button("", () => editCity(latest()), label(p));
        city.classList.add("duration-icon-button", "duration-city-trigger");
        city.append(
          el("span", label(p), "duration-button-label"),
          durationIcon("chevron"),
        );
        const time = button("", () => editTime(latest())),
          zone = el("small"),
          error = el("div", "", "error");
        time.id = "duration-point-" + p.id;
        function refreshPoint() {
          const { at, error: fault } = latest();
          const wall = at === undefined ? p.time : D.timeAt(c, at),
            local = E.parseInput(wall);
          time.textContent = time.title =
            (p.plus !== undefined ? "↳ " : "") +
            (local ? wall.slice(0, 10) + " · " + clockLabel(local) : "—");
          time.setAttribute("aria-label", time.title);
          zone.textContent =
            (c.type === "fixed" ? t("Fixed", "固定偏移") : c.zone) +
            (at === undefined ? "" : " · UTC" + E.offsetLabel(D.offset(c, at)));
          error.hidden = !fault;
          error.textContent = fault ? faults[fault] : "";
        }
        refreshPoint();
        refreshRows.push(refreshPoint);
        data.append(city, time);
        card.append(head, data, zone, error);
        group.append(card);
      }
      body.append(group);
    }
    const add = button(
      ind ? t("Add Interval", "添加时段") : t("Add Time Point", "添加时间点"),
      () => insert(ind ? 2 : list.length),
      undefined,
      full,
    );
    body.append(
      add,
      el(
        "p",
        t(
          "Set a time for an absolute anchor or change a duration to link it. Changing city keeps local time for anchors and elapsed time for links.",
          "设置时间可固定时刻，修改时长可关联上一时间点。更换城市时，绝对时间保留当地钟点，相对时间保留时长。",
        ),
        "hint",
      ),
      el(
        "small",
        "IANA " +
          C.version +
          " · " +
          C.first +
          "–" +
          C.last +
          t(
            " · Device rules outside range · 1D = 24H",
            " · 范围外按设备规则 · 1天 = 24时",
          ),
      ),
    );
    const reset = button(t("Reset", "重置"), confirmReset);
    reset.id = "duration-reset";
    tools.replaceChildren(reset);
    const importButton = button(t("Import", "导入"), () => transfer(true));
    importButton.id = "duration-import";
    tools.append(importButton, exportButton);
  }
  return render;
}
