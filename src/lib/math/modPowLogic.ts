import { MOD_POW_CODE_LINE_COUNT } from "./modPowCode";

export type ModPowPhase =
  | "INIT"
  | "MOD_ONE_TRIVIAL"
  | "CHECK_BIT"
  | "MULTIPLY_MOD"
  | "SQUARE_MOD"
  | "SHIFT_FINAL"
  | "DONE"
  | "ERROR";

export type ModPowBitStatus = "PENDING" | "ACTIVE" | "USED" | "SKIPPED";

export type ModPowPresetKey =
  | "rsa7_256_13"
  | "fermat5_117_19"
  | "huge2_1000_1007"
  | "modOne"
  | "zeroExp";

export interface ModPowBitCell {
  bitPosition: number;
  bit: 0 | 1;
  weight: number;
  status: ModPowBitStatus;
}

export interface ModPowReductionSnapshot {
  operation: "NORMALIZE_BASE" | "MULTIPLY_RESULT" | "SQUARE_BASE" | "SKIP_BIT" | "SHIFT_FINAL";
  title: string;
  leftOperand: string;
  rightOperand: string;
  unreducedProduct: string;
  reducedValue: string;
  quotient: string;
  modulus: string;
}

export interface ModPowHistoryRow {
  stepNum: number;
  bitPosition: number;
  bit: 0 | 1;
  expBefore: number;
  expAfter: number;
  baseModM: string;
  resultModM: string;
  baseAfterSquareModM: string | null;
  unreducedResultProduct: string | null;
  unreducedSquareProduct: string | null;
}

export interface ModPowStep {
  stepIndex: number;
  phase: ModPowPhase;
  base: number;
  normalizedBase: string;
  exp: number;
  mod: number;
  binaryStr: string;
  bits: ModPowBitCell[];
  activeBitPosition: number | null;
  iteration: number;
  currentBit: 0 | 1 | null;
  remainingExp: number;
  curBase: string;
  curBaseExponent: number;
  result: string;
  maxIntermediateSeen: string;
  modSquaredBound: string;
  estimatedRawDigits: number | null;
  reduction: ModPowReductionSnapshot | null;
  history: ModPowHistoryRow[];
  totalMults: number;
  finalResult: string | null;
  verifiedEqual: boolean | null;
  message: string;
  codeLine: number;
}

export interface ModPowPreset {
  key: ModPowPresetKey;
  label: string;
  base: number;
  exp: number;
  mod: number;
  description: string;
}

export interface ModPowValidationResult {
  valid: boolean;
  base?: number;
  exp?: number;
  mod?: number;
  error?: string;
}

export const MOD_POW_MIN_BASE = 0;
export const MOD_POW_MAX_BASE = 10000;
export const MOD_POW_MIN_EXP = 0;
export const MOD_POW_MAX_EXP = 100000;
export const MOD_POW_MIN_MOD = 1;
export const MOD_POW_MAX_MOD = 100000;
export const MOD_POW_MAX_STEPS = 400;

const ZERO = BigInt(0);
const ONE = BigInt(1);

export const MOD_POW_PRESETS: Record<ModPowPresetKey, ModPowPreset> = {
  rsa7_256_13: {
    key: "rsa7_256_13",
    label: "7²⁵⁶ mod 13",
    base: 7,
    exp: 256,
    mod: 13,
    description: "Cảm hứng RSA: 256 = 2⁸ (chỉ 1 bit 1!), rút gọn liên tục về 9",
  },
  fermat5_117_19: {
    key: "fermat5_117_19",
    label: "5¹¹⁷ mod 19",
    base: 5,
    exp: 117,
    mod: 19,
    description: "117 = 1110101₂ — nhiều bit 1 xen kẽ, kết quả chính xác bằng 1",
  },
  huge2_1000_1007: {
    key: "huge2_1000_1007",
    label: "2¹⁰⁰⁰ mod 1007",
    base: 2,
    exp: 1000,
    mod: 1007,
    description: "2¹⁰⁰⁰ có 302 chữ số, nhưng mọi tích trung gian luôn < 1007²!",
  },
  modOne: {
    key: "modOne",
    label: "99¹⁰⁰ mod 1",
    base: 99,
    exp: 100,
    mod: 1,
    description: "Trường hợp biên m = 1: mọi số nguyên chia lấy dư cho 1 đều bằng 0",
  },
  zeroExp: {
    key: "zeroExp",
    label: "42⁰ mod 17",
    base: 42,
    exp: 0,
    mod: 17,
    description: "Trường hợp biên b = 0: trả về 1 mod m = 1",
  },
};

