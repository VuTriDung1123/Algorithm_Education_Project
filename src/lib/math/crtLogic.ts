import { CRT_CODE_LINE_COUNT } from "./crtCode";

export type CrtPhase =
  | "INIT"
  | "CHECK_COPRIME"
  | "COPRIME_ERROR"
  | "COMPUTE_M"
  | "COMPUTE_TERM"
  | "ACCUMULATE"
  | "VERIFY"
  | "DONE"
  | "ERROR";

export type CrtPresetKey = "sunzi" | "fourEq" | "smallTwo" | "nonCoprime";

export interface CrtEquationInput {
  a: number;
  m: number;
}

export interface CrtCoprimeCheck {
  i: number;
  j: number;
  mi: number;
  mj: number;
  g: number;
  ok: boolean;
}

export interface CrtTermRow {
  index: number;
  aRaw: number;
  aNorm: number;
  m: number;
  Mi: string;
  yi: string;
  termProduct: string;
  termModM: string;
  computed: boolean;
  verifiedRem: number | null;
  verifiedOk: boolean | null;
}

export interface CrtStep {
  stepIndex: number;
  phase: CrtPhase;
  equations: CrtEquationInput[];
  coprimeChecks: CrtCoprimeCheck[];
  conflictPair: [number, number] | null;
  activePair: [number, number] | null;
  activeRowIndex: number | null;
  totalM: string | null;
  rows: CrtTermRow[];
  runningSum: string;
  finalX: string | null;
  isValidCoprime: boolean;
  message: string;
  codeLine: number;
}

export interface CrtPreset {
  key: CrtPresetKey;
  label: string;
  equations: CrtEquationInput[];
  description: string;
}

export interface CrtValidationResult {
  valid: boolean;
  equations?: CrtEquationInput[];
  error?: string;
}

export const CRT_MIN_EQUATIONS = 2;
export const CRT_MAX_EQUATIONS = 4;
export const CRT_MIN_A = 0;
export const CRT_MAX_A = 999;
export const CRT_MIN_M = 2;
export const CRT_MAX_M = 50;
export const CRT_MAX_STEPS = 250;

const ZERO = BigInt(0);
const ONE = BigInt(1);

export const CRT_PRESETS: Record<CrtPresetKey, CrtPreset> = {
  sunzi: {
    key: "sunzi",
    label: "Bài toán Tôn Tử (3 PT)",
    equations: [
      { a: 2, m: 3 },
      { a: 3, m: 5 },
      { a: 2, m: 7 },
    ],
    description: "Kinh điển Tôn Tử Toán Kinh (~TK 3): x ≡ 2 (mod 3), 3 (mod 5), 2 (mod 7) ⇒ x = 23 (mod 105)",
  },
  fourEq: {
    key: "fourEq",
    label: "Hệ 4 phương trình (mod 210)",
    equations: [
      { a: 1, m: 2 },
      { a: 2, m: 3 },
      { a: 3, m: 5 },
      { a: 4, m: 7 },
    ],
    description: "4 modulo nguyên tố đôi một (2, 3, 5, 7) ⇒ M = 210, nghiệm duy nhất x = 53",
  },
  smallTwo: {
    key: "smallTwo",
    label: "Hệ 2 phương trình (mod 77)",
    equations: [
      { a: 4, m: 7 },
      { a: 6, m: 11 },
    ],
    description: "x ≡ 4 (mod 7) và x ≡ 6 (mod 11) ⇒ x = 39 (mod 77)",
  },
  nonCoprime: {
    key: "nonCoprime",
    label: "Lỗi không nguyên tố cùng nhau",
    equations: [
      { a: 1, m: 4 },
      { a: 3, m: 6 },
      { a: 2, m: 5 },
    ],
    description: "Minh họa phát hiện xung đột: gcd(4, 6) = 2 ≠ 1 nên điều kiện CRT chuẩn không thỏa",
  },
};

