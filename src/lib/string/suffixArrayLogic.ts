export type SuffixArrayMode = "build" | "search";

export type SuffixBuildPhase =
  | "EXTRACT"
  | "SORT_PICK"
  | "SORT_PLACE"
  | "BUILD_RANK"
  | "KASAI_FIRST"
  | "KASAI_COMPUTE"
  | "KASAI_RECORD"
  | "BUILD_DONE";

export type SuffixSearchPhase =
  | "SEARCH_INIT"
  | "LOWER_CHECK"
  | "LOWER_MOVE_LEFT"
  | "LOWER_MOVE_RIGHT"
  | "SEARCH_NOT_FOUND"
  | "UPPER_INIT"
  | "UPPER_CHECK"
  | "UPPER_MOVE_RIGHT"
  | "UPPER_MOVE_LEFT"
  | "SEARCH_DONE";

export type SuffixPresetKey = "banana" | "mississippi" | "ababab";

export interface SuffixPreset {
  key: SuffixPresetKey;
  label: string;
  text: string;
  defaultPattern: string;
  description: string;
}

export interface SuffixRow {
  /** Starting index i in original string S (becomes SA[k] once sorted) */
  saIndex: number;
  /** Suffix S.slice(saIndex) */
  suffix: string;
  /** Computed LCP[k] with row k - 1, or null before Kasai computes it */
  lcp: number | null;
}

export interface SuffixValidationResult {
  valid: boolean;
  error?: string;
}

export interface SuffixBuildStep {
  stepIndex: number;
  phase: SuffixBuildPhase;
  text: string;
  rows: SuffixRow[];
  /** Number of rows from top currently guaranteed sorted during Phase 2 */
  sortedPrefixCount: number;
  /** Row index k currently highlighted */
  activeRank: number | null;
  /** Comparison/target row index (insertPos in Phase 2, or k - 1 in Kasai) */
  compareRank: number | null;
  /** Original index i being extracted in Phase 1 */
  extractIndex: number | null;
  /** Inverse suffix array rank[i] = k (available from BUILD_RANK onward) */
  rankArray: number[] | null;
  /** Current text index i in Kasai's O(n) loop */
  kasaiTextIndex: number | null;
  /** Preceding suffix text index SA[k - 1] in Kasai's O(n) loop */
  kasaiPrevTextIndex: number | null;
  /** Reused starting h value at beginning of Kasai iteration i */
  kasaiStartH: number | null;
  /** Current / final LCP length h in Kasai iteration i */
  kasaiCurrentH: number | null;
  /** Number of matching prefix chars to highlight in gold on activeRank & compareRank */
  activeLcpLen: number;
  /** Cumulative character comparisons made during Kasai's algorithm */
  kasaiComparisons: number;
  message: string;
  codeLine: number;
}

export interface SuffixSearchStep {
  stepIndex: number;
  phase: SuffixSearchPhase;
  stage: "LOWER_BOUND" | "UPPER_BOUND" | "DONE";
  text: string;
  pattern: string;
  rows: SuffixRow[];
  lo: number;
  hi: number;
  mid: number | null;
  leftBound: number | null;
  rightBound: number | null;
  midComparison: -1 | 0 | 1 | null;
  midPrefix: string | null;
  /** SA row indices confirmed matching pattern */
  matchedRanks: number[];
  /** Sorted starting positions in S where pattern occurs */
  occurrences: number[];
  /** Cumulative binary-search midpoint probes */
  probes: number;
  message: string;
  codeLine: number;
}

export const SUFFIX_ARRAY_MAX_LENGTH = 12;
export const SUFFIX_ARRAY_MAX_PATTERN = 10;
export const SUFFIX_ARRAY_MAX_STEPS = 800;

