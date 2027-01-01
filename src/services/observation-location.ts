import type { Site } from "../domain/types";

export type Fix = Site & { accuracy: number; expires: number };
type Failure =
  | "denied"
  | "unavailable"
  | "timeout"
  | "insecure"
  | "stale"
  | "revoked";
export function validateFix(
  position: GeolocationPosition,
  now: number,
): Fix | Failure {
  const { latitude: lat, longitude: lon, accuracy } = position.coords;
  if (
    ![lat, lon, accuracy, position.timestamp].every(Number.isFinite) ||
    Math.abs(lat) > 90 ||
    Math.abs(lon) > 180 ||
    accuracy <= 0
  )
    return "unavailable";
  const expires = position.timestamp + 300_000;
  if (expires <= now || position.timestamp > now + 5000) return "stale";
  return { lat, lon, accuracy, expires };
}

// One explicit click, one fix. Disposal invalidates even callbacks the OS cannot cancel.
// No application/session state, nearest-city lookup, persistent cache or network geocoder.
export function locate(receive: (value: Fix | Failure) => void) {
  let active = true,
    timer = 0,
    permission: PermissionStatus | undefined;
  function dispose() {
    active = false;
    clearTimeout(timer);
    permission?.removeEventListener("change", changed);
    document.removeEventListener("visibilitychange", check);
  }
  function fail(reason: Failure) {
    if (active) {
      dispose();
      receive(reason);
    }
  }
  function changed() {
    if (permission?.state !== "granted") fail("revoked");
  }
  let expires = Infinity;
  function check() {
    if (Date.now() >= expires) fail("stale");
  }
  try {
    if (!window.isSecureContext) fail("insecure");
    else if (!navigator.geolocation) fail("unavailable");
    else
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (!active) return;
          const fix = validateFix(pos, Date.now());
          if (typeof fix === "string") return fail(fix);
          expires = fix.expires;
          timer = window.setTimeout(() => fail("stale"), expires - Date.now());
          document.addEventListener("visibilitychange", check);
          receive(fix);
          // Some engines support a one-shot grant but not PermissionStatus.
          navigator.permissions
            ?.query({ name: "geolocation" })
            .then((state) => {
              if (!active) return;
              permission = state;
              if (state.state === "denied") return fail("revoked");
              state.addEventListener("change", changed);
            })
            .catch(() => {});
        },
        (error) =>
          fail(
            error.code === 1
              ? "denied"
              : error.code === 3
                ? "timeout"
                : "unavailable",
          ),
        { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 },
      );
  } catch {
    fail("unavailable");
  }
  return dispose;
}
