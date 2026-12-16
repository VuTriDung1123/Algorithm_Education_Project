export type ZAlgoPhase =
  | "INIT"
  | "BOX_COPY_EXACT"
  | "BOX_CLAMP_START"
  | "EXTEND_MATCH"
  | "EXTEND_MISMATCH"
  | "UPDATE_BOX"
  | "MATCH_FOUND"
  | "DONE"
  | "ERROR";

export type ZAlgoPresetKey = "classic" | "zboxPower" | "overlap" | "noMatch";

export interface ZAlgoPreset {
  key: ZAlgoPresetKey;
  label: string;
  text: string;
  pattern: string;
  description: string;
}

export interface ZAlgoValidationResult {
  valid: boolean;
  normalizedText?: string;
  normalizedPattern?: string;
  textChars?: string[];
  patternChars?: string[];
  sentinel?: string;
  error?: string;
}

export interface ZAlgoStep {
  stepIndex: number;
  phase: ZAlgoPhase;
  text: string;
  pattern: string;
  sentinel: string;
  textChars: string[];
  patternChars: string[];
  /** Unified concatenated string S = P + sentinel + T */
  combinedChars: string[];
  patternLen: number;
  sentinelIndex: number;
  /** Computed Z-array values (null = not computed yet) */
  zArray: (number | null)[];
  /** Current index i in S */
  currentI: number | null;
  /** Rightmost Z-Box [L, R] (L === 0 && R === 0 means no active non-trivial Z-box yet) */
  boxL: number;
  boxR: number;
  /** Mirror index k = i - L when reusing inside Z-Box */
  mirrorIndex: number | null;
  /** Explicit comparison indices in S: S[prefixCompareIdx] vs S[targetCompareIdx] */
  prefixCompareIdx: number | null;
  targetCompareIdx: number | null;
  compareResult: "MATCH" | "MISMATCH" | null;
  /** Latest match start index in original Text T (if MATCH_FOUND) */
  latestMatchTextIndex: number | null;
  /** All exact match start indices in original Text T discovered so far */
  matches: number[];
  /** Exact O(1) Z-box copies that needed 0 character comparisons */
  zBoxExactCopies: number;
  /** Partial Z-box reuses clamped to R - i + 1 before extending */
  zBoxClampedReuses: number;
  /** Total explicit S[a] === S[b] character comparisons performed */
  explicitComparisons: number;
  naiveComparisons: number;
  message: string;
  codeLine: number;
}

export const Z_ALGO_TEXT_MAX_LEN = 28;
export const Z_ALGO_PATTERN_MAX_LEN = 10;
export const Z_ALGO_MAX_STEPS = 900;

export const Z_ALGO_PRESETS: Record<ZAlgoPresetKey, ZAlgoPreset> = {
  classic: {
    key: "classic",
    label: "Tìm mẫu chuẩn (Z-Box)",
    text: "ABABDABACDABABCABAB",
    pattern: "ABAB",
    description: "Quan sát Z-Box [L, R] dịch chuyển và bắt 3 vị trí khớp [0, 10, 15]",
  },
  zboxPower: {
    key: "zboxPower",
    label: "Tái sử dụng Z-Box O(1)",
    text: "AABXAABXCAABXAABXAY",
    pattern: "AABXA",
    description: "Tận dụng tối đa Z[i − L] bên trong Z-Box [L, R] mà không cần so sánh lại",
  },
  overlap: {
    key: "overlap",
    label: "Khớp chồng lấp (AAA)",
    text: "AAAAAA",
    pattern: "AAA",
    description: "Minh họa cắt biên R − i + 1 và bắt trọn 4 vị trí khớp chồng lấp [0, 1, 2, 3]",
  },
  noMatch: {
    key: "noMatch",
    label: "Không khớp (0 vị trí)",
    text: "ABCABDABCEABF",
    pattern: "ABCF",
    description: "Tiền tố khớp một phần tạo Z-Box nhưng không vị trí nào đạt Z[i] === m",
  },
};

const CONTROL_CHAR_REGEX = /[\x00-\x1F\x7F]/;
const SENTINEL_CANDIDATES = ["$", "#", "@", "~", "§", "◆", "¤", "|", "^"];

/**
 * Picks '$' by default if unused in pattern and text, otherwise chooses the first unused sentinel cleanly.
 */
