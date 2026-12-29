import * as E from "../domain/engine";
import * as G from "../domain/planner";
import * as Q from "../domain/meeting";
import { type Clock, type Wall } from "../domain/types";
import { $, t, zh, svg, targetOf } from "./dom";
import type { Ports } from "./ports";
export function mountMeeting(
  signal: AbortSignal,
  {
    state,
    instant,
    lockedShare,
    clock,
    home,
    name,
    pad,
    dateText,
    clockLabel,
    localLabel,
    selectTime,
    finishMotion,
    openDialog,
    openShare,
    downloadCalendar,
    choose,
  }: Pick<
    Ports,
    | "state"
    | "instant"
    | "lockedShare"
    | "clock"
    | "home"
    | "name"
    | "pad"
    | "dateText"
    | "clockLabel"
    | "localLabel"
    | "selectTime"
    | "finishMotion"
    | "openDialog"
    | "openShare"
    | "downloadCalendar"
    | "choose"
  >,
) {
  type RunCache = Map<string, ReturnType<typeof Q.scheduleRuns>>;
  const aggregateCache = new Map<
    string,
    ReturnType<typeof Q.availabilityRuns>
  >();
  const M = E.MIN;
  let meetingGeneration = 0,
    meetingChoices: number[] = [],
    meetingPreviewFrame = 0,
    meetingPreviewCache: RunCache = new Map(),
    meetingTrackCache: Map<string, ReturnType<typeof Q.timeline>> = new Map(),
    meetingSliderBounds: ReturnType<typeof Q.centeredBounds> | null = null;
  function addResultText(parent: HTMLElement, tag: string, content: string) {
    const el = document.createElement(tag);
    el.textContent = content;
    parent.append(el);
    return el;
  }
  function meetingButton(
    parent: HTMLElement,
    label: string,
    action: () => void,
  ) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "atlas-btn";
    b.textContent = label;
    b.onclick = action;
    parent.append(b);
    return b;
  }
  function refreshMeetingChoices(preferred: number | null = null) {
    const p = E.parseInput($("meeting-date").value);
    meetingChoices = p ? E.fromWall(p, home(), state.dst) : [];
    const select = $("meeting-overlap"),
      prior = preferred ?? Number(select.value);
    select.replaceChildren();
    for (const ms of meetingChoices) {
      const o = document.createElement("option");
      o.value = String(ms);
      o.textContent = "UTC" + E.offsetLabel(E.effective(ms, home(), state.dst));
      select.append(o);
    }
    if (meetingChoices.includes(prior)) select.value = String(prior);
    $("meeting-overlap-field").hidden = meetingChoices.length < 2;
  }
  const meetingDuration = () =>
    Number(
      $("meeting-duration").querySelector<HTMLInputElement>("input:checked")
        ?.value,
    );
  const meetingMeta = () =>
    Q.meetingMetadata({
      title: $("meeting-name").value,
      description: $("meeting-description").value,
    });
  function syncMeetingMeta() {
    for (const id of ["meeting-name", "meeting-description"] as const) {
      const el = $(id);
      const v = Q.singleLine(el.value).slice(0, el.maxLength);
      if (el.value !== v) el.value = v;
      $(id + "-count").textContent = v.length + " / " + el.maxLength;
    }
  }
  for (const id of ["meeting-name", "meeting-description"] as const)
    $(id).addEventListener("input", syncMeetingMeta, { signal });
  const meetingAligned = () => $("meeting-align").checked;
  const meetingIds = () =>
    Array.from(
      $("meeting-cities").querySelectorAll<HTMLInputElement>("input:checked"),
      (b) => b.value,
    );
  function meetingTarget() {
    return meetingChoices.length === 1
      ? meetingChoices[0]!
      : Number($("meeting-overlap").value);
  }
  function cancelMeetingPreview() {
    if (meetingPreviewFrame) cancelAnimationFrame(meetingPreviewFrame);
    meetingPreviewFrame = 0;
  }
  function queueMeetingPreview() {
    cancelMeetingPreview();
    meetingPreviewFrame = requestAnimationFrame(() => {
      meetingPreviewFrame = 0;
      if ($("meeting-dialog").open) renderPreferredPreview();
    });
  }
  function invalidateMeeting() {
    meetingGeneration++;
    $("meeting-results").replaceChildren();
    $("meeting-status").textContent = "";
    $("meeting-run").disabled = false;
    queueMeetingPreview();
  }
  function syncQuickButtons() {
    const target = meetingTarget(),
      valid = meetingChoices.includes(target),
      now = Date.now();
    // Restrict the native picker by local date, not wall-clock minute: a fall-back
    // transition may repeat an earlier clock time that is actually in the future.
    // The shared UTC guard enforces the exact minute for every selection.
    const minDate =
      G.dateKey(E.local(Q.earliest(now), home(), state.dst)) + "T00:00";
    if ($("meeting-date").min !== minDate) $("meeting-date").min = minDate;
    for (const button of $("meeting-quick").querySelectorAll<HTMLButtonElement>(
      "[data-minutes]",
    )) {
      button.disabled =
        !valid ||
        Q.quickStart(
          target,
          Number(button.dataset.minutes),
          home(),
          state.dst,
          meetingDuration(),
          meetingAligned(),
          now,
        ) === null;
    }
  }
  function syncMeetingSlider(target: number, recenter = false) {
    const slider = $("meeting-slider");
    if (!meetingChoices.includes(target)) {
      meetingSliderBounds = null;
      slider.disabled = true;
      $("meeting-slider-value").textContent = "—";
      syncQuickButtons();
      return;
    }
    if (recenter || !meetingSliderBounds)
      meetingSliderBounds = Q.centeredBounds(target, 120);
    const local = E.local(target, home(), state.dst),
      anchor = meetingSliderBounds.anchor;
    slider.min = "-720";
    slider.max = "720";
    slider.value = String(Math.round((target - anchor) / M));
    slider.disabled = false;
    $("meeting-slider-value").textContent =
      clockLabel(local) +
      (G.dateKey(local) !== G.dateKey(E.local(anchor, home(), state.dst))
        ? " · " + dateText(local, true)
        : "");
    slider.setAttribute("aria-valuetext", localLabel(target, state.home));
    syncQuickButtons();
  }
  function setMeetingStart(
    target: number | null,
    { recenter = false, within = false, exact = false } = {},
  ) {
    if (!Number.isFinite(target) || (!meetingChoices.length && !recenter))
      return false;
    if (target === null) return false;
    const current = meetingTarget(),
      window = meetingSliderBounds,
      now = Date.now(),
      duration = meetingDuration();
    let min = within && window ? window.anchor - 720 * M : -Infinity,
      max = within && window ? window.anchor + 720 * M : Infinity;
    if (exact) {
      if (
        !Q.isFuture(target, now) ||
        (meetingAligned() &&
          !Q.alignedStart(target, home(), state.dst, duration))
      ) {
        syncMeetingSlider(current);
        return false;
      }
    } else {
      target = Q.normalizeStart(
        target,
        home(),
        state.dst,
        duration,
        meetingAligned(),
        now,
        min,
        max,
      );
      // If a long-open dialog has outlived the entire slider window, advance
      // to a valid start and establish a new window instead of retaining the past.
      if (target === null && within && window) {
        target = Q.normalizeStart(
          Q.earliest(now),
          home(),
          state.dst,
          duration,
          meetingAligned(),
          now,
        );
        recenter = true;
      }
      if (target === null) {
        syncMeetingSlider(current);
        return false;
      }
    }
    const value = E.inputValue(E.local(target, home(), state.dst));
    if (!E.parseInput(value) || value > "2100-12-30T23:59") {
      syncMeetingSlider(current);
      return false;
    }
    $("meeting-date").value = value;
    refreshMeetingChoices(target);
    const outside = window && Math.abs(target - window.anchor) > 720 * M;
    syncMeetingSlider(target, recenter || !!outside);
    invalidateMeeting();
    return true;
  }
  function applyMeetingDate() {
    refreshMeetingChoices();
    const target = meetingTarget();
    if (meetingChoices.includes(target)) {
      const adjusted = !Q.isFuture(target, Date.now());
      if (setMeetingStart(target, { recenter: true }) && adjusted)
        $("meeting-status").textContent = t(
          "Start time adjusted to maintain at least 30 minutes' notice.",
          "开始时间已调整，确保至少提前30分钟。",
        );
    } else {
      syncMeetingSlider(target, true);
      invalidateMeeting();
    }
  }
  $("meeting-date").onchange = applyMeetingDate;
  $("meeting-date").addEventListener(
    "blur",
    () => {
      if ($("meeting-dialog").open) applyMeetingDate();
    },
    { signal },
  );
  $("meeting-overlap").onchange = () =>
    setMeetingStart(meetingTarget(), { recenter: true });
  $("meeting-duration").onchange = () => {
    const target = meetingTarget();
    if (!meetingChoices.includes(target) || !setMeetingStart(target))
      invalidateMeeting();
  };
  $("meeting-align").onchange = () => {
    const target = meetingTarget();
    if (
      !meetingChoices.includes(target) ||
      !setMeetingStart(target, { recenter: true })
    )
      invalidateMeeting();
  };
  $("meeting-cities").onchange = invalidateMeeting;
  $("meeting-slider").oninput = () => {
    if (!meetingSliderBounds) return;
    setMeetingStart(
      meetingSliderBounds.anchor + Number($("meeting-slider").value) * M,
      { within: true },
    );
  };
  for (const button of $("meeting-quick").querySelectorAll<HTMLButtonElement>(
    "[data-minutes]",
  ))
    button.onclick = () => {
      const target = meetingTarget(),
        delta = Number(button.dataset.minutes);
      if (!meetingChoices.includes(target)) return;
      const next = Q.quickStart(
        target,
        delta,
        home(),
        state.dst,
        meetingDuration(),
        meetingAligned(),
        Date.now(),
      );
      if (next !== null) setMeetingStart(next, { exact: true });
      else syncQuickButtons();
    };

  // Capture on the persistent preview container, not the SVG that is rebuilt on
  // every slider update. Preserve vertical touch scrolling until horizontal intent.
  const meetingDragHost = $("meeting-preview");
  let meetingDrag: {
    id: number;
    x: number;
    y: number;
    target: number;
    last: number;
    active: boolean;
    width: number;
    minutes: number;
  } | null = null;
  function moveMeetingGraph(event: PointerEvent) {
    const d = meetingDrag;
    if (!d || event.pointerId !== d.id) return;
    const dx = event.clientX - d.x,
      dy = event.clientY - d.y;
    if (!d.active) {
      if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) {
        finishMeetingGraph(event);
        return;
      }
      if (Math.abs(dx) < 5) return;
      d.active = true;
    }
    const target = d.target + Math.round((dx / d.width) * d.minutes) * M;
    if (target !== d.last) {
      d.last = target;
      setMeetingStart(target, { within: true });
    }
    if (event.cancelable) event.preventDefault();
  }
  function finishMeetingGraph(event: PointerEvent) {
    if (!meetingDrag || event.pointerId !== meetingDrag.id) return;
    const id = meetingDrag.id;
    meetingDrag = null;
    if (meetingDragHost.hasPointerCapture(id))
      meetingDragHost.releasePointerCapture(id);
  }
  meetingDragHost.addEventListener(
    "pointerdown",
    (event) => {
      const track = targetOf(event).closest<HTMLElement>(
        ".atlas-meeting-drag-region",
      );
      if (
        !track ||
        !event.isPrimary ||
        event.button !== 0 ||
        !meetingSliderBounds
      )
        return;
      const rect = track
          .querySelector(".atlas-meeting-axis")!
          .getBoundingClientRect(),
        target = meetingTarget();
      if (!rect.width || !meetingChoices.includes(target)) return;
      meetingDrag = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        width: (rect.width * 338) / 340,
        minutes: 1440 + meetingDuration(),
        target,
        last: target,
        active: false,
      };
      meetingDragHost.setPointerCapture(event.pointerId);
    },
    { signal },
  );
  meetingDragHost.addEventListener("pointermove", moveMeetingGraph, { signal });
  for (const type of [
    "pointerup",
    "pointercancel",
    "lostpointercapture",
  ] as const)
    meetingDragHost.addEventListener(type, finishMeetingGraph, { signal });

  function updatePreferredAvailability() {
    const card = $("meeting-preview").querySelector<HTMLElement>(
      "[data-meeting-start]",
    );
    if (!card) return;
    const valid = Q.isFuture(Number(card.dataset.meetingStart), Date.now());
    for (const b of card.querySelectorAll<HTMLButtonElement>("button"))
      b.disabled = !valid;
    $("meeting-preview-status").textContent = valid
      ? ""
      : t(
          "This time has passed or starts in less than 30 minutes. Adjust it or request alternatives.",
          "此时间已过去或不足30分钟，请调整时间或查看建议方案。",
        );
  }
  function renderPreferredPreview() {
    const target = meetingTarget(),
      duration = meetingDuration(),
      ids = meetingIds(),
      result = $("meeting-preview");
    result.replaceChildren();
    $("meeting-preview-status").textContent = "";
    if (
      !meetingChoices.includes(target) ||
      ![15, 30, 60, 120].includes(duration) ||
      !meetingSliderBounds
    ) {
      $("meeting-preview-status").textContent = t(
        "Choose a valid local date and time.",
        "请选择有效的当地日期和时间。",
      );
      return;
    }
    try {
      const b = meetingSliderBounds;
      if (meetingTrackCache.size > Math.max(64, ids.length * 3))
        meetingTrackCache.clear();
      if (meetingPreviewCache.size > Math.max(64, ids.length * 6))
        meetingPreviewCache.clear();
      const tracks = ids.map((id) => {
        const k = id + "|" + b.start + "|" + b.end;
        let track = meetingTrackCache.get(k);
        if (!track) {
          track = Q.timeline(b, clock(id), G.profile(state, id), state.dst);
          meetingTrackCache.set(k, track);
        }
        return track;
      });
      const s = Q.scoreSlot(b, tracks, target, duration);
      if (s)
        renderMeetingSlot(
          result,
          s,
          ids,
          duration,
          t("Preferred Time", "期望时间"),
          true,
          meetingPreviewCache,
        );
      updatePreferredAvailability();
    } catch {
      $("meeting-preview-status").textContent = t(
        "Unable to preview this time.",
        "无法预览此时间。",
      );
    }
  }
  $("meeting-open").onclick = () => {
    if (lockedShare) return;
    finishMotion();
    meetingGeneration++;
    cancelMeetingPreview();
    meetingPreviewCache = new Map();
    meetingTrackCache = new Map();
    aggregateCache.clear();
    meetingSliderBounds = null;
    const now = Date.now(),
      requested = Math.max(Math.ceil(instant() / M) * M, Q.earliest(now));
    $("meeting-duration").querySelector<HTMLInputElement>(
      'input[value="30"]',
    )!.checked = true;
    $("meeting-align").checked = true;
    $("meeting-name").value = "";
    $("meeting-description").value = "";
    syncMeetingMeta();
    const target =
      Q.normalizeStart(requested, home(), state.dst, 30, true, now) ??
      requested;
    $("meeting-date").value = E.inputValue(E.local(target, home(), state.dst));
    refreshMeetingChoices(target);
    $("meeting-basis").textContent = t(
      "Choose a time in " +
        name(home()) +
        ". Drag the slider up to 12 hours earlier or later. All meeting starts must be at least 30 minutes from now, even with alignment off. Select Suggest Alternatives to find nearby options.",
      "选择" +
        name(home()) +
        "的期望时间，向前或向后拖动滑块最多12小时。无论是否对齐，会议开始时间都须距离实际当前时间至少30分钟。点击建议方案查找附近时段。",
    );
    const box = $("meeting-cities");
    box.replaceChildren();
    for (const id of [state.home, ...state.others]) {
      const l = document.createElement("label"),
        b = document.createElement("input");
      b.type = "checkbox";
      b.value = id;
      b.checked = true;
      b.disabled = id === state.home;
      l.append(b, document.createTextNode(name(clock(id))));
      box.append(l);
    }
    $("meeting-results").replaceChildren();
    $("meeting-preview").replaceChildren();
    $("meeting-status").textContent = "";
    $("meeting-preview-status").textContent = "";
    $("meeting-run").disabled = false;
    syncMeetingSlider(target);
    openDialog("meeting-dialog");
    renderPreferredPreview();
  };
  $("meeting-close").onclick = () => $("meeting-dialog").close();
  $("meeting-dialog").addEventListener(
    "close",
    () => {
      meetingGeneration++;
      cancelMeetingPreview();
      $("meeting-run").disabled = false;
      meetingPreviewCache.clear();
      meetingTrackCache.clear();
    },
    { signal },
  );
  // One UTC coordinate system per chart; HTML headings avoid SVG text overflow.
  function renderMeetingSummary(
    card: HTMLElement,
    s: Q.Score,
    ids: readonly string[],
  ) {
    const summary = Q.meetingSummary(s),
      total = ids.length,
      block = document.createElement("div");
    block.className = "atlas-meeting-summary";
    const head = document.createElement("div");
    head.className = "atlas-meeting-summary-head";
    addResultText(head, "strong", t("Meeting Summary", "会议概况"));
    const quality = addResultText(
      head,
      "span",
      summary.rest
        ? t("Rest-time Conflict", "休息时间冲突")
        : summary.contact
          ? t("Partly Outside Work", "部分非工作时间")
          : t("All Within Work", "全部处于工作时间"),
    );
    quality.className = "atlas-meeting-quality";
    quality.dataset.quality = summary.rest
      ? "rest"
      : summary.contact
        ? "contact"
        : "work";
    block.append(head);
    const counts = document.createElement("div");
    counts.className = "atlas-meeting-counts";
    const bar = document.createElement("div");
    bar.className = "atlas-meeting-summary-bar";
    bar.setAttribute("aria-hidden", "true");
    for (const [key, label] of [
      ["work", t("Working", "工作中")],
      ["contact", t("Available", "可联系")],
      ["rest", t("Rest / Off", "休息 / 休息日")],
    ] as const) {
      const item = document.createElement("div");
      item.className = "atlas-meeting-count";
      item.dataset.status = key;
      addResultText(item, "strong", String(summary[key]));
      addResultText(item, "small", label);
      counts.append(item);
      if (summary[key]) {
        const segment = document.createElement("span");
        segment.className = "atlas-schedule-" + key;
        segment.style.flexGrow = String(summary[key]);
        bar.append(segment);
      }
    }
    block.append(counts, bar);
    addResultText(
      block,
      "p",
      t(
        summary.work + "/" + total + " cities working throughout.",
        summary.work + "/" + total + " 个城市全程处于工作时间。",
      ),
    );
    card.append(block);
  }
  function meetingGraphic(
    parent: HTMLElement,
    s: Q.Score,
    ids: readonly string[],
    cache: RunCache,
    anchor = s.start,
    preferred = false,
  ) {
    const figure = document.createElement("figure");
    figure.className = "atlas-meeting-graphic";
    const region = document.createElement("div");
    region.className = "atlas-meeting-timelines";
    if (preferred) region.classList.add("atlas-meeting-drag-region");
    figure.append(region);
    const labels = {
      work: t("Work", "工作"),
      contact: t("Available", "可联系"),
      rest: t("Rest", "休息"),
      off: t("Day Off", "休息日"),
      meeting: t("Meeting", "会议"),
    };
    const basis = Q.centeredGraphicBounds(
      anchor,
      Math.round((s.end - s.start) / M),
    );
    const start = basis.start,
      end = basis.end,
      L = 1,
      R = 339,
      x = (at: number) => L + ((at - start) / (end - start)) * (R - L);
    const homeStart = E.local(start, home(), state.dst),
      homeEnd = E.local(end, home(), state.dst);
    // Civil-time ticks, resolved through the same DST-aware wall-clock engine.
    const civilTicks = (city: Clock, hours: number[]) => {
      const first = E.local(start, city, state.dst),
        last = E.local(end, city, state.dst);
      const from =
        E.utc({ year: first.year, month: first.month, day: first.day }) - E.DAY;
      const until =
        E.utc({ year: last.year, month: last.month, day: last.day }) + E.DAY;
      const ticks = new Set<number>();
      for (let day = from; day <= until; day += E.DAY) {
        for (const hour of hours) {
          const wall = E.parts(day + hour * 60 * M, "UTC");
          for (const at of E.fromWall(wall, city, state.dst))
            if (at >= start && at <= end) ticks.add(at);
        }
      }
      return [...ticks].sort((a, b) => a - b);
    };
    const ticks = civilTicks(home(), [0, 6, 12, 18]);
    const midnightTicks = (city: Clock) => civilTicks(city, [0]);
    const clockTime = (p: Wall) => pad(p.hour) + ":" + pad(p.minute);
    const localRange = (a: Wall, b: Wall) =>
      clockLabel(a) + " – " + clockLabel(b);
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    const weekdays = zh()
      ? ["周日", "周一", "周二", "周三", "周四", "周五", "周六"]
      : ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
    const dateTag = (a: Wall, b: Wall) => {
      const weekday = weekdays[new Date(E.utc(a)).getUTCDay()],
        crossYear = a.year !== b.year,
        crossMonth = crossYear || a.month !== b.month,
        crossDay = G.dateKey(a) !== G.dateKey(b);
      const first = zh()
        ? (crossYear ? a.year + "年" : "") + a.month + "月" + a.day
        : (crossYear ? a.year + " " : "") + months[a.month - 1]! + a.day;
      if (!crossDay) return weekday + " " + first + (zh() ? "日" : "");
      const last = zh()
        ? (crossYear ? b.year + "年" : "") +
          (crossMonth ? b.month + "月" : "") +
          b.day +
          "日"
        : (crossYear ? b.year + " " : "") +
          (crossMonth ? months[b.month - 1]! : "") +
          b.day;
      return weekday + " " + first + " → " + last;
    };
    // Retain the complete axis date range as a tooltip, not an extra visible row.
    figure.title =
      name(home()) +
      " · " +
      dateText(homeStart, true) +
      (G.dateKey(homeStart) !== G.dateKey(homeEnd)
        ? " – " + dateText(homeEnd, true)
        : "") +
      (state.dst ? "" : " · " + t("DST Off", "夏令时关闭"));
    const axis = svg("svg", {
      viewBox: "0 0 340 18",
      class: "atlas-meeting-axis",
      "aria-hidden": "true",
    });
    for (const at of ticks) {
      const part = E.local(at, home(), state.dst);
      const display = clockTime(part);
      const label = svg("text", {
        x: x(at),
        y: 12,
        "text-anchor": x(at) < 16 ? "start" : x(at) > 324 ? "end" : "middle",
        class: "atlas-schedule-label",
      });
      label.textContent = display;
      axis.append(label);
    }
    region.append(axis);
    const rowRuns = ids.map((id) => {
      const k = id + "|" + start + "|" + end;
      let runs = cache.get(k);
      if (!runs) {
        runs = Q.scheduleRuns(
          start,
          end,
          clock(id),
          G.profile(state, id),
          state.dst,
        );
        cache.set(k, runs);
      }
      return runs;
    });
    const aggregate = document.createElement("div");
    aggregate.className = "atlas-meeting-aggregate";
    const aggregateHead = document.createElement("div");
    aggregateHead.className = "atlas-meeting-graph-head";
    addResultText(
      aggregateHead,
      "strong",
      t("Overall Availability", "综合可用时间"),
    );
    addResultText(
      aggregateHead,
      "span",
      t("All " + ids.length + " Cities", "全部 " + ids.length + " 个城市"),
    );
    aggregate.append(aggregateHead);
    const aggregateGraph = svg("svg", {
      viewBox: "0 0 340 34",
      role: "img",
      "aria-label": t(
        "Proportion of cities working, available, resting or on a day off over time",
        "各时间段工作、可联系、休息和休息日的城市比例",
      ),
    });
    const aggregateKey = "aggregate|" + start + "|" + end + "|" + ids.join(",");
    let availability = aggregateCache.get(aggregateKey);
    if (!availability) {
      availability = Q.availabilityRuns(start, end, rowRuns);
      if (aggregateCache.size > 64) aggregateCache.clear();
      aggregateCache.set(aggregateKey, availability);
    }
    for (const run of availability) {
      let y = 5;
      for (const code of ["work", "contact", "rest", "off"] as const) {
        const height = (24 * run[code]) / ids.length;
        if (!height) continue;
        const rect = svg("rect", {
          x: x(run.start),
          y,
          width: x(run.end) - x(run.start),
          height,
          class: "atlas-schedule-" + code,
        });
        const tip = svg("title");
        tip.textContent =
          clockTime(E.local(run.start, home(), state.dst)) +
          " – " +
          clockTime(E.local(run.end, home(), state.dst)) +
          " · " +
          run[code] +
          "/" +
          ids.length +
          " " +
          labels[code];
        rect.append(tip);
        aggregateGraph.append(rect);
        y += height;
      }
    }
    for (const at of ticks)
      aggregateGraph.append(
        svg("line", {
          x1: x(at),
          y1: 5,
          x2: x(at),
          y2: 29,
          class: "atlas-schedule-grid",
        }),
      );
    aggregateGraph.append(
      svg("rect", {
        x: x(s.start),
        y: 2,
        width: x(s.end) - x(s.start),
        height: 30,
        rx: 2,
        class: "atlas-schedule-meeting",
      }),
    );
    aggregate.append(aggregateGraph);
    region.append(aggregate);
    for (const [index, id] of ids.entries()) {
      const city = clock(id),
        row = document.createElement("div");
      row.className = "atlas-meeting-graph-row";
      const head = document.createElement("div");
      head.className = "atlas-meeting-graph-head";
      const local = (at: number) => E.local(at, city, state.dst),
        from = local(s.start),
        to = local(s.end);
      const identity = document.createElement("div"),
        title = document.createElement("strong"),
        range = document.createElement("span");
      identity.className = "atlas-meeting-city-label";
      title.textContent = name(city);
      identity.append(title);
      const details = document.createElement("div"),
        tag = document.createElement("small");
      details.className = "atlas-meeting-local-details";
      tag.className = "atlas-meeting-date-tag";
      tag.textContent = dateTag(from, to);
      range.className = "atlas-meeting-local-range";
      range.textContent = localRange(from, to);
      range.title = localLabel(s.start, id) + " – " + localLabel(s.end, id);
      tag.title = range.title;
      details.append(tag, range);
      head.append(identity, details);
      row.append(head);
      const graph = svg("svg", {
        viewBox: "0 0 340 26",
        role: "img",
        "aria-label": name(city) + ": " + range.title,
      });
      for (const run of rowRuns[index]!) {
        const rect = svg("rect", {
          x: x(run.start),
          y: 5,
          width: x(run.end) - x(run.start),
          height: 16,
          class: "atlas-schedule-" + run.code,
        });
        const tip = svg("title");
        tip.textContent =
          labels[run.code] +
          ": " +
          dateText(local(run.start), true) +
          " " +
          clockTime(local(run.start)) +
          " – " +
          dateText(local(run.end), true) +
          " " +
          clockTime(local(run.end));
        rect.append(tip);
        graph.append(rect);
      }
      for (const at of ticks)
        graph.append(
          svg("line", {
            x1: x(at),
            y1: 5,
            x2: x(at),
            y2: 21,
            class: "atlas-schedule-grid",
          }),
        );
      // Midnight ticks extend outside the bar only; leave its grid and fill intact.
      for (const at of midnightTicks(city)) {
        for (const [y1, y2] of [
          [3, 5],
          [21, 23],
        ] as const)
          graph.append(
            svg("line", {
              x1: x(at),
              y1,
              x2: x(at),
              y2,
              class: "atlas-schedule-midnight",
            }),
          );
      }
      const outline = svg("rect", {
        x: x(s.start),
        y: 2,
        width: x(s.end) - x(s.start),
        height: 22,
        rx: 2,
        class: "atlas-schedule-meeting",
      });
      const tip = svg("title");
      tip.textContent = labels.meeting + ": " + range.title;
      outline.append(tip);
      graph.append(outline);
      row.append(graph);
      region.append(row);
    }
    const legend = document.createElement("div");
    legend.className = "atlas-meeting-legend";
    for (const key of ["work", "contact", "rest", "off", "meeting"] as const) {
      const item = document.createElement("span"),
        swatch = document.createElement("i");
      swatch.className = "atlas-schedule-" + key;
      item.append(swatch, document.createTextNode(labels[key]));
      legend.append(item);
    }
    figure.append(legend);
    const note = document.createElement("figcaption");
    note.textContent = t(
      "Time Axis: " +
        name(home()) +
        " · Overall bar shows proportions of cities in each status. Each city row shows local meeting time.",
      "时间轴：" +
        name(home()) +
        " · 综合条显示各状态的城市比例，各城市行显示当地会议时间。",
    );
    figure.append(note);
    parent.append(figure);
  }
  function renderMeetingSlot(
    parent: HTMLElement,
    s: Q.Score,
    ids: readonly string[],
    duration: number,
    label: string,
    preferred = false,
    graphicCache: RunCache = new Map(),
  ) {
    const card = document.createElement("article");
    card.className = "atlas-meeting-slot";
    if (preferred) card.classList.add("atlas-preferred-slot");
    card.dataset.meetingStart = String(s.start);
    addResultText(card, "h3", label);
    const range = addResultText(
      card,
      "p",
      Q.compactMeetingRange(
        s.start,
        s.end,
        home(),
        state.dst,
        state.format,
        zh(),
      ),
    );
    range.className = "atlas-meeting-range";
    range.title =
      localLabel(s.start, state.home) + " – " + localLabel(s.end, state.home);
    renderMeetingSummary(card, s, ids);
    meetingGraphic(
      card,
      s,
      ids,
      graphicCache,
      preferred && meetingSliderBounds ? meetingSliderBounds.anchor : s.start,
      preferred,
    );
    for (let i = 0; i < ids.length; i++) {
      const p = s.per[i]!,
        id = ids[i]!;
      let detail = p.outside
        ? t(" · outside work: ", " · 非工作时间：") +
          p.outside +
          t(" min", " 分钟")
        : t(" · working", " · 工作中");
      if (p.before)
        detail += t(" · early: ", " · 提前：") + p.before + t(" min", " 分钟");
      if (p.after)
        detail += t(" · late: ", " · 延后：") + p.after + t(" min", " 分钟");
      if (p.hard)
        detail +=
          t(" · rest/day off: ", " · 休息：") + p.hard + t(" min", " 分钟");
      addResultText(card, "p", name(clock(id)) + detail);
    }
    const actions = document.createElement("div");
    actions.className = "atlas-settings-buttons";
    card.append(actions);
    const fresh = (action: () => void) => () => {
      if (!Q.isFuture(s.start, Date.now())) {
        pruneMeetingResults();
        updatePreferredAvailability();
        return;
      }
      action();
    };
    meetingButton(
      actions,
      t("Select", "选中"),
      fresh(() => {
        choose({
          start: s.start,
          duration,
          ids: [...ids],
          home: state.home,
          meta: meetingMeta(),
        });
        selectTime(s.start);
        $("meeting-dialog").close();
      }),
    );
    meetingButton(
      actions,
      t("Share", "分享"),
      fresh(() => {
        const meta = meetingMeta();
        $("meeting-dialog").close();
        openShare(s.start, ids, "time", duration, meta);
      }),
    );
    meetingButton(
      actions,
      t("Calendar", "日历"),
      fresh(() => downloadCalendar(s.start, s.end, ids, meetingMeta())),
    );
    parent.append(card);
  }
  function pruneMeetingResults() {
    if (!$("meeting-dialog").open) return;
    const target = meetingTarget(),
      now = Date.now();
    const dateInput = $("meeting-date"),
      committed =
        meetingChoices.includes(target) &&
        dateInput.value === E.inputValue(E.local(target, home(), state.dst));
    if (
      committed &&
      document.activeElement !== dateInput &&
      !Q.isFuture(target, now)
    ) {
      if (setMeetingStart(target, { recenter: !meetingSliderBounds })) {
        $("meeting-status").textContent = t(
          "Start time adjusted to maintain at least 30 minutes' notice.",
          "开始时间已调整，确保至少提前30分钟。",
        );
        return;
      }
    }
    syncQuickButtons();
    updatePreferredAvailability();
    let removed = false;
    for (const card of $("meeting-results").querySelectorAll<HTMLElement>(
      "[data-meeting-start]",
    ))
      if (!Q.isFuture(Number(card.dataset.meetingStart), Date.now())) {
        card.remove();
        removed = true;
      }
    if (removed)
      $("meeting-status").textContent = t(
        "Expired options removed. Review times again for updated recommendations.",
        "已移除不足30分钟的方案，请重新查看方案。",
      );
  }
  const timer = window.setInterval(pruneMeetingResults, 1000);
  $("meeting-run").onclick = async () => {
    refreshMeetingChoices();
    const requested = meetingTarget();
    if (
      meetingChoices.includes(requested) &&
      !Q.isFuture(requested, Date.now())
    )
      setMeetingStart(requested, { recenter: true });
    const job = ++meetingGeneration,
      duration = meetingDuration(),
      ids = meetingIds(),
      result = $("meeting-results"),
      status = $("meeting-status");
    result.replaceChildren();
    const target = meetingTarget();
    if (
      ![15, 30, 60, 120].includes(duration) ||
      !meetingChoices.includes(target) ||
      !Q.isFuture(target, Date.now()) ||
      $("meeting-date").value > "2100-12-30T23:59"
    ) {
      status.textContent = t(
        "Choose a valid local time and duration. Skipped DST times are not valid.",
        "请选择有效当地时间和时长。夏令时跳过的时间无效。",
      );
      return;
    }
    $("meeting-run").disabled = true;
    status.textContent = t("Calculating…", "计算中…");
    try {
      await new Promise((resolve) => setTimeout(resolve, 0));
      if (job !== meetingGeneration) return;
      const bounds = Q.nearbyBounds(target, duration, Date.now());
      if (!bounds) {
        status.textContent = t(
          "No future options within six hours. Choose a later preferred time.",
          "前后六小时内没有符合提前30分钟要求的方案，请选择更晚的时间。",
        );
        return;
      }
      const tracks = [];
      for (let i = 0; i < ids.length; i++) {
        if (job !== meetingGeneration) return;
        status.textContent =
          t("Calculating ", "计算中 ") + (i + 1) + "/" + ids.length;
        tracks.push(
          Q.timeline(
            bounds,
            clock(ids[i]!),
            G.profile(state, ids[i]!),
            state.dst,
          ),
        );
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      if (job !== meetingGeneration) return;
      const ranked = Q.recommend(
          bounds,
          tracks,
          target,
          duration,
          Date.now(),
          meetingAligned()
            ? (at) => Q.alignedStart(at, home(), state.dst, duration)
            : null,
        ),
        graphicCache = meetingPreviewCache;
      status.textContent = t(
        "Nearby alternatives starting at least 30 minutes from now.",
        "距离实际当前时间至少30分钟的备选方案。",
      );
      for (const [slots, earlier] of [
        [ranked.earlier, true],
        [ranked.later, false],
      ] as const) {
        if (!slots.length) continue;
        addResultText(
          result,
          "h3",
          earlier
            ? t("Earlier Alternatives", "较早备选")
            : t("Later Alternatives", "较晚备选"),
        ).className = "atlas-meeting-section-title";
        for (const s of slots)
          renderMeetingSlot(
            result,
            s,
            ids,
            duration,
            (earlier ? t("Earlier By ", "提前 ") : t("Later By ", "延后 ")) +
              Math.abs(s.delta) +
              t(" Mins", " 分钟"),
            false,
            graphicCache,
          );
      }
      if (!ranked.earlier.length && !ranked.later.length)
        status.textContent = t(
          "No eligible options. Choose a later preferred time.",
          "没有符合条件的方案，请选择更晚的时间。",
        );
    } catch {
      if (job === meetingGeneration)
        status.textContent = t(
          "Unable to calculate this time.",
          "无法计算该时间。",
        );
    } finally {
      if (job === meetingGeneration) $("meeting-run").disabled = false;
    }
  };

  return {
    disposeMeeting: () => {
      clearInterval(timer);
      meetingGeneration++;
      cancelMeetingPreview();
    },
  };
}