export const SUFFIX_PRESETS: Record<SuffixPresetKey, SuffixPreset> = {
  banana: {
    key: "banana",
    label: "BANANA",
    text: "BANANA",
    defaultPattern: "ANA",
    description: "Ví dụ kinh điển: hậu tố 'ANA' và 'ANANA' cho thấy sức mạnh của LCP = 3.",
  },
  mississippi: {
    key: "mississippi",
    label: "MISSISSIPPI",
    text: "MISSISSIPPI",
    defaultPattern: "ISS",
    description: "Chuỗi 11 ký tự tiêu chuẩn sách giáo khoa với nhiều tiền tố chung lặp lại.",
  },
  ababab: {
    key: "ababab",
    label: "ABABAB",
    text: "ABABAB",
    defaultPattern: "AB",
    description: "Chuỗi tuần hoàn với giá trị LCP cao (0, 2, 4, 0, 1, 3) và 3 vị trí khớp.",
  },
};

const CONTROL_CHAR_REGEX = /[\x00-\x1F\x7F]/;

export function formatSuffixChar(ch: string): string {
  return ch === " " ? "␣" : ch;
}

export function validateSuffixString(text: string): SuffixValidationResult {
  if (text.length === 0) {
    return {
      valid: false,
      error: "Chuỗi S không được để trống.",
    };
  }
  if (text.length > SUFFIX_ARRAY_MAX_LENGTH) {
    return {
      valid: false,
      error: `Chuỗi S tối đa ${SUFFIX_ARRAY_MAX_LENGTH} ký tự (hiện tại ${text.length}).`,
    };
  }
  if (CONTROL_CHAR_REGEX.test(text)) {
    return {
      valid: false,
      error: "Chuỗi S không được chứa ký tự điều khiển.",
    };
  }
  return { valid: true };
}

export function validateSuffixPattern(pattern: string): SuffixValidationResult {
  if (pattern.length === 0) {
    return {
      valid: false,
      error: "Chuỗi truy vấn P không được để trống.",
    };
  }
  if (pattern.length > SUFFIX_ARRAY_MAX_PATTERN) {
    return {
      valid: false,
      error: `Chuỗi truy vấn P tối đa ${SUFFIX_ARRAY_MAX_PATTERN} ký tự (hiện tại ${pattern.length}).`,
    };
  }
  if (CONTROL_CHAR_REGEX.test(pattern)) {
    return {
      valid: false,
      error: "Chuỗi truy vấn P không được chứa ký tự điều khiển.",
    };
  }
  return { valid: true };
}

/**
 * Strict UTF-16 code-unit lexicographical comparison (locale-independent).
 */
