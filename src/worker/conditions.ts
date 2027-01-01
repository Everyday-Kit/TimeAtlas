import { geometry, type Frame } from "../domain/conditions";
import { assess } from "../domain/observation-rating";
import { unproject } from "../domain/map-coordinates";
import type { EventRow } from "../domain/events-model";
import type { MapCell } from "../domain/map-coordinates";

// One deterministic cell per request bounds interruption to 8192 points.
// Reuse the instant thresholds, never search for a window on the map.
self.onmessage = ({
  data,
}: {
  data: {
    cell: MapCell;
    frame: Frame;
    event: EventRow;
    palette: number[];
  };
}) => {
  const { cell, frame, event, palette } = data;
  const pixels = new Uint32Array(128 * 64);
  for (let i = 0; i < pixels.length; i++) {
    const site = unproject(
      cell.left + ((i % 128) + 0.5) / 128 / cell.zoom,
      cell.top + (Math.floor(i / 128) + 0.5) / 64 / cell.zoom,
    );
    const { stars } = assess(event, geometry(frame, site));
    pixels[i] =
      palette[stars === undefined ? 0 : stars < 2 ? 1 : stars < 4 ? 2 : 3]!;
  }
  self.postMessage({ cell, pixels }, [pixels.buffer]);
};
