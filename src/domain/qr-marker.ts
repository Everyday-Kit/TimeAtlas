// Match without loading the bit codec on ordinary launches.
export function qrShareParam(hash: string): string | null {
  return /^#[QNB]/.test(hash) ? hash.slice(1) : null;
}
