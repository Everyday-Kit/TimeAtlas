// Dependency-free envelope parsing: catalogue discovery runs before the expanded
// registry exists, so it must not import the full codec or resolve clock IDs.
export const SHARE_PREFIX = "1.";
export const SHARE_FIELD_SEPARATOR = ":";
export const SHARE_CLOCK_SEPARATOR = "-";
export const MAX_SHARE_LENGTH = 16000;
const MAX_CLOCKS = 501;

export function parseShareEnvelope(payload: string): { codes: string[]; fields: string[] } | null {
  if (payload.length > MAX_SHARE_LENGTH || !payload.startsWith(SHARE_PREFIX)) return null;
  const [cities, ...fields] = payload.slice(SHARE_PREFIX.length).split(SHARE_FIELD_SEPARATOR);
  if (!cities || fields.length > 6) return null;
  const codes = cities.split(SHARE_CLOCK_SEPARATOR);
  if (codes.length > MAX_CLOCKS || codes.some(code => !/^[A-Za-z0-9.]+$/.test(code))) return null;
  // Normalize only ASCII clock codes. Metadata and its case must remain untouched.
  // Registry membership, duplicate clocks and tagged values belong to decodeShare.
  return { codes: codes.map(code => code.toUpperCase()), fields };
}
