import { FAST_POW_CODE_LINE_COUNT } from "./fastPowCode";

export type FastPowPhase =
  | "INIT"
  | "CHECK_BIT"
  | "MULTIPLY_RESULT"
  | "SQUARE_AND_SHIFT"
  | "SHIFT_FINAL"
  | "DONE"
  | "ERROR";

export type FastPowBitStatus = "PENDING" | "ACTIVE" | "USED" | "SKIPPED";

export type FastPowPresetKey =
  | "classic3_13"
  | "pow2_20"
  | "pow5_11"
  | "negBase"
  | "zeroExp";

export interface FastPowBitCell {
  /** Bit position k (0 = LSB rightmost, represents 2^k) */
  bitPosition: number;
  /** Bit value: 0 or 1 */
  bit: 0 | 1;
  /** Power of two weight: 2^k */
  weight: number;
  status: FastPowBitStatus;
}

export interface FastPowActionDetail {
  kind: "MULTIPLY" | "SQUARE" | "SKIP" | "SHIFT_ONLY";
  label: string;
  formula: string;
  beforeValue: string;
  afterValue: string;
}

export interface FastPowHistoryRow {
  iteration: number;
  bitPosition: number;
  bit: 0 | 1;
  expBefore: number;
  expAfter: number;
  baseUsed: string;
  baseAfterSquare: string | null;
  multiplied: boolean;
  resultAfter: string;
}

export interface FastPowStep {
  stepIndex: number;
  phase: FastPowPhase;
  base: number;
  exp: number;
  binaryStr: string;
  bits: FastPowBitCell[];
  activeBitPosition: number | null;
  iteration: number;
  currentBit: 0 | 1 | null;
  remainingExp: number;
  curBase: string;
  curBaseExponent: number;
  result: string;
  collectedPowers: number[];
  actionDetail: FastPowActionDetail | null;
  history: FastPowHistoryRow[];
  resultMults: number;
  squareMults: number;
  totalMults: number;
  naiveMults: number;
  finalResult: string | null;
  verifiedEqual: boolean | null;
  message: string;
  codeLine: number;
}

export interface FastPowPreset {
  key: FastPowPresetKey;
  label: string;
  base: number;
  exp: number;
  description: string;
}

export interface FastPowValidationResult {
  valid: boolean;
  base?: number;
  exp?: number;
  error?: string;
}

export const FAST_POW_MIN_BASE = -20;
export const FAST_POW_MAX_BASE = 20;
export const FAST_POW_MIN_EXP = 0;
export const FAST_POW_MAX_EXP = 30;
export const FAST_POW_MAX_STEPS = 400;

export const FAST_POW_PRESETS: Record<FastPowPresetKey, FastPowPreset> = {
  classic3_13: {
    key: "classic3_13",
    label: "3¹³ = 1,594,323",
    base: 3,
    exp: 13,
    description: "Ví dụ kinh điển: 13 = 1101₂ → chỉ 6 phép nhân thay vì 13",
  },
  pow2_20: {
    key: "pow2_20",
    label: "2²⁰ = 1,048,576",
    base: 2,
    exp: 20,
    description: "Số mũ 20 = 10100₂ (1 Megabyte = 2²⁰) — chỉ 6 phép nhân thay vì 20",
  },
  pow5_11: {
    key: "pow5_11",
    label: "5¹¹ = 48,828,125",
    base: 5,
    exp: 11,
    description: "11 = 1011₂ — kết quả 8 chữ số với 6 phép nhân",
  },
  negBase: {
    key: "negBase",
    label: "(−3)⁷ = −2,187",
    base: -3,
    exp: 7,
    description: "Cơ số âm với mũ lẻ: dấu luân phiên khi bình phương và nhân",
  },
  zeroExp: {
    key: "zeroExp",
    label: "0⁰ = 1 (Biên)",
    base: 0,
    exp: 0,
    description: "Trường hợp biên mũ 0: vòng lặp không chạy, trả về 1 ngay lập tức",
  },
};

export function formatBigIntGrouped(decimalStr: string): string {
  const negative = decimalStr.startsWith("-");
  const body = negative ? decimalStr.slice(1) : decimalStr;
  const grouped = body.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return negative ? `-${grouped}` : grouped;
}

