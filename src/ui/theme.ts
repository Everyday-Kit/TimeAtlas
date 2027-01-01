import { qrShareParam } from "../domain/qr-marker";

export function initTheme(signal: AbortSignal) {
  const root = document.documentElement;
  const read = (k: string) => {
      try {
        return localStorage.getItem(k);
      } catch {
        return null;
      }
    },
    save = (k: string, v: string) => {
      const params = new URLSearchParams(location.search);
      if (params.has("atlas") || params.has("s") || qrShareParam(location.hash) !== null) return;
      try {
        localStorage.setItem(k, v);
      } catch {}
    };
  function setLang(v: string | null) {
    root.lang = v === "zh-CN" ? "zh-CN" : "en";
    const lang = document.getElementById("lang"),
      theme = document.getElementById("theme");
    if (lang) {
      lang.textContent = root.lang === "en" ? "中文" : "English";
      lang.lang = root.lang === "en" ? "zh-CN" : "en";
    }
    if (theme)
      theme.setAttribute(
        "aria-label",
        root.lang === "en" ? "Switch color theme" : "切换颜色主题",
      );
    window.dispatchEvent(new Event("dwk-language"));
  }
  function setTheme(t: string | null) {
    if (t === "dark" || t === "light") root.dataset.theme = t;
    else delete root.dataset.theme;
  }
  setTheme(read("dwk-theme"));
  setLang(read("dwk-lang"));
  document.getElementById("lang")!.addEventListener(
    "click",
    () => {
      setLang(root.lang === "en" ? "zh-CN" : "en");
      save("dwk-lang", root.lang);
    },
    { signal },
  );
  document.getElementById("theme")!.addEventListener(
    "click",
    () => {
      const dark = root.dataset.theme
        ? root.dataset.theme === "dark"
        : matchMedia("(prefers-color-scheme: dark)").matches;
      setTheme(dark ? "light" : "dark");
      save("dwk-theme", root.dataset.theme!);
    },
    { signal },
  );
  window.addEventListener(
    "pageshow",
    () => {
      setTheme(read("dwk-theme"));
      setLang(read("dwk-lang"));
    },
    { signal },
  );
  window.addEventListener(
    "storage",
    (e) => {
      if (e.key === "dwk-lang") setLang(e.newValue);
      if (e.key === "dwk-theme") setTheme(e.newValue);
    },
    { signal },
  );
}
