import "./styles/site.css";
import "./styles/atlas.css";
import { initTheme } from "./ui/theme";
import { mount } from "./ui/application";
import { mountPwa } from "./services/pwa";
const lifetime = new AbortController();
const { signal } = lifetime;
initTheme(signal);
const app = mount(signal);
if (import.meta.env.PROD) mountPwa(signal);
window.addEventListener(
  "pagehide",
  (event) => {
    if (event.persisted) return;
    lifetime.abort();
    app.dispose();
  },
  { signal },
);
