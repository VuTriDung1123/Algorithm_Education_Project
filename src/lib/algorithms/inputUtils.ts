// Shared input validation, bar-height normalization, and clipboard utilities for sorting pages

const STRICT_INT_REGEX = /^-?\d+$/;

export interface ParseIntArrayOptions {
  min?: number;
  max?: number;
  maxLength?: number;
}

/**
 * Strictly parses a comma-separated string into bounded safe integers.
 * Rejects hex strings (0x...), trailing garbage (12abc), floats, NaN, and Infinity.
 */
export function parseSafeIntegerArray(
  raw: string,
  options: ParseIntArrayOptions = {}
): number[] {
  const { min = -999, max = 999, maxLength = 20 } = options;
  if (!raw || typeof raw !== "string") return [];

  const result: number[] = [];
  const parts = raw.split(",");

  for (const part of parts) {
    if (result.length >= maxLength) break;
    const trimmed = part.trim();
    if (!STRICT_INT_REGEX.test(trimmed)) continue;
    const num = Number.parseInt(trimmed, 10);
    if (!Number.isSafeInteger(num)) continue;
    result.push(Math.min(max, Math.max(min, num)));
  }

  return result;
}

/**
 * Computes a positive, bounded pixel height for a bar chart item, safely handling
 * negative values, zeros, equal values, and large numbers without overflowing containers.
 */
export function computeNormalizedBarHeight(
  value: number,
  array: number[],
  maxHeightPx = 108,
  minHeightPx = 14
): number {
  if (!Number.isFinite(value) || array.length === 0) return minHeightPx;
  let minVal = Infinity;
  let maxVal = -Infinity;
  for (const v of array) {
    if (!Number.isFinite(v)) continue;
    if (v < minVal) minVal = v;
    if (v > maxVal) maxVal = v;
  }
  if (!Number.isFinite(minVal) || !Number.isFinite(maxVal)) return minHeightPx;
  if (minVal === maxVal) return Math.round((maxHeightPx + minHeightPx) / 2);

  const ratio = (value - minVal) / (maxVal - minVal);
  return Math.round(minHeightPx + ratio * (maxHeightPx - minHeightPx));
}

/**
 * Safely copies text to the clipboard without throwing on HTTP/unsupported browsers.
 */
export async function copyToClipboardSafe(text: string): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
