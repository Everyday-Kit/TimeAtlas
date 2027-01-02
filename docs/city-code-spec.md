# Location IDs and share links

## Public contract

The canonical live-clock field is `?s=1.CAN.TH-SHA.PD-KRK-PL12.WI`. Append `:thunxc:d1o` for the [four-clock meeting](https://everyday-kit.github.io/TimeAtlas/?s=1.CAN.TH-SHA.PD-KRK-PL12.WI:thunxc:d1o) on 4 Jan 2027 at 08:00 UTC for 60 minutes. The first entry is Home. Keep list order.

- Split the payload after `1.` at `:` first. Split only the first field on hyphens. A literal dot separates a root from one subordinate segment. Never infer a parent by truncating a token. Both startup catalogue discovery and the full decoder use the dependency-free `parseShareEnvelope` in `src/domain/share-envelope.ts`. It normalizes ASCII clock codes, preserves optional field bytes, and returns null for invalid envelopes; only the full decoder resolves IDs and validates tagged values.
- Optional fields use a one-character lowercase tag followed immediately by its nonempty value: `t` UTC epoch minutes, `d` elapsed minutes, `f` flags, `z` local zone, `n` title, `c` description. Emit fields in this order; accept any order, rejecting duplicate, unknown or empty fields. Signed minutes, durations and flags use canonical lowercase Base36. Flag bits 0 and 1 request 12-hour display and disabled DST respectively. Text values use UTF-8 Base64URL and may contain hyphens. Omit empty fields and default flags. Emit literal colons in the query; accept percent-encoded colons through URL query decoding.
- Accept ASCII clock codes case-insensitively, emit uppercase and resolve every decoded ID against the loaded registry. Reject duplicates after normalization, unknown clocks, unknown or duplicate fields, invalid flags, more than 501 clocks or payloads over 16,000 characters. No checksum or external resolver. A failed link shows a localized notice and cannot overwrite the local group.
- This pre-launch revision intentionally replaces positional tilde-delimited time fields (and earlier dot-delimited fields). Old timed URLs must be generated again. The v1 identifier, JSON settings schema 3 and itinerary v1 remain unchanged. Binary QR IDs stay independent. Expanded IDs have no numeric mapping, so the PNG uses the readable URL via the existing QR fallback. Excess QR capacity is an error. Never drop a location to make a QR fit.
- Only explicit meeting text and display settings travel with the clocks. Never serialize a location fix, contact details, schedule or notes to the share URL. Settings backups are private.

## Allocation

Core clocks remain in `src/data/share-codes.ts`. Fixed offsets use UP/UM + HHMM. The registry stores each new allocation explicitly. For example, `loc-cn-CAN-TH` and `loc-pl-PL12-WI` are internal identifiers. Translate only at the codec boundary. Do not split internal IDs or serialized itinerary labels into clock lists.

China's first allocation reuses six roots and assigns CN plus three uppercase Base36 characters to other roots using the original four administrative digits as a seed. Directly administered units use CN plus two provincial digits where there is no selectable prefecture. Poland uses PL plus two voivodeship digits without the ISO hyphen. PL12 is a namespace only. Wieliczka is independent of Kraków.

Each segment is exactly two characters drawn from 0–9 and A–Z. Prefer curated mnemonics, then initials or leading letters, alternate letters and unused pairs. Guangzhou has TH, YX, HZ, LW, BY, HP, PY, HD, NS, CH and ZC. Never regenerate existing assignments from sort order. Validate uniqueness and all reservations before choosing a candidate. At 1,296 occupied pairs, register another globally unused root after review. Deeper trees need an explicit codec and loader revision first.

Published bindings survive renames and changes of jurisdiction. Update current parents and labels independently. Keep former names as search aliases. A merger or closure requires preserving the historical ID and point for reading, or explicitly retiring it and rejecting it. Reserve retired tokens in lock.json forever. No retired codes or redirect aliases exist in this snapshot. An alias that resolves to another place is never valid.

India's curated six-city shard uses permanent five-letter tokens `INPNQ`, `INHYD`, `INBLR`, `INMAA`, `INCCU`, `INGGN`, with internal IDs such as `loc-in-INPNQ`. These are explicit allocations, not administrative or airport codes. As for CN/PL expanded records, PNG QR uses the readable URL fallback. Never assign a retired token to another place.