export function formatBigIntGrouped(decimalStr: string): string {
  const negative = decimalStr.startsWith("-");
  const body = negative ? decimalStr.slice(1) : decimalStr;
  const grouped = body.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return negative ? `-${grouped}` : grouped;
}

export function estimateDecimalDigits(base: number, exp: number): number | null {
  const absBase = Math.abs(base);
  if (exp === 0 || absBase <= 1) return 1;
  return Math.floor(exp * Math.log10(absBase)) + 1;
}

export function validateModPowInput(
  rawBase: string,
  rawExp: string,
  rawMod: string
): ModPowValidationResult {
  const trimmedBase = rawBase.trim();
  const trimmedExp = rawExp.trim();
  const trimmedMod = rawMod.trim();

  if (!/^\d+$/.test(trimmedBase)) {
    return {
      valid: false,
      error: `Cơ số a phải là số nguyên không âm trong đoạn [${MOD_POW_MIN_BASE}, ${MOD_POW_MAX_BASE}].`,
    };
  }
  if (!/^\d+$/.test(trimmedExp)) {
    return {
      valid: false,
      error: `Số mũ b phải là số nguyên không âm trong đoạn [${MOD_POW_MIN_EXP}, ${MOD_POW_MAX_EXP}].`,
    };
  }
  if (!/^\d+$/.test(trimmedMod)) {
    return {
      valid: false,
      error: `Modulo m phải là số nguyên dương trong đoạn [${MOD_POW_MIN_MOD}, ${MOD_POW_MAX_MOD}].`,
    };
  }

  const base = Number(trimmedBase);
  const exp = Number(trimmedExp);
  const mod = Number(trimmedMod);

  if (!Number.isSafeInteger(base) || base < MOD_POW_MIN_BASE || base > MOD_POW_MAX_BASE) {
    return {
      valid: false,
      error: `Cơ số a phải nằm trong đoạn [${MOD_POW_MIN_BASE}, ${MOD_POW_MAX_BASE}].`,
    };
  }
  if (!Number.isSafeInteger(exp) || exp < MOD_POW_MIN_EXP || exp > MOD_POW_MAX_EXP) {
    return {
      valid: false,
      error: `Số mũ b phải nằm trong đoạn [${MOD_POW_MIN_EXP}, ${MOD_POW_MAX_EXP}].`,
    };
  }
  if (!Number.isSafeInteger(mod) || mod < MOD_POW_MIN_MOD || mod > MOD_POW_MAX_MOD) {
    return {
      valid: false,
      error: `Modulo m phải nằm trong đoạn [${MOD_POW_MIN_MOD}, ${MOD_POW_MAX_MOD}].`,
    };
  }

  return { valid: true, base, exp, mod };
}

/**
 * Pure BigInt Binary Modular Exponentiation.
 * Handles m = 1 -> 0n, b = 0 -> 1n % m, and negative base normalized via ((a % m) + m) % m.
 */
export function modPowBigInt(
  base: number | bigint,
  exp: number | bigint,
  mod: number | bigint
): bigint {
  const m = typeof mod === "bigint" ? mod : BigInt(mod);
  if (m < ONE) {
    throw new Error("Modulo m phải lớn hơn hoặc bằng 1.");
  }
  let e = typeof exp === "bigint" ? exp : BigInt(exp);
  if (e < ZERO) {
    throw new Error("Số mũ b phải không âm.");
  }
  if (m === ONE) {
    return ZERO;
  }

  const rawA = typeof base === "bigint" ? base : BigInt(base);
  let curBase = ((rawA % m) + m) % m;
  let result = ONE;

  while (e > ZERO) {
    if ((e & ONE) === ONE) {
      result = (result * curBase) % m;
    }
    e = e >> ONE;
    if (e > ZERO) {
      curBase = (curBase * curBase) % m;
    }
  }

  return result;
}

