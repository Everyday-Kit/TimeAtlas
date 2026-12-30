import { mountProfiles } from "./profiles";
import { mountBackup } from "./backup";
import { mountGroups } from "./groups";
import { mountSettings } from "./settings";
import { mountDaylight } from "./daylight-panel";
import { createRenderScheduler } from "../services/render-scheduler";
import { mountPicker } from "./city-picker";
import { mountSharing } from "./sharing";
import { createCardGrid, nonGeo } from "./card-grid";
import { qrShareParam } from "../domain/qr-codec";
import { mountMeeting } from "./meeting";
import { mountRuler } from "./ruler";
import * as E from "../domain/engine";
import * as G from "../domain/planner";
import * as P from "../domain/preferences";
import * as Q from "../domain/meeting";
import * as Z from "../data/zones";
import { type Clock, type Wall } from "../domain/types";
import * as C from "../domain/clock-change";
import { createSession } from "../state/session";
import { mountDialogs } from "./dialogs";
import { $, t, zh, setText, targetOf } from "./dom";
import { mountSky, type CardRef } from "./sky";
import { createArtwork } from "../data/artwork";
type Change = ReturnType<typeof C.nextChange>;
type CardDrag = {
  card: HTMLElement;
  pointer: number;
  x: number;
  y: number;
  startX: number;
  startY: number;
  offsetX: number;
  offsetY: number;
  originalNodes: HTMLElement[];
  active: boolean;
  frame: number;
  lastTarget: HTMLElement | null;
};
type Removal = {
  card: HTMLElement;
  animation: Animation | null;
  timer: number;
};
export function mount(signal: AbortSignal) {
  const {
    homeDefault,
    browserZone,
    state,
    defaults,
    cities,
    byId,
    clock,
    home,
    clean,
    instant,
    validInstant,
    lockedShare,
    sharedView,
    shareParam,
    browserHomeId,
    canon,
    detected,
    fallback,
    key,
  } = createSession();
  const scheduler = createRenderScheduler(signal, instant);
  const { update } = scheduler;
  scheduler.subscribe(renderTime);
  const { openDialog } = mountDialogs(signal);
  const M = E.MIN,
    name = (c: Clock) => (zh() ? c.zh : c.en);
  $("shared-notice").hidden = shareParam === null;
  document.body.classList.toggle("atlas-locked-share", !!lockedShare);
  if (shareParam !== null && !sharedView) {
    $("shared-notice").querySelector(".en")!.textContent =
      "Invalid shared link.";
    $("shared-notice").querySelector(".zh")!.textContent = "无效的分享链接。";
  }
  $("shared-exit").onclick = () => {
    const url = new URL(location.href);
    url.searchParams.delete("atlas");
    url.searchParams.delete("s");
    if (qrShareParam(url.hash) !== null) url.hash = "";
    location.replace(url.href);
  };
  window.addEventListener(
    "hashchange",
    (event) => {
      // Scanning another QR in an already open tab can be a same-document navigation.
      if (
        qrShareParam(new URL(event.oldURL).hash) !== null ||
        qrShareParam(new URL(event.newURL).hash) !== null
      )
        location.reload();
    },
    { signal },
  );
  let storageFailed = false;
  function persist() {
    G.syncGroup(state);
    if (shareParam !== null) return;
    try {
      localStorage.setItem(key, JSON.stringify(state));
      storageFailed = false;
    } catch {
      storageFailed = true;
    }
    showStorage();
  }
  function showStorage() {
    $("storage-status").textContent = storageFailed
      ? t(
          "Browser storage is unavailable. Settings may be lost when you close this page.",
          "浏览器存储不可用，关闭页面后设置可能丢失。",
        )
      : "";
  }
  const locale = () => (zh() ? "zh-CN" : "en-US");
  const pad = (n: number) => String(n).padStart(2, "0");
  function clockText(p: Wall) {
    return (
      pad(state.format === 12 ? p.hour % 12 || 12 : p.hour) +
      ":" +
      pad(p.minute)
    );
  }
  function meridiem(p: Wall) {
    return p.hour < 12 ? t("AM", "上午") : t("PM", "下午");
  }
  function clockLabel(p: Wall) {
    return P.clockLabel(
      clockText(p),
      state.format === 12 ? meridiem(p) : "",
      zh(),
    );
  }
  function dateText(p: Wall, short = false) {
    return P.dateText(p, zh(), short);
  }
  function dayDelta(p: Wall, base: Wall) {
    return Math.round(
      (E.utc({ year: p.year, month: p.month, day: p.day }) -
        E.utc({ year: base.year, month: base.month, day: base.day })) /
        E.DAY,
    );
  }
  function dayRelation(delta: number) {
    return delta === -1
      ? t("Yesterday", "昨天")
      : delta === 1
        ? t("Tomorrow", "明天")
        : delta > 1
          ? "+" + delta + t(" days", " 天")
          : delta < -1
            ? delta + t(" days", " 天")
            : "";
  }
  function period(p: Wall) {
    return p.hour < 6 || p.hour >= 19
      ? "night"
      : p.hour < 8
        ? "dawn"
        : p.hour >= 17
          ? "dusk"
          : "day";
  }
  const { localLabel, downloadCalendar, openShare, choose } = mountSharing({
    state,
    instant,
    lockedShare,
    clock,
    openDialog,
    finishMotion,
    clockLabel,
    dateText,
    name,
    artwork: (c) => exportSky(c),
    prepareAstronomy: () => initAstronomy(),
    prepareCard: (ref, ms) => paintExport(ref, ms),
    addSolarRows: (slot, c) => addSolarRows(slot, c),
    diskIcon: () => diskIcon(),
  });
  const {
    openCity,
    localizePicker,
    refreshHomeLocation,
    saveLocationAnchor,
    clearLocation,
    device,
  } = mountPicker(signal, {
    canon,
    lockedShare,
    state,
    instant,
    clock,
    home,
    cities,
    byId,
    key,
    homeDefault,
    browserZone,
    fallback,
    detected,
    browserHomeId,
    sharedView,
    clean,
    openDialog,
    name,
    finishMotion,
    renderCards,
    update,
    persist,
  });
  const {
    ruler,
    selectTime,
    finishMotion: endMotion,
    syncPlaybackButton,
    syncDock,
    measureDock,
    drawRuler,
    renderLockedShare,
    reducedMotion,
    playing,
    dragging,
    resetTap,
    disposeRuler,
  } = mountRuler(signal, {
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
  });
  function finishMotion() {
    endMotion();
  }
  const { disposeMeeting } = mountMeeting(signal, {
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
  });
  const { bundles, sky, loadSelected, exportSky, initAstronomy } =
    createArtwork(signal, () => cardRefs);
  let cardRefs: CardRef[] = [],
    cardDrag: CardDrag | null = null,
    sortMode = false;
  const cardGrid = $("cards");
  const clockChanges = new Map<string, { until: number; change: Change }>();
  function upcomingChange(city: Clock, now: number) {
    if (Number.isInteger(city.fixedOffset)) return null;
    const cached = clockChanges.get(city.zone);
    if (
      cached &&
      now < cached.until &&
      (!cached.change || cached.change.at > now)
    )
      return cached.change;
    const change = C.nextChange(now, city);
    clockChanges.set(city.zone, { change, until: now + 60 * M });
    return change;
  }
  function clockChangeLabel(change: Change, now: number) {
    const count = C.countdown(change, now);
    if (!count || !change) return "";
    const unit = {
      day: t(count.value === 1 ? "day" : "days", "天"),
      hour: t(count.value === 1 ? "hour" : "hours", "小时"),
      minute: t(count.value === 1 ? "min" : "mins", "分钟"),
    }[count.unit];
    const magnitude = Math.abs(change.delta),
      h = Math.floor(magnitude / 60),
      m = magnitude % 60;
    const delta =
      (change.delta > 0 ? "+" : "−") + (h ? h + "h" : "") + (m ? m + "m" : "");
    return zh()
      ? "时钟变更 · " + count.value + unit + "后 · " + delta
      : "Clock change in " + count.value + " " + unit + " · " + delta;
  }
  function syncSky() {
    cardGrid.classList.toggle("atlas-show-solar", state.showSolar);
    cardGrid.classList.toggle("atlas-show-phase", state.showPhase);
    cardGrid.classList.toggle("atlas-animate-sky", state.animateSky);
    cardGrid.classList.toggle("atlas-sky-paused", document.hidden);
  }
  function updateClockChanges(now = Date.now()) {
    for (const { c, changeLabel } of cardRefs) {
      if (!state.showDst || !state.dst) {
        changeLabel.hidden = true;
        continue;
      }
      const change = upcomingChange(c, now),
        label = clockChangeLabel(change, now);
      changeLabel.hidden = !label;
      changeLabel.textContent = label;
      if (label && change) {
        const p = E.local(change.at, c, true);
        changeLabel.title =
          dateText(p) +
          " " +
          clockLabel(p) +
          " · UTC" +
          E.offsetLabel(change.from) +
          " → UTC" +
          E.offsetLabel(change.to);
      }
    }
  }

  let pendingRemoval: Removal | null = null;
  const reflowAnimations = new Set<Animation>();
  function cancelCardReflow() {
    for (const animation of reflowAnimations) animation.cancel();
    reflowAnimations.clear();
  }
  function reflowCards(
    before: Map<HTMLElement, DOMRect> | null,
    duration = 260,
  ) {
    if (!before || reducedMotion()) return;
    for (const [card, from] of before) {
      if (!card.isConnected || typeof card.animate !== "function") continue;
      const to = card.getBoundingClientRect(),
        dx = from.left - to.left,
        dy = from.top - to.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
      const animation = card.animate(
        [
          { transform: "translate3d(" + dx + "px," + dy + "px,0)" },
          { transform: "none" },
        ],
        { duration, easing: "cubic-bezier(.32,.1,.2,1)" },
      );
      reflowAnimations.add(animation);
      animation.finished.then(
        () => reflowAnimations.delete(animation),
        () => reflowAnimations.delete(animation),
      );
    }
  }
  function captureCards(exclude: HTMLElement | null = null) {
    return new Map(
      Array.from(cardGrid.querySelectorAll<HTMLElement>(":scope > .atlas-card"))
        .filter((card) => card !== exclude)
        .map((card) => [card, card.getBoundingClientRect()]),
    );
  }
  function completeCardRemoval(entry: Removal, animate = false) {
    if (pendingRemoval !== entry) return;
    pendingRemoval = null;
    clearTimeout(entry.timer);
    entry.animation?.cancel();
    const a = entry.card;
    const remaining = Array.from(
      cardGrid.querySelectorAll<HTMLElement>(":scope > .atlas-card"),
    ).filter((card) => card !== a);
    const before = animate
      ? new Map(remaining.map((card) => [card, card.getBoundingClientRect()]))
      : null;
    a.remove();
    if (!before) return;
    reflowCards(before);
  }
  function finishCardRemovals() {
    if (pendingRemoval) completeCardRemoval(pendingRemoval);
    cancelCardReflow();
  }
  function removeCityCard(id: string, card: HTMLElement) {
    if (
      lockedShare ||
      sortMode ||
      id === state.home ||
      !state.others.includes(id)
    )
      return;
    finishCardRemovals();
    // Persist immediately; animation is only presentation, never the deletion itself.
    state.others = state.others.filter((v) => v !== id);
    cardRefs = cardRefs.filter((ref) => ref.a !== card);
    observeCards();
    persist();
    if (card.contains(document.activeElement)) {
      const next = card.nextElementSibling || card.previousElementSibling;
      (next?.querySelector<HTMLElement>(".edit") || $("add")).focus({
        preventScroll: true,
      });
    }
    if (reducedMotion() || typeof card.animate !== "function") {
      card.remove();
      update();
      return;
    }
    card.classList.add("atlas-removing");
    card.inert = true;
    card.setAttribute("aria-hidden", "true");
    const entry: Removal = { card, animation: null, timer: 0 };
    pendingRemoval = entry;
    const finish = () => completeCardRemoval(entry, !reducedMotion());
    try {
      entry.animation = card.animate(
        [
          { opacity: 1, transform: "scale(1) translateY(0)" },
          { opacity: 0, transform: "scale(.86) translateY(-10px)" },
        ],
        {
          duration: 170,
          easing: "cubic-bezier(.32,.1,.2,1)",
          fill: "forwards",
        },
      );
      entry.animation.finished.then(finish, () => {});
      entry.timer = window.setTimeout(finish, 220);
    } catch {
      completeCardRemoval(entry, false);
    }
    update();
  }

  function syncCompactView() {
    cardGrid.classList.toggle("atlas-compact", state.compact);
    $("compact").setAttribute("aria-pressed", String(!state.compact));
    $("compact").title = state.compact
      ? t("Expand Cards", "展开卡片")
      : t("Compress Cards", "压缩卡片");
  }
  $("compact").onclick = () => {
    finishCardRemovals();
    if (!playing()) finishMotion();
    state.compact = !state.compact;
    syncCompactView();
    persist();
    update();
  };
  function setSortMode(on: boolean) {
    if (lockedShare) on = false;
    finishCardRemovals();
    stopCardDrag(true);
    sortMode = on;
    cardGrid.classList.toggle("atlas-sort-mode", on);
    $("sort-label").textContent = on ? t("Done", "完成") : t("Sort", "排序");
    $("sort").classList.toggle("primary", on);
    $("sort").setAttribute("aria-pressed", String(on));
    for (const id of [
      "settings",
      "compact",
      "share",
      "add",
      "groups-toggle",
      "group-select",
      "group-manage",
      "profiles-open",
      "meeting-open",
    ] as const)
      $(id).disabled = on;
    for (const b of $("group-tabs").querySelectorAll<HTMLButtonElement>(
      "button",
    ))
      b.disabled = on;
    for (const { a } of cardRefs) cards.syncControls(a);
  }
  function stopCardDrag(commit = false) {
    if (!cardDrag) return;
    const d = cardDrag;
    cardDrag = null;
    const before =
      d.active && !reducedMotion() && !document.hidden ? captureCards() : null;
    cancelCardReflow();
    if (d.frame) cancelAnimationFrame(d.frame);
    if (cardGrid.hasPointerCapture(d.pointer))
      cardGrid.releasePointerCapture(d.pointer);
    d.card.classList.remove("atlas-dragging");
    d.card.style.transform = "";
    d.card.style.zIndex = "";
    if (!commit) {
      for (const card of d.originalNodes) cardGrid.append(card);
      reflowCards(before);
      return;
    }
    const order = Array.from(
      cardGrid.querySelectorAll<HTMLElement>(":scope > .atlas-card"),
    )
      .map((el) => el.dataset.cityId!)
      .filter((id) => id !== state.home);
    if (
      order.length === state.others.length &&
      order.every((id) => state.others.includes(id))
    ) {
      state.others = order;
      persist();
    }
    reflowCards(before);
  }
  function positionCard(d: CardDrag) {
    d.card.style.transform = "";
    const rect = d.card.getBoundingClientRect();
    d.card.style.transform =
      "translate3d(" +
      (d.x - d.offsetX - rect.left) +
      "px," +
      (d.y - d.offsetY - rect.top) +
      "px,0)";
  }
  function moveCardFrame() {
    const d = cardDrag;
    if (!d || !d.active) return;
    const dockTop = $("ruler")
      .closest<HTMLElement>(".atlas-dock")!
      .getBoundingClientRect().top;
    if (d.y < 70) window.scrollBy(0, -Math.min(18, (70 - d.y) / 3));
    else if (d.y > dockTop - 60)
      window.scrollBy(0, Math.min(18, (d.y - dockTop + 60) / 3));
    // Hit-test the stable grid layout, not the moving visual animation.
    const grid = cardGrid.getBoundingClientRect();
    const target = Array.from(
      cardGrid.querySelectorAll<HTMLElement>(":scope > .atlas-card"),
    ).find(
      (card) =>
        card !== d.card &&
        d.x >= grid.left + card.offsetLeft &&
        d.x < grid.left + card.offsetLeft + card.offsetWidth &&
        d.y >= grid.top + card.offsetTop &&
        d.y < grid.top + card.offsetTop + card.offsetHeight,
    );
    if (
      target &&
      target !== d.card &&
      target.parentElement === cardGrid &&
      target.dataset.cityId !== state.home &&
      target !== d.lastTarget
    ) {
      const nodes = Array.from(
          cardGrid.querySelectorAll<HTMLElement>(":scope > .atlas-card"),
        ),
        from = nodes.indexOf(d.card),
        to = nodes.indexOf(target);
      const before = captureCards(d.card);
      cancelCardReflow();
      if (from < to) target.after(d.card);
      else target.before(d.card);
      reflowCards(before, 220);
      d.lastTarget = target;
    } else if (!target || target === d.card) d.lastTarget = null;
    positionCard(d);
    d.frame = requestAnimationFrame(moveCardFrame);
  }
  cardGrid.addEventListener(
    "pointerdown",
    (e) => {
      const card = targetOf(e).closest<HTMLElement>(".atlas-card");
      if (
        !sortMode ||
        !card ||
        card.dataset.cityId === state.home ||
        e.button !== 0 ||
        e.isPrimary === false ||
        cardDrag
      )
        return;
      e.preventDefault();
      cancelCardReflow();
      const rect = card.getBoundingClientRect();
      cardDrag = {
        card,
        pointer: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        startX: e.clientX,
        startY: e.clientY,
        offsetX: e.clientX - rect.left,
        offsetY: e.clientY - rect.top,
        originalNodes: Array.from(
          cardGrid.querySelectorAll<HTMLElement>(":scope > .atlas-card"),
        ),
        active: false,
        frame: 0,
        lastTarget: null,
      };
      cardGrid.setPointerCapture(e.pointerId);
    },
    { signal },
  );
  cardGrid.addEventListener(
    "pointermove",
    (e) => {
      const d = cardDrag;
      if (!d || d.pointer !== e.pointerId) return;
      d.x = e.clientX;
      d.y = e.clientY;
      if (!d.active && Math.hypot(d.x - d.startX, d.y - d.startY) < 5) return;
      if (!d.active) {
        d.active = true;
        d.card.classList.add("atlas-dragging");
        d.card.style.zIndex = "5";
        positionCard(d);
        d.frame = requestAnimationFrame(moveCardFrame);
      }
    },
    { signal },
  );
  cardGrid.addEventListener(
    "pointerup",
    (e) => {
      if (cardDrag?.pointer === e.pointerId) stopCardDrag(true);
    },
    { signal },
  );
  for (const event of ["pointercancel", "lostpointercapture"] as const)
    cardGrid.addEventListener(
      event,
      (e) => {
        if (cardDrag?.pointer === e.pointerId) stopCardDrag();
      },
      { signal },
    );
  cardGrid.addEventListener(
    "keydown",
    (e) => {
      if (!sortMode) return;
      if (e.key === "Escape") {
        setSortMode(false);
        return;
      }
      const card = targetOf(e).closest<HTMLElement>(".atlas-movable");
      if (
        !card ||
        !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)
      )
        return;
      e.preventDefault();
      const i = state.others.indexOf(card.dataset.cityId!),
        next = i + (e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 1);
      if (i < 0 || next < 0 || next >= state.others.length) return;
      const target = Array.from(
        cardGrid.querySelectorAll<HTMLElement>(":scope > .atlas-card"),
      ).find((el) => el.dataset.cityId === state.others[next]);
      const before = captureCards();
      cancelCardReflow();
      if (!target) return;
      if (next < i) target.before(card);
      else target.after(card);
      reflowCards(before, 220);
      [state.others[i], state.others[next]] = [
        state.others[next]!,
        state.others[i]!,
      ];
      persist();
      card.focus({ preventScroll: true });
    },
    { signal },
  );
  $("sort").onclick = () => setSortMode(!sortMode);
  const {
    observeCards,
    skyDetails,
    diskIcon,
    paintExport,
    openSky,
    addSolarRows,
    disposeSky,
    localizeSky,
  } = mountSky(signal, {
    scheduler,
    state,
    instant,
    lockedShare,
    sharedView,
    canon,
    clockLabel,
    dateText,
    finishMotion,
    openDialog,
    selectTime,
    update,
    name,
    renderCards,
    getCards: () => cardRefs,
    getPoint: () => device.point,
    setPoint: (p) => {
      device.point = p;
    },
  });
  mountDaylight(signal, {
    scheduler,
    state,
    clock,
    name,
    clockLabel,
    dateText,
    initAstronomy,
    openSky,
  });
  const { openProfile } = mountProfiles({
    state,
    lockedShare,
    name,
    clock,
    pad,
    persist,
    openDialog,
    finishMotion,
    onSaved(id) {
      const ref = cardRefs.find((card) => card.c.id === id);
      if (ref) {
        cards.syncProfile(ref);
        if (state.showWork)
          cards.syncWork(ref, E.local(instant(), ref.c, state.dst));
      }
    },
  });
  const cards = createCardGrid(cardGrid, {
    state,
    clock,
    lockedShare,
    name,
    openDate,
    sky,
    bundles,
    addSolarRows,
    openSky,
    diskIcon,
    sorting: () => sortMode,
    openProfile,
    openHome: () => openCity("home"),
    removeCityCard,
  });
  function renderCards() {
    if (device.point && device.point.id !== state.home) device.point = null;
    finishCardRemovals();
    stopCardDrag();
    cardRefs = cards.reconcile(cardRefs, !!device.point && !sharedView);
    observeCards();
    loadSelected();
    syncSky();
  }
  let lastDisplayMinute: number | null = null;

  function syncTimeOffset(ms = instant()) {
    const el = $("atlas-time-offset"),
      collapsed = $("atlas-collapsed-offset"),
      hide = state.live || !!lockedShare;
    el.hidden = hide || state.dockCollapsed;
    collapsed.hidden = hide || !state.dockCollapsed;
    const homeOffset = cardRefs.find((ref) => ref.homeOffset)?.homeOffset;
    if (homeOffset) homeOffset.hidden = hide;
    if (hide) return;
    const delta = Q.elapsedOffset(ms, Date.now()),
      parts = [],
      compactParts = [];
    // Relative elapsed time uses fixed 365-day years, not calendar anniversaries.
    const years = Math.floor(delta.days / 365),
      days = delta.days % 365;
    if (years) {
      parts.push(years + t("y", "年"));
      compactParts.push(years + t("y", "年"));
    }
    if (days) {
      parts.push(days + t("d", "天"));
      compactParts.push(days + t("d", "天"));
    }
    if (delta.hours) {
      parts.push(delta.hours + t("h", "时"));
      compactParts.push(delta.hours + t("h", "时"));
    }
    if (delta.remainder || !parts.length) {
      parts.push(delta.remainder + t("m", "分"));
      compactParts.push(delta.remainder + t("m", "分"));
    }
    const short =
      delta.minutes === 0
        ? t("0m", "0分")
        : (delta.minutes < 0 ? "−" : "+") + parts.join(t(" ", ""));
    const value =
      delta.minutes === 0
        ? t("Current minute", "当前分钟")
        : short + t(" from now", "(距今)");
    if (homeOffset) {
      const amount =
        delta.minutes === 0
          ? t("0m", "0分")
          : (delta.minutes < 0 ? "−" : "+") + compactParts.join(t(" ", ""));
      setText(homeOffset.querySelector(".atlas-home-offset-amount"), amount);
      setText(
        homeOffset.querySelector(".atlas-home-offset-caption"),
        t("From Now", "距离现在"),
      );
      homeOffset.title = value;
      homeOffset.setAttribute("aria-label", value);
    }
    for (const label of [el, collapsed] as const) {
      setText(label, value);
      if (label.title !== value) label.title = value;
      label.dataset.direction =
        delta.minutes < 0 ? "past" : delta.minutes > 0 ? "future" : "same";
    }
  }
  function renderTime(force: boolean) {
    const stepLabel =
      state.step === 1440
        ? t("1 Day", "1 天")
        : state.step > 60
          ? state.step / 60 + t(" Hours", " 小时")
          : state.step + t(state.step === 1 ? " Min" : " Mins", " 分钟");
    setText($("prev-step"), "− " + stepLabel);
    setText($("next-step"), "+ " + stepLabel);
    const ms = instant(),
      minute = Math.floor(ms / M);
    if (force || minute !== lastDisplayMinute) {
      skyDetails();
      lastDisplayMinute = minute;
      const base = E.effective(ms, home(), state.dst),
        homeParts = E.local(ms, home(), state.dst),
        now = Date.now();
      for (const ref of cardRefs) {
        // Only defer high-frequency previews. A settled selection always updates every clock.
        ref.pendingTime = !force && !state.live && ref.visible === false;
        if (ref.pendingTime) continue;
        const { c, a, time, ampm, date, relation, offset, meetingEnd } = ref;
        const o = E.effective(ms, c, state.dst),
          p = E.parts(ms + o * M, "UTC");
        // Keep visual and screen reader order in sync when switching clock formats.
        if (zh() && state.format === 12) {
          if (time.previousElementSibling !== ampm) time.before(ampm);
        } else if (time.nextElementSibling !== ampm) time.after(ampm);
        setText(time, clockText(p));
        setText(ampm, state.format === 12 ? meridiem(p) : "");
        setText(
          date,
          state.compact
            ? P.compactDateText(p, E.local(now, c, state.dst).year, zh())
            : dateText(p),
        );
        const fullDate = dateText(p);
        if (date.title !== fullDate) date.title = fullDate;
        if (meetingEnd.hidden !== !lockedShare?.duration)
          meetingEnd.hidden = !lockedShare?.duration;
        if (lockedShare?.duration) {
          const end = E.local(ms + lockedShare.duration * M, c, state.dst);
          meetingEnd.textContent =
            t("Ends ", "结束 ") +
            clockLabel(end) +
            (dayDelta(end, p) ? " · " + dateText(end, true) : "");
        }
        const delta = dayDelta(p, homeParts);
        setText(relation, dayRelation(delta));
        if (relation.hidden !== (delta === 0)) relation.hidden = delta === 0;
        relation.title = relation.hidden
          ? ""
          : delta === -1
            ? t("Yesterday", "昨天")
            : delta === 1
              ? t("Tomorrow", "明天")
              : t(
                  "Calendar date relative to home city",
                  "相对于当前城市的日期",
                );
        if (!relation.hidden)
          relation.setAttribute(
            "aria-label",
            delta === -1 || delta === 1 ? relation.title : dayRelation(delta),
          );
        else relation.removeAttribute("aria-label");
        const abbr = Z.abbreviation(c, ms, state.dst);
        const offsetText =
          (state.offsetMode === "utc"
            ? "UTC"
            : nonGeo(home())
              ? t("Home ", "当前时钟 ")
              : t("Home ", "当前城市 ")) +
          E.offsetLabel(state.offsetMode === "utc" ? o : o - base);
        setText(offset, (abbr ? abbr + " · " : "") + offsetText);
        const nextPeriod = period(p);
        if (a.dataset.period !== nextPeriod) a.dataset.period = nextPeriod;
        cards.syncWork(ref, p);
      }
      if (force || state.live) updateClockChanges();
      $("dock-date").textContent = dateText(homeParts, !state.dockCollapsed);
      $("dock-date").title = dateText(homeParts);
      const p = homeParts,
        selected = clockLabel(p);
      setText($("ruler-selected"), selected);
      setText($("collapsed-time"), selected);
      ruler.setAttribute("aria-valuemin", "0");
      ruler.setAttribute("aria-valuemax", "1439");
      ruler.setAttribute("aria-valuenow", String(p.hour * 60 + p.minute));
      ruler.setAttribute("aria-valuetext", dateText(p) + " " + clockLabel(p));
    }
    const liveLabel = $("live-label");
    setText(
      liveLabel,
      playing()
        ? t("Playing", "播放中")
        : state.live
          ? t("● Live", "● 实时")
          : t("Fixed", "固定"),
    );
    liveLabel.title = playing()
      ? t("Advances one step every second", "每秒前进一个刻度")
      : state.live
        ? t("Live time follows the current clock", "实时跟随当前时间")
        : t("Fixed at the selected time", "固定在选定时间");
    syncPlaybackButton();
    syncTimeOffset(ms);
    if (!lockedShare && !state.dockCollapsed) drawRuler(ms);
    if (lockedShare) renderLockedShare();
  }
  function resetLocation() {
    saveLocationAnchor(null);
    clearLocation();
  }
  function resetSelection() {
    choose(null);
    resetTap();
  }
  function refreshGroup() {
    syncSettings();
    syncGroups();
    renderCards();
    update();
  }
  function onRestored() {
    storageFailed = false;
    showStorage();
  }
  const { syncSettings, localizeOptions } = mountSettings(signal, {
    state,
    defaults,
    clean,
    lockedShare,
    openDialog,
    persist,
    update,
    finishMotion,
    syncCompactView,
    syncDock,
    syncSky,
    measureDock,
    finishCardRemovals,
    resetLocation,
    resetSelection,
    refreshGroup,
    sorting: () => sortMode,
  });
  const { syncGroups } = mountGroups(signal, {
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
  });
  mountBackup(signal, {
    state,
    byId,
    sharedView,
    openDialog,
    finishMotion,
    key,
    clearLocation,
    onRestored,
    refreshGroup,
    refreshHomeLocation,
  });
  let dateCity: Clock | null = null,
    dateChoices: number[] = [];
  function openDate(c: Clock) {
    if (lockedShare) return;
    finishMotion();
    dateCity = c;
    $("date-title").textContent = name(c);
    $("date-value").value = E.inputValue(E.local(instant(), c, state.dst));
    refreshDate();
    openDialog("date-dialog");
  }
  function refreshDate() {
    if (!dateCity) return;
    const p = E.parseInput($("date-value").value);
    dateChoices = p ? E.fromWall(p, dateCity, state.dst) : [];
    const error = $("date-error"),
      overlap = $("overlap-field"),
      select = $("overlap-choice");
    error.hidden = dateChoices.length > 0;
    error.textContent = p
      ? t(
          "This local time does not exist due to a timezone transition. Choose another time.",
          "该当地时间因时区切换而不存在，请选择其他时间。",
        )
      : t(
          "Enter a valid date and time between 1900 and 2100.",
          "请输入 1900 至 2100 年间的有效日期时间。",
        );
    $("date-apply").disabled = !dateChoices.length;
    overlap.hidden = dateChoices.length < 2;
    const prior = select.value;
    select.replaceChildren();
    for (const ms of dateChoices) {
      const o = document.createElement("option");
      o.value = String(ms);
      o.textContent =
        "UTC" + E.offsetLabel(E.effective(ms, dateCity, state.dst));
      select.append(o);
    }
    if (dateChoices.includes(+prior)) select.value = prior;
    else if (dateChoices.includes(Math.floor(instant() / M) * M))
      select.value = String(Math.floor(instant() / M) * M);
  }
  $("date-value").oninput = refreshDate;
  $("date-close").onclick = () => $("date-dialog").close();
  $("date-apply").onclick = () => {
    if (!dateChoices.length) return;
    const ms =
      dateChoices.length === 1
        ? dateChoices[0]!
        : Number($("overlap-choice").value);
    if (!dateChoices.includes(ms)) return;
    selectTime(ms);
    $("date-dialog").close();
  };
  let previousLang = zh();
  window.addEventListener(
    "dwk-language",
    () => {
      if (previousLang === zh()) return;
      previousLang = zh();
      syncCompactView();
      syncDock();
      localizeOptions();
      syncGroups();
      cards.localizeCards(cardRefs);
      localizeSky();
      update();
      showStorage();
      localizePicker();
      if ($("date-dialog").open && dateCity) {
        $("date-title").textContent = name(dateCity);
        refreshDate();
      }
    },
    { signal },
  );
  window.addEventListener(
    "pageshow",
    () => {
      measureDock();
      update();
    },
    { signal },
  );
  window.addEventListener("resize", () => update(), { signal });
  document.addEventListener(
    "visibilitychange",
    () => {
      syncSky();
      if (document.hidden) {
        finishCardRemovals();
        stopCardDrag();
        finishMotion();
      } else update();
    },
    { signal },
  );
  window.addEventListener("pagehide", finishMotion, { signal });
  syncSettings();
  syncGroups();
  renderCards();
  persist();
  update();
  refreshHomeLocation();
  let lastMinute = Math.floor(Date.now() / M);
  const ticker = window.setInterval(() => {
    const minute = Math.floor(Date.now() / M);
    if (!document.hidden && minute !== lastMinute) {
      lastMinute = minute;
      if (state.live && !dragging()) update();
      else {
        syncTimeOffset();
        if (state.showDst && state.dst) updateClockChanges();
      }
    }
  }, 1000);

  return {
    update,
    dispose() {
      clearInterval(ticker);
      disposeRuler();
      disposeMeeting();
      disposeSky();
      clearLocation();
      finishCardRemovals();
      stopCardDrag();
    },
  };
}
