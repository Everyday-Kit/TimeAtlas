import url from "../worker/events-worker.ts?worker&url";
import { revision, calculate, type Job, type EventRow } from "../domain/events";
import { requests } from "./requests";
const get = requests<EventRow[]>(6);
export function events(job: Job, receive: (value: EventRow[] | Error) => void) {
  const { year, site } = job;
  return get(
    [revision, year, site?.lat, site?.lon].join("/"),
    (id, emit) => {
      let worker: Worker | undefined,
        timer = 0,
        closed = false;
      function stop() {
        closed = true;
        worker?.terminate();
        clearTimeout(timer);
      }
      function finish(value: EventRow[] | Error) {
        if (!closed) {
          stop();
          emit(id, value, true);
        }
      }
      function fallback() {
        if (closed) return;
        worker?.terminate();
        worker = undefined;
        clearTimeout(timer);
        const it = calculate(job);
        function slice() {
          if (closed) return;
          try {
            const until = performance.now() + 5;
            do {
              const step = it.next();
              if (step.done) {
                finish(step.value);
                return;
              }
            } while (performance.now() < until);
            timer = window.setTimeout(slice, 0);
          } catch (error) {
            finish(new Error(String(error)));
          }
        }
        timer = window.setTimeout(slice, 0);
      }
      try {
        worker = new Worker(url + "?v=" + import.meta.env.VITE_VERSION);
        worker.onmessage = ({ data }) => {
          if (worker && data.id === id)
            finish(data.error ? new Error(data.error) : data.rows);
        };
        worker.onerror = (e) => {
          e.preventDefault();
          fallback();
        };
        worker.onmessageerror = fallback;
        timer = window.setTimeout(fallback, 15000);
        worker.postMessage({ ...job, id });
      } catch {
        fallback();
      }
      return stop;
    },
    receive,
  );
}
