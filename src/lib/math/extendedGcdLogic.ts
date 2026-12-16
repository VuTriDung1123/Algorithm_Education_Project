export type ExtendedGcdPhase = "INIT" | "DIVIDE" | "UPDATE" | "DONE" | "ERROR";

export type ExtendedGcdPresetKey = "classic" | "coprime17" | "coprime3" | "nonCoprime";

export interface ExtendedGcdRow {
  stepNo: number;
  q: number | null;
  r: number;
  x: number;
  y: number;
  bezoutCheck: string;
}

export interface ExtendedGcdStep {
  stepIndex: number;
  phase: ExtendedGcdPhase;
  inputA: number;
  inputB: number;
  rows: ExtendedGcdRow[];
  activeRowIndex: number;
  currentQ: number | null;
  gcdResult: number | null;
  xResult: number | null;
  yResult: number | null;
  modInverse: number | null;
  message: string;
  codeLine: number;
}

export interface ExtendedGcdPreset {
  key: ExtendedGcdPresetKey;
  label: string;
  a: number;
  b: number;
  description: string;
}

export const EXT_GCD_MIN_VAL = 1;
export const EXT_GCD_MAX_VAL = 9999;
export const EXT_GCD_MAX_STEPS = 400;

export const EXTENDED_GCD_PRESETS: Record<ExtendedGcdPresetKey, ExtendedGcdPreset> = {
  classic: {
    key: "classic",
    label: "(35, 15) → gcd=5",
    a: 35,
    b: 15,
    description: "Ví dụ kinh điển: 35·(1) + 15·(-2) = 5 (không có nghịch đảo modulo vì gcd ≠ 1)",
  },
  coprime17: {
    key: "coprime17",
    label: "17⁻¹ mod 43 = 38",
    a: 17,
    b: 43,
    description: "Nguyên tố cùng nhau: tìm nghịch đảo modulo 17⁻¹ mod 43 = 38",
  },
  coprime3: {
    key: "coprime3",
    label: "3⁻¹ mod 11 = 4",
    a: 3,
    b: 11,
    description: "Ví dụ ngắn gọn: 3·4 = 12 ≡ 1 (mod 11)",
  },
  nonCoprime: {
    key: "nonCoprime",
    label: "(240, 46) → gcd=2",
    a: 240,
    b: 46,
    description: "Chuỗi 5 bước chia thể hiện rõ phép cập nhật hệ số Bézout",
  },
};

export interface ExtendedGcdValidation {
  valid: boolean;
  a?: number;
  b?: number;
  error?: string;
}

export function validateExtendedGcdNumbers(a: number, b: number): ExtendedGcdValidation {
  if (!Number.isSafeInteger(a) || a < EXT_GCD_MIN_VAL || a > EXT_GCD_MAX_VAL) {
    return {
      valid: false,
      error: `Số nguyên dương a phải nằm trong [${EXT_GCD_MIN_VAL}, ${EXT_GCD_MAX_VAL}].`,
    };
  }
  if (!Number.isSafeInteger(b) || b < EXT_GCD_MIN_VAL || b > EXT_GCD_MAX_VAL) {
    return {
      valid: false,
      error: `Số nguyên dương b phải nằm trong [${EXT_GCD_MIN_VAL}, ${EXT_GCD_MAX_VAL}].`,
    };
  }
  return { valid: true, a, b };
}

export function validateExtendedGcdInput(rawA: string, rawB: string): ExtendedGcdValidation {
  const ta = rawA.trim();
  const tb = rawB.trim();
  if (!/^\d{1,4}$/.test(ta) || !/^\d{1,4}$/.test(tb)) {
    return {
      valid: false,
      error: `a và b phải là số nguyên dương trong [${EXT_GCD_MIN_VAL}, ${EXT_GCD_MAX_VAL}].`,
    };
  }
  return validateExtendedGcdNumbers(Number(ta), Number(tb));
}

export function computeExtendedGcd(a: number, b: number): {
  gcd: number;
  x: number;
  y: number;
  modInverse: number | null;
} {
  let oldR = a;
  let r = b;
  let oldX = 1;
  let x = 0;
  let oldY = 0;
  let y = 1;

  while (r !== 0) {
    const q = Math.floor(oldR / r);
    const nextR = oldR - q * r;
    const nextX = oldX - q * x;
    const nextY = oldY - q * y;
    oldR = r;
    r = nextR;
    oldX = x;
    x = nextX;
    oldY = y;
    y = nextY;
  }

  const modInverse = oldR === 1 ? ((oldX % b) + b) % b : null;
  return { gcd: oldR, x: oldX, y: oldY, modInverse };
}