export function validateFastPowInput(
  rawBase: string,
  rawExp: string
): FastPowValidationResult {
  const trimmedBase = rawBase.trim();
  const trimmedExp = rawExp.trim();

  if (!/^-?\d+$/.test(trimmedBase)) {
    return {
      valid: false,
      error: `Cơ số a phải là số nguyên trong đoạn [${FAST_POW_MIN_BASE}, ${FAST_POW_MAX_BASE}].`,
    };
  }
  if (!/^\d+$/.test(trimmedExp)) {
    return {
      valid: false,
      error: `Số mũ b phải là số nguyên không âm trong đoạn [${FAST_POW_MIN_EXP}, ${FAST_POW_MAX_EXP}].`,
    };
  }

  const base = Number(trimmedBase);
  const exp = Number(trimmedExp);

  if (
    !Number.isSafeInteger(base) ||
    base < FAST_POW_MIN_BASE ||
    base > FAST_POW_MAX_BASE
  ) {
    return {
      valid: false,
      error: `Cơ số a phải nằm trong đoạn [${FAST_POW_MIN_BASE}, ${FAST_POW_MAX_BASE}].`,
    };
  }
  if (
    !Number.isSafeInteger(exp) ||
    exp < FAST_POW_MIN_EXP ||
    exp > FAST_POW_MAX_EXP
  ) {
    return {
      valid: false,
      error: `Số mũ b phải nằm trong đoạn [${FAST_POW_MIN_EXP}, ${FAST_POW_MAX_EXP}].`,
    };
  }

  return { valid: true, base, exp };
}

/**
 * Pure iterative BigInt Binary Exponentiation (exact precision, zero float loss).
 * Follows the algebraic/combinatorial convention 0^0 = 1 (and a^0 = 1 for all a).
 */
export function fastPowBigInt(base: number | bigint, exp: number): bigint {
  if (!Number.isInteger(exp) || exp < 0) {
    throw new Error("Số mũ phải là số nguyên không âm.");
  }
  let result = BigInt(1);
  let curBase = typeof base === "bigint" ? base : BigInt(base);
  let e = exp;

  while (e > 0) {
    if ((e & 1) === 1) {
      result = result * curBase;
    }
    e = e >> 1;
    if (e > 0) {
      curBase = curBase * curBase;
    }
  }

  return result;
}

function naivePowBigInt(base: number, exp: number): bigint {
  let acc = BigInt(1);
  const bigBase = BigInt(base);
  for (let i = 0; i < exp; i += 1) {
    acc = acc * bigBase;
  }
  return acc;
}

function buildBitCells(exp: number): { binaryStr: string; bits: FastPowBitCell[] } {
  const binaryStr = exp.toString(2);
  const len = binaryStr.length;
  const bits: FastPowBitCell[] = [];
  for (let idx = 0; idx < len; idx += 1) {
    const bitPos = len - 1 - idx;
    const bitVal: 0 | 1 = binaryStr[idx] === "1" ? 1 : 0;
    bits.push({
      bitPosition: bitPos,
      bit: bitVal,
      weight: 1 << bitPos,
      status: "PENDING",
    });
  }
  return { binaryStr, bits };
}

function clampCodeLine(line: number): number {
  return Math.max(1, Math.min(FAST_POW_CODE_LINE_COUNT, line));
}

export function formatBaseLabel(base: number): string {
  return base < 0 ? `(${base})` : `${base}`;
}

