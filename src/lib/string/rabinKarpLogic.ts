export type RabinKarpPhase =
  | "INIT_HASH"
  | "HASH_MISMATCH"
  | "HASH_HIT"
  | "VERIFY_CHAR"
  | "TRUE_MATCH"
  | "SPURIOUS_HIT"
  | "ROLL_HASH"
  | "DONE"
  | "ERROR";

export type RabinKarpPresetKey = "standard" | "spurious" | "overlap";

export interface RabinKarpPreset {
  key: RabinKarpPresetKey;
  label: string;
  text: string;
  pattern: string;
  description: string;
}

export interface RabinKarpValidationResult {
  valid: boolean;
  normalizedText?: string;
  normalizedPattern?: string;
  textChars?: string[];
  patternChars?: string[];
  error?: string;
}

export interface RollingTransition {
  fromShift: number;
  toShift: number;
  outIndex: number;
  outChar: string;
  outCode: number;
  inIndex: number;
  inChar: string;
  inCode: number;
  prevHash: number;
  outTermMod: number;
  afterRemoveHash: number;
  nextHash: number;
}

export interface RabinKarpStep {
  stepIndex: number;
  phase: RabinKarpPhase;
  text: string;
  pattern: string;
  textChars: string[];
  patternChars: string[];
  base: number;
  mod: number;
  hPow: number;
  patternHash: number;
  windowHash: number;
  /** Current window start index s */
  windowStart: number;
  /** Length of active window (= pattern.length) */
  windowLen: number;
  /** Character index k (0..m-1) currently being verified when hash matches */
  verifyOffset: number | null;
  /** Number of prefix chars in the active window verified matching so far */
  verifiedMatchedLen: number;
  /** Offset where character verification detected a mismatch (Spurious Hit) */
  mismatchOffset: number | null;
  /** O(1) rolling hash transition metadata during ROLL_HASH */
  rollTransition: RollingTransition | null;
  /** All confirmed true match start indices so far */
  matches: number[];
  /** All spurious hash collision start indices caught so far */
  spuriousHitIndices: number[];
  trueMatchCount: number;
  spuriousHitCount: number;
  hashChecks: number;
  charComparisons: number;
  naiveComparisons: number;
  latestMatchIndex: number | null;
  message: string;
  codeLine: number;
}

export const RABIN_KARP_BASE = 256;
export const RABIN_KARP_MOD = 101;
export const RABIN_KARP_TEXT_MAX_LEN = 28;
export const RABIN_KARP_PATTERN_MAX_LEN = 10;
export const RABIN_KARP_MAX_STEPS = 800;

export const RABIN_KARP_PRESETS: Record<RabinKarpPresetKey, RabinKarpPreset> = {
  standard: {
    key: "standard",
    label: "Tìm mẫu chuẩn",
    text: "ABRACADABRACABRA",
    pattern: "ABRA",
    description: "Trượt cửa sổ O(1) bằng Rolling Hash để bắt toàn bộ mẫu ABRA",
  },
  spurious: {
    key: "spurious",
    label: "Bắt va chạm Hash giả (Spurious Hit)",
    text: "ABCCMCATCEFDCAT",
    pattern: "CAT",
    description:
      "Với base=256, Q=101: 'CCM' và 'CEF' có cùng Hash = 97 với 'CAT' — thuật toán kiểm chứng từng ký tự để loại va chạm giả!",
  },
  overlap: {
    key: "overlap",
    label: "Khớp chồng lấp",
    text: "ABABABABABA",
    pattern: "ABABA",
    description: "Cửa sổ trượt từng bước bắt đủ 4 vị trí khớp chồng lấp [0, 2, 4, 6]",
  },
};

const CONTROL_CHAR_REGEX = /[\x00-\x1F\x7F]/;

export function normalizeMod(value: number, mod: number): number {
  return ((value % mod) + mod) % mod;
}

export function charCodeOf(ch: string): number {
  return ch.codePointAt(0) ?? 0;
}

