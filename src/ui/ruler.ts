import * as E from "../domain/engine";
import * as P from "../domain/preferences";
import { $, t, zh, svg } from "./dom";
import type { Ports } from "./ports";
export function mountRuler(
  signal: AbortSignal,
  {
    state,
    home,
    instant,
    lockedShare,
    validInstant,
    localLabel,
    clockLabel,
    dateText,
    dayDelta,
    locale,
    persist,
    update,
    openDate,
  }: Pick<
    Ports,
    | "state"
    | "home"
    | "instant"
    | "lockedShare"
    | "validInstant"
    | "localLabel"
    | "clockLabel"
    | "dateText"
    | "dayDelta"
    | "locale"
    | "persist"
    | "update"
    | "openDate"
  >,
) {
  type RulerDrag = {
    id: number;
    x: number;
    latest: number;
    ms: number;
    moved: boolean;
    samples: { x: number; ts: number }[];
  };
  const M = E.MIN;
  const ruler = $("ruler"),
    ticks = $("ticks"),
    scale = () =>
      state.step <= 5
        ? 8
        : state.step <= 15
          ? 3.2
          : state.step <= 60
            ? 1.6
            : 96 / state.step;
  let tickCache: { key: string; anchor: number; group: SVGGElement } | null =
    null;
  const dock = ruler.closest<HTMLElement>(".atlas-dock")!,
    dockPanel = $("dock-panel"),
    dockToggle = $("dock-toggle");
  function renderLockedShare() {
    if (!lockedShare) return;
    $("shared-meeting").hidden = false;
    $("shared-notice").querySelector(".en")!.textContent =
      "Read-Only Shared View · Your settings are unchanged.";
    $("shared-notice").querySelector(".zh")!.textContent =
      "只读分享视图 · 不会更改你的设置。";
    $("shared-meeting-title").textContent =
      lockedShare.title ||
      (lockedShare.duration
        ? t("Shared Meeting", "共享会议")
        : t("Shared Time", "共享时间"));
    $("shared-meeting-description").textContent = lockedShare.description || "";
    $("shared-meeting-description").hidden = !lockedShare.description;
    $("shared-meeting-time").textContent =
      localLabel(lockedShare.instant, state.home) +
      (lockedShare.duration
        ? " – " +
          localLabel(
            lockedShare.instant + lockedShare.duration * M,
            state.home,
          ) +
          " · " +
          lockedShare.duration +
          t(" Mins", " 分钟")
        : "");
    $("shared-calendar").hidden = !lockedShare.duration;
  }
  function syncDock() {
    if (lockedShare) {
      dock.inert = true;
      dock.setAttribute("aria-hidden", "true");
      measureDock();
      return;
    }
    dock.classList.toggle("atlas-dock-collapsed", state.dockCollapsed);
    dockPanel.inert = state.dockCollapsed;
    dockPanel.setAttribute("aria-hidden", String(state.dockCollapsed));
    $("collapsed-time").hidden = !state.dockCollapsed;
    $("collapsed-play-time").hidden = !state.dockCollapsed;
    dockToggle.setAttribute("aria-expanded", String(!state.dockCollapsed));
    const label = state.dockCollapsed
      ? t("Expand Time Ruler", "展开时间刻度")
      : t("Collapse Time Ruler", "折叠时间刻度");
    dockToggle.title = label;
    dockToggle.setAttribute("aria-label", label);
    tickCache = null;
    measureDock();
  }
  function measureDock() {
    document.body.style.setProperty(
      "--atlas-dock-height",
      Math.ceil(dock.getBoundingClientRect().height) + "px",
    );
  }
  let observer: ResizeObserver | undefined;
  if (typeof ResizeObserver === "function")
    observer = new ResizeObserver(measureDock);
  observer?.observe(dock);
  window.addEventListener("resize", measureDock, { signal });
  dockToggle.onclick = () => {
    // Folding is a layout change, not a time-navigation command.
    if (!playTimer) finishMotion();
    lastTap = null;
    dock.classList.add("atlas-dock-animated");
    state.dockCollapsed = !state.dockCollapsed;
    syncDock();
    persist();
    update();
  };
  function drawRuler(ms: number) {
    const width = Math.max(1, ruler.clientWidth || 600),
      mid = width / 2,
      pxPerMinute = scale(),
      minor =
        state.step <= 5
          ? state.step
          : state.step <= 15
            ? 5
            : state.step <= 60
              ? 15
              : state.step / 4,
      majorEvery =
        state.step <= 5
          ? 15
          : state.step <= 15
            ? 30
            : state.step <= 60
              ? 60
              : state.step;
    const baseOffset = E.effective(ms, home(), state.dst) * M;
    const key = [
      width,
      state.home,
      state.dst,
      state.step,
      state.format,
      locale(),
      baseOffset,
    ].join("|");
    if (
      !tickCache ||
      tickCache.key !== key ||
      (Math.abs(ms - tickCache.anchor) / M) * pxPerMinute > width * 0.7
    ) {
      const anchor = ms,
        wall = anchor + baseOffset,
        span = ((width * 1.4) / pxPerMinute) * M,
        group = svg("g");
      const first = Math.floor((wall - span) / (minor * M)) * minor * M,
        last = wall + span;
      ticks.setAttribute("viewBox", "0 0 " + width + " 80");
      let previous = E.local(first - baseOffset - minor * M, home(), state.dst);
      for (let w = first; w <= last; w += minor * M) {
        const point = w - baseOffset,
          x = mid + ((point - anchor) / M) * pxPerMinute;
        const p = E.local(point, home(), state.dst),
          major = (p.hour * 60 + p.minute) % majorEvery === 0,
          hour = state.step > 60 ? major : p.minute === 0,
          midnight = dayDelta(p, previous) !== 0;
        previous = p;
        group.append(
          svg("line", {
            x1: x,
            x2: x,
            y1: midnight ? 43 : hour ? 43 : major ? 48 : 59,
            y2: 75,
            stroke: midnight ? "#e97931" : "currentColor",
            "stroke-opacity": midnight ? 1 : hour ? 0.9 : major ? 0.75 : 0.4,
            "stroke-width": midnight ? 2 : hour ? 2 : major ? 1.4 : 1,
          }),
        );
        if (major || midnight) {
          const label = svg("text", {
            x,
            y: 39,
            "text-anchor": "middle",
            fill: "currentColor",
            "font-size": 12,
            class: "atlas-ruler-tick",
          });
          if (midnight) {
            const date = svg("tspan", {
                fill: "#d66a29",
                class: "atlas-ruler-date",
              }),
              time = svg("tspan", { dx: 4 });
            date.textContent = zh()
              ? p.month + "/" + p.day
              : p.day + " " + P.monthName(p.month);
            time.textContent = clockLabel(p);
            label.append(date, time);
          } else label.textContent = clockLabel(p);
          group.append(label);
        }
      }
      ticks.replaceChildren(group);
      tickCache = { key, anchor, group };
    }
    tickCache.group.setAttribute(
      "transform",
      "translate(" + ((tickCache.anchor - ms) / M) * pxPerMinute + " 0)",
    );
  }
  const minInstant = Date.UTC(1899, 11, 30),
    maxInstant = Date.UTC(2101, 0, 2);
  const clampTime = (ms: number) =>
    Math.max(minInstant, Math.min(maxInstant, ms));
  const reducedMotion = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let drag: RulerDrag | null = null,
    motionFrame = 0,
    dragFrame = 0,
    wheelTimer = 0,
    lastTap: { ts: number; x: number; y: number; type: string } | null = null,
    playTimer = 0;
  function cancelMotion() {
    stopPlayback();
    if (motionFrame) cancelAnimationFrame(motionFrame);
    if (dragFrame) cancelAnimationFrame(dragFrame);
    if (wheelTimer) clearTimeout(wheelTimer);
    motionFrame = dragFrame = wheelTimer = 0;
    const previous = drag;
    drag = null;
    if (previous && ruler.hasPointerCapture?.(previous.id))
      ruler.releasePointerCapture(previous.id);
  }
  function previewTime(ms: number) {
    if (lockedShare) return;
    state.instant = clampTime(ms);
    state.live = false;
    update(false);
  }
  function selectTime(ms: number, save = true) {
    if (lockedShare || !validInstant(ms)) return;
    cancelMotion();
    state.instant = ms;
    state.live = false;
    if (save) persist();
    update();
  }
  function snapTime(ms: number) {
    return clampTime(E.snap(clampTime(ms), home(), state.dst, state.step));
  }
  // v is in elapsed timeline pixels per millisecond, not finger pixels.
  function settle(v = 0) {
    if (lockedShare) return;
    if (motionFrame) cancelAnimationFrame(motionFrame);
    motionFrame = 0;
    const from = instant(),
      pxPerMinute = scale(),
      velocity = Math.max(-3, Math.min(3, v));
    const projected = clampTime(from + ((velocity * 230) / pxPerMinute) * M);
    const target = snapTime(projected),
      distance = ((target - from) / M) * pxPerMinute;
    if (reducedMotion() || Math.abs(distance) < 0.15) {
      selectTime(target);
      return;
    }
    // Cubic Hermite: preserve release velocity when it points toward the target,
    // with zero velocity at the final snap. Clamp the tangent for monotonicity.
    const duration = Math.max(
      180,
      Math.min(
        1050,
        Math.abs(velocity) > 0.04
          ? (3 * Math.abs(distance)) / Math.abs(velocity)
          : 260,
      ),
    );
    const tangent =
      distance * velocity > 0
        ? Math.min(3, Math.abs((velocity * duration) / distance))
        : 0;
    let start: number | null = null;
    const frame = (now: number) => {
      if (start === null) start = now;
      const p = Math.min(1, (now - start) / duration),
        q = p * p,
        cubic = q * p;
      const fraction = 3 * q - 2 * cubic + tangent * (cubic - 2 * q + p);
      if (p >= 1) {
        motionFrame = 0;
        selectTime(target);
        return;
      }
      previewTime(from + (target - from) * fraction);
      motionFrame = requestAnimationFrame(frame);
    };
    motionFrame = requestAnimationFrame(frame);
  }
  function stepBy(n: number) {
    const ms = instant(),
      step = state.step * M,
      off = E.effective(ms, home(), state.dst) * M,
      wall = (ms + off) / step;
    const target = n > 0 ? Math.floor(wall) + 1 : Math.ceil(wall) - 1;
    selectTime(E.snap(target * step - off, home(), state.dst, state.step));
  }
  function recordSample(d: RulerDrag, x: number, ts: number) {
    d.samples.push({ x, ts });
    while (d.samples.length > 2 && d.samples[1]!.ts < ts - 100)
      d.samples.shift();
  }
  function moveDrag(d: RulerDrag, x: number, ts: number) {
    recordSample(d, x, ts);
    d.latest = x;
    if (Math.abs(x - d.x) > 3) {
      d.moved = true;
      lastTap = null;
    }
    if (d.moved && !dragFrame)
      dragFrame = requestAnimationFrame(() => {
        dragFrame = 0;
        if (drag === d) previewTime(d.ms - ((d.latest - d.x) / scale()) * M);
      });
  }
  ruler.addEventListener(
    "pointerdown",
    (ev) => {
      if (lockedShare || ev.button !== 0 || ev.isPrimary === false) return;
      // A new primary press supersedes a gesture whose final event never arrived.
      ev.preventDefault();
      cancelMotion();
      drag = {
        id: ev.pointerId,
        x: ev.clientX,
        latest: ev.clientX,
        ms: instant(),
        moved: false,
        samples: [{ x: ev.clientX, ts: ev.timeStamp }],
      };
      try {
        ruler.setPointerCapture(ev.pointerId);
      } catch {
        /* Window listeners also handle uncaptured drags. */
      }
    },
    { signal },
  );
  window.addEventListener(
    "pointermove",
    (ev) => {
      if (!drag || ev.pointerId !== drag.id) return;
      if (ev.pointerType === "mouse" && !(ev.buttons & 1)) {
        endDrag(ev, true);
        return;
      }
      const coalesced = ev.getCoalescedEvents?.() || [];
      for (const e of coalesced) moveDrag(drag, e.clientX, e.timeStamp);
      moveDrag(drag, ev.clientX, ev.timeStamp);
    },
    { capture: true, signal },
  );
  function endDrag(ev: PointerEvent, cancel: boolean) {
    if (!drag || ev.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (dragFrame) cancelAnimationFrame(dragFrame);
    dragFrame = 0;
    if (!cancel && Math.abs(ev.clientX - d.x) > 3) {
      d.moved = true;
      d.latest = ev.clientX;
    }
    if (!d.moved) {
      if (cancel) {
        lastTap = null;
        if (!state.live) settle();
        return;
      }
      if (
        lastTap &&
        ev.timeStamp - lastTap.ts <= 320 &&
        Math.hypot(ev.clientX - lastTap.x, ev.clientY - lastTap.y) <= 24 &&
        lastTap.type === ev.pointerType
      ) {
        lastTap = null;
        goNow();
        return;
      }
      lastTap = {
        ts: ev.timeStamp,
        x: ev.clientX,
        y: ev.clientY,
        type: ev.pointerType,
      };
      const rect = ruler.getBoundingClientRect();
      previewTime(
        d.ms + ((ev.clientX - rect.left - rect.width / 2) / scale()) * M,
      );
      settle();
      return;
    }
    lastTap = null;
    previewTime(d.ms - ((d.latest - d.x) / scale()) * M);
    const last = d.samples[d.samples.length - 1]!,
      first = d.samples.find((s) => s.ts >= ev.timeStamp - 100) || last;
    const age = ev.timeStamp - last.ts,
      dt = last.ts - first.ts;
    const v = !cancel && age < 80 && dt >= 8 ? -(last.x - first.x) / dt : 0;
    settle(v);
  }
  window.addEventListener("pointerup", (ev) => endDrag(ev, false), {
    capture: true,
    signal,
  });
  window.addEventListener("pointercancel", (ev) => endDrag(ev, true), {
    capture: true,
    signal,
  });
  ruler.addEventListener("lostpointercapture", (ev) => endDrag(ev, true), {
    signal,
  });
  window.addEventListener("blur", finishMotion, { signal });
  ruler.addEventListener(
    "keydown",
    (ev) => {
      if (
        [
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "PageUp",
          "PageDown",
          "Home",
        ].includes(ev.key)
      ) {
        ev.preventDefault();
        if (ev.key === "Home") goNow();
        else if (ev.key === "PageUp" || ev.key === "PageDown")
          selectTime(
            E.shiftDay(
              instant(),
              home(),
              state.dst,
              ev.key === "PageUp" ? -1 : 1,
            ),
          );
        else stepBy(ev.key === "ArrowLeft" || ev.key === "ArrowDown" ? -1 : 1);
      }
    },
    { signal },
  );
  ruler.addEventListener(
    "wheel",
    (ev) => {
      if (
        lockedShare ||
        drag ||
        (!ev.shiftKey && Math.abs(ev.deltaX) <= Math.abs(ev.deltaY))
      )
        return;
      ev.preventDefault();
      cancelMotion();
      const delta =
        (ev.deltaX || ev.deltaY) *
        (ev.deltaMode === 1 ? 16 : ev.deltaMode === 2 ? ruler.clientWidth : 1);
      previewTime(instant() + (delta / scale()) * M);
      wheelTimer = window.setTimeout(() => {
        wheelTimer = 0;
        settle();
      }, 110);
    },
    { ...{ passive: false }, signal },
  );
  function finishMotion() {
    stopPlayback();
    if (drag || motionFrame || dragFrame || wheelTimer) {
      const target = state.live ? instant() : snapTime(instant());
      cancelMotion();
      if (!state.live) {
        state.instant = target;
        persist();
        update();
      }
    }
  }
  function syncPlaybackButton() {
    const playing = !!playTimer,
      label = playing
        ? t("Pause Time Playback", "暂停时间播放")
        : t("Play Time", "播放时间");
    for (const b of [$("play-time"), $("collapsed-play-time")]) {
      if (b.getAttribute("aria-pressed") !== String(playing))
        b.setAttribute("aria-pressed", String(playing));
      if (b.title !== label) {
        b.title = label;
        b.setAttribute("aria-label", label);
      }
      b.disabled = !!lockedShare;
    }
    $("cards").classList.toggle("atlas-playing", playing);
    // SVG icon visibility follows aria-pressed in CSS.
  }
  function stopPlayback() {
    if (!playTimer) return;
    cancelAnimationFrame(playTimer);
    playTimer = 0;
    persist();
    syncPlaybackButton();
    const label = $("live-label");
    label.textContent = t("Fixed", "固定");
    label.title = t("Fixed at the selected time", "固定在选定时间");
  }
  function togglePlayback() {
    if (lockedShare || document.hidden) return;
    if (playTimer) {
      stopPlayback();
      update();
      return;
    }
    finishMotion();
    cancelMotion();
    state.instant = instant();
    state.live = false;
    // Continuous elapsed-time playback uses the same preview path as a
    // finger drag. A full wall-clock second advances one selected step.
    let previous = performance.now(),
      position = state.instant;
    const frame = (now: number) => {
      if (!playTimer) return;
      if (document.hidden || lockedShare) {
        stopPlayback();
        return;
      }
      const elapsed = Math.max(0, now - previous);
      previous = now;
      position += (elapsed * state.step * M) / 1000;
      if (position >= maxInstant) {
        previewTime(maxInstant);
        stopPlayback();
        update();
        return;
      }
      previewTime(Math.round(position));
      playTimer = requestAnimationFrame(frame);
    };
    playTimer = requestAnimationFrame(frame);
    persist();
    update();
  }
  $("play-time").onclick = togglePlayback;
  $("collapsed-play-time").onclick = togglePlayback;
  function goNow() {
    if (lockedShare) return;
    lastTap = null;
    cancelMotion();
    state.live = true;
    state.instant = Date.now();
    persist();
    update();
  }
  $("now").onclick = goNow;
  $("prev-step").onclick = () => stepBy(-1);
  $("next-step").onclick = () => stepBy(1);
  $("prev-day").onclick = () =>
    selectTime(E.shiftDay(instant(), home(), state.dst, -1));
  $("next-day").onclick = () =>
    selectTime(E.shiftDay(instant(), home(), state.dst, 1));
  $("dock-date").onclick = () => openDate(home());

  return {
    ruler,
    selectTime,
    finishMotion,
    syncPlaybackButton,
    syncDock,
    measureDock,
    drawRuler,
    renderLockedShare,
    reducedMotion,
    playing: () => !!playTimer,
    dragging: () => !!drag,
    resetTap: () => {
      lastTap = null;
    },
    disposeRuler: () => {
      cancelMotion();
      observer?.disconnect();
    },
  };
}
