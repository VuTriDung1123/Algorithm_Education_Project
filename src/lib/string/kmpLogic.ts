export type KmpStage = "LPS" | "SEARCH" | "DONE" | "ERROR";

export type KmpPhase =
  | "LPS_INIT"
  | "LPS_MATCH"
  | "LPS_FALLBACK"
  | "LPS_ZERO"
  | "LPS_DONE"
  | "SEARCH_INIT"
  | "SEARCH_MATCH"
  | "SEARCH_FOUND"
  | "SEARCH_FALLBACK"
  | "SEARCH_ADVANCE"
  | "DONE"
  | "ERROR";

export type KmpPresetKey =
  | "classic"
  | "overlap"
  | "repeating"
  | "dna"
  | "trapNoMatch";

export interface KmpPreset {
  key: KmpPresetKey;
  label: string;
  text: string;
  pattern: string;
  description: string;
}

export interface KmpValidationResult {
  valid: boolean;
  normalizedText?: string;
  normalizedPattern?: string;
  textChars?: string[];
  patternChars?: string[];
  error?: string;
}

export interface KmpJumpInfo {
  fromValue: number;
  toValue: number;
  lpsLookupIndex: number;
  reason: "LPS_FALLBACK" | "SEARCH_FALLBACK" | "MATCH_CONTINUE";
}

export interface KmpStep {
  stepIndex: number;
  stage: KmpStage;
  phase: KmpPhase;
  text: string;
  pattern: string;
  textChars: string[];
  patternChars: string[];
  lps: (number | null)[];
  lpsComputedCount: number;
  /** Phase 1 pointers */
  lpsI: number | null;
  lpsLen: number | null;
  lpsCompareI: number | null;
  lpsCompareLen: number | null;
  /** Phase 2 pointers & alignment */
  textIndex: number | null;
  patternIndex: number | null;
  /** Left column offset of Pattern relative to Text: shift = textIndex - patternIndex */
  shift: number;
  /** Number of characters currently matched in the active alignment */
  matchedPrefixLen: number;
  /** Active comparison result */
  compareResult: "MATCH" | "MISMATCH" | null;
  /** Active LPS table index referenced for fallback/jump */
  lpsHighlightIndex: number | null;
  jumpInfo: KmpJumpInfo | null;
  /** Recently discovered match index in this step (if SEARCH_FOUND) */
  latestMatchIndex: number | null;
  /** All exact match start indices in Text discovered so far */
  matches: number[];
  lpsComparisons: number;
  searchComparisons: number;
  totalComparisons: number;
  naiveComparisons: number;
  message: string;
  codeLine: number;
}

export const KMP_TEXT_MAX_LEN = 28;
export const KMP_PATTERN_MAX_LEN = 10;
export const KMP_MAX_STEPS = 800;

export const KMP_PRESETS: Record<KmpPresetKey, KmpPreset> = {
  classic: {
    key: "classic",
    label: "Kinh điển KMP",
    text: "ABABDABACDABABCABAB",
    pattern: "ABABCABAB",
    description: "Ví dụ chuẩn sách giáo khoa — thấy rõ cú nhảy LPS không lùi i",
  },
  overlap: {
    key: "overlap",
    label: "Khớp chồng lấp (AAA)",
    text: "AAAAAA",
    pattern: "AAA",
    description: "Tìm đủ 4 vị trí khớp chồng lấp [0, 1, 2, 3] nhờ j = lps[j - 1]",
  },
  repeating: {
    key: "repeating",
    label: "Mẫu lặp tuần hoàn",
    text: "AABAACAADAABAABA",
    pattern: "AABA",
    description: "Nhiều vị trí khớp phân tán và liền kề nhau",
  },
  dna: {
    key: "dna",
    label: "Chuỗi DNA chồng lấp",
    text: "ATGCTAGCTAGCTACGTA",
    pattern: "GCTAGC",
    description: "Khớp đoạn gen GCTAGC chồng lấp nhau tại chỉ số 2 và 6",
  },
  trapNoMatch: {
    key: "trapNoMatch",
    label: "Bẫy tiền tố (0 khớp)",
    text: "ABABABABABABABAB",
    pattern: "ABABAC",
    description: "Trường hợp xấu nhất của Brute-Force nhưng KMP vẫn chạy O(n + m)",
  },
};

