import type { Dataset } from "../domain/calendar";
const requests = new Map<string, Promise<unknown>>(),
  loaded = new Map<string, Dataset | null>();
function get<T>(key: string): Promise<T> {
  if (!requests.has(key))
    requests.set(
      key,
      fetch("./holidays/" + key + ".json?v=" + import.meta.env.VITE_VERSION)
        .then((r) => {
          if (!r.ok) throw Error(key);
          return r.json();
        })
        .catch((e) => {
          requests.delete(key);
          throw e;
        }),
    );
  return requests.get(key) as Promise<T>;
}
export const calendarData = (id: string) => loaded.get(id);
export async function loadCalendars(ids: string[]) {
  const needed = ids.filter((id) => !loaded.get(id));
  if (!needed.length) return false;
  const index = await get<Record<string, string>>("index").catch(() => null);
  await Promise.all(
    needed.map(async (id) => {
      const area = index?.[id];
      loaded.set(id, area ? await get<Dataset>(area).catch(() => null) : null);
    }),
  );
  return true;
}
