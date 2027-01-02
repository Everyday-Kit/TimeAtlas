import eventsCSS from "../styles/atlas/events.css?url";
import calculatorCSS from "../styles/atlas/duration.css?url";
import toolsCSS from "../styles/tools.css?url";
import { toolStyle } from "../services/tool-style";
import { mountCardInteractions } from "./card-interactions";
import { mountDatePicker, pickerStyle } from "./date-picker";
import { createTimeDisplay } from "./time-display";
import { createTimeFormats } from "./time-formats";

import { mountGroups } from "./groups";
import { mountSettings } from "./settings";
import { mountDaylight } from "./daylight-panel";
import { createRenderScheduler } from "../services/render-scheduler";
import { mountPicker } from "./city-picker";
import { createCardGrid } from "./card-grid";
import { qrShareParam } from "../domain/qr-marker";
import { loadCalendars } from "../services/calendars";
import { mountRuler } from "./ruler";
import * as E from "../domain/engine";

import { type Clock } from "../domain/types";
import { createSession } from "../state/session";
import { mountDialogs, showDialogStatus } from "./dialogs";
import { $, t, zh } from "./dom";
import { mountSky, type CardRef } from "./sky";
import { createArtwork } from "../data/artwork";
export function mount(
  signal: AbortSignal,
  qr?: typeof import("../domain/qr-codec"),
) {
  let storageFailed = false;
  const {
    homeDefault,
    browserZone,
    state,
    actions,
    cities,
    ensureCities,
    byId,
    clock,
    home,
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
  } = createSession((failed) => {
    storageFailed = failed;
    showStorage();
  }, qr);
  const scheduler = createRenderScheduler(signal, instant);
  const { update } = scheduler;
  const { openDialog, insertDialogs, requestRoot } = mountDialogs(signal);
  const M = E.MIN,
    name = (c: Clock) => (zh() ? c.zh : c.en);
  $("shared-notice").hidden = shareParam === null;
  document.body.classList.toggle("atlas-locked-share", !!lockedShare);
  if (shareParam !== null && !sharedView) {
    $("shared-notice").querySelector(".en")!.textContent =
      "Invalid or unsupported shared link. Check the city codes or request a new link.";
    $("shared-notice").querySelector(".zh")!.textContent =
      "分享链接无效或不受支持，请核对城市编码或重新分享。";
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
  function showStorage() {
    $("storage-status").textContent = storageFailed
      ? t(
          "Browser storage is unavailable. Settings may be lost when you close this page.",
          "浏览器存储不可用，关闭页面后设置可能丢失。",
        )
      : "";
  }
  const formats = createTimeFormats(state);
  const { locale, pad, clockLabel, dateText, dayDelta } = formats;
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
  // Share actions belong to the same lazy boundary as their dialog.
  // Keep just the three entry points and locked-view labels on first paint.
  let sharing: ReturnType<typeof import("./tools").mountSharing> | undefined;
  $("share").onclick = () => withTools(() => sharing!.shareCurrent());
  $("shared-reshare").onclick = () => {
    if (lockedShare)
      withTools(() =>
        sharing!.openShare(
          lockedShare.instant,
          lockedShare.ids,
          "time",
          lockedShare.duration,
        ),
      );
  };
  $("shared-calendar").onclick = () => {
    const duration = lockedShare?.duration;
    if (lockedShare && duration)
      withTools(() =>
        sharing!.downloadCalendar(
          lockedShare.instant,
          lockedShare.instant + duration * M,
          lockedShare.ids,
          lockedShare,
        ),
      );
  };
  const {
    chooseClock,
    commitSelection,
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
    ensureCities,
    byId,
    key,
    homeDefault,
    browserZone,
    fallback,
    detected,
    browserHomeId,
    sharedView,
    openDialog,
    name,
    finishMotion,
    renderCards,
    update,
    actions,
  });
  const {
    ruler,
    selectTime,
    goNow,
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
    actions,
    update,
    openDate: (c, trigger) => openDate(c, undefined, trigger),
  });
  const { openDate, openPicker, localizeDate } = mountDatePicker({
    clockLabel,
    lockedShare,
    name,
    state,
    instant,
    openDialog,
    selectTime,
    goNow,
  });
  let calculator:
    | ReturnType<typeof import("./calculator").calculator>
    | undefined;
  const duration = $("duration-open");
  function labelDuration() {
    duration.title = t("Duration Calculator", "时长计算");
    duration.setAttribute("aria-label", duration.title);
  }
  labelDuration();
  window.addEventListener("dwk-language", labelDuration, { signal });
  duration.onclick = async () => {
    if (lockedShare || $("duration-dialog").open) return;
    if (!calculator) showDialogStatus($("duration-body"));
    const session = openDialog("duration-dialog");
    try {
      if (!calculator) {
        const [mod] = await Promise.all([
          import("./calculator"),
          toolStyle(calculatorCSS),
          ensureCities(),
        ]);
        if (session.aborted) return;
        calculator = mod.calculator({
          byId,
          home,
          instant,
          clockLabel,
          chooseClock,
          openDate,
          openDialog,
        });
      }
      calculator();
    } catch (err) {
      if (session.aborted) return;
      console.error(err);
      showDialogStatus($("duration-body"), "error");
    }
  };
  function finishMotion() {
    endMotion();
  }
  let meeting: ReturnType<typeof import("./meeting").mountMeeting> | undefined;
  const visibleCalendars = () =>
    loadCalendars(
      [state.home, ...state.others].filter((id) => clock(id).type === "city"),
    );
  async function refreshCalendars() {
    if ((await visibleCalendars()) && !signal.aborted) {
      update();
      meeting?.refreshCalendar();
    }
  }
  window.addEventListener("online", refreshCalendars, { signal });
  window.addEventListener("atlas-cached", refreshCalendars, { signal });
  $("meeting-open").onclick = async () => {
    if (lockedShare) return;
    finishMotion();
    const current = requestRoot();
    try {
      const [mod] = await Promise.all([
        import("./meeting"),
        refreshCalendars(),
        ensureTools(),
      ]);
      if (!current()) return;
      meeting ??= mod.mountMeeting(signal, {
        openPicker,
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
        openShare: sharing!.openShare,
        downloadCalendar: sharing!.downloadCalendar,
        choose: sharing!.choose,
      });
      meeting.open();
    } catch {
      if (!current()) return;
      $("storage-status").textContent = t(
        "Could not load the planner. Try again.",
        "会议规划加载失败，请重试。",
      );
    }
  };
  const { bundles, sky, loadSelected, exportSky, initAstronomy } =
    createArtwork(signal, () => cardRefs);
  let cardRefs: CardRef[] = [];
  const cardGrid = $("cards");
  function syncSky() {
    cardGrid.classList.toggle("atlas-minimal", !!state.minimalCards);
    cardGrid.classList.toggle("atlas-show-solar", state.showSolar);
    cardGrid.classList.toggle("atlas-show-phase", state.showPhase);
    cardGrid.classList.toggle("atlas-animate-sky", state.animateSky);
    cardGrid.classList.toggle("atlas-sky-paused", document.hidden);
  }
  const {
    point,
    observeCards,
    skyDetails,
    diskIcon,
    paintExport,
    openSky,
    addSolarRows,
    disposeSky,
    localizeSky,
  } = mountSky(signal, {
    byId,
    moving: () => playing() || dragging(),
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
  const eventButton = $("events-open"),
    eventDialog = $("events-dialog");
  function labelEvents() {
    eventButton.title = t("Astronomy", "天文");
    eventButton.setAttribute("aria-label", eventButton.title);
  }
  labelEvents();
  window.addEventListener("dwk-language", labelEvents, { signal });
  eventButton.onclick = async () => {
    finishMotion();
    const reference = instant(),
      body = $("events-body");
    if (eventDialog.open) return;
    showDialogStatus(body);
    const session = openDialog("events-dialog");
    session.addEventListener("abort", () => body.replaceChildren(), {
      once: true,
    });
    try {
      const [panel] = await Promise.all([
        import("./events"),
        toolStyle(eventsCSS),
        initAstronomy(),
      ]);
      if (!session.aborted && eventDialog.open)
        panel.openEvents(
          body,
          {
            state,
            clock,
            name,
            dateText,
            clockLabel,
            selectTime,
            lockedShare,
            openDialog,
          },
          reference,
          session,
        );
    } catch {
      if (!session.aborted) showDialogStatus(body, "error");
    }
  };
  mountDaylight(signal, {
    addCity: sharedView
      ? undefined
      : (id) => {
          if (
            id === state.home ||
            state.others.includes(id) ||
            state.others.length >= 500
          )
            return;
          actions.setCities([...state.others, id]);
          renderCards();
          update();
        },
    scheduler,
    state,
    clock,
    name,
    clockLabel,
    dateText,
    initAstronomy,
    openSky,
  });
  let profiles:
    | ReturnType<typeof import("./profiles").mountProfiles>
    | undefined;
  let openReset: () => void;
  async function ensureTools() {
    if (profiles) return;
    const tools = (
      await Promise.all([import("./tools"), toolStyle(toolsCSS), pickerStyle()])
    )[0];
    if (profiles || signal.aborted) return;
    insertDialogs(tools.html);
    openReset = tools.mountReset(signal, {
      state, openDialog, actions, finishMotion, finishCardRemovals,
      resetLocation, resetSelection, refreshGroup,
    });
    sharing = tools.mountSharing({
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
    profiles = tools.mountProfiles({
      openPicker,
      selectTime,
      clockLabel,
      update,
      instant,
      state,
      lockedShare,
      name,
      clock,
      actions,
      openDialog,
      finishMotion,
      chooseClock,
      commitSelection,
      device,
      moveTo: (id, to) => moveTo(id, to),
      requestRemoval: (id) => requestRemoval(id),
      onSaved(id) {
        renderCards();
        update();
        const ref = cardRefs.find((card) => card.c.id === id);
        ref?.a
          .querySelector<HTMLElement>(".atlas-city-details-trigger")
          ?.focus({ preventScroll: true });
      },
    });
  }
  function withTools(run: () => void) {
    const current = requestRoot();
    if (profiles) {
      if (current()) run();
      return;
    }
    finishMotion();
    ensureTools().then(
      () => {
        if (current()) run();
      },
      () => {
        if (!current()) return;
        $("storage-status").textContent = t(
          "Close and retry when online.",
          "请联网后重试。",
        );
      },
    );
  }
  const openProfile = (id: string, holidays?: boolean) =>
    withTools(() => profiles!.openProfile(id, holidays));
  const {
    sorting,
    syncCompactView,
    finishCardRemovals,
    requestRemoval,
    moveTo,
    stopCardDrag,
  } = mountCardInteractions(signal, {
    state,
    actions,
    lockedShare,
    update,
    finishMotion,
    cardGrid,
    name,
    clock,
    openDialog,
    playing,
    reducedMotion,
    forgetCard(card) {
      const removed = cardRefs.find(ref => ref.a === card);
      if (removed) cards.disposeFace(removed);
      cardRefs = cardRefs.filter((ref) => ref.a !== card);
      observeCards();
    },
    syncControls() {
      for (const ref of cardRefs) {
        if (sorting()) ref.back?.reset();
        cards.syncControls(ref.a);
      }
    },
  });
  const cards = createCardGrid(cardGrid, {
    state,
    clock,
    lockedShare,
    name,
    openDate: (c, trigger) => openDate(c, undefined, trigger),
    sky,
    bundles,
    addSolarRows,
    openSky,
    diskIcon,
    sorting,
    openProfile,
    playing,
    instant,
    clockLabel,
    site: point,
    sharedView,
  });
  function renderCards() {
    if (device.point && device.point.id !== state.home) device.point = null;
    finishCardRemovals();
    stopCardDrag();
    cardRefs = cards.reconcile(cardRefs, !!device.point && !sharedView);
    observeCards();
    loadSelected();
    void window.atlasPainted.then(refreshCalendars);
    syncSky();
  }
  const { syncTimeOffset, updateClockChanges, renderTime } = createTimeDisplay({
    state,
    home,
    instant,
    lockedShare,
    formats,
    getCards: () => cardRefs,
    syncWork: cards.syncWork,
    skyDetails,
    ruler,
    playing,
    syncPlaybackButton,
    drawRuler,
    renderLockedShare,
  });
  scheduler.subscribe(renderTime);
  function resetLocation() {
    saveLocationAnchor(null);
    clearLocation();
  }
  function resetSelection() {
    sharing?.choose(null);
    resetTap();
  }
  function refreshGroup() {
    cardRefs.forEach(cards.disposeFace);
    syncSettings();
    syncGroups();
    renderCards();
    update();
  }
  let backup: Promise<void> | undefined;
  function ensureBackup() {
    backup ??= import("./backup").then(({ mountBackup }) => {
      if (signal.aborted) return;
      mountBackup(signal, {
        state, byId, ensureCities, sharedView, openDialog, finishMotion,
        actions, clearLocation, refreshGroup, refreshHomeLocation,
      });
    }).catch(() => {
      backup = undefined;
      if (!signal.aborted) $("backup-status").textContent = t("Could not load. Reopen to retry.", "加载失败，请重新打开重试。");
    });
  }
  const { syncSettings, localizeOptions } = mountSettings(signal, {
    ensureBackup,
    ensureTools,
    state,
    lockedShare,
    openDialog,
    actions,
    update,
    finishMotion,
    syncCompactView,
    syncDock,
    syncSky,
    measureDock,
    openReset: () => openReset(),
  });
  const { syncGroups } = mountGroups(signal, {
    state,
    lockedShare,
    finishMotion,
    actions,
    openDialog,
    finishCardRemovals,
    clearLocation,
    resetLocation,
    refreshGroup,
    refreshHomeLocation,
  });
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
      localizeDate();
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
        for (const ref of cardRefs) ref.back?.interrupt();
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
  actions.persist();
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
      cardRefs.forEach(cards.disposeFace);
      disposeSky();
      clearLocation();
      finishCardRemovals();
      stopCardDrag();
    },
  };
}