const CONTROL_CHAR_REGEX = /[\x00-\x1F\x7F]/;

export function validateKmpInput(
  rawText: string,
  rawPattern: string
): KmpValidationResult {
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
  if (CONTROL_CHAR_REGEX.test(normalizedText) || CONTROL_CHAR_REGEX.test(normalizedPattern)) {
    return {
      valid: false,
      error: "Vui lòng chỉ nhập các ký tự in được (không chứa ký tự điều khiển hoặc xuống dòng).",
    };
  }

  const textChars = Array.from(normalizedText);
  const patternChars = Array.from(normalizedPattern);

  if (textChars.length > KMP_TEXT_MAX_LEN) {
    return {
      valid: false,
      error: `Văn bản T tối đa ${KMP_TEXT_MAX_LEN} ký tự (hiện có ${textChars.length}).`,
    };
  }
  if (patternChars.length > KMP_PATTERN_MAX_LEN) {
    return {
      valid: false,
      error: `Mẫu P tối đa ${KMP_PATTERN_MAX_LEN} ký tự (hiện có ${patternChars.length}).`,
    };
  }

  return {
    valid: true,
    normalizedText,
    normalizedPattern,
    textChars,
    patternChars,
  };
}

/**
 * Exact naive character comparison counter for honest side-by-side comparison.
 */
export function countNaiveComparisons(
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
      if (textChars[s + k] !== patternChars[k]) {
        break;
      }
    }
  }
  return count;
}

/**
 * Pure LPS (Prefix Function) computation.
 */
export function computeKmpLps(patternChars: readonly string[]): number[] {
  const m = patternChars.length;
  const lps = new Array<number>(m).fill(0);
  let len = 0;
  let i = 1;
  while (i < m) {
    if (patternChars[i] === patternChars[len]) {
      len += 1;
      lps[i] = len;
      i += 1;
    } else if (len > 0) {
      len = lps[len - 1];
    } else {
      lps[i] = 0;
      i += 1;
    }
  }
  return lps;
}

/**
 * Pure KMP search returning all exact (including overlapping) match indices.
 */
export function runKmpSearch(rawText: string, rawPattern: string): {
  lps: number[];
  matches: number[];
} {
  const validation = validateKmpInput(rawText, rawPattern);
  if (!validation.valid || !validation.textChars || !validation.patternChars) {
    return { lps: [], matches: [] };
  }
  const T = validation.textChars;
  const P = validation.patternChars;
  const n = T.length;
  const m = P.length;
  const lps = computeKmpLps(P);
  const matches: number[] = [];

  if (m > n) {
    return { lps, matches };
  }

  let i = 0;
  let j = 0;
  while (i < n) {
    if (T[i] === P[j]) {
      i += 1;
      j += 1;
      if (j === m) {
        matches.push(i - j);
        j = lps[j - 1];
      }
    } else if (j > 0) {
      j = lps[j - 1];
    } else {
      i += 1;
    }
  }

  return { lps, matches };
}

