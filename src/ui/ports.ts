import { type Clock, type Metadata, type Wall } from "../domain/types";
import type { Source, Selection as PickerSelection } from "../domain/picker";
import type { createSession } from "../state/session";
import type { mountDialogs } from "./dialogs";
export type Selection = {
  start: number;
  duration: number;
  home: string;
  ids: string[];
  meta: Metadata;
};
export type Ports = ReturnType<typeof createSession> &
  ReturnType<typeof mountDialogs> & {
    name: (c: Clock) => string;
    update: (force?: boolean) => void;
    openPicker: (
      source: Source,
      accept: (value: PickerSelection) => void,
      returnTo: () => HTMLElement,
      heading: string,
    ) => void;
    openDate: (c: Clock, trigger?: HTMLElement) => void;
    localLabel: (ms: number, id: string) => string;
    clockLabel: (p: Pick<Wall, "hour" | "minute">) => string;
    dateText: (p: Wall, short?: boolean) => string;
    dayDelta: (a: Wall, b: Wall) => number;
    locale: () => string;
    pad: (n: number) => string;
    selectTime: (ms: number, save?: boolean) => void;
    finishMotion: () => void;
    choose: (selection: Selection) => void;
    openShare: (
      ms: number,
      ids: readonly string[],
      kind?: string,
      duration?: number | null,
      meta?: Metadata,
    ) => void;
    downloadCalendar: (
      a: number,
      b: number,
      ids: readonly string[],
      meta: Metadata,
    ) => void;
  };

// A controller can depend only on the commands it uses.
export type Commands<K extends keyof Ports["actions"]> = {
  actions: Pick<Ports["actions"], K>;
};
