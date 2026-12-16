export type BoyerMoorePhase =
  | "INIT_TABLE"
  | "BUILD_TABLE"
  | "ALIGN"
  | "COMPARE_MATCH"
  | "COMPARE_MISMATCH"
  | "SHIFT"
  | "MATCH_FOUND"
  | "MATCH_SHIFT"
  | "DONE";

export type BoyerMoorePresetKey = "classic" | "standard" | "overlapping";

export interface BadCharEntry {
  char: string;
  lastIndex: number;
}

export interface BoyerMoorePreset {
  key: BoyerMoorePresetKey;
  label: string;
  text: string;
  pattern: string;
  description: string;
}

export interface BoyerMooreValidationResult {
  valid: boolean;
  error?: string;
}

export interface BoyerMooreStep {
  stepIndex: number;
  phase: BoyerMoorePhase;
  text: string;
  pattern: string;
  /** Current pattern alignment s (0..n-m), or -1 while building table */
  shift: number;
  /** Previous alignment before a jump (for animating jump trail) */
  prevShift: number | null;
  /** Jump distance (+shift) for the latest jump */
  jumpDelta: number | null;
  /** Active pattern index j (scanned right-to-left m-1..0), or -1 */
  patternIndex: number;
  /** Pattern index currently being processed in Phase 1 */
  buildIndex: number | null;
  /** Pattern indices already confirmed matching at current alignment s */
  matchedPatternIndices: number[];
  /** Pattern index where mismatch occurred at current alignment s */
  mismatchPatternIndex: number | null;
  /** Text index inspected for bad-character lookup */
  lookupTextIndex: number | null;
  /** Character looked up in Bad Character Table */
  lookupChar: string | null;
  /** Returned lastOcc index (-1 if absent from pattern) */
  lookupBadCharIndex: number | null;
  /** True when lookupChar is not present in pattern (falls back to other -> -1) */
  lookupUsedDefault: boolean;
  /** Deep-cloned snapshot of Bad Character Table entries */
  badCharTable: BadCharEntry[];
  /** Deep-cloned array of all full-match start positions found so far */
  matches: number[];
  /** Cumulative character comparisons by Boyer-Moore */
  comparisons: number;
  /** Total character comparisons performed by naive brute-force on same inputs */
  naiveComparisons: number;
  /** Number of pattern shifts/jumps executed so far */
  shiftCount: number;
  /** Largest single jump delta seen so far */
  maxJump: number;
  /** Human-readable shift calculation formula for the current step */
  shiftFormula: string | null;
  message: string;
  codeLine: number;
}

export const BOYER_MOORE_MAX_TEXT = 28;
export const BOYER_MOORE_MAX_PATTERN = 10;
export const BOYER_MOORE_MAX_STEPS = 800;

export const BOYER_MOORE_PRESETS: Record<BoyerMoorePresetKey, BoyerMoorePreset> = {
  classic: {
    key: "classic",
    label: "Kinh điển (EXAMPLE)",
    text: "HERE IS A SIMPLE EXAMPLE",
    pattern: "EXAMPLE",
    description: "Ví dụ kinh điển: những cú nhảy +7, +5 vượt trội so với duyệt vét cạn.",
  },
  standard: {
    key: "standard",
    label: "ABAAABCD / ABC",
    text: "ABAAABCD",
    pattern: "ABC",
    description: "Minh họa căn chỉnh ký tự xấu khớp ngược từ phải sang trái.",
  },
  overlapping: {
    key: "overlapping",
    label: "Trùng lắp (AAAAA / AAA)",
    text: "AAAAA",
    pattern: "AAA",
    description: "Tìm đủ mọi vị trí khớp chồng lấn (0, 1, 2) mà không bỏ sót.",
  },
};

const CONTROL_CHAR_REGEX = /[\x00-\x1F\x7F]/;

export function formatVisibleChar(ch: string): string {
  return ch === " " ? "␣" : ch;
}