export function compareLex(a: string, b: string): -1 | 0 | 1 {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

/**
 * Pure Suffix Array builder returning strictly sorted suffix indices SA[0..n-1].
 */
export function buildSuffixArray(text: string): number[] {
  const n = text.length;
  const sa: number[] = Array.from({ length: n }, (_, i) => i);
  sa.sort((a, b) => compareLex(text.slice(a), text.slice(b)));
  return sa;
}

/**
 * Pure Kasai's O(n) LCP Array builder:
 * LCP[0] = 0; LCP[k] = lcp(S[SA[k]..], S[SA[k - 1]..]) for k = 1..n-1.
 */
export function buildKasaiLCP(text: string, sa: number[]): number[] {
  const n = text.length;
  if (n === 0) return [];
  const rank = new Array<number>(n).fill(0);
  for (let k = 0; k < n; k++) {
    rank[sa[k]] = k;
  }

  const lcp = new Array<number>(n).fill(0);
  let h = 0;
  for (let i = 0; i < n; i++) {
    const k = rank[i];
    if (k === 0) {
      lcp[0] = 0;
      h = 0;
      continue;
    }
    const prev = sa[k - 1];
    while (i + h < n && prev + h < n && text[i + h] === text[prev + h]) {
      h += 1;
    }
    lcp[k] = h;
    if (h > 0) {
      h -= 1;
    }
  }
  return lcp;
}

/**
 * Pure O(m log n) Binary Search on Suffix Array returning ALL sorted occurrences of P in S.
 */
export function searchPatternWithSuffixArray(
  text: string,
  sa: number[],
  pattern: string
): {
  leftBound: number;
  rightBound: number;
  occurrences: number[];
  probes: number;
} {
  const n = sa.length;
  const m = pattern.length;
  if (n === 0 || m === 0) {
    return { leftBound: n, rightBound: -1, occurrences: [], probes: 0 };
  }

  let probes = 0;

  // Lower bound: first rank k where S.slice(sa[k], sa[k] + m) >= pattern
  let lo = 0;
  let hi = n - 1;
  let left = n;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    probes += 1;
    const sub = text.slice(sa[mid], sa[mid] + m);
    const cmp = compareLex(sub, pattern);
    if (cmp >= 0) {
      left = mid;
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }

  if (left === n || text.slice(sa[left], sa[left] + m) !== pattern) {
    return { leftBound: left, rightBound: -1, occurrences: [], probes };
  }

  // Upper bound: last rank k where S.slice(sa[k], sa[k] + m) <= pattern
  lo = left;
  hi = n - 1;
  let right = left;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    probes += 1;
    const sub = text.slice(sa[mid], sa[mid] + m);
    const cmp = compareLex(sub, pattern);
    if (cmp <= 0) {
      right = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  const occurrences = sa.slice(left, right + 1).sort((a, b) => a - b);
  return { leftBound: left, rightBound: right, occurrences, probes };
}

function cloneRows(rows: SuffixRow[]): SuffixRow[] {
  return rows.map((row) => ({
    saIndex: row.saIndex,
    suffix: row.suffix,
    lcp: row.lcp,
  }));
}

/**
 * Generates step-by-step snapshots for Mode 1:
 * Phase 1 (Extract Suffixes) -> Phase 2 (Sort Lexicographically) -> Phase 3 (Kasai's LCP O(n)).
 */
export function* generateSuffixBuildSteps(
  text: string
): Generator<SuffixBuildStep> {
  const validation = validateSuffixString(text);
  if (!validation.valid) {
    return;
  }

  const n = text.length;
  const rows: SuffixRow[] = [];
  let stepIndex = 0;
  let kasaiComparisons = 0;

  const makeSnapshot = (
    params: Omit<SuffixBuildStep, "stepIndex" | "text" | "rows" | "kasaiComparisons">
  ): SuffixBuildStep => {
    const step: SuffixBuildStep = {
      stepIndex,
      text,
      phase: params.phase,
      rows: cloneRows(rows),
      sortedPrefixCount: params.sortedPrefixCount,
      activeRank: params.activeRank,
      compareRank: params.compareRank,
      extractIndex: params.extractIndex,
      rankArray: params.rankArray ? [...params.rankArray] : null,
      kasaiTextIndex: params.kasaiTextIndex,
      kasaiPrevTextIndex: params.kasaiPrevTextIndex,
      kasaiStartH: params.kasaiStartH,
      kasaiCurrentH: params.kasaiCurrentH,
      activeLcpLen: params.activeLcpLen,
      kasaiComparisons,
      message: params.message,
      codeLine: params.codeLine,
    };
    stepIndex += 1;
    return step;
  };

  // Phase 1: Extract all suffixes S[i..n-1]
  for (let i = 0; i < n; i++) {
    const suffix = text.slice(i);
    rows.push({ saIndex: i, suffix, lcp: null });
    yield makeSnapshot({
      phase: "EXTRACT",
      sortedPrefixCount: 0,
      activeRank: i,
      compareRank: null,
      extractIndex: i,
      rankArray: null,
      kasaiTextIndex: null,
      kasaiPrevTextIndex: null,
      kasaiStartH: null,
      kasaiCurrentH: null,
      activeLcpLen: 0,
      message: `Pha 1: Trích xuất hậu tố i = ${i}: S[${i}..${n - 1}] = "${suffix}" (độ dài ${suffix.length}).`,
      codeLine: 6,
    });
  }

  // Phase 2: Lexicographical Insertion Sort (animating suffixes gliding into rank order)
  for (let i = 1; i < n; i++) {
    const key = rows[i];
    let pos = i;
    while (pos > 0 && compareLex(rows[pos - 1].suffix, key.suffix) > 0) {
      pos -= 1;
    }

    yield makeSnapshot({
      phase: "SORT_PICK",
      sortedPrefixCount: i,
      activeRank: i,
      compareRank: pos < i ? pos : i - 1,
      extractIndex: null,
      rankArray: null,
      kasaiTextIndex: null,
      kasaiPrevTextIndex: null,
      kasaiStartH: null,
      kasaiCurrentH: null,
      activeLcpLen: 0,
      message:
        pos < i
          ? `Pha 2: Chọn hậu tố "${key.suffix}" (chỉ số ${key.saIndex}). So thứ tự từ điển với đoạn đã xếp [0..${i - 1}] → cần chèn lên hạng k = ${pos} (trước "${rows[pos].suffix}").`
          : `Pha 2: Chọn hậu tố "${key.suffix}" (chỉ số ${key.saIndex}). Vì "${key.suffix}" > "${rows[i - 1].suffix}", giữ nguyên ở hạng k = ${i}.`,
      codeLine: 12,
    });

    if (pos < i) {
      const moved = rows.splice(i, 1)[0];
      rows.splice(pos, 0, moved);
    }

    yield makeSnapshot({
      phase: "SORT_PLACE",
      sortedPrefixCount: i + 1,
      activeRank: pos,
      compareRank: null,
      extractIndex: null,
      rankArray: null,
      kasaiTextIndex: null,
      kasaiPrevTextIndex: null,
      kasaiStartH: null,
      kasaiCurrentH: null,
      activeLcpLen: 0,
      message:
        pos < i
          ? `Pha 2: Đã chèn "${key.suffix}" (i = ${key.saIndex}) vào hạng k = ${pos}. Đoạn [0..${i}] hiện đã đúng thứ tự từ điển.`
          : `Pha 2: Khóa vị trí "${key.suffix}" tại hạng k = ${pos}. Đoạn [0..${i}] đã đúng thứ tự từ điển.`,
      codeLine: 16,
    });
  }

  // Phase 3: Kasai's O(n) LCP Array
  const sa = rows.map((r) => r.saIndex);
  const rank = new Array<number>(n).fill(0);
  for (let k = 0; k < n; k++) {
    rank[sa[k]] = k;
  }

  yield makeSnapshot({
    phase: "BUILD_RANK",
    sortedPrefixCount: n,
    activeRank: null,
    compareRank: null,
    extractIndex: null,
    rankArray: rank,
    kasaiTextIndex: null,
    kasaiPrevTextIndex: null,
    kasaiStartH: null,
    kasaiCurrentH: null,
    activeLcpLen: 0,
    message: `Pha 3 (Kasai O(n)): Đã hoàn thiện SA = [${sa.join(", ")}] và mảng nghịch đảo rank = [${rank.join(", ")}] (rank[i] = vị trí của hậu tố i trong SA).`,
    codeLine: 20,
  });

  let h = 0;
  for (let i = 0; i < n; i++) {
    const k = rank[i];
    if (k === 0) {
      rows[0].lcp = 0;
      const prevH = h;
      h = 0;
      yield makeSnapshot({
        phase: "KASAI_FIRST",
        sortedPrefixCount: n,
        activeRank: 0,
        compareRank: null,
        extractIndex: null,
        rankArray: rank,
        kasaiTextIndex: i,
        kasaiPrevTextIndex: null,
        kasaiStartH: prevH,
        kasaiCurrentH: 0,
        activeLcpLen: 0,
        message: `Kasai (i = ${i}, "${rows[0].suffix}"): rank[${i}] = 0 là hậu tố đứng đầu bảng SA (không có hàng đứng trước) ⇒ LCP[0] = 0, đặt h = 0.`,
        codeLine: 25,
      });
      continue;
    }

    const prev = sa[k - 1];
    const startH = h;

    // Count exact character comparisons during while-extension
    let extended = 0;
    while (i + h < n && prev + h < n) {
      kasaiComparisons += 1;
      if (text[i + h] === text[prev + h]) {
        h += 1;
        extended += 1;
      } else {
        break;
      }
    }

    const commonPrefix = text.slice(i, i + h);

    yield makeSnapshot({
      phase: "KASAI_COMPUTE",
      sortedPrefixCount: n,
      activeRank: k,
      compareRank: k - 1,
      extractIndex: null,
      rankArray: rank,
      kasaiTextIndex: i,
      kasaiPrevTextIndex: prev,
      kasaiStartH: startH,
      kasaiCurrentH: h,
      activeLcpLen: h,
      message:
        startH > 0
          ? `Kasai (i = ${i}, k = ${k}): Kế thừa sẵn h = ${startH} ký tự trùng từ bước trước! So tiếp S[${i}..] ("${rows[k].suffix}") với SA[${k - 1}]=${prev} ("${rows[k - 1].suffix}") (+${extended} ký tự mới) ⇒ tiền tố chung "${commonPrefix}" (h = ${h}).`
          : `Kasai (i = ${i}, k = ${k}): So S[${i}..] ("${rows[k].suffix}") với hàng liền trước SA[${k - 1}]=${prev} ("${rows[k - 1].suffix}") từ h = 0 ⇒ tìm thấy tiền tố chung ${h > 0 ? `"${commonPrefix}"` : "rỗng"} (h = ${h}).`,
      codeLine: 27,
    });

    rows[k].lcp = h;
    const nextH = h > 0 ? h - 1 : 0;

    yield makeSnapshot({
      phase: "KASAI_RECORD",
      sortedPrefixCount: n,
      activeRank: k,
      compareRank: k - 1,
      extractIndex: null,
      rankArray: rank,
      kasaiTextIndex: i,
      kasaiPrevTextIndex: prev,
      kasaiStartH: startH,
      kasaiCurrentH: h,
      activeLcpLen: h,
      message: `Ghi nhận LCP[${k}] = ${h}${h > 0 ? ` ("${commonPrefix}")` : ""}. Cập nhật h ← max(0, ${h} − 1) = ${nextH} cho hậu tố kế tiếp i = ${i + 1}.`,
      codeLine: 30,
    });

    h = nextH;
  }

  const lcpSummary = rows.map((r) => r.lcp ?? 0);
  const maxLcp = Math.max(...lcpSummary, 0);

  yield makeSnapshot({
    phase: "BUILD_DONE",
    sortedPrefixCount: n,
    activeRank: null,
    compareRank: null,
    extractIndex: null,
    rankArray: rank,
    kasaiTextIndex: null,
    kasaiPrevTextIndex: null,
    kasaiStartH: null,
    kasaiCurrentH: null,
    activeLcpLen: 0,
    message: `Hoàn tất! SA = [${sa.join(", ")}] · LCP = [${lcpSummary.join(", ")}] (LCP lớn nhất = ${maxLcp}, Kasai chỉ tốn ${kasaiComparisons} phép so sánh ký tự ≤ 2n). Chuyển sang tab Binary Search để truy vấn mẫu O(m log n)!`,
    codeLine: 33,
  });
}

/**
 * Generates step-by-step snapshots for Mode 2:
 * Binary Search Pattern P on pre-built Suffix Array (Lower Bound + Upper Bound) in O(m log n).
 */
export function* generateSuffixSearchSteps(
  text: string,
  pattern: string
): Generator<SuffixSearchStep> {
  const sVal = validateSuffixString(text);
  const pVal = validateSuffixPattern(pattern);
  if (!sVal.valid || !pVal.valid) {
    return;
  }

  const sa = buildSuffixArray(text);
  const lcp = buildKasaiLCP(text, sa);
  const n = sa.length;
  const m = pattern.length;

  const baseRows: SuffixRow[] = sa.map((saIdx, k) => ({
    saIndex: saIdx,
    suffix: text.slice(saIdx),
    lcp: lcp[k],
  }));

  let stepIndex = 0;
  let probes = 0;

  const makeSnapshot = (
    params: Omit<SuffixSearchStep, "stepIndex" | "text" | "pattern" | "rows" | "probes">
  ): SuffixSearchStep => {
    const step: SuffixSearchStep = {
      stepIndex,
      text,
      pattern,
      phase: params.phase,
      stage: params.stage,
      rows: cloneRows(baseRows),
      lo: params.lo,
      hi: params.hi,
      mid: params.mid,
      leftBound: params.leftBound,
      rightBound: params.rightBound,
      midComparison: params.midComparison,
      midPrefix: params.midPrefix,
      matchedRanks: [...params.matchedRanks],
      occurrences: [...params.occurrences],
      probes,
      message: params.message,
      codeLine: params.codeLine,
    };
    stepIndex += 1;
    return step;
  };

  // Lower bound search
  let lo = 0;
  let hi = n - 1;
  let left = n;

  yield makeSnapshot({
    phase: "SEARCH_INIT",
    stage: "LOWER_BOUND",
    lo,
    hi,
    mid: null,
    leftBound: null,
    rightBound: null,
    midComparison: null,
    midPrefix: null,
    matchedRanks: [],
    occurrences: [],
    message: `Bắt đầu tìm kiếm nhị phân mẫu P = "${pattern}" (m = ${m}) trên Suffix Array kích thước n = ${n}. Giai đoạn 1: Tìm Cận Dưới (Lower Bound) trong đoạn [lo = 0, hi = ${n - 1}].`,
    codeLine: 4,
  });

  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    probes += 1;
    const sub = text.slice(sa[mid], sa[mid] + m);
    const cmp = compareLex(sub, pattern);

    yield makeSnapshot({
      phase: "LOWER_CHECK",
      stage: "LOWER_BOUND",
      lo,
      hi,
      mid,
      leftBound: left < n ? left : null,
      rightBound: null,
      midComparison: cmp,
      midPrefix: sub,
      matchedRanks: [],
      occurrences: [],
      message: `[Cận Dưới] Kiểm tra mid = ${mid} (SA[${mid}] = ${sa[mid]}, hậu tố "${baseRows[mid].suffix}"): tiền tố độ dài ${m} là "${sub}" ${
        cmp === 0 ? "===" : cmp < 0 ? "<" : ">"
      } "${pattern}".`,
      codeLine: 7,
    });

    if (cmp >= 0) {
      left = mid;
      const nextHi = mid - 1;
      yield makeSnapshot({
        phase: "LOWER_MOVE_LEFT",
        stage: "LOWER_BOUND",
        lo,
        hi: nextHi,
        mid,
        leftBound: left,
        rightBound: null,
        midComparison: cmp,
        midPrefix: sub,
        matchedRanks: [],
        occurrences: [],
        message: `[Cận Dưới] Vì "${sub}" ≥ "${pattern}", ghi nhận ứng viên left = ${left} và thu hẹp nửa trái: hi ← ${nextHi}.`,
        codeLine: 9,
      });
      hi = nextHi;
    } else {
      const nextLo = mid + 1;
      yield makeSnapshot({
        phase: "LOWER_MOVE_RIGHT",
        stage: "LOWER_BOUND",
        lo: nextLo,
        hi,
        mid,
        leftBound: left < n ? left : null,
        rightBound: null,
        midComparison: cmp,
        midPrefix: sub,
        matchedRanks: [],
        occurrences: [],
        message: `[Cận Dưới] Vì "${sub}" < "${pattern}", mọi hậu tố ≤ ${mid} đều nhỏ hơn P ⇒ dịch nửa phải: lo ← ${nextLo}.`,
        codeLine: 12,
      });
      lo = nextLo;
    }
  }

  // Verify whether left bound actually starts with P
  if (left === n || text.slice(sa[left], sa[left] + m) !== pattern) {
    yield makeSnapshot({
      phase: "SEARCH_NOT_FOUND",
      stage: "DONE",
      lo,
      hi,
      mid: left < n ? left : null,
      leftBound: left < n ? left : null,
      rightBound: null,
      midComparison: left < n ? compareLex(text.slice(sa[left], sa[left] + m), pattern) : -1,
      midPrefix: left < n ? text.slice(sa[left], sa[left] + m) : null,
      matchedRanks: [],
      occurrences: [],
      message:
        left === n
          ? `Không tìm thấy! Mọi hậu tố đều nhỏ hơn "${pattern}" (left = n = ${n}). Kết thúc sau ${probes} phép thử nhị phân.`
          : `Không tìm thấy! Hậu tố đầu tiên ≥ "${pattern}" là SA[${left}] ("${baseRows[left].suffix}") có tiền tố "${text.slice(sa[left], sa[left] + m)}" ≠ "${pattern}". Kết thúc sau ${probes} phép thử.`,
      codeLine: 16,
    });
    return;
  }

  // Upper bound search
  lo = left;
  hi = n - 1;
  let right = left;

  yield makeSnapshot({
    phase: "UPPER_INIT",
    stage: "UPPER_BOUND",
    lo,
    hi,
    mid: null,
    leftBound: left,
    rightBound: right,
    midComparison: null,
    midPrefix: null,
    matchedRanks: [left],
    occurrences: [],
    message: `Đã khóa Cận Dưới left = ${left} ("${baseRows[left].suffix}" bắt đầu bằng "${pattern}"). Giai đoạn 2: Tìm Cận Trên (Upper Bound) trong đoạn [lo = ${lo}, hi = ${hi}].`,
    codeLine: 19,
  });

  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    probes += 1;
    const sub = text.slice(sa[mid], sa[mid] + m);
    const cmp = compareLex(sub, pattern);

    yield makeSnapshot({
      phase: "UPPER_CHECK",
      stage: "UPPER_BOUND",
      lo,
      hi,
      mid,
      leftBound: left,
      rightBound: right,
      midComparison: cmp,
      midPrefix: sub,
      matchedRanks: Array.from({ length: right - left + 1 }, (_, idx) => left + idx),
      occurrences: [],
      message: `[Cận Trên] Kiểm tra mid = ${mid} (SA[${mid}] = ${sa[mid]}, hậu tố "${baseRows[mid].suffix}"): tiền tố "${sub}" ${
        cmp === 0 ? "===" : cmp < 0 ? "<" : ">"
      } "${pattern}".`,
      codeLine: 23,
    });

    if (cmp <= 0) {
      right = mid;
      const nextLo = mid + 1;
      yield makeSnapshot({
        phase: "UPPER_MOVE_RIGHT",
        stage: "UPPER_BOUND",
        lo: nextLo,
        hi,
        mid,
        leftBound: left,
        rightBound: right,
        midComparison: cmp,
        midPrefix: sub,
        matchedRanks: Array.from({ length: right - left + 1 }, (_, idx) => left + idx),
        occurrences: [],
        message: `[Cận Trên] Vì "${sub}" ≤ "${pattern}" (vẫn khớp tiền tố!), mở rộng right = ${right} và tìm tiếp sang phải: lo ← ${nextLo}.`,
        codeLine: 25,
      });
      lo = nextLo;
    } else {
      const nextHi = mid - 1;
      yield makeSnapshot({
        phase: "UPPER_MOVE_LEFT",
        stage: "UPPER_BOUND",
        lo,
        hi: nextHi,
        mid,
        leftBound: left,
        rightBound: right,
        midComparison: cmp,
        midPrefix: sub,
        matchedRanks: Array.from({ length: right - left + 1 }, (_, idx) => left + idx),
        occurrences: [],
        message: `[Cận Trên] Vì "${sub}" > "${pattern}", mọi hậu tố ≥ ${mid} đều vượt quá P ⇒ thu hẹp nửa trái: hi ← ${nextHi}.`,
        codeLine: 28,
      });
      hi = nextHi;
    }
  }

  const matchedRanks = Array.from(
    { length: right - left + 1 },
    (_, idx) => left + idx
  );
  const occurrences = matchedRanks
    .map((rankIdx) => sa[rankIdx])
    .sort((a, b) => a - b);

  yield makeSnapshot({
    phase: "SEARCH_DONE",
    stage: "DONE",
    lo: left,
    hi: right,
    mid: null,
    leftBound: left,
    rightBound: right,
    midComparison: 0,
    midPrefix: pattern,
    matchedRanks,
    occurrences,
    message: `Hoàn tất! Khoảng khớp liên tiếp trên SA là k ∈ [${left}..${right}] (${occurrences.length} lần xuất hiện của "${pattern}") ⇒ vị trí trong S: [${occurrences.join(", ")}] chỉ sau ${probes} phép thử nhị phân O(m log n)!`,
    codeLine: 32,
  });
}