export function pickUnusedSentinel(
  patternChars: readonly string[],
  textChars: readonly string[]
): string {
  const used = new Set<string>([...patternChars, ...textChars]);
  for (const candidate of SENTINEL_CANDIDATES) {
    if (!used.has(candidate)) {
      return candidate;
    }
  }
  for (let code = 0xe000; code <= 0xe100; code++) {
    const ch = String.fromCodePoint(code);
    if (!used.has(ch)) {
      return ch;
    }
  }
  return "\u0000";
}

export function validateZAlgoInput(
  rawText: string,
  rawPattern: string
): ZAlgoValidationResult {
  const normalizedText = rawText.trim();
  const normalizedPattern = rawPattern.trim();

  if (normalizedText.length === 0) {
    return {
      valid: false,
      error: "Chuỗi văn bản T không được để trống.",
    };
  }
  if (normalizedPattern.length === 0) {
    return {
      valid: false,
      error: "Chuỗi mẫu P không được để trống.",
    };
  }
  if (
    CONTROL_CHAR_REGEX.test(normalizedText) ||
    CONTROL_CHAR_REGEX.test(normalizedPattern)
  ) {
    return {
      valid: false,
      error: "Vui lòng chỉ nhập các ký tự in được (không chứa ký tự điều khiển hoặc xuống dòng).",
    };
  }

  const textChars = Array.from(normalizedText);
  const patternChars = Array.from(normalizedPattern);

  if (textChars.length > Z_ALGO_TEXT_MAX_LEN) {
    return {
      valid: false,
      error: `Văn bản T tối đa ${Z_ALGO_TEXT_MAX_LEN} ký tự (hiện có ${textChars.length}).`,
    };
  }
  if (patternChars.length > Z_ALGO_PATTERN_MAX_LEN) {
    return {
      valid: false,
      error: `Mẫu P tối đa ${Z_ALGO_PATTERN_MAX_LEN} ký tự (hiện có ${patternChars.length}).`,
    };
  }

  const sentinel = pickUnusedSentinel(patternChars, textChars);

  return {
    valid: true,
    normalizedText,
    normalizedPattern,
    textChars,
    patternChars,
    sentinel,
  };
}

export function countZAlgoNaiveComparisons(
  textChars: readonly string[],
  patternChars: readonly string[]
): number {
  const n = textChars.length;
  const m = patternChars.length;
  if (m === 0 || m > n) return 0;
  let count = 0;
  for (let s = 0; s <= n - m; s++) {
    for (let k = 0; k < m; k++) {
      count += 1;
      if (textChars[s + k] !== patternChars[k]) break;
    }
  }
  return count;
}

/**
 * Pure Z-Algorithm returning Z-array on S = P + sentinel + T and all exact match indices in T.
 */
export function runZAlgoSearch(rawText: string, rawPattern: string): {
  zArray: number[];
  matches: number[];
  sentinel: string;
} {
  const validation = validateZAlgoInput(rawText, rawPattern);
  if (
    !validation.valid ||
    !validation.textChars ||
    !validation.patternChars ||
    !validation.sentinel
  ) {
    return { zArray: [], matches: [], sentinel: "$" };
  }

  const T = validation.textChars;
  const P = validation.patternChars;
  const sentinel = validation.sentinel;
  const m = P.length;
  const S = [...P, sentinel, ...T];
  const len = S.length;
  const Z = new Array<number>(len).fill(0);
  const matches: number[] = [];

  let L = 0;
  let R = 0;
  for (let i = 1; i < len; i++) {
    if (i <= R && Z[i - L] < R - i + 1) {
      Z[i] = Z[i - L];
    } else {
      if (i <= R) {
        Z[i] = R - i + 1;
      }
      while (i + Z[i] < len && S[Z[i]] === S[i + Z[i]]) {
        Z[i] += 1;
      }
    }
    if (i + Z[i] - 1 > R) {
      L = i;
      R = i + Z[i] - 1;
    }
    if (i > m && Z[i] === m) {
      matches.push(i - m - 1);
    }
  }

  return { zArray: Z, matches, sentinel };
}