export function* generateKmpSteps(
  rawText: string,
  rawPattern: string
): Generator<KmpStep> {
  const validation = validateKmpInput(rawText, rawPattern);
  if (
    !validation.valid ||
    !validation.normalizedText ||
    !validation.normalizedPattern ||
    !validation.textChars ||
    !validation.patternChars
  ) {
    yield {
      stepIndex: 0,
      stage: "ERROR",
      phase: "ERROR",
      text: rawText,
      pattern: rawPattern,
      textChars: [],
      patternChars: [],
      lps: [],
      lpsComputedCount: 0,
      lpsI: null,
      lpsLen: null,
      lpsCompareI: null,
      lpsCompareLen: null,
      textIndex: null,
      patternIndex: null,
      shift: 0,
      matchedPrefixLen: 0,
      compareResult: null,
      lpsHighlightIndex: null,
      jumpInfo: null,
      latestMatchIndex: null,
      matches: [],
      lpsComparisons: 0,
      searchComparisons: 0,
      totalComparisons: 0,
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
  const n = T.length;
  const m = P.length;
  const naiveComparisons = countNaiveComparisons(T, P);

  const lpsWork: (number | null)[] = new Array<number | null>(m).fill(null);
  lpsWork[0] = 0;
  const lpsNumeric = new Array<number>(m).fill(0);
  const matches: number[] = [];

  let stepIndex = 0;
  let lpsComparisons = 0;
  let searchComparisons = 0;
  let lpsComputedCount = 1;

  const makeStep = (
    overrides: Omit<
      KmpStep,
      | "stepIndex"
      | "text"
      | "pattern"
      | "textChars"
      | "patternChars"
      | "lps"
      | "lpsComputedCount"
      | "matches"
      | "lpsComparisons"
      | "searchComparisons"
      | "totalComparisons"
      | "naiveComparisons"
    >
  ): KmpStep => {
    const step: KmpStep = {
      stepIndex,
      text,
      pattern,
      textChars: [...T],
      patternChars: [...P],
      lps: [...lpsWork],
      lpsComputedCount,
      matches: [...matches],
      lpsComparisons,
      searchComparisons,
      totalComparisons: lpsComparisons + searchComparisons,
      naiveComparisons,
      ...overrides,
      jumpInfo: overrides.jumpInfo ? { ...overrides.jumpInfo } : null,
    };
    stepIndex += 1;
    return step;
  };

  // ===================== PHASE 1: BUILD LPS =====================
  let len = 0;
  let lpsI = 1;

  yield makeStep({
    stage: "LPS",
    phase: "LPS_INIT",
    lpsI: m > 1 ? 1 : null,
    lpsLen: 0,
    lpsCompareI: null,
    lpsCompareLen: null,
    textIndex: null,
    patternIndex: null,
    shift: 0,
    matchedPrefixLen: 0,
    compareResult: null,
    lpsHighlightIndex: 0,
    jumpInfo: null,
    latestMatchIndex: null,
    message:
      m === 1
        ? `Giai đoạn 1 (LPS): Mẫu P chỉ có 1 ký tự '${P[0]}', khởi tạo lps[0] = 0.`
        : `Giai đoạn 1 (Xây bảng LPS): Khởi tạo lps[0] = 0, len = 0, i = 1 cho mẫu P = "${pattern}" (m = ${m}).`,
    codeLine: 3,
  });

  while (lpsI < m) {
    lpsComparisons += 1;
    if (P[lpsI] === P[len]) {
      const compareI = lpsI;
      const compareLen = len;
      len += 1;
      lpsWork[compareI] = len;
      lpsNumeric[compareI] = len;
      lpsComputedCount = compareI + 1;
      lpsI += 1;

      yield makeStep({
        stage: "LPS",
        phase: "LPS_MATCH",
        lpsI: lpsI < m ? lpsI : null,
        lpsLen: len,
        lpsCompareI: compareI,
        lpsCompareLen: compareLen,
        textIndex: null,
        patternIndex: null,
        shift: 0,
        matchedPrefixLen: len,
        compareResult: "MATCH",
        lpsHighlightIndex: compareI,
        jumpInfo: null,
        latestMatchIndex: null,
        message: `LPS khớp: P[${compareI}] = '${P[compareI]}' === P[${compareLen}] = '${P[compareLen]}' ⇒ tăng len = ${len}, ghi lps[${compareI}] = ${len}, tiến i = ${lpsI}.`,
        codeLine: 6,
      });
    } else if (len > 0) {
      const prevLen = len;
      const lookupIdx = prevLen - 1;
      const nextLen = lpsNumeric[lookupIdx];
      len = nextLen;

      yield makeStep({
        stage: "LPS",
        phase: "LPS_FALLBACK",
        lpsI,
        lpsLen: nextLen,
        lpsCompareI: lpsI,
        lpsCompareLen: prevLen,
        textIndex: null,
        patternIndex: null,
        shift: 0,
        matchedPrefixLen: nextLen,
        compareResult: "MISMATCH",
        lpsHighlightIndex: lookupIdx,
        jumpInfo: {
          fromValue: prevLen,
          toValue: nextLen,
          lpsLookupIndex: lookupIdx,
          reason: "LPS_FALLBACK",
        },
        latestMatchIndex: null,
        message: `LPS lệch: P[${lpsI}] = '${P[lpsI]}' ≠ P[${prevLen}] = '${P[prevLen]}' và len = ${prevLen} > 0 ⇒ lùi len = lps[${lookupIdx}] = ${nextLen} (giữ nguyên i = ${lpsI}).`,
        codeLine: 8,
      });
    } else {
      const compareI = lpsI;
      lpsWork[compareI] = 0;
      lpsNumeric[compareI] = 0;
      lpsComputedCount = compareI + 1;
      lpsI += 1;

      yield makeStep({
        stage: "LPS",
        phase: "LPS_ZERO",
        lpsI: lpsI < m ? lpsI : null,
        lpsLen: 0,
        lpsCompareI: compareI,
        lpsCompareLen: 0,
        textIndex: null,
        patternIndex: null,
        shift: 0,
        matchedPrefixLen: 0,
        compareResult: "MISMATCH",
        lpsHighlightIndex: compareI,
        jumpInfo: null,
        latestMatchIndex: null,
        message: `LPS lệch tại len = 0: P[${compareI}] = '${P[compareI]}' ≠ P[0] = '${P[0]}' ⇒ ghi lps[${compareI}] = 0, tiến i = ${lpsI}.`,
        codeLine: 10,
      });
    }
  }

  yield makeStep({
    stage: "LPS",
    phase: "LPS_DONE",
    lpsI: null,
    lpsLen: len,
    lpsCompareI: null,
    lpsCompareLen: null,
    textIndex: null,
    patternIndex: null,
    shift: 0,
    matchedPrefixLen: 0,
    compareResult: null,
    lpsHighlightIndex: null,
    jumpInfo: null,
    latestMatchIndex: null,
    message: `Hoàn tất Giai đoạn 1! Bảng LPS = [${lpsNumeric.join(", ")}] (${lpsComparisons} phép so sánh). Chuyển sang Giai đoạn 2: Tìm kiếm trên văn bản T.`,
    codeLine: 13,
  });

  // ===================== PHASE 2: KMP PATTERN MATCHING =====================
  if (m > n) {
    yield makeStep({
      stage: "DONE",
      phase: "DONE",
      lpsI: null,
      lpsLen: null,
      lpsCompareI: null,
      lpsCompareLen: null,
      textIndex: null,
      patternIndex: null,
      shift: 0,
      matchedPrefixLen: 0,
      compareResult: null,
      lpsHighlightIndex: null,
      jumpInfo: null,
      latestMatchIndex: null,
      message: `Hoàn tất! Mẫu P dài hơn văn bản T (m = ${m} > n = ${n}) nên không có vị trí khớp nào (0 khớp).`,
      codeLine: 31,
    });
    return;
  }

  let i = 0;
  let j = 0;

  yield makeStep({
    stage: "SEARCH",
    phase: "SEARCH_INIT",
    lpsI: null,
    lpsLen: null,
    lpsCompareI: null,
    lpsCompareLen: null,
    textIndex: 0,
    patternIndex: 0,
    shift: 0,
    matchedPrefixLen: 0,
    compareResult: null,
    lpsHighlightIndex: null,
    jumpInfo: null,
    latestMatchIndex: null,
    message: `Giai đoạn 2 (Tìm kiếm): Đặt i = 0 trên T và j = 0 trên P (dịch mẫu shift = 0). Con trỏ i sẽ chỉ đi tiến, không bao giờ lùi!`,
    codeLine: 17,
  });

  while (i < n) {
    searchComparisons += 1;
    const currentShift = i - j;

    if (T[i] === P[j]) {
      const comparedI = i;
      const comparedJ = j;
      i += 1;
      j += 1;

      if (j === m) {
        const matchStart = i - j;
        const lookupIdx = m - 1;
        const nextJ = lpsNumeric[lookupIdx];
        matches.push(matchStart);
        j = nextJ;

        yield makeStep({
          stage: "SEARCH",
          phase: "SEARCH_FOUND",
          lpsI: null,
          lpsLen: null,
          lpsCompareI: null,
          lpsCompareLen: null,
          textIndex: comparedI,
          patternIndex: comparedJ,
          shift: matchStart,
          matchedPrefixLen: m,
          compareResult: "MATCH",
          lpsHighlightIndex: lookupIdx,
          jumpInfo: {
            fromValue: m,
            toValue: nextJ,
            lpsLookupIndex: lookupIdx,
            reason: "MATCH_CONTINUE",
          },
          latestMatchIndex: matchStart,
          message: `KHỚP TOÀN BỘ mẫu P tại chỉ số ${matchStart} (T[${matchStart}..${matchStart + m - 1}] = "${pattern}")! Tra j = lps[${lookupIdx}] = ${nextJ} để tiếp tục quét khớp chồng lấp.`,
          codeLine: 23,
        });
      } else {
        yield makeStep({
          stage: "SEARCH",
          phase: "SEARCH_MATCH",
          lpsI: null,
          lpsLen: null,
          lpsCompareI: null,
          lpsCompareLen: null,
          textIndex: comparedI,
          patternIndex: comparedJ,
          shift: currentShift,
          matchedPrefixLen: comparedJ + 1,
          compareResult: "MATCH",
          lpsHighlightIndex: null,
          jumpInfo: null,
          latestMatchIndex: null,
          message: `Khớp ký tự: T[${comparedI}] = '${T[comparedI]}' === P[${comparedJ}] = '${P[comparedJ]}' (đã khớp ${comparedJ + 1}/${m}) ⇒ tiến i = ${i}, j = ${j}.`,
          codeLine: 20,
        });
      }
    } else if (j > 0) {
      const prevJ = j;
      const lookupIdx = prevJ - 1;
      const nextJ = lpsNumeric[lookupIdx];
      const slideBy = prevJ - nextJ;
      j = nextJ;

      yield makeStep({
        stage: "SEARCH",
        phase: "SEARCH_FALLBACK",
        lpsI: null,
        lpsLen: null,
        lpsCompareI: null,
        lpsCompareLen: null,
        textIndex: i,
        patternIndex: prevJ,
        shift: currentShift,
        matchedPrefixLen: prevJ,
        compareResult: "MISMATCH",
        lpsHighlightIndex: lookupIdx,
        jumpInfo: {
          fromValue: prevJ,
          toValue: nextJ,
          lpsLookupIndex: lookupIdx,
          reason: "SEARCH_FALLBACK",
        },
        latestMatchIndex: null,
        message: `Lệch tại T[${i}]='${T[i]}' ≠ P[${prevJ}]='${P[prevJ]}'! Nhờ bảng LPS, giữ nguyên i = ${i}, nhảy j = lps[${lookupIdx}] = ${nextJ} (trượt mẫu P sang phải +${slideBy} ô).`,
        codeLine: 26,
      });
    } else {
      const comparedI = i;
      i += 1;

      yield makeStep({
        stage: "SEARCH",
        phase: "SEARCH_ADVANCE",
        lpsI: null,
        lpsLen: null,
        lpsCompareI: null,
        lpsCompareLen: null,
        textIndex: comparedI,
        patternIndex: 0,
        shift: currentShift,
        matchedPrefixLen: 0,
        compareResult: "MISMATCH",
        lpsHighlightIndex: null,
        jumpInfo: null,
        latestMatchIndex: null,
        message: `Lệch ngay ký tự đầu T[${comparedI}]='${T[comparedI]}' ≠ P[0]='${P[0]}' (j = 0) ⇒ tiến i = ${i}, trượt mẫu sang vị trí ${i}.`,
        codeLine: 28,
      });
    }
  }

  yield makeStep({
    stage: "DONE",
    phase: "DONE",
    lpsI: null,
    lpsLen: null,
    lpsCompareI: null,
    lpsCompareLen: null,
    textIndex: null,
    patternIndex: null,
    shift: matches.length > 0 ? matches[matches.length - 1] : Math.max(0, n - m),
    matchedPrefixLen: 0,
    compareResult: null,
    lpsHighlightIndex: null,
    jumpInfo: null,
    latestMatchIndex: null,
    message:
      matches.length > 0
        ? `Hoàn tất KMP! Tìm thấy ${matches.length} vị trí khớp tại [${matches.join(", ")}] — dùng ${searchComparisons} phép so sánh tìm kiếm (${lpsComparisons + searchComparisons} tổng, so với ${naiveComparisons} của Brute-Force).`
        : `Hoàn tất KMP! Không tìm thấy mẫu "${pattern}" trong văn bản (0 khớp) — dùng ${searchComparisons} phép so sánh tìm kiếm (${lpsComparisons + searchComparisons} tổng, so với ${naiveComparisons} của Brute-Force).`,
    codeLine: 31,
  });
}
