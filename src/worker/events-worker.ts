import { calculate, type Job } from "../domain/events";
importScripts(
  new URL(
    "../vendor/astronomy.browser.min.js" + self.location.search,
    self.location.href,
  ).href,
);
self.onmessage = ({ data }: MessageEvent<Job & { id: number }>) => {
  const it = calculate(data);
  try {
    for (;;) {
      const step = it.next();
      if (step.done) {
        self.postMessage({ id: data.id, rows: step.value });
        return;
      }
    }
  } catch (error) {
    self.postMessage({ id: data.id, error: String(error) });
  }
};