export function gcdNumber(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

export function modInverseBigInt(a: bigint, m: bigint): bigint | null {
  let oldR = ((a % m) + m) % m;
  let r = m;
  let oldS = ONE;
  let s = ZERO;

  while (r !== ZERO) {
    const q = oldR / r;
    const nextR = oldR - q * r;
    const nextS = oldS - q * s;
    oldR = r;
    r = nextR;
    oldS = s;
    s = nextS;
  }

  if (oldR !== ONE) return null;
  return ((oldS % m) + m) % m;
}

export function validateCrtEquations(
  rawList: Array<{ a: string; m: string }>
): CrtValidationResult {
  if (rawList.length < CRT_MIN_EQUATIONS || rawList.length > CRT_MAX_EQUATIONS) {
    return {
      valid: false,
      error: `Hệ cần từ ${CRT_MIN_EQUATIONS} đến ${CRT_MAX_EQUATIONS} phương trình đồng dư.`,
    };
  }

  const parsed: CrtEquationInput[] = [];
  for (let i = 0; i < rawList.length; i += 1) {
    const rawA = rawList[i].a.trim();
    const rawM = rawList[i].m.trim();
    if (!/^\d{1,3}$/.test(rawA)) {
      return {
        valid: false,
        error: `Phương trình #${i + 1}: a_${i + 1} phải là số nguyên trong [${CRT_MIN_A}, ${CRT_MAX_A}].`,
      };
    }
    if (!/^\d{1,2}$/.test(rawM)) {
      return {
        valid: false,
        error: `Phương trình #${i + 1}: m_${i + 1} phải là số nguyên trong [${CRT_MIN_M}, ${CRT_MAX_M}].`,
      };
    }
    const a = Number(rawA);
    const m = Number(rawM);
    if (!Number.isSafeInteger(a) || a < CRT_MIN_A || a > CRT_MAX_A) {
      return {
        valid: false,
        error: `Phương trình #${i + 1}: a_${i + 1} phải thuộc [${CRT_MIN_A}, ${CRT_MAX_A}].`,
      };
    }
    if (!Number.isSafeInteger(m) || m < CRT_MIN_M || m > CRT_MAX_M) {
      return {
        valid: false,
        error: `Phương trình #${i + 1}: m_${i + 1} phải thuộc [${CRT_MIN_M}, ${CRT_MAX_M}].`,
      };
    }
    parsed.push({ a, m });
  }

  return { valid: true, equations: parsed };
}

export function solveCrt(equations: CrtEquationInput[]): {
  ok: boolean;
  x?: bigint;
  M?: bigint;
  conflictPair?: [number, number];
} {
  for (let i = 0; i < equations.length; i += 1) {
    for (let j = i + 1; j < equations.length; j += 1) {
      if (gcdNumber(equations[i].m, equations[j].m) !== 1) {
        return { ok: false, conflictPair: [i, j] };
      }
    }
  }

  let M = ONE;
  for (const eq of equations) {
    M *= BigInt(eq.m);
  }

  let sum = ZERO;
  for (const eq of equations) {
    const mi = BigInt(eq.m);
    const Mi = M / mi;
    const yi = modInverseBigInt(Mi, mi);
    if (yi === null) {
      return { ok: false };
    }
    const ai = ((BigInt(eq.a) % mi) + mi) % mi;
    sum = (sum + ai * Mi * yi) % M;
  }

  return { ok: true, x: sum, M };
}

function clampCodeLine(line: number): number {
  return Math.max(1, Math.min(CRT_CODE_LINE_COUNT, line));
}

export function* generateCrtSteps(equations: CrtEquationInput[]): Generator<CrtStep> {
  if (
    equations.length < CRT_MIN_EQUATIONS ||
    equations.length > CRT_MAX_EQUATIONS ||
    equations.some(
      (eq) =>
        !Number.isSafeInteger(eq.a) ||
        eq.a < CRT_MIN_A ||
        eq.a > CRT_MAX_A ||
        !Number.isSafeInteger(eq.m) ||
        eq.m < CRT_MIN_M ||
        eq.m > CRT_MAX_M
    )
  ) {
    yield {
      stepIndex: 0,
      phase: "ERROR",
      equations: [],
      coprimeChecks: [],
      conflictPair: null,
      activePair: null,
      activeRowIndex: null,
      totalM: null,
      rows: [],
      runningSum: "0",
      finalX: null,
      isValidCoprime: false,
      message: `Lỗi đầu vào: cần ${CRT_MIN_EQUATIONS}..${CRT_MAX_EQUATIONS} phương trình với a ∈ [${CRT_MIN_A}, ${CRT_MAX_A}] và m ∈ [${CRT_MIN_M}, ${CRT_MAX_M}].`,
      codeLine: 1,
    };
    return;
  }

  const eqs = equations.map((e) => ({ ...e }));
  const coprimeChecks: CrtCoprimeCheck[] = [];
  const rows: CrtTermRow[] = eqs.map((eq, idx) => ({
    index: idx,
    aRaw: eq.a,
    aNorm: ((eq.a % eq.m) + eq.m) % eq.m,
    m: eq.m,
    Mi: "—",
    yi: "—",
    termProduct: "—",
    termModM: "—",
    computed: false,
    verifiedRem: null,
    verifiedOk: null,
  }));

  let stepIndex = 0;
  let totalMStr: string | null = null;
  let runningSum = ZERO;

  const snap = (
    phase: CrtPhase,
    activePair: [number, number] | null,
    conflictPair: [number, number] | null,
    activeRowIndex: number | null,
    finalX: string | null,
    isValidCoprime: boolean,
    message: string,
    codeLine: number
  ): CrtStep => {
    const step: CrtStep = {
      stepIndex,
      phase,
      equations: eqs.map((e) => ({ ...e })),
      coprimeChecks: coprimeChecks.map((c) => ({ ...c })),
      conflictPair,
      activePair,
      activeRowIndex,
      totalM: totalMStr,
      rows: rows.map((r) => ({ ...r })),
      runningSum: runningSum.toString(),
      finalX,
      isValidCoprime,
      message,
      codeLine: clampCodeLine(codeLine),
    };
    stepIndex += 1;
    return step;
  };

  yield snap(
    "INIT",
    null,
    null,
    null,
    null,
    true,
    `Khởi tạo hệ ${eqs.length} phương trình đồng dư. Bước 1: Kiểm tra mọi cặp modulo (m_i, m_j) có nguyên tố cùng nhau hay không.`,
    2
  );

  // Pairwise coprime check
  for (let i = 0; i < eqs.length; i += 1) {
    for (let j = i + 1; j < eqs.length; j += 1) {
      const mi = eqs[i].m;
      const mj = eqs[j].m;
      const g = gcdNumber(mi, mj);
      const ok = g === 1;
      coprimeChecks.push({ i, j, mi, mj, g, ok });

      if (!ok) {
        yield snap(
          "COPRIME_ERROR",
          [i, j],
          [i, j],
          null,
          null,
          false,
          `Xung đột cặp (m_${i + 1} = ${mi}, m_${j + 1} = ${mj}): gcd(${mi}, ${mj}) = ${g} ≠ 1! Định lý Số dư Trung Hoa chuẩn yêu cầu các modulo đôi một nguyên tố cùng nhau.`,
          5
        );
        return;
      }

      yield snap(
        "CHECK_COPRIME",
        [i, j],
        null,
        null,
        null,
        true,
        `Kiểm tra cặp (m_${i + 1} = ${mi}, m_${j + 1} = ${mj}): gcd(${mi}, ${mj}) = 1 ✓ Nguyên tố cùng nhau.`,
        5
      );
    }
  }

  // Compute product M
  let M = ONE;
  for (const eq of eqs) {
    M *= BigInt(eq.m);
  }
  totalMStr = M.toString();

  yield snap(
    "COMPUTE_M",
    null,
    null,
    null,
    null,
    true,
    `Tất cả ${coprimeChecks.length} cặp modulo đều nguyên tố cùng nhau! Tính tích M = ${eqs.map((e) => e.m).join(" × ")} = ${totalMStr}.`,
    10
  );

  // Compute each term
  for (let i = 0; i < eqs.length; i += 1) {
    const mi = BigInt(eqs[i].m);
    const Mi = M / mi;
    const yi = modInverseBigInt(Mi, mi);
    if (yi === null) {
      yield snap(
        "COPRIME_ERROR",
        null,
        null,
        i,
        null,
        false,
        `Không tìm thấy nghịch đảo modulo cho M_${i + 1} = ${Mi.toString()} theo mod ${eqs[i].m}.`,
        16
      );
      return;
    }

    const ai = BigInt(rows[i].aNorm);
    const termProduct = ai * Mi * yi;
    const termModM = termProduct % M;

    rows[i].Mi = Mi.toString();
    rows[i].yi = yi.toString();
    rows[i].termProduct = termProduct.toString();
    rows[i].termModM = termModM.toString();
    rows[i].computed = true;

    yield snap(
      "COMPUTE_TERM",
      null,
      null,
      i,
      null,
      true,
      `PT #${i + 1}: M_${i + 1} = ${totalMStr} / ${eqs[i].m} = ${Mi.toString()}; nghịch đảo y_${i + 1} = ${Mi.toString()}⁻¹ mod ${eqs[i].m} = ${yi.toString()} (vì ${(Mi * yi).toString()} ≡ 1 mod ${eqs[i].m}).`,
      16
    );

    const prevSum = runningSum;
    runningSum = (runningSum + termProduct) % M;

    yield snap(
      "ACCUMULATE",
      null,
      null,
      i,
      null,
      true,
      `Cộng hạng tử #${i + 1}: a_${i + 1}·M_${i + 1}·y_${i + 1} = ${rows[i].aNorm} × ${Mi.toString()} × ${yi.toString()} = ${termProduct.toString()}. Tổng mới: (${prevSum.toString()} + ${termProduct.toString()}) mod ${totalMStr} = ${runningSum.toString()}.`,
      18
    );
  }

  // Verify every congruence
  for (let i = 0; i < eqs.length; i += 1) {
    const rem = Number(runningSum % BigInt(eqs[i].m));
    rows[i].verifiedRem = rem;
    rows[i].verifiedOk = rem === rows[i].aNorm;
  }

  yield snap(
    "VERIFY",
    null,
    null,
    null,
    runningSum.toString(),
    true,
    `Kiểm chứng nghiệm x = ${runningSum.toString()} với cả ${eqs.length} phương trình: ${rows.map((r) => `${runningSum.toString()} mod ${r.m} = ${r.verifiedRem}`).join(" | ")} — khớp 100%!`,
    21
  );

  yield snap(
    "DONE",
    null,
    null,
    null,
    runningSum.toString(),
    true,
    `Hoàn tất CRT! Nghiệm nhỏ nhất không âm là x = ${runningSum.toString()} (mọi nghiệm có dạng x ≡ ${runningSum.toString()} (mod ${totalMStr})).`,
    21
  );
}