export function validateBoyerMooreInput(
  text: string,
  pattern: string
): BoyerMooreValidationResult {
  if (text.length === 0) {
    return {
      valid: false,
      error: "Chuỗi văn bản (Text) không được để trống.",
    };
  }
  if (text.length > BOYER_MOORE_MAX_TEXT) {
    return {
      valid: false,
      error: `Chuỗi văn bản (Text) tối đa ${BOYER_MOORE_MAX_TEXT} ký tự (hiện tại ${text.length}).`,
    };
  }
  if (pattern.length === 0) {
    return {
      valid: false,
      error: "Chuỗi mẫu (Pattern) không được để trống.",
    };
  }
  if (pattern.length > BOYER_MOORE_MAX_PATTERN) {
    return {
      valid: false,
      error: `Chuỗi mẫu (Pattern) tối đa ${BOYER_MOORE_MAX_PATTERN} ký tự (hiện tại ${pattern.length}).`,
    };
  }
  if (CONTROL_CHAR_REGEX.test(text) || CONTROL_CHAR_REGEX.test(pattern)) {
    return {
      valid: false,
      error: "Đầu vào không được chứa ký tự điều khiển (xuống dòng, tab...).",
    };
  }
  return { valid: true };
}

/**
 * Build Bad Character last-occurrence Map using Map<string, number> (prototype-safe).
 */
export function buildBadCharMap(pattern: string): Map<string, number> {
  const lastOcc = new Map<string, number>();
  for (let i = 0; i < pattern.length; i++) {
    lastOcc.set(pattern[i], i);
  }
  return lastOcc;
}

/**
 * Pure reference Naive substring search returning matches & exact comparison count.
 */
export function naiveSubstringSearch(
  text: string,
  pattern: string
): { matches: number[]; comparisons: number } {
  const n = text.length;
  const m = pattern.length;
  const matches: number[] = [];
  let comparisons = 0;
  if (m === 0 || m > n) {
    return { matches, comparisons };
  }
  for (let s = 0; s <= n - m; s++) {
    let matched = true;
    for (let j = 0; j < m; j++) {
      comparisons += 1;
      if (text[s + j] !== pattern[j]) {
        matched = false;
        break;
      }
    }
    if (matched) {
      matches.push(s);
    }
  }
  return { matches, comparisons };
}

/**
 * Pure Boyer-Moore (Bad Character Heuristic) returning all match indices & comparisons.
 */
export function boyerMooreSearch(
  text: string,
  pattern: string
): { matches: number[]; comparisons: number } {
  const n = text.length;
  const m = pattern.length;
  const matches: number[] = [];
  let comparisons = 0;
  if (m === 0 || m > n) {
    return { matches, comparisons };
  }

  const lastOcc = buildBadCharMap(pattern);
  let s = 0;

  while (s <= n - m) {
    let j = m - 1;
    while (j >= 0) {
      comparisons += 1;
      if (text[s + j] === pattern[j]) {
        j -= 1;
      } else {
        break;
      }
    }

    if (j < 0) {
      matches.push(s);
      const nextShift =
        s + m < n ? m - (lastOcc.get(text[s + m]) ?? -1) : 1;
      s += Math.max(1, nextShift);
    } else {
      const badCharIndex = lastOcc.get(text[s + j]) ?? -1;
      const shift = Math.max(1, j - badCharIndex);
      s += shift;
    }
  }

  return { matches, comparisons };
}

function snapshotBadCharTable(lastOcc: Map<string, number>): BadCharEntry[] {
  const entries: BadCharEntry[] = [];
  for (const [char, lastIndex] of lastOcc.entries()) {
    entries.push({ char, lastIndex });
  }
  return entries;
}

