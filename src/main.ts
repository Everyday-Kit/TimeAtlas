import { qrShareParam } from "./domain/qr-marker";
import { requiredCatalogue } from "./data/catalogue";
import "./styles/site.css";
import "./styles/atlas.css";
import { initTheme } from "./ui/theme";
import { mount } from "./ui/application";
import { mountPwa } from "./services/pwa";
import { mountInstallGuide } from "./ui/install-guide";
const lifetime = new AbortController();
const { signal } = lifetime;
// WebKit may allow pinch zoom despite the viewport declaration.
document.addEventListener("gesturestart", (event) => event.preventDefault(), {
  passive: false,
  signal,
});
initTheme(signal);
mountInstallGuide(signal);
function start(qr?: typeof import("./domain/qr-codec")) {
  if (signal.aborted) return;
  const app = mount(signal, qr);
  signal.addEventListener("abort", () => app.dispose(), { once: true });
  if (import.meta.env.PROD) mountPwa(signal);
}
const pending = requiredCatalogue();
const decoder =
  qrShareParam(location.hash) === null
    ? undefined
    : import("./domain/qr-codec");
if (!pending && !decoder) start();
else {
  const status = document.createElement("button"),
    cn = document.documentElement.lang.startsWith("zh");
  status.className = "atlas-btn";
  status.textContent = cn ? "正在加载城市…" : "Loading cities…";
  status.disabled = true;
  const main = document.querySelector("main")!;
  main.inert = true;
  main.before(status);
  Promise.all([pending, decoder]).then(
    ([, qr]) => {
      status.remove();
      main.inert = false;
      start(qr);
    },
    () => {
      // Do not mount a partial session: it could overwrite valid stored groups.
      status.disabled = false;
      status.textContent = cn
        ? "城市数据不可用，请联网后重试"
        : "City data unavailable. Reconnect and retry.";
      status.onclick = () => location.reload();
    },
  );
}
window.addEventListener(
  "pagehide",
  (event) => {
    if (event.persisted) return;
    lifetime.abort();
  },
  { signal },
);
