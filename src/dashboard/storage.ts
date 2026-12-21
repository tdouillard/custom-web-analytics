/* The dashboard's remembered choices (site and period) on this device. Storage can be blocked: then nothing is remembered. */
import { DEFAULT_RANGE, RANGES, STORAGE_KEYS, type RangeId } from "../config";

export function readStored(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStored(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* Storage is blocked: the choice lasts until the page is left. */
  }
}

export function isRangeId(value: string | null): value is RangeId {
  return RANGES.some((r) => r.id === value);
}

export function storedRange(): RangeId {
  const value = readStored(STORAGE_KEYS.range);
  return isRangeId(value) ? value : DEFAULT_RANGE;
}