export function* generateBoyerMooreSteps(
  text: string,
  pattern: string
): Generator<BoyerMooreStep> {
  const validation = validateBoyerMooreInput(text, pattern);
  if (!validation.valid) {
    return;
  }

  const n = text.length;
  const m = pattern.length;
  const { comparisons: naiveComparisons } = naiveSubstringSearch(text, pattern);

  const lastOcc = new Map<string, number>();
  const matches: number[] = [];
  let stepIndex = 0;
  let comparisons = 0;
  let shiftCount = 0;
  let maxJump = 0;

  const makeSnapshot = (
    params: Omit<
      BoyerMooreStep,
      | "stepIndex"
      | "text"
      | "pattern"
      | "badCharTable"
      | "matches"
      | "comparisons"
      | "naiveComparisons"
      | "shiftCount"
      | "maxJump"
    >
  ): BoyerMooreStep => {
    const step: BoyerMooreStep = {
      stepIndex,
      text,
      pattern,
      phase: params.phase,
      shift: params.shift,
      prevShift: params.prevShift,
      jumpDelta: params.jumpDelta,
      patternIndex: params.patternIndex,
      buildIndex: params.buildIndex,
      matchedPatternIndices: [...params.matchedPatternIndices],
      mismatchPatternIndex: params.mismatchPatternIndex,
      lookupTextIndex: params.lookupTextIndex,
      lookupChar: params.lookupChar,
      lookupBadCharIndex: params.lookupBadCharIndex,
      lookupUsedDefault: params.lookupUsedDefault,
      badCharTable: snapshotBadCharTable(lastOcc),
      matches: [...matches],
      comparisons,
      naiveComparisons,
      shiftCount,
      maxJump,
      shiftFormula: params.shiftFormula,
      message: params.message,
      codeLine: params.codeLine,
    };
    stepIndex += 1;
    return step;
  };

  // Phase 1: Initialize & Build Bad Character Table
  yield makeSnapshot({
    phase: "INIT_TABLE",
    shift: -1,
    prevShift: null,
    jumpDelta: null,
    patternIndex: -1,
    buildIndex: null,
    matchedPatternIndices: [],
    mismatchPatternIndex: null,
    lookupTextIndex: null,
    lookupChar: null,
    lookupBadCharIndex: null,
    lookupUsedDefault: false,
    shiftFormula: null,
    message: `Pha 1: Khởi tạo bảng Bad Character (lastOcc) cho mẫu "${pattern}" (m = ${m}). Ký tự không nằm trong mẫu mặc định có giá trị -1.`,
    codeLine: 3,
  });

  for (let i = 0; i < m; i++) {
    const ch = pattern[i];
    const prevIdx = lastOcc.get(ch);
    lastOcc.set(ch, i);
    const vis = formatVisibleChar(ch);
    yield makeSnapshot({
      phase: "BUILD_TABLE",
      shift: -1,
      prevShift: null,
      jumpDelta: null,
      patternIndex: i,
      buildIndex: i,
      matchedPatternIndices: [],
      mismatchPatternIndex: null,
      lookupTextIndex: null,
      lookupChar: ch,
      lookupBadCharIndex: i,
      lookupUsedDefault: false,
      shiftFormula: null,
      message:
        prevIdx === undefined
          ? `Pha 1: Ghi nhận lastOcc['${vis}'] = ${i} (vị trí xuất hiện cuối cùng của '${vis}' trong Pattern).`
          : `Pha 1: Cập nhật lastOcc['${vis}']: ${prevIdx} → ${i} (ghi đè vị trí mới hơn về bên phải).`,
      codeLine: 5,
    });
  }

  // Handle m > n cleanly
  if (m > n) {
    yield makeSnapshot({
      phase: "DONE",
      shift: -1,
      prevShift: null,
      jumpDelta: null,
      patternIndex: -1,
      buildIndex: null,
      matchedPatternIndices: [],
      mismatchPatternIndex: null,
      lookupTextIndex: null,
      lookupChar: null,
      lookupBadCharIndex: null,
      lookupUsedDefault: false,
      shiftFormula: null,
      message: `Hoàn tất! Độ dài Pattern (m = ${m}) lớn hơn Text (n = ${n}) nên không thể có vị trí khớp nào (0 lần so sánh).`,
      codeLine: 24,
    });
    return;
  }

  // Phase 2: Right-to-Left Scanning & Big Jumps
  let s = 0;
  let prevShift: number | null = null;
  let lastJumpDelta: number | null = null;

  while (s <= n - m) {
    yield makeSnapshot({
      phase: "ALIGN",
      shift: s,
      prevShift,
      jumpDelta: lastJumpDelta,
      patternIndex: m - 1,
      buildIndex: null,
      matchedPatternIndices: [],
      mismatchPatternIndex: null,
      lookupTextIndex: null,
      lookupChar: null,
      lookupBadCharIndex: null,
      lookupUsedDefault: false,
      shiftFormula: null,
      message:
        prevShift === null
          ? `Pha 2: Căn chỉnh Pattern tại s = 0. Bắt đầu so sánh ngược từ phải sang trái tại j = ${m - 1}.`
          : `Đã nhảy +${lastJumpDelta ?? 1} bước (s: ${prevShift} → ${s}). So sánh ngược từ cuối mẫu j = ${m - 1}.`,
      codeLine: 11,
    });

    prevShift = null;
    lastJumpDelta = null;

    let j = m - 1;
    const matchedIndices: number[] = [];

    while (j >= 0) {
      comparisons += 1;
      const tChar = text[s + j];
      const pChar = pattern[j];

      if (tChar === pChar) {
        matchedIndices.push(j);
        yield makeSnapshot({
          phase: "COMPARE_MATCH",
          shift: s,
          prevShift: null,
          jumpDelta: null,
          patternIndex: j,
          buildIndex: null,
          matchedPatternIndices: matchedIndices,
          mismatchPatternIndex: null,
          lookupTextIndex: null,
          lookupChar: null,
          lookupBadCharIndex: null,
          lookupUsedDefault: false,
          shiftFormula: null,
          message: `Khớp tại j = ${j}: text[${s + j}] ('${formatVisibleChar(tChar)}') === pattern[${j}] ('${formatVisibleChar(pChar)}'). Lùi con trỏ sang trái (j → ${j - 1}).`,
          codeLine: 13,
        });
        j -= 1;
      } else {
        const hasChar = lastOcc.has(tChar);
        const badCharIdx = hasChar ? (lastOcc.get(tChar) ?? -1) : -1;
        const delta = Math.max(1, j - badCharIdx);
        const rawDiff = j - badCharIdx;
        const formula = `shift = max(1, j − lastOcc['${formatVisibleChar(tChar)}']) = max(1, ${j} − (${badCharIdx})) = max(1, ${rawDiff}) = +${delta}`;

        yield makeSnapshot({
          phase: "COMPARE_MISMATCH",
          shift: s,
          prevShift: null,
          jumpDelta: delta,
          patternIndex: j,
          buildIndex: null,
          matchedPatternIndices: matchedIndices,
          mismatchPatternIndex: j,
          lookupTextIndex: s + j,
          lookupChar: tChar,
          lookupBadCharIndex: badCharIdx,
          lookupUsedDefault: !hasChar,
          shiftFormula: formula,
          message: hasChar
            ? `Bất khớp tại j = ${j}: text[${s + j}] = '${formatVisibleChar(tChar)}' ≠ '${formatVisibleChar(pChar)}'. Tra bảng: lastOcc['${formatVisibleChar(tChar)}'] = ${badCharIdx} ⇒ nhảy +${delta} bước!`
            : `Bất khớp tại j = ${j}: text[${s + j}] = '${formatVisibleChar(tChar)}' ≠ '${formatVisibleChar(pChar)}'. '${formatVisibleChar(tChar)}' không có trong mẫu (other → -1) ⇒ nhảy cóc +${delta} bước!`,
          codeLine: 19,
        });

        const nextS = s + delta;
        shiftCount += 1;
        if (delta > maxJump) maxJump = delta;

        yield makeSnapshot({
          phase: "SHIFT",
          shift: nextS <= n - m ? nextS : s,
          prevShift: s,
          jumpDelta: delta,
          patternIndex: -1,
          buildIndex: null,
          matchedPatternIndices: [],
          mismatchPatternIndex: null,
          lookupTextIndex: s + j,
          lookupChar: tChar,
          lookupBadCharIndex: badCharIdx,
          lookupUsedDefault: !hasChar,
          shiftFormula: formula,
          message:
            nextS <= n - m
              ? `Trượt Pattern nhảy +${delta} vị trí (s: ${s} → ${nextS})${delta > 1 ? ` — bỏ qua ${delta - 1} vị trí không thể khớp!` : "."}`
              : `Nhảy +${delta} đưa s = ${nextS} vượt giới hạn n − m = ${n - m}. Chuẩn bị kết thúc duyệt!`,
          codeLine: 21,
        });

        prevShift = s;
        lastJumpDelta = delta;
        s = nextS;
        break;
      }
    }

    if (j < 0) {
      matches.push(s);
      yield makeSnapshot({
        phase: "MATCH_FOUND",
        shift: s,
        prevShift: null,
        jumpDelta: null,
        patternIndex: -1,
        buildIndex: null,
        matchedPatternIndices: matchedIndices,
        mismatchPatternIndex: null,
        lookupTextIndex: null,
        lookupChar: null,
        lookupBadCharIndex: null,
        lookupUsedDefault: false,
        shiftFormula: null,
        message: `KHỚP TOÀN PHẦN tại vị trí s = ${s}! (Tổng số khớp tìm được: ${matches.length}).`,
        codeLine: 16,
      });

      const hasNextTextChar = s + m < n;
      const nextChar = hasNextTextChar ? text[s + m] : null;
      const hasCharInTable = nextChar !== null && lastOcc.has(nextChar);
      const nextBadIdx =
        nextChar !== null ? (lastOcc.get(nextChar) ?? -1) : null;
      const delta =
        nextChar !== null && nextBadIdx !== null
          ? Math.max(1, m - nextBadIdx)
          : 1;
      const nextS = s + delta;
      shiftCount += 1;
      if (delta > maxJump) maxJump = delta;

      const formula =
        nextChar !== null && nextBadIdx !== null
          ? `shift = m − lastOcc[text[${s + m}]='${formatVisibleChar(nextChar)}'] = ${m} − (${nextBadIdx}) = +${delta}`
          : `s + m = ${s + m} ≥ n = ${n} ⇒ shift = +1 (kết thúc)`;

      yield makeSnapshot({
        phase: "MATCH_SHIFT",
        shift: nextS <= n - m ? nextS : s,
        prevShift: s,
        jumpDelta: delta,
        patternIndex: -1,
        buildIndex: null,
        matchedPatternIndices: nextS <= n - m ? [] : matchedIndices,
        mismatchPatternIndex: null,
        lookupTextIndex: hasNextTextChar ? s + m : null,
        lookupChar: nextChar,
        lookupBadCharIndex: nextBadIdx,
        lookupUsedDefault: hasNextTextChar && !hasCharInTable,
        shiftFormula: formula,
        message: hasNextTextChar
          ? `Sau khi khớp tại s = ${s}, tra ký tự kế tiếp text[${s + m}] = '${formatVisibleChar(nextChar ?? "")}' (lastOcc = ${nextBadIdx}) ⇒ dịch +${delta} (s → ${nextS}), đảm bảo không bỏ sót khớp trùng lắp.`
          : `Đã chạm cuối văn bản (s + m = ${s + m} = n). Dịch +1 để kết thúc vòng lặp.`,
        codeLine: 17,
      });

      prevShift = s;
      lastJumpDelta = delta;
      s = nextS;
    }
  }

  const savedPct =
    naiveComparisons > 0
      ? Math.round(((naiveComparisons - comparisons) / naiveComparisons) * 100)
      : 0;

  yield makeSnapshot({
    phase: "DONE",
    shift: matches.length > 0 ? matches[matches.length - 1] : -1,
    prevShift: null,
    jumpDelta: null,
    patternIndex: -1,
    buildIndex: null,
    matchedPatternIndices: [],
    mismatchPatternIndex: null,
    lookupTextIndex: null,
    lookupChar: null,
    lookupBadCharIndex: null,
    lookupUsedDefault: false,
    shiftFormula: null,
    message:
      matches.length > 0
        ? `Hoàn tất! Tìm thấy ${matches.length} vị trí khớp: [${matches.join(", ")}]. Boyer-Moore chỉ tốn ${comparisons} phép so sánh (Naive: ${naiveComparisons}${savedPct > 0 ? `, tiết kiệm ${savedPct}%` : ""}), bước nhảy lớn nhất: +${maxJump}.`
        : `Hoàn tất! Không tìm thấy "${pattern}" trong văn bản. Boyer-Moore chỉ tốn ${comparisons} phép so sánh (Naive: ${naiveComparisons}${savedPct > 0 ? `, tiết kiệm ${savedPct}%` : ""}), bước nhảy lớn nhất: +${maxJump}.`,
    codeLine: 24,
  });
}