function buildBitCells(exp: number): { binaryStr: string; bits: ModPowBitCell[] } {
  const binaryStr = exp.toString(2);
  const len = binaryStr.length;
  const bits: ModPowBitCell[] = [];
  for (let idx = 0; idx < len; idx += 1) {
    const bitPos = len - 1 - idx;
    const bitVal: 0 | 1 = binaryStr[idx] === "1" ? 1 : 0;
    bits.push({
      bitPosition: bitPos,
      bit: bitVal,
      weight: Math.pow(2, bitPos),
      status: "PENDING",
    });
  }
  return { binaryStr, bits };
}

function clampCodeLine(line: number): number {
  return Math.max(1, Math.min(MOD_POW_CODE_LINE_COUNT, line));
}

export function* generateModPowSteps(
  baseInput: number,
  expInput: number,
  modInput: number
): Generator<ModPowStep> {
  if (
    !Number.isInteger(baseInput) ||
    baseInput < -MOD_POW_MAX_BASE ||
    baseInput > MOD_POW_MAX_BASE ||
    !Number.isInteger(expInput) ||
    expInput < MOD_POW_MIN_EXP ||
    expInput > MOD_POW_MAX_EXP ||
    !Number.isInteger(modInput) ||
    modInput < MOD_POW_MIN_MOD ||
    modInput > MOD_POW_MAX_MOD
  ) {
    yield {
      stepIndex: 0,
      phase: "ERROR",
      base: baseInput,
      normalizedBase: "0",
      exp: expInput,
      mod: modInput,
      binaryStr: "0",
      bits: [],
      activeBitPosition: null,
      iteration: 0,
      currentBit: null,
      remainingExp: 0,
      curBase: "0",
      curBaseExponent: 1,
      result: "0",
      maxIntermediateSeen: "0",
      modSquaredBound: "0",
      estimatedRawDigits: null,
      reduction: null,
      history: [],
      totalMults: 0,
      finalResult: null,
      verifiedEqual: false,
      message: `Lỗi đầu vào: a ∈ [${MOD_POW_MIN_BASE}, ${MOD_POW_MAX_BASE}], b ∈ [${MOD_POW_MIN_EXP}, ${MOD_POW_MAX_EXP}], m ∈ [${MOD_POW_MIN_MOD}, ${MOD_POW_MAX_MOD}].`,
      codeLine: 1,
    };
    return;
  }

  const m = BigInt(modInput);
  const modStr = m.toString();
  const modSquaredBound = (m * m).toString();
  const estimatedRawDigits = estimateDecimalDigits(baseInput, expInput);
  const { binaryStr, bits } = buildBitCells(expInput);

  let stepIndex = 0;

  if (m === ONE) {
    yield {
      stepIndex: 0,
      phase: "MOD_ONE_TRIVIAL",
      base: baseInput,
      normalizedBase: "0",
      exp: expInput,
      mod: modInput,
      binaryStr,
      bits: bits.map((b) => ({ ...b })),
      activeBitPosition: null,
      iteration: 0,
      currentBit: null,
      remainingExp: expInput,
      curBase: "0",
      curBaseExponent: 1,
      result: "0",
      maxIntermediateSeen: "0",
      modSquaredBound: "1",
      estimatedRawDigits,
      reduction: {
        operation: "NORMALIZE_BASE",
        title: "Trường hợp biên m = 1",
        leftOperand: `${baseInput}^${expInput}`,
        rightOperand: "1",
        unreducedProduct: "—",
        reducedValue: "0",
        quotient: "—",
        modulus: "1",
      },
      history: [],
      totalMults: 0,
      finalResult: "0",
      verifiedEqual: true,
      message: `Modulo m = 1: mọi số nguyên chia cho 1 đều có số dư bằng 0 ⇒ ${baseInput}^${expInput} mod 1 = 0.`,
      codeLine: 2,
    };
    return;
  }

  const rawBigBase = BigInt(baseInput);
  let curBase = ((rawBigBase % m) + m) % m;
  const normalizedBaseStr = curBase.toString();
  let result = ONE;
  let curBaseExponent = 1;
  let remainingExp = expInput;
  let iteration = 0;
  let totalMults = 0;
  let maxIntermediate = curBase;
  const history: ModPowHistoryRow[] = [];

  const trackIntermediate = (val: bigint) => {
    if (val > maxIntermediate) {
      maxIntermediate = val;
    }
  };

  const setBitStatus = (bitPos: number, status: ModPowBitStatus) => {
    for (const cell of bits) {
      if (cell.bitPosition === bitPos) {
        cell.status = status;
        break;
      }
    }
  };

  const makeSnapshot = (
    phase: ModPowPhase,
    activeBitPosition: number | null,
    currentBit: 0 | 1 | null,
    reduction: ModPowReductionSnapshot | null,
    message: string,
    codeLine: number,
    finalResult: string | null = null,
    verifiedEqual: boolean | null = null
  ): ModPowStep => {
    const snap: ModPowStep = {
      stepIndex,
      phase,
      base: baseInput,
      normalizedBase: normalizedBaseStr,
      exp: expInput,
      mod: modInput,
      binaryStr,
      bits: bits.map((b) => ({ ...b })),
      activeBitPosition,
      iteration,
      currentBit,
      remainingExp,
      curBase: curBase.toString(),
      curBaseExponent,
      result: result.toString(),
      maxIntermediateSeen: maxIntermediate.toString(),
      modSquaredBound,
      estimatedRawDigits,
      reduction: reduction ? { ...reduction } : null,
      history: history.map((h) => ({ ...h })),
      totalMults,
      finalResult,
      verifiedEqual,
      message,
      codeLine: clampCodeLine(codeLine),
    };
    stepIndex += 1;
    return snap;
  };

  yield makeSnapshot(
    "INIT",
    null,
    null,
    {
      operation: "NORMALIZE_BASE",
      title: "Chuẩn hóa cơ số ban đầu về [0, m − 1]",
      leftOperand: String(baseInput),
      rightOperand: modStr,
      unreducedProduct: String(baseInput),
      reducedValue: normalizedBaseStr,
      quotient: (rawBigBase / m).toString(),
      modulus: modStr,
    },
    expInput === 0
      ? `Khởi tạo result = 1, curBase = ((${baseInput} mod ${modStr}) + ${modStr}) mod ${modStr} = ${normalizedBaseStr}, e = 0. Vòng lặp bỏ qua ⇒ trả về 1 mod ${modStr} = 1.`
      : `Khởi tạo result = 1, curBase = ${baseInput} mod ${modStr} = ${normalizedBaseStr}, e = ${expInput} = ${binaryStr}₂ (${bits.length} bit). Mọi tích trung gian sẽ luôn nhỏ hơn m² = ${formatBigIntGrouped(modSquaredBound)}.`,
    5
  );

  let bitPos = 0;
  while (remainingExp > 0) {
    iteration += 1;
    const bit: 0 | 1 = (remainingExp & 1) === 1 ? 1 : 0;
    const expBefore = remainingExp;
    const baseAtStartStr = curBase.toString();
    let unreducedResultProdStr: string | null = null;
    let unreducedSquareProdStr: string | null = null;

    setBitStatus(bitPos, "ACTIVE");

    yield makeSnapshot(
      "CHECK_BIT",
      bitPos,
      bit,
      {
        operation: "SKIP_BIT",
        title: bit === 1 ? `Bit b_${bitPos} = 1 → Nhân & lấy mod ${modStr}` : `Bit b_${bitPos} = 0 → Giữ nguyên result`,
        leftOperand: result.toString(),
        rightOperand: baseAtStartStr,
        unreducedProduct: result.toString(),
        reducedValue: result.toString(),
        quotient: "0",
        modulus: modStr,
      },
      bit === 1
        ? `Bước ${iteration}: e = ${expBefore} (${expBefore.toString(2)}₂), bit LSB b_${bitPos} = 1 → nhân result (${result.toString()}) với curBase (${baseAtStartStr}) rồi rút gọn mod ${modStr}.`
        : `Bước ${iteration}: e = ${expBefore} (${expBefore.toString(2)}₂), bit LSB b_${bitPos} = 0 → bỏ qua bước nhân, giữ nguyên result = ${result.toString()}.`,
      9
    );

    if (bit === 1) {
      const prevResult = result;
      const rawProduct = prevResult * curBase;
      trackIntermediate(rawProduct);
      const quotient = rawProduct / m;
      result = rawProduct % m;
      totalMults += 1;
      unreducedResultProdStr = rawProduct.toString();

      yield makeSnapshot(
        "MULTIPLY_MOD",
        bitPos,
        bit,
        {
          operation: "MULTIPLY_RESULT",
          title: "Nhân tích lũy & Rút gọn Modulo",
          leftOperand: prevResult.toString(),
          rightOperand: baseAtStartStr,
          unreducedProduct: rawProduct.toString(),
          reducedValue: result.toString(),
          quotient: quotient.toString(),
          modulus: modStr,
        },
        `Bit b_${bitPos} = 1: tích thô = ${formatBigIntGrouped(prevResult.toString())} × ${formatBigIntGrouped(baseAtStartStr)} = ${formatBigIntGrouped(rawProduct.toString())} ⇒ rút gọn mod ${modStr} = ${formatBigIntGrouped(result.toString())}.`,
        10
      );
    }

    setBitStatus(bitPos, bit === 1 ? "USED" : "SKIPPED");

    const nextExp = remainingExp >> 1;
    remainingExp = nextExp;

    if (nextExp > 0) {
      const prevBase = curBase;
      const rawSquare = prevBase * prevBase;
      trackIntermediate(rawSquare);
      const sqQuotient = rawSquare / m;
      curBase = rawSquare % m;
      curBaseExponent = curBaseExponent * 2;
      totalMults += 1;
      unreducedSquareProdStr = rawSquare.toString();

      history.push({
        stepNum: iteration,
        bitPosition: bitPos,
        bit,
        expBefore,
        expAfter: nextExp,
        baseModM: baseAtStartStr,
        resultModM: result.toString(),
        baseAfterSquareModM: curBase.toString(),
        unreducedResultProduct: unreducedResultProdStr,
        unreducedSquareProduct: unreducedSquareProdStr,
      });

      yield makeSnapshot(
        "SQUARE_MOD",
        bitPos,
        bit,
        {
          operation: "SQUARE_BASE",
          title: "Bình phương cơ số & Rút gọn Modulo",
          leftOperand: prevBase.toString(),
          rightOperand: prevBase.toString(),
          unreducedProduct: rawSquare.toString(),
          reducedValue: curBase.toString(),
          quotient: sqQuotient.toString(),
          modulus: modStr,
        },
        `Dịch phải e: ${expBefore} >> 1 = ${nextExp}. Bình phương thô = (${formatBigIntGrouped(prevBase.toString())})² = ${formatBigIntGrouped(rawSquare.toString())} ⇒ mod ${modStr} = ${formatBigIntGrouped(curBase.toString())}.`,
        14
      );
    } else {
      history.push({
        stepNum: iteration,
        bitPosition: bitPos,
        bit,
        expBefore,
        expAfter: 0,
        baseModM: baseAtStartStr,
        resultModM: result.toString(),
        baseAfterSquareModM: null,
        unreducedResultProduct: unreducedResultProdStr,
        unreducedSquareProduct: null,
      });

      yield makeSnapshot(
        "SHIFT_FINAL",
        bitPos,
        bit,
        {
          operation: "SHIFT_FINAL",
          title: "Dịch phải e → 0 (Hoàn tất vòng lặp)",
          leftOperand: String(expBefore),
          rightOperand: "1",
          unreducedProduct: String(expBefore),
          reducedValue: "0",
          quotient: "0",
          modulus: modStr,
        },
        `Dịch phải e: ${expBefore} >> 1 = 0. Vòng lặp kết thúc, không cần bình phương thêm.`,
        12
      );
    }

    bitPos += 1;
  }

  const finalStr = result.toString();
  const expected = modPowBigInt(baseInput, expInput, modInput);
  const verifiedEqual = result === expected;

  yield makeSnapshot(
    "DONE",
    null,
    null,
    null,
    `Hoàn tất! ${baseInput}^${expInput} mod ${modInput} = ${formatBigIntGrouped(finalStr)} — chỉ ${totalMults} phép nhân modulo, tích trung gian lớn nhất chỉ là ${formatBigIntGrouped(maxIntermediate.toString())} (< m² = ${formatBigIntGrouped(modSquaredBound)}).`,
    18,
    finalStr,
    verifiedEqual
  );
}