export function* generateZAlgoSteps(
  rawText: string,
  rawPattern: string
): Generator<ZAlgoStep> {
  const validation = validateZAlgoInput(rawText, rawPattern);
  if (
    !validation.valid ||
    !validation.normalizedText ||
    !validation.normalizedPattern ||
    !validation.textChars ||
    !validation.patternChars ||
    !validation.sentinel
  ) {
    yield {
      stepIndex: 0,
      phase: "ERROR",
      text: rawText,
      pattern: rawPattern,
      sentinel: "$",
      textChars: [],
      patternChars: [],
      combinedChars: [],
      patternLen: 0,
      sentinelIndex: 0,
      zArray: [],
      currentI: null,
      boxL: 0,
      boxR: 0,
      mirrorIndex: null,
      prefixCompareIdx: null,
      targetCompareIdx: null,
      compareResult: null,
      latestMatchTextIndex: null,
      matches: [],
      zBoxExactCopies: 0,
      zBoxClampedReuses: 0,
      explicitComparisons: 0,
      naiveComparisons: 0,
      message: `Lỗi đầu vào: ${validation.error ?? "Dữ liệu không hợp lệ."}`,
      codeLine: 1,
    };
    return;
  }

  const text = validation.normalizedText;
  const pattern = validation.normalizedPattern;
  const T = validation.textChars;
  const P = validation.patternChars;
  const sentinel = validation.sentinel;
  const m = P.length;
  const S = [...P, sentinel, ...T];
  const len = S.length;
  const naiveComparisons = countZAlgoNaiveComparisons(T, P);

  const zWork: (number | null)[] = new Array<number | null>(len).fill(null);
  zWork[0] = 0;
  const zNumeric = new Array<number>(len).fill(0);
  const matches: number[] = [];

  let stepIndex = 0;
  let L = 0;
  let R = 0;
  let zBoxExactCopies = 0;
  let zBoxClampedReuses = 0;
  let explicitComparisons = 0;

  const makeStep = (
    overrides: Omit<
      ZAlgoStep,
      | "stepIndex"
      | "text"
      | "pattern"
      | "sentinel"
      | "textChars"
      | "patternChars"
      | "combinedChars"
      | "patternLen"
      | "sentinelIndex"
      | "zArray"
      | "boxL"
      | "boxR"
      | "matches"
      | "zBoxExactCopies"
      | "zBoxClampedReuses"
      | "explicitComparisons"
      | "naiveComparisons"
    >
  ): ZAlgoStep => {
    const step: ZAlgoStep = {
      stepIndex,
      text,
      pattern,
      sentinel,
      textChars: [...T],
      patternChars: [...P],
      combinedChars: [...S],
      patternLen: m,
      sentinelIndex: m,
      zArray: [...zWork],
      boxL: L,
      boxR: R,
      matches: [...matches],
      zBoxExactCopies,
      zBoxClampedReuses,
      explicitComparisons,
      naiveComparisons,
      ...overrides,
    };
    stepIndex += 1;
    return step;
  };

  yield makeStep({
    phase: "INIT",
    currentI: 0,
    mirrorIndex: null,
    prefixCompareIdx: null,
    targetCompareIdx: null,
    compareResult: null,
    latestMatchTextIndex: null,
    message: `Ghép chuỗi S = P + '${sentinel}' + T (độ dài ${len}, ký tự phân cách '${sentinel}' tại chỉ số ${m}). Khởi tạo Z[0] = 0, Z-Box [L, R] = [0, 0].`,
    codeLine: 5,
  });

  for (let i = 1; i < len; i++) {
    const insideBox = i <= R;
    const mirror = insideBox ? i - L : null;
    const boxRemaining = insideBox ? R - i + 1 : 0;

    if (insideBox && mirror !== null && zNumeric[mirror] < boxRemaining) {
      // Case 1: Strictly inside Z-Box => O(1) exact copy, ZERO comparisons!
      const copiedVal = zNumeric[mirror];
      zNumeric[i] = copiedVal;
      zWork[i] = copiedVal;
      zBoxExactCopies += 1;

      yield makeStep({
        phase: "BOX_COPY_EXACT",
        currentI: i,
        mirrorIndex: mirror,
        prefixCompareIdx: null,
        targetCompareIdx: null,
        compareResult: null,
        latestMatchTextIndex: null,
        message: `i = ${i} nằm gọn trong Z-Box [${L}, ${R}]: Z[i−L] = Z[${mirror}] = ${copiedVal} < R−i+1 = ${boxRemaining} ⇒ sao chép ngay Z[${i}] = ${copiedVal} trong O(1) (0 phép so sánh)!`,
        codeLine: 8,
      });
    } else {
      // Case 2: Either outside Z-Box (i > R) or hits right boundary R
      if (insideBox && mirror !== null) {
        zNumeric[i] = boxRemaining;
        zWork[i] = boxRemaining;
        zBoxClampedReuses += 1;

        yield makeStep({
          phase: "BOX_CLAMP_START",
          currentI: i,
          mirrorIndex: mirror,
          prefixCompareIdx: null,
          targetCompareIdx: null,
          compareResult: null,
          latestMatchTextIndex: null,
          message: `i = ${i} trong Z-Box [${L}, ${R}], nhưng Z[${mirror}] = ${zNumeric[mirror]} ≥ R−i+1 = ${boxRemaining} ⇒ khởi tạo sẵn Z[${i}] = ${boxRemaining} rồi so sánh mở rộng vượt qua R = ${R}.`,
          codeLine: 10,
        });
      } else {
        zNumeric[i] = 0;
        zWork[i] = 0;
      }

      // Explicit comparisons extending Z[i]
      while (i + zNumeric[i] < len) {
        const k = zNumeric[i];
        const targetIdx = i + k;
        explicitComparisons += 1;

        if (S[k] === S[targetIdx]) {
          zNumeric[i] = k + 1;
          zWork[i] = k + 1;

          yield makeStep({
            phase: "EXTEND_MATCH",
            currentI: i,
            mirrorIndex: null,
            prefixCompareIdx: k,
            targetCompareIdx: targetIdx,
            compareResult: "MATCH",
            latestMatchTextIndex: null,
            message: `So sánh mở rộng tại i = ${i}: S[${k}] = '${S[k]}' === S[${targetIdx}] = '${S[targetIdx]}' ⇒ tăng Z[${i}] = ${zNumeric[i]}.`,
            codeLine: 12,
          });
        } else {
          yield makeStep({
            phase: "EXTEND_MISMATCH",
            currentI: i,
            mirrorIndex: null,
            prefixCompareIdx: k,
            targetCompareIdx: targetIdx,
            compareResult: "MISMATCH",
            latestMatchTextIndex: null,
            message:
              i === m
                ? `Gặp ký tự phân cách S[${m}] = '${sentinel}' ≠ S[0] = '${S[0]}' ⇒ Z[${m}] = 0 (ngăn không cho tiền tố tràn từ P sang T).`
                : `Dừng mở rộng tại i = ${i}: S[${k}] = '${S[k]}' ≠ S[${targetIdx}] = '${S[targetIdx]}' ⇒ chốt Z[${i}] = ${zNumeric[i]}.`,
            codeLine: 11,
          });
          break;
        }
      }
    }

    // Update rightmost Z-Box [L, R] if i + Z[i] - 1 > R
    if (i + zNumeric[i] - 1 > R) {
      const oldL = L;
      const oldR = R;
      L = i;
      R = i + zNumeric[i] - 1;

      yield makeStep({
        phase: "UPDATE_BOX",
        currentI: i,
        mirrorIndex: null,
        prefixCompareIdx: null,
        targetCompareIdx: null,
        compareResult: null,
        latestMatchTextIndex: null,
        message: `Mở rộng Z-Box sang phải: i + Z[${i}] − 1 = ${R} > R_cũ (${oldR}) ⇒ cập nhật Z-Box [${oldL}, ${oldR}] → [${L}, ${R}]!`,
        codeLine: 16,
      });
    }

    // Check full match in Text portion (i > m && Z[i] === m)
    if (i > m && zNumeric[i] === m) {
      const textIdx = i - m - 1;
      matches.push(textIdx);

      yield makeStep({
        phase: "MATCH_FOUND",
        currentI: i,
        mirrorIndex: null,
        prefixCompareIdx: null,
        targetCompareIdx: null,
        compareResult: "MATCH",
        latestMatchTextIndex: textIdx,
        message: `KHỚP TOÀN BỘ mẫu P! Tại i = ${i} > m (${m}) có Z[${i}] = ${m} ⇒ ánh xạ về văn bản T tại chỉ số i − m − 1 = ${textIdx}!`,
        codeLine: 19,
      });
    }
  }

  yield makeStep({
    phase: "DONE",
    currentI: null,
    mirrorIndex: null,
    prefixCompareIdx: null,
    targetCompareIdx: null,
    compareResult: null,
    latestMatchTextIndex: null,
    message:
      matches.length > 0
        ? `Hoàn tất Z-Algorithm! Tìm thấy ${matches.length} vị trí khớp trong T tại [${matches.join(", ")}] — tái sử dụng Z-Box ${zBoxExactCopies + zBoxClampedReuses} lần (${zBoxExactCopies} lần 0 so sánh), tổng ${explicitComparisons} so sánh ký tự vs ${naiveComparisons} Brute-Force.`
        : `Hoàn tất Z-Algorithm! Không có chỉ số i > ${m} nào đạt Z[i] = ${m} (0 khớp) — tái sử dụng Z-Box ${zBoxExactCopies + zBoxClampedReuses} lần, tổng ${explicitComparisons} so sánh ký tự vs ${naiveComparisons} Brute-Force.`,
    codeLine: 22,
  });
}
