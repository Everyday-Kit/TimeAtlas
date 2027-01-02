// TAE1 is an interoperability/obfuscation format, not confidential storage.
// The passphrase is deliberately public and immutable for this protocol version.
const passphrase = "EverydayKit@TimeAtlas#2027$9527";
const prefix = "TAE1.";
const heading = "TimeAtlas · Encrypted (v1)";
export const plaintextLimit = 512 * 1024;
// Base64URL expands the ciphertext (including its 16-byte tag) by ~4/3.
export const transferLimit = Math.ceil((plaintextLimit + 16) * 4 / 3) + 256;
const encoder = new TextEncoder();
let keyPromise: Promise<CryptoKey> | undefined;
function key() {
  return keyPromise ??= crypto.subtle.digest("SHA-256", encoder.encode(passphrase))
    .then(raw => crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]))
    .catch(error => { keyPromise = undefined; throw error; });
}
function encode(bytes: Uint8Array) {
  // Chunk to avoid large spread argument lists on mobile browsers.
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function decode(value: string) {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw Error("Invalid Base64URL");
  const bytes = Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  if (encode(bytes) !== value) throw Error("Noncanonical Base64URL");
  return bytes;
}
export async function encryptItinerary(text: string) {
  const plain = encoder.encode(text);
  if (plain.length > plaintextLimit) throw Error("Itinerary exceeds size limit");
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, tagLength: 128 }, await key(), plain,
  );
  return heading + "\n\n" + prefix + encode(iv) + "." + encode(new Uint8Array(encrypted));
}
export function looksEncrypted(text: string) {
  return /^(?:TimeAtlas · Encrypted\b|TAE\d+\.)/.test(text.trimStart());
}
export async function decryptItinerary(text: string, cn = false) {
  if (!looksEncrypted(text)) return text;
  const fail = () => Error(cn
    ? "无法解密行程：密文格式错误、不受支持或已损坏。"
    : "Cannot decrypt itinerary: invalid, unsupported or damaged ciphertext.");
  try {
    if (text.length > transferLimit || encoder.encode(text).length > transferLimit) throw fail();
    const clean = text.trim().replace(/\r\n/g, "\n");
    const token = clean.startsWith(heading)
      ? clean.slice(heading.length).trim()
      : clean;
    const parts = /^TAE1\.([A-Za-z0-9_-]{16})\.([A-Za-z0-9_-]+)$/.exec(token);
    if (!parts) throw fail();
    const iv = decode(parts[1]!);
    const encrypted = decode(parts[2]!);
    if (iv.length !== 12 || encrypted.length < 16 || encrypted.length > plaintextLimit + 16)
      throw fail();
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv, tagLength: 128 }, await key(), encrypted,
    );
    if (plain.byteLength > plaintextLimit) throw fail();
    return new TextDecoder("utf-8", { fatal: true }).decode(plain);
  } catch {
    // Authentication failure is not an advisory plaintext checksum mismatch.
    throw fail();
  }
}
