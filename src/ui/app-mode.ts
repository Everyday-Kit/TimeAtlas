/**
 * Detect the current app presentation rather than installation availability,
 * cache readiness or network access. Keep the footer and install guide aligned.
 */
export function observeAppMode(signal: AbortSignal, onChange: () => void): () => boolean {
  const modes = ["standalone", "minimal-ui", "fullscreen"].map(
    (mode) => matchMedia(`(display-mode: ${mode})`),
  );
  for (const media of modes) media.addEventListener("change", onChange, { signal });
  return () =>
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    modes.some((media) => media.matches) ||
    document.referrer.startsWith("android-app://");
}
