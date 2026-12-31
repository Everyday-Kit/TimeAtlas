import { holidayName, sourceName } from "./holiday-name";
import { el, button } from "./elements";
import { t, zh } from "./dom";
import {
  resolveDay,
  shiftDate,
  validateCalendar,
  type Calendar,
  type Exception,
  type Schedule,
  type Label,
} from "../domain/calendar";
import { compactDateText, dateText } from "../domain/preferences";
import { parseInput } from "../domain/engine";

const format = (key: string, year?: number) => {
  const p = parseInput(key + "T00:00")!;
  return year ? compactDateText(p, year, zh()) : dateText(p, zh());
};
type Row = {
  start: string;
  end: string;
  name: string;
  kind: string;
  custom?: Exception;
  label?: Label;
  effect: string;
};

export function holidays(
  body: HTMLElement,
  year: number,
  selected: string,
  pr: Schedule,
  calendar: Calendar,
  jump: (key: string) => void,
  setYear: (n: number) => void,
) {
  const { data } = pr,
    y = data?.years[year],
    first = year + "-01-01",
    last = year + "-12-31";
  const quality = {
    verified: t("Verified Rules", "规则已核实"),
    confirmed: t("Confirmed", "已公告"),
    rules: t("Rule-Based Estimate", "按规则推算"),
    partial: t("Partial Coverage", "部分覆盖"),
    unknown: t("Coverage Unknown", "覆盖未知"),
  }[y?.quality ?? "unknown"];
  const info = el("div", "", "holiday-info");
  info.append(
    el(
      "strong",
      (data?.area ?? t("Unavailable", "暂无数据")) + " · " + quality,
    ),
  );
  if (data) {
    const src = el(
      "a",
      y?.source ? t("Official Notice", "官方公告") : data.source,
    );
    src.href = y?.source ?? "https://github.com/vacanza/holidays";
    src.target = "_blank";
    src.rel = "noopener noreferrer";
    const meta = el(
      "small",
      t("Updated ", "更新于 ") + format(data.updated) + " · ",
    );
    meta.append(src);
    info.append(meta);
  }
  if (!y || y.quality === "unknown" || y.quality === "partial")
    info.append(
      el(
        "small",
        t(
          "Unlisted dates use your normal schedule.",
          "未收录日期按常规排班计算。",
        ),
      ),
    );
  const rows: Row[] = [];
  for (const key of Object.keys(y?.days ?? {})) {
    const day = resolveDay(key, pr),
      label = day.label!;
    const name = holidayName(label, zh());
    const effect =
      day.manual === "work"
        ? t("Overridden · Working Day", "已覆盖 · 上班")
        : day.manual === "off"
          ? t("Overridden · Day Off", "已覆盖 · 休息")
          : !day.forced
            ? t("Ignored", "已忽略")
            : "";
    const prev = rows.at(-1);
    if (
      prev &&
      label[2] !== "work" &&
      prev.label === label &&
      prev.effect === effect &&
      shiftDate(prev.end, 1) === key
    )
      prev.end = key;
    else
      rows.push({ start: key, end: key, name, label, kind: label[2], effect });
  }
  for (const e of calendar.entries)
    if (e.end >= first && e.start <= last)
      rows.push({
        start: e.start < first ? first : e.start,
        end: e.end > last ? last : e.end,
        name: e.name,
        kind: e.type,
        custom: e,
        effect: "",
      });
  rows.sort((a, b) => a.start.localeCompare(b.start));
  const nextKeys = new Set(
    calendar.entries
      .filter((e) => e.type === "off" && e.end >= selected)
      .map((e) => (e.start < selected ? selected : e.start)),
  );
  for (const yr of Object.values(data?.years ?? {}))
    for (const key of Object.keys(yr.days))
      if (key >= selected) nextKeys.add(key);
  for (const key of [...nextKeys].sort()) {
    const day = resolveDay(key, pr);
    if (day.forced !== "off" || (day.manual && !day.custom?.length)) continue;
    const label = day.label;
    const name =
      day.custom?.map((e) => e.name).join(" / ") ||
      (label && holidayName(label, zh()));
    const next = button(
      t("Next Listed Holiday", "下一已知假日") +
        " · " +
        name +
        " · " +
        format(key),
      () => jump(key),
    );
    next.classList.add("next-holiday");
    info.append(
      el(
        "small",
        t("From selected date · ", "从所选日期起 · ") + format(selected),
      ),
      next,
    );
    break;
  }
  const tools = el("div", "", "holiday-tools"),
    list = el("div", "", "holiday-list"),
    editor = el("div", "", "holiday-editor");
  body.replaceChildren(info, tools, editor, list);
  let filter = 0;
  const filters = [
    t("All", "全部"),
    t("Official", "官方"),
    t("Custom", "自定义"),
  ].map((s, i) =>
    button(s, () => {
      filter = i;
      draw();
    }),
  );
  const add = button(t("+ Add", "+ 添加"), () => edit());
  add.id = "holiday-add";
  tools.append(...filters, add);
  function edit(e?: Exception) {
    const field = (title: string, type: string, value: string, id: string) => {
      const l = el("label", title, "field"),
        input = el("input");
      input.type = type;
      input.value = value;
      input.id = "holiday-" + id;
      if (type === "date") {
        input.min = "1900-01-01";
        input.max = "2100-12-31";
      }
      l.append(input);
      editor.append(l);
      return input;
    };
    const name = field(t("Name", "名称"), "text", e?.name ?? "", "name");
    name.maxLength = 120;
    const kind = el("select");
    kind.id = "holiday-type";
    kind.setAttribute("aria-label", t("Day Type", "日期类型"));
    kind.add(new Option(t("Day Off", "休息日"), "off"));
    kind.add(new Option(t("Working Day", "工作日"), "work"));
    kind.value = e?.type ?? "off";
    editor.append(kind);
    const start = field(
      t("Start Date", "开始日期"),
      "date",
      e?.start ?? (selected.startsWith(String(year)) ? selected : first),
      "start",
    );
    const end = field(
      t("End Date (Inclusive)", "结束日期（含）"),
      "date",
      e?.end ?? start.value,
      "end",
    );
    let prior = start.value;
    start.onchange = () => {
      if (end.value === prior || !end.value) end.value = start.value;
      prior = start.value;
    };
    const error = el("small");
    error.setAttribute("role", "alert");
    const close = () => {
      editor.replaceChildren();
      list.hidden = tools.hidden = false;
      add.focus();
    };
    const apply = button(t("Apply", "应用"), () => {
      try {
        const item = {
          id: e?.id ?? crypto.randomUUID(),
          start: start.value,
          end: end.value,
          type: kind.value,
          name: name.value,
        };
        calendar.entries = validateCalendar({
          ...calendar,
          entries: [...calendar.entries.filter((x) => x !== e), item],
        }).entries;
        close();
        setYear(+item.start.slice(0, 4));
      } catch (err) {
        error.textContent =
          err instanceof Error && err.message === "overlap"
            ? t(
                "Resolve the overlapping working day and day off first.",
                "工作日与休息日重叠，请先调整日期。",
              )
            : t(
                "Enter a name and a valid date range.",
                "请输入名称和有效的日期范围。",
              );
      }
    });
    apply.id = "holiday-apply";
    apply.classList.add("primary");
    const actions = el("div", "", "holiday-tools");
    actions.append(button(t("Cancel Edit", "取消编辑"), close), apply);
    editor.append(error, actions);
    tools.hidden = list.hidden = true;
    editor.scrollIntoView({ block: "nearest" });
    name.focus({ preventScroll: true });
  }
  function draw() {
    filters.forEach((b, i) =>
      b.setAttribute("aria-pressed", String(i === filter)),
    );
    const visible = rows.filter(
      (r) => !filter || !!r.custom === (filter === 2),
    );
    list.replaceChildren(
      el(
        "small",
        visible.length
          ? t(visible.length + " entries", visible.length + " 条记录")
          : t("No entries to display.", "暂无可显示的记录。"),
      ),
    );
    for (const row of visible) {
      const { custom, start, end } = row,
        box = el("div", "", "holiday-row"),
        title = el("strong", row.name);
      const n = (Date.parse(end) - Date.parse(start)) / 86400000 + 1;
      const date = button(
        format(start, year) +
          (n > 1 ? " → " + format(end, year) + " · " + n + t("d", "天") : ""),
        () => jump(start),
        t("Go to Date · ", "跳转到日期 · ") + format(start),
      );
      date.classList.add("holiday-jump");
      const kind =
        row.kind === "work"
          ? custom
            ? t("Working Day", "工作日")
            : t("Adjusted Workday", "调休上班")
          : t("Day Off", "休息日");
      box.append(
        title,
        date,
        el(
          "small",
          [
            custom ? t("Custom", "自定义") : t("Official", "官方"),
            kind === row.name ? "" : kind,
            row.effect,
          ]
            .filter(Boolean)
            .join(" · "),
        ),
      );
      if (row.label) {
        const source = el("details", "", "holiday-source");
        source.append(
          el("summary", t("Source Name", "来源名称")),
          el("small", sourceName(row.label)),
        );
        box.append(source);
      }
      if (custom) {
        const actions = el("div", "", "holiday-tools");
        actions.append(
          button(t("Edit", "编辑"), () => edit(custom)),
          button(t("Delete", "删除"), () => {
            if (!confirm(t("Delete this entire entry?", "删除此条完整记录？")))
              return;
            calendar.entries = calendar.entries.filter((x) => x !== custom);
            setYear(year);
          }),
        );
        box.append(actions);
      }
      list.append(box);
    }
  }
  draw();
}