export function computePolynomialHash(
  chars: readonly string[],
  start: number,
  len: number,
  base: number = RABIN_KARP_BASE,
  mod: number = RABIN_KARP_MOD
): number {
  let h = 0;
  for (let k = 0; k < len; k++) {
    h = normalizeMod(h * base + normalizeMod(charCodeOf(chars[start + k]), mod), mod);
  }
  return h;
}

export function computeHighPower(
  m: number,
  base: number = RABIN_KARP_BASE,
  mod: number = RABIN_KARP_MOD
): number {
  let hPow = 1;
  for (let k = 0; k < m - 1; k++) {
    hPow = normalizeMod(hPow * base, mod);
  }
  return hPow;
}

export function validateRabinKarpInput(
  rawText: string,
  rawPattern: string
): RabinKarpValidationResult {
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

  if (textChars.length > RABIN_KARP_TEXT_MAX_LEN) {
    return {
      valid: false,
      error: `Văn bản T tối đa ${RABIN_KARP_TEXT_MAX_LEN} ký tự (hiện có ${textChars.length}).`,
    };
  }
  if (patternChars.length > RABIN_KARP_PATTERN_MAX_LEN) {
    return {
      valid: false,
      error: `Mẫu P tối đa ${RABIN_KARP_PATTERN_MAX_LEN} ký tự (hiện có ${patternChars.length}).`,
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

export function countRabinKarpNaiveComparisons(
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
 * Pure Rabin-Karp search returning all exact matches and spurious hit indices.
 */
export function runRabinKarpSearch(
  rawText: string,
  rawPattern: string,
  base: number = RABIN_KARP_BASE,
  mod: number = RABIN_KARP_MOD
): {
  matches: number[];
  spuriousHitIndices: number[];
  patternHash: number;
} {
  const validation = validateRabinKarpInput(rawText, rawPattern);
  if (!validation.valid || !validation.textChars || !validation.patternChars) {
    return { matches: [], spuriousHitIndices: [], patternHash: 0 };
  }
  const T = validation.textChars;
  const P = validation.patternChars;
  const n = T.length;
  const m = P.length;
  const patternHash = computePolynomialHash(P, 0, m, base, mod);
  const matches: number[] = [];
  const spuriousHitIndices: number[] = [];

  if (m > n) {
    return { matches, spuriousHitIndices, patternHash };
  }

  const hPow = computeHighPower(m, base, mod);
  let wHash = computePolynomialHash(T, 0, m, base, mod);

  for (let s = 0; s <= n - m; s++) {
    if (wHash === patternHash) {
      let ok = true;
      for (let k = 0; k < m; k++) {
        if (T[s + k] !== P[k]) {
          ok = false;
          break;
        }
      }
      if (ok) {
        matches.push(s);
      } else {
        spuriousHitIndices.push(s);
      }
    }

    if (s < n - m) {
      const outTerm = normalizeMod(normalizeMod(charCodeOf(T[s]), mod) * hPow, mod);
      const afterRemove = normalizeMod(wHash - outTerm, mod);
      wHash = normalizeMod(afterRemove * base + normalizeMod(charCodeOf(T[s + m]), mod), mod);
    }
  }

  return { matches, spuriousHitIndices, patternHash };
}

export function* generateRabinKarpSteps(
  rawText: string,
  rawPattern: string,
  base: number = RABIN_KARP_BASE,
  mod: number = RABIN_KARP_MOD
): Generator<RabinKarpStep> {
  const validation = validateRabinKarpInput(rawText, rawPattern);
  if (
    !validation.valid ||
    !validation.normalizedText ||
    !validation.normalizedPattern ||
    !validation.textChars ||
    !validation.patternChars
  ) {
    yield {
      stepIndex: 0,
      phase: "ERROR",
      text: rawText,
      pattern: rawPattern,
      textChars: [],
      patternChars: [],
      base,
      mod,
      hPow: 1,
      patternHash: 0,
      windowHash: 0,
      windowStart: 0,
      windowLen: 0,
      verifyOffset: null,
      verifiedMatchedLen: 0,
      mismatchOffset: null,
      rollTransition: null,
      matches: [],
      spuriousHitIndices: [],
      trueMatchCount: 0,
      spuriousHitCount: 0,
      hashChecks: 0,
      charComparisons: 0,
      naiveComparisons: 0,
      latestMatchIndex: null,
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
  const naiveComparisons = countRabinKarpNaiveComparisons(T, P);
  const hPow = computeHighPower(m, base, mod);
  const patternHash = computePolynomialHash(P, 0, m, base, mod);

  const matches: number[] = [];
  const spuriousHitIndices: number[] = [];
  let stepIndex = 0;
  let hashChecks = 0;
  let charComparisons = 0;
  let wHash = m <= n ? computePolynomialHash(T, 0, m, base, mod) : 0;

  const makeStep = (
    overrides: Omit<
      RabinKarpStep,
      | "stepIndex"
      | "text"
      | "pattern"
      | "textChars"
      | "patternChars"
      | "base"
      | "mod"
      | "hPow"
      | "patternHash"
      | "windowLen"
      | "matches"
      | "spuriousHitIndices"
      | "trueMatchCount"
      | "spuriousHitCount"
      | "hashChecks"
      | "charComparisons"
      | "naiveComparisons"
    >
  ): RabinKarpStep => {
    const step: RabinKarpStep = {
      stepIndex,
      text,
      pattern,
      textChars: [...T],
      patternChars: [...P],
      base,
      mod,
      hPow,
      patternHash,
      windowLen: m,
      matches: [...matches],
      spuriousHitIndices: [...spuriousHitIndices],
      trueMatchCount: matches.length,
      spuriousHitCount: spuriousHitIndices.length,
      hashChecks,
      charComparisons,
      naiveComparisons,
      ...overrides,
      rollTransition: overrides.rollTransition
        ? { ...overrides.rollTransition }
        : null,
    };
    stepIndex += 1;
    return step;
  };

  if (m > n) {
    yield makeStep({
      phase: "DONE",
      windowHash: 0,
      windowStart: 0,
      verifyOffset: null,
      verifiedMatchedLen: 0,
      mismatchOffset: null,
      rollTransition: null,
      latestMatchIndex: null,
      message: `Hoàn tất! Độ dài mẫu P (m = ${m}) lớn hơn văn bản T (n = ${n}) ⇒ trả về rỗng (0 khớp).`,
      codeLine: 3,
    });
    return;
  }

  yield makeStep({
    phase: "INIT_HASH",
    windowHash: wHash,
    windowStart: 0,
    verifyOffset: null,
    verifiedMatchedLen: 0,
    mismatchOffset: null,
    rollTransition: null,
    latestMatchIndex: null,
    message: `Khởi tạo Rolling Hash (base = ${base}, Q = ${mod}): hPow = ${base}^${m - 1} mod ${mod} = ${hPow}; H(P="${pattern}") = ${patternHash}; H(T[0..${m - 1}]="${T.slice(0, m).join("")}") = ${wHash}.`,
    codeLine: 9,
  });

  for (let s = 0; s <= n - m; s++) {
    hashChecks += 1;
    const windowStr = T.slice(s, s + m).join("");

    if (wHash !== patternHash) {
      yield makeStep({
        phase: "HASH_MISMATCH",
        windowHash: wHash,
        windowStart: s,
        verifyOffset: null,
        verifiedMatchedLen: 0,
        mismatchOffset: null,
        rollTransition: null,
        latestMatchIndex: null,
        message: `Cửa sổ s = ${s} ("${windowStr}"): wHash = ${wHash} ≠ pHash = ${patternHash} ⇒ bỏ qua ngay trong O(1), không cần so sánh ký tự!`,
        codeLine: 12,
      });
    } else {
      yield makeStep({
        phase: "HASH_HIT",
        windowHash: wHash,
        windowStart: s,
        verifyOffset: null,
        verifiedMatchedLen: 0,
        mismatchOffset: null,
        rollTransition: null,
        latestMatchIndex: null,
        message: `TRÙNG HASH tại s = ${s} ("${windowStr}"): wHash = ${wHash} === pHash = ${patternHash}! Tiến hành kiểm tra từng ký tự để phân biệt Khớp thật vs Va chạm giả.`,
        codeLine: 13,
      });

      let ok = true;
      for (let k = 0; k < m; k++) {
        charComparisons += 1;
        if (T[s + k] === P[k]) {
          yield makeStep({
            phase: "VERIFY_CHAR",
            windowHash: wHash,
            windowStart: s,
            verifyOffset: k,
            verifiedMatchedLen: k + 1,
            mismatchOffset: null,
            rollTransition: null,
            latestMatchIndex: null,
            message: `Kiểm chứng ký tự ${k + 1}/${m}: T[${s + k}] = '${T[s + k]}' === P[${k}] = '${P[k]}' (khớp).`,
            codeLine: 14,
          });
        } else {
          ok = false;
          spuriousHitIndices.push(s);
          yield makeStep({
            phase: "SPURIOUS_HIT",
            windowHash: wHash,
            windowStart: s,
            verifyOffset: k,
            verifiedMatchedLen: k,
            mismatchOffset: k,
            rollTransition: null,
            latestMatchIndex: null,
            message: `VA CHẠM HASH GIẢ (Spurious Hit) tại s = ${s} ("${windowStr}")! Cùng Hash = ${patternHash} nhưng T[${s + k}] = '${T[s + k]}' ≠ P[${k}] = '${P[k]}' ⇒ loại bỏ!`,
            codeLine: 15,
          });
          break;
        }
      }

      if (ok) {
        matches.push(s);
        yield makeStep({
          phase: "TRUE_MATCH",
          windowHash: wHash,
          windowStart: s,
          verifyOffset: null,
          verifiedMatchedLen: m,
          mismatchOffset: null,
          rollTransition: null,
          latestMatchIndex: s,
          message: `KHỚP THẬT (True Match) tại s = ${s}! Toàn bộ ${m} ký tự T[${s}..${s + m - 1}] khớp chính xác "${pattern}".`,
          codeLine: 17,
        });
      }
    }

    if (s < n - m) {
      const outChar = T[s];
      const inChar = T[s + m];
      const outCode = charCodeOf(outChar);
      const inCode = charCodeOf(inChar);
      const prevHash = wHash;
      const outTermMod = normalizeMod(normalizeMod(outCode, mod) * hPow, mod);
      const afterRemoveHash = normalizeMod(prevHash - outTermMod, mod);
      const nextHash = normalizeMod(
        afterRemoveHash * base + normalizeMod(inCode, mod),
        mod
      );
      wHash = nextHash;

      yield makeStep({
        phase: "ROLL_HASH",
        windowHash: nextHash,
        windowStart: s + 1,
        verifyOffset: null,
        verifiedMatchedLen: 0,
        mismatchOffset: null,
        rollTransition: {
          fromShift: s,
          toShift: s + 1,
          outIndex: s,
          outChar,
          outCode,
          inIndex: s + m,
          inChar,
          inCode,
          prevHash,
          outTermMod,
          afterRemoveHash,
          nextHash,
        },
        latestMatchIndex: null,
        message: `Trượt Rolling Hash O(1) từ s = ${s} → ${s + 1}: bỏ '${outChar}'(${outCode}), thêm '${inChar}'(${inCode}) ⇒ ((${prevHash} − ${outCode}·${hPow})·${base} + ${inCode}) mod ${mod} = ${nextHash}.`,
        codeLine: 21,
      });
    }
  }

  yield makeStep({
    phase: "DONE",
    windowHash: wHash,
    windowStart: Math.max(0, n - m),
    verifyOffset: null,
    verifiedMatchedLen: 0,
    mismatchOffset: null,
    rollTransition: null,
    latestMatchIndex: null,
    message:
      matches.length > 0
        ? `Hoàn tất Rabin-Karp! Tìm thấy ${matches.length} khớp thật tại [${matches.join(", ")}] và phát hiện ${spuriousHitIndices.length} va chạm Hash giả (${charComparisons} phép so sánh ký tự vs ${naiveComparisons} Brute-Force).`
        : `Hoàn tất Rabin-Karp! Không có vị trí khớp (0 khớp thật, ${spuriousHitIndices.length} va chạm Hash giả, ${charComparisons} so sánh ký tự vs ${naiveComparisons} Brute-Force).`,
    codeLine: 24,
  });
}