export function* generateFastPowSteps(
  baseInput: number,
  expInput: number
): Generator<FastPowStep> {
  if (
    !Number.isInteger(baseInput) ||
    baseInput < FAST_POW_MIN_BASE ||
    baseInput > FAST_POW_MAX_BASE ||
    !Number.isInteger(expInput) ||
    expInput < FAST_POW_MIN_EXP ||
    expInput > FAST_POW_MAX_EXP
  ) {
    yield {
      stepIndex: 0,
      phase: "ERROR",
      base: baseInput,
      exp: expInput,
      binaryStr: "0",
      bits: [],
      activeBitPosition: null,
      iteration: 0,
      currentBit: null,
      remainingExp: 0,
      curBase: String(baseInput),
      curBaseExponent: 1,
      result: "1",
      collectedPowers: [],
      actionDetail: null,
      history: [],
      resultMults: 0,
      squareMults: 0,
      totalMults: 0,
      naiveMults: 0,
      finalResult: null,
      verifiedEqual: false,
      message: `Lỗi đầu vào: a ∈ [${FAST_POW_MIN_BASE}, ${FAST_POW_MAX_BASE}] và b ∈ [${FAST_POW_MIN_EXP}, ${FAST_POW_MAX_EXP}].`,
      codeLine: 1,
    };
    return;
  }

  const base = baseInput;
  const exp = expInput;
  const baseLabel = formatBaseLabel(base);
  const { binaryStr, bits } = buildBitCells(exp);
  const naiveMults = exp;

  let result = BigInt(1);
  let curBase = BigInt(base);
  let curBaseExponent = 1;
  let remainingExp = exp;
  let resultMults = 0;
  let squareMults = 0;
  let stepIndex = 0;
  let iteration = 0;
  const collectedPowers: number[] = [];
  const history: FastPowHistoryRow[] = [];

  const setBitStatus = (bitPos: number, status: FastPowBitStatus) => {
    for (const cell of bits) {
      if (cell.bitPosition === bitPos) {
        cell.status = status;
        break;
      }
    }
  };

  const makeSnapshot = (
    phase: FastPowPhase,
    activeBitPosition: number | null,
    currentBit: 0 | 1 | null,
    actionDetail: FastPowActionDetail | null,
    message: string,
    codeLine: number,
    finalResult: string | null = null,
    verifiedEqual: boolean | null = null
  ): FastPowStep => {
    const step: FastPowStep = {
      stepIndex,
      phase,
      base,
      exp,
      binaryStr,
      bits: bits.map((b) => ({ ...b })),
      activeBitPosition,
      iteration,
      currentBit,
      remainingExp,
      curBase: curBase.toString(),
      curBaseExponent,
      result: result.toString(),
      collectedPowers: [...collectedPowers],
      actionDetail: actionDetail ? { ...actionDetail } : null,
      history: history.map((h) => ({ ...h })),
      resultMults,
      squareMults,
      totalMults: resultMults + squareMults,
      naiveMults,
      finalResult,
      verifiedEqual,
      message,
      codeLine: clampCodeLine(codeLine),
    };
    stepIndex += 1;
    return step;
  };

  yield makeSnapshot(
    "INIT",
    null,
    null,
    null,
    exp === 0
      ? `Khởi tạo result = 1, curBase = ${base}, e = 0 (0₂). Vì e = 0, vòng lặp không thực thi — quy ước ${baseLabel}^0 = 1.`
      : `Khởi tạo result = 1, curBase = ${base} (= ${baseLabel}^1), e = ${exp} = ${binaryStr}₂ (${bits.length} bit). Quét các bit từ phải sang trái (LSB → MSB).`,
    2
  );

  let bitPos = 0;
  while (remainingExp > 0) {
    iteration += 1;
    const bit: 0 | 1 = (remainingExp & 1) === 1 ? 1 : 0;
    const expBefore = remainingExp;
    const baseUsedStr = curBase.toString();
    const powerWeight = curBaseExponent;

    setBitStatus(bitPos, "ACTIVE");

    yield makeSnapshot(
      "CHECK_BIT",
      bitPos,
      bit,
      {
        kind: bit === 1 ? "MULTIPLY" : "SKIP",
        label: bit === 1 ? "Bit LSB = 1 → Sẽ nhân vào result" : "Bit LSB = 0 → Bỏ qua nhân",
        formula: `(${expBefore} & 1) = ${bit}  [bit b_${bitPos}, trọng số 2^${bitPos} = ${powerWeight}]`,
        beforeValue: result.toString(),
        afterValue: result.toString(),
      },
      bit === 1
        ? `Vòng ${iteration}: e = ${expBefore} (${expBefore.toString(2)}₂), bit thấp nhất b_${bitPos} = 1 → chuẩn bị nhân result với ${baseLabel}^${powerWeight} = ${formatBigIntGrouped(baseUsedStr)}.`
        : `Vòng ${iteration}: e = ${expBefore} (${expBefore.toString(2)}₂), bit thấp nhất b_${bitPos} = 0 → giữ nguyên result = ${formatBigIntGrouped(result.toString())}.`,
      7
    );

    if (bit === 1) {
      const prevResultStr = result.toString();
      result = result * curBase;
      resultMults += 1;
      collectedPowers.push(powerWeight);
      const nextResultStr = result.toString();

      yield makeSnapshot(
        "MULTIPLY_RESULT",
        bitPos,
        bit,
        {
          kind: "MULTIPLY",
          label: `Nhân tích lũy result × ${baseLabel}^${powerWeight}`,
          formula: `${formatBigIntGrouped(prevResultStr)} × ${formatBigIntGrouped(baseUsedStr)} = ${formatBigIntGrouped(nextResultStr)}`,
          beforeValue: prevResultStr,
          afterValue: nextResultStr,
        },
        `Bit b_${bitPos} = 1: result = ${formatBigIntGrouped(prevResultStr)} × ${formatBigIntGrouped(baseUsedStr)} = ${formatBigIntGrouped(nextResultStr)} (tích lũy ${baseLabel}^${powerWeight}).`,
        8
      );
    }

    setBitStatus(bitPos, bit === 1 ? "USED" : "SKIPPED");

    const nextExp = remainingExp >> 1;
    remainingExp = nextExp;

    if (nextExp > 0) {
      const prevBaseStr = curBase.toString();
      curBase = curBase * curBase;
      curBaseExponent = curBaseExponent * 2;
      squareMults += 1;
      const nextBaseStr = curBase.toString();

      history.push({
        iteration,
        bitPosition: bitPos,
        bit,
        expBefore,
        expAfter: nextExp,
        baseUsed: baseUsedStr,
        baseAfterSquare: nextBaseStr,
        multiplied: bit === 1,
        resultAfter: result.toString(),
      });

      yield makeSnapshot(
        "SQUARE_AND_SHIFT",
        bitPos,
        bit,
        {
          kind: "SQUARE",
          label: `Dịch phải e và bình phương cơ số (${baseLabel}^${curBaseExponent})`,
          formula: `e = ${expBefore} >> 1 = ${nextExp}  |  curBase = (${formatBigIntGrouped(prevBaseStr)})² = ${formatBigIntGrouped(nextBaseStr)}`,
          beforeValue: prevBaseStr,
          afterValue: nextBaseStr,
        },
        `Dịch phải e: ${expBefore} >> 1 = ${nextExp} (${nextExp.toString(2)}₂). Bình phương cơ số: curBase = (${formatBigIntGrouped(prevBaseStr)})² = ${formatBigIntGrouped(nextBaseStr)} (= ${baseLabel}^${curBaseExponent}).`,
        12
      );
    } else {
      history.push({
        iteration,
        bitPosition: bitPos,
        bit,
        expBefore,
        expAfter: 0,
        baseUsed: baseUsedStr,
        baseAfterSquare: null,
        multiplied: bit === 1,
        resultAfter: result.toString(),
      });

      yield makeSnapshot(
        "SHIFT_FINAL",
        bitPos,
        bit,
        {
          kind: "SHIFT_ONLY",
          label: "Dịch phải e → 0 (kết thúc vòng lặp)",
          formula: `e = ${expBefore} >> 1 = 0  (không cần bình phương thêm)`,
          beforeValue: String(expBefore),
          afterValue: "0",
        },
        `Dịch phải e: ${expBefore} >> 1 = 0. Vì e = 0, bỏ qua bước bình phương thừa và thoát vòng lặp while.`,
        10
      );
    }

    bitPos += 1;
  }

  const finalStr = result.toString();
  const expected = naivePowBigInt(base, exp);
  const verifiedEqual = result === expected;
  const totalMults = resultMults + squareMults;

  yield makeSnapshot(
    "DONE",
    null,
    null,
    null,
    `Hoàn tất! ${baseLabel}^${exp} = ${formatBigIntGrouped(finalStr)} — chỉ dùng ${totalMults} phép nhân (${resultMults} nhân result + ${squareMults} bình phương) so với ${naiveMults} phép nhân ngây thơ O(b).`,
    16,
    finalStr,
    verifiedEqual
  );
}
