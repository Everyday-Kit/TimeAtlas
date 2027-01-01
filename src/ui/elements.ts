export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text = "",
  className = "",
) {
  const item = document.createElement(tag);
  item.className = className;
  item.textContent = text;
  return item;
}
export function button(
  text: string,
  run: () => void,
  title = text,
  disabled = false,
) {
  const b = el("button", text, "atlas-btn");
  b.type = "button";
  b.title = title;
  b.setAttribute("aria-label", title);
  b.onclick = run;
  b.disabled = disabled;
  return b;
}
/** Call only after the owning session has authorized the download.
 * WebKit may consume the URL after click returns. Release it independently
 * of dialog dismissal, including cancellation and synchronous click failures.
 */
export function downloadBlob(blob: Blob, name: string) {
  const link = el("a");
  const url = URL.createObjectURL(blob);
  try {
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}

export function download(name: string, text: string, type: string) {
  downloadBlob(new Blob([text], { type: type + ";charset=utf-8" }), name);
}