export function* generateExtendedGcdSteps(
  inputA: number,
  inputB: number
): Generator<ExtendedGcdStep> {
  const check = validateExtendedGcdNumbers(inputA, inputB);
  if (!check.valid || check.a === undefined || check.b === undefined) {
    yield {
      stepIndex: 0,
      phase: "ERROR",
      inputA: 0,
      inputB: 0,
      rows: [],
      activeRowIndex: -1,
      currentQ: null,
      gcdResult: null,
      xResult: null,
      yResult: null,
      modInverse: null,
      message: `Lỗi đầu vào: ${check.error ?? "Dữ liệu không hợp lệ."}`,
      codeLine: 1,
    };
    return;
  }

  const a = check.a;
  const b = check.b;
  let oldR = a;
  let r = b;
  let oldX = 1;
  let x = 0;
  let oldY = 0;
  let y = 1;

  let stepIndex = 0;
  const rows: ExtendedGcdRow[] = [
    {
      stepNo: 0,
      q: null,
      r: oldR,
      x: oldX,
      y: oldY,
      bezoutCheck: `${a}·(1) + ${b}·(0) = ${oldR}`,
    },
    {
      stepNo: 1,
      q: null,
      r,
      x,
      y,
      bezoutCheck: `${a}·(0) + ${b}·(1) = ${r}`,
    },
  ];

  const cloneRows = () => rows.map((row) => ({ ...row }));

  yield {
    stepIndex: stepIndex++,
    phase: "INIT",
    inputA: a,
    inputB: b,
    rows: cloneRows(),
    activeRowIndex: 1,
    currentQ: null,
    gcdResult: null,
    xResult: null,
    yResult: null,
    modInverse: null,
    message: `Khởi tạo 2 hàng gốc: r₀ = ${a} (x₀=1, y₀=0) và r₁ = ${b} (x₁=0, y₁=1).`,
    codeLine: 2,
  };

  let iter = 2;
  while (r !== 0) {
    const q = Math.floor(oldR / r);

    yield {
      stepIndex: stepIndex++,
      phase: "DIVIDE",
      inputA: a,
      inputB: b,
      rows: cloneRows(),
      activeRowIndex: rows.length - 1,
      currentQ: q,
      gcdResult: null,
      xResult: null,
      yResult: null,
      modInverse: null,
      message: `Tính thương q = ⌊${oldR} / ${r}⌋ = ${q}. Chuẩn bị cập nhật (r, x, y).`,
      codeLine: 7,
    };

    const nextR = oldR - q * r;
    const nextX = oldX - q * x;
    const nextY = oldY - q * y;

    oldR = r;
    r = nextR;
    oldX = x;
    x = nextX;
    oldY = y;
    y = nextY;

    rows.push({
      stepNo: iter,
      q,
      r,
      x,
      y,
      bezoutCheck: `${a}·(${x}) + ${b}·(${y}) = ${a * x + b * y}`,
    });

    yield {
      stepIndex: stepIndex++,
      phase: "UPDATE",
      inputA: a,
      inputB: b,
      rows: cloneRows(),
      activeRowIndex: rows.length - 1,
      currentQ: q,
      gcdResult: null,
      xResult: null,
      yResult: null,
      modInverse: null,
      message: `Hàng #${iter}: r = ${r}, x = ${x}, y = ${y} (kiểm tra: ${a}·(${x}) + ${b}·(${y}) = ${r}).`,
      codeLine: 9,
    };

    iter += 1;
  }

  const modInverse = oldR === 1 ? ((oldX % b) + b) % b : null;

  yield {
    stepIndex: stepIndex++,
    phase: "DONE",
    inputA: a,
    inputB: b,
    rows: cloneRows(),
    activeRowIndex: rows.length - 2,
    currentQ: null,
    gcdResult: oldR,
    xResult: oldX,
    yResult: oldY,
    modInverse,
    message:
      modInverse !== null
        ? `Hoàn tất! GCD(${a}, ${b}) = 1 với ${a}·(${oldX}) + ${b}·(${oldY}) = 1 ⇒ Nghịch đảo modulo: ${a}⁻¹ mod ${b} = ${modInverse}.`
        : `Hoàn tất! GCD(${a}, ${b}) = ${oldR} với ${a}·(${oldX}) + ${b}·(${oldY}) = ${oldR} (vì GCD > 1 nên không tồn tại nghịch đảo modulo ${b}).`,
    codeLine: 13,
  };
}
