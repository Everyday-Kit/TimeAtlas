import { $, t } from "../ui/dom";
import { observeAppMode } from "../ui/app-mode";
import { plain } from "../domain/types";
const CHECK_TIMEOUT_MS = 10_000;
class CheckTimeout extends Error {}
// Browser Service Worker promises have no cancellation API. Bound the UI wait
// without replacing or deleting the current worker or its offline resources.
async function withCheckTimeout<T>(operation: Promise<T>): Promise<T> {
  let timer = 0;
  try {
    return await Promise.race([
      operation,
      new Promise<never>((_, reject) => {
        timer = window.setTimeout(() => reject(new CheckTimeout()), CHECK_TIMEOUT_MS);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
interface Progress {
  type: "atlas-cache";
  version: string;
  state: string;
  count: number;
  total: number;
  urls?: string[];
}
function isProgress(x: unknown): x is Progress {
  return (
    plain(x) &&
    x.type === "atlas-cache" &&
    typeof x.version === "string" &&
    typeof x.state === "string" &&
    typeof x.count === "number" &&
    typeof x.total === "number" &&
    (x.urls === undefined ||
      (Array.isArray(x.urls) && x.urls.every((u) => typeof u === "string")))
  );
}
export function mountPwa(signal: AbortSignal) {
  const VERSION = document.querySelector<HTMLMetaElement>(
    'meta[name="time-atlas-version"]',
  )!.content;
  const packageBytes = Number(
    document.querySelector<HTMLMetaElement>(
      'meta[name="time-atlas-package-bytes"]',
    )?.content,
  );
  const status = $("atlas-offline-status"),
    notice = $("atlas-update-notice"),
    applyButtons = [$("atlas-apply-update"), $("atlas-settings-update")],
    check = $("atlas-check-update");
  let registration: ServiceWorkerRegistration | undefined,
    installing = false,
    checking = false,
    checkTimedOut = false,
    failed = false,
    lastCheck = 0,
    applying = false,
    applyTimer = 0;
  const footer = $("atlas-footer-version"),
    footerMode = $("atlas-footer-mode"),
    footerStatus = $("atlas-footer-update-status");
  let autoApply = false,
    footerRequest = false,
    downloading = false,
    footerTimer = 0,
    footerCheckTimer = 0,
    footerSequence = 0;
  function footerMessage(en: string, zh: string) {
    clearTimeout(footerTimer);
    footerStatus.textContent = t(en, zh);
    footerTimer = window.setTimeout(() => {
      footerStatus.textContent = "";
    }, 5000);
  }
  function finishFooter() {
    if (!autoApply) return;
    if (applying || footerRequest) return;
    if (registration?.waiting && sw?.controller) {
      apply();
      return;
    }
    if (checking || installing || registration?.installing) return;
    clearTimeout(footerCheckTimer);
    autoApply = false;
    downloading = false;
    footerMessage(
      failed ? (checkTimedOut ? "Check timed out" : "Update failed") : "Up to date",
      failed ? (checkTimedOut ? "检查超时" : "更新失败") : "已是最新版本",
    );
    render();
  }
  const sw = navigator.serviceWorker;
  let started = false,
    progress: Progress | null = null,
    retryTimer = 0;
  let hadController = !!sw?.controller;
  const isAppMode = observeAppMode(signal, render);
  function render() {
    footerMode.textContent = isAppMode()
      ? t("App Mode", "应用模式")
      : t("Web Mode", "网页模式");
    $("atlas-version").textContent = t("Version: ", "版本：") + VERSION;
    const size = $("atlas-package-size");
    size.textContent =
      Number.isFinite(packageBytes) && packageBytes > 0
        ? new Intl.NumberFormat(document.documentElement.lang, {
            maximumFractionDigits: 2,
            minimumFractionDigits: 2,
          }).format(packageBytes / 1024 ** 2) + " MiB"
        : "—";
    size.title = t(
      "Full offline resource size (uncompressed response bytes)",
      "完整离线资源大小（未压缩响应字节数）",
    );
    size.setAttribute("aria-label", size.title + ": " + size.textContent);
    const ready = !!sw?.controller,
      waiting = !!registration?.waiting;
    notice.hidden = !waiting || !ready;
    $("atlas-settings-update").hidden = !waiting || !ready;
    for (const b of applyButtons) b.disabled = applying;
    check.disabled =
      !sw || checking || installing || applying || !navigator.onLine;
    footer.disabled = autoApply || applying;
    if (autoApply) {
      clearTimeout(footerTimer);
      const receiving = downloading || installing || applying || registration?.installing || registration?.waiting;
      if (receiving) clearTimeout(footerCheckTimer);
      footerStatus.textContent = receiving
        ? t("Downloading…", "正在下载…")
        : t("Checking…", "正在检查…");
    }
    footer.title = t(
      "Check for updates and apply automatically",
      "检查并自动应用更新",
    );
    footer.setAttribute(
      "aria-label",
      t(
        "Version " + VERSION + " — check for updates",
        "版本 " + VERSION + " — 检查更新",
      ),
    );
    let msg;
    if (!sw)
      msg = t(
        "Offline storage is not supported by this browser.",
        "此浏览器不支持离线缓存。",
      );
    else if (applying) msg = t("Applying update…", "正在应用更新…");
    else if (waiting && ready)
      msg = t(
        "Update ready. Apply it when convenient.",
        "新版本已准备就绪，可随时更新。",
      );
    else if (progress?.state === "incomplete")
      msg = t(
        "Offline copy incomplete. Reconnect to retry.",
        "离线资源不完整，联网后重试。",
      );
    else if (progress?.state === "preparing")
      msg = t("Preparing offline resources…", "正在准备离线资源…");
    else if (installing)
      msg = t("Downloading offline resources…", "正在下载离线资源…");
    else if (checking) msg = t("Checking for updates…", "正在检查更新…");
    else if (failed)
      msg = ready
        ? t(
            "Update check or download failed. Your current cached version remains available.",
            "更新检查或下载失败，当前缓存版本仍可使用。",
          )
        : t(
            "Offline setup failed. Reconnect and retry.",
            "离线资源准备失败，请联网后重试。",
          );
    else if (ready && progress?.state === "ready")
      msg = navigator.onLine
        ? t(
            "Ready for offline use. Updates are checked automatically.",
            "已准备好离线使用，自动检查更新。",
          )
        : t("Offline · using cached resources.", "离线 · 正在使用缓存资源。");
    else
      msg = t("Offline resources are not ready yet.", "离线资源尚未准备完成。");
    status.textContent =
      msg +
      (progress && progress.state !== "ready"
        ? " " + progress.count + "/" + progress.total
        : "");
    status.dataset.state =
      ready && progress?.state === "ready"
        ? "ready"
        : progress?.state === "incomplete" || failed
          ? "incomplete"
          : progress
            ? "preparing"
            : "core";
  }
  function watch(worker: ServiceWorker | null) {
    if (!worker) return;
    const onState = () => {
      installing = worker.state === "installing";
      if (installing && autoApply) downloading = true;
      if (worker.state === "redundant" && !registration?.waiting) {
        failed = true;
        installing = false;
        retry();
      }
      if (worker.state === "installed" || worker.state === "activated") {
        failed = false;
        installing = false;
      }
      render();
      if (autoApply) queueMicrotask(finishFooter);
    };
    worker.addEventListener("statechange", onState, { signal });
    onState();
  }
  async function init() {
    if (!sw) {
      render();
      return;
    }
    try {
      const scope = new URL("./", location.href).href;
      registration = await withCheckTimeout((async () => {
        const existing = await sw.getRegistration(scope);
        return existing?.scope === scope
          ? existing
          : sw.register("./sw.js", {
              scope: "./",
              updateViaCache: "none",
            });
      })());
      registration.addEventListener(
        "updatefound",
        () => {
          failed = false;
          watch(registration?.installing ?? null);
        },
        { signal },
      );
      watch(registration.installing);
      repair();
      render();
    } catch (error) {
      failed = true;
      checkTimedOut = error instanceof CheckTimeout;
      retry();
      render();
    }
  }
  async function checkForUpdate(force = false) {
    if (
      !started ||
      !sw ||
      !navigator.onLine ||
      checking ||
      installing ||
      applying
    )
      return;
    if (!force && Date.now() - lastCheck < 60000) return;
    lastCheck = Date.now();
    checking = true;
    checkTimedOut = false;
    failed = false;
    render();
    try {
      if (!registration?.active) await init();
      else {
        repair();
        await withCheckTimeout(registration.update());
      }
    } catch (error) {
      failed = true;
      checkTimedOut = error instanceof CheckTimeout;
    } finally {
      checking = false;
      render();
      if (autoApply) finishFooter();
    }
  }
  function apply() {
    if (!registration?.waiting || applying) return;
    applying = true;
    if (autoApply) downloading = true;
    render();
    try {
      registration.waiting.postMessage({ type: "TIME_ATLAS_APPLY_UPDATE" });
    } catch {
      applying = false;
      failed = true;
      autoApply = false;
      footerMessage("Update failed", "更新失败");
      render();
      return;
    }
    clearTimeout(applyTimer);
    applyTimer = window.setTimeout(() => {
      if (applying) {
        applying = false;
        failed = true;
        autoApply = false;
        footerMessage("Update failed", "更新失败");
        render();
      }
    }, 15000);
  }
  for (const b of applyButtons) b.onclick = apply;
  check.onclick = () => checkForUpdate(true);
  footer.onclick = async () => {
    if (!sw) {
      footerMessage("Updates unavailable", "不支持更新");
      return;
    }
    if (!navigator.onLine) {
      footerMessage("Check failed: offline", "检查失败：当前离线");
      return;
    }
    if (autoApply || applying) return;
    autoApply = true;
    footerRequest = true;
    const sequence = ++footerSequence;
    downloading = !!(registration?.installing || registration?.waiting);
    // Include startup and an already-running automatic check in the footer deadline.
    // Expired clicks must not auto-apply a worker discovered by a late native promise.
    clearTimeout(footerCheckTimer);
    footerCheckTimer = window.setTimeout(() => {
      if (!autoApply || sequence !== footerSequence) return;
      ++footerSequence;
      autoApply = footerRequest = downloading = false;
      failed = checkTimedOut = true;
      footerMessage("Check timed out", "检查超时");
      render();
    }, CHECK_TIMEOUT_MS);
    render();
    try {
      await startup;
      if (sequence !== footerSequence) return;
      if (!registration?.waiting && !checking && !installing && !registration?.installing)
        await checkForUpdate(true);
    } finally {
      if (sequence === footerSequence) {
        footerRequest = false;
        finishFooter();
        render();
      }
    }
  };
  if (sw)
    sw.addEventListener(
      "controllerchange",
      () => {
        clearTimeout(applyTimer);
        // A first installation must not interrupt the user's session. An activated update reloads
        // existing controlled tabs so HTML and assets always come from one release.
        if (hadController || applying) {
          location.reload();
          return;
        }
        hadController = !!sw.controller;
        installing = false;
        failed = false;
        sw.controller?.postMessage({ type: "atlas-fill" });
        render();
        finishFooter();
      },
      { signal },
    );
  window.addEventListener(
    "online",
    () => {
      render();
      repair();
      checkForUpdate(true);
    },
    { signal },
  );
  window.addEventListener("offline", render, { signal });
  window.addEventListener(
    "pageshow",
    () => {
      render();
      checkForUpdate();
    },
    { signal },
  );
  window.addEventListener("dwk-language", render, { signal });
  document.addEventListener(
    "visibilitychange",
    () => {
      if (!document.hidden) checkForUpdate();
    },
    { signal },
  );
  const refresh = window.setInterval(() => {
    if (!document.hidden) checkForUpdate();
  }, 30 * 60000);
  function repair() {
    sw?.controller?.postMessage({ type: "atlas-repair" });
  }
  function retry() {
    clearTimeout(retryTimer);
    retryTimer = window.setTimeout(
      () => {
        if (!document.hidden && navigator.onLine) {
          repair();
          checkForUpdate(true);
        }
      },
      progress?.state === "incomplete" ? 3000 : 30000,
    );
  }
  let reportNumber = 0;
  sw?.addEventListener(
    "message",
    async ({ data: message }) => {
      if (!isProgress(message)) return;
      let data = message;
      if (data?.type !== "atlas-cache") return;
      if (data.version !== VERSION) {
        if (autoApply && (data.state === "preparing" || data.state === "ready")) {
          downloading = true;
          render();
        }
        if (data.state === "invalid-update") {
          applying = false;
          failed = true;
          autoApply = false;
          footerMessage("Update failed", "更新失败");
          registration?.waiting?.postMessage({ type: "atlas-repair" });
          render();
        }
        return;
      }
      const sequence = ++reportNumber;
      if (data.state === "ready") {
        // Check the window's view too. A worker that survived a failed installation
        // can see cached entries that are absent after reopening the page in WebKit.
        let count = 0;
        try {
          const cache = await caches.open(
            "everyday-kit-timeatlas-" +
              new URL("./", location.href).pathname +
              "-" +
              VERSION,
          );
          const stored = new Set((await cache.keys()).map((k) => k.url));
          count = (data.urls ?? []).filter((url: string) =>
            stored.has(url),
          ).length;
        } catch {
          /* Storage denied or evicted. */
        }
        if (sequence !== reportNumber) return;
        if (count !== data.total)
          data = { ...data, count, state: "incomplete" };
      }
      progress = data;
      if (data.state === "ready") {
        clearTimeout(retryTimer);
        window.dispatchEvent(new Event("atlas-cached"));
      }
      if (data.state === "incomplete") retry();
      render();
    },
    { signal },
  );
  document.addEventListener(
    "visibilitychange",
    () => {
      if (!document.hidden && started) repair();
    },
    { signal },
  );
  window.addEventListener(
    "pageshow",
    (e) => {
      if (e.persisted) repair();
    },
    { signal },
  );
  $("offline-section").addEventListener(
    "toggle",
    () => {
      if ($("offline-section").open) repair();
    },
    { signal },
  );
  const startup = window.atlasPainted.then(async ({ selected }) => {
    await Promise.race([
      selected,
      new Promise((done) => setTimeout(done, 1500)),
    ]);
    if (signal.aborted) return;
    started = true;
    lastCheck = Date.now();
    await init();
    if (hadController && navigator.onLine && !autoApply) checkForUpdate(true);
  });
  render();
  signal.addEventListener(
    "abort",
    () => {
      clearInterval(refresh);
      clearTimeout(applyTimer);
      clearTimeout(footerTimer);
      clearTimeout(footerCheckTimer);
      clearTimeout(retryTimer);
    },
    { once: true },
  );
}
