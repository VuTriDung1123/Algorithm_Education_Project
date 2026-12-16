export type SieveCellState =
  | "UNMARKED"
  | "ACTIVE_PRIME"
  | "MARKING"
  | "COMPOSITE"
  | "PRIME";

export interface SieveCell {
  value: number;
  state: SieveCellState;
  eliminatedBy: number | null;
  colorIndex: number;
}

export interface SieveStep {
  stepIndex: number;
  n: number;
  cells: SieveCell[];
  currentP: number | null;
  currentMultiple: number | null;
  primesFound: number[];
  crossOutOps: number;
  isDone: boolean;
  message: string;
  codeLine: number;
}

export const SIEVE_MIN_N = 2;
export const SIEVE_MAX_N = 100;
export const SIEVE_MAX_STEPS = 800;

export function validateSieveInput(raw: string): {
  valid: boolean;
  n?: number;
  error?: string;
} {
  const t = raw.trim();
  if (!/^\d{1,3}$/.test(t)) {
    return {
      valid: false,
      error: `N phải là số nguyên trong đoạn [${SIEVE_MIN_N}, ${SIEVE_MAX_N}].`,
    };
  }
  const n = Number(t);
  if (!Number.isSafeInteger(n) || n < SIEVE_MIN_N || n > SIEVE_MAX_N) {
    return {
      valid: false,
      error: `N phải nằm trong đoạn [${SIEVE_MIN_N}, ${SIEVE_MAX_N}].`,
    };
  }
  return { valid: true, n };
}

export function computePrimesUpTo(n: number): number[] {
  if (!Number.isSafeInteger(n) || n < 2) return [];
  const isPrime = new Array<boolean>(n + 1).fill(true);
  isPrime[0] = false;
  isPrime[1] = false;
  for (let p = 2; p * p <= n; p++) {
    if (isPrime[p]) {
      for (let m = p * p; m <= n; m += p) {
        isPrime[m] = false;
      }
    }
  }
  const res: number[] = [];
  for (let i = 2; i <= n; i++) {
    if (isPrime[i]) res.push(i);
  }
  return res;
}

export function* generateSieveSteps(rawN: number): Generator<SieveStep> {
  if (!Number.isSafeInteger(rawN) || rawN < SIEVE_MIN_N || rawN > SIEVE_MAX_N) {
    yield {
      stepIndex: 0,
      n: 2,
      cells: [],
      currentP: null,
      currentMultiple: null,
      primesFound: [],
      crossOutOps: 0,
      isDone: true,
      message: `Lỗi đầu vào: N phải nằm trong [${SIEVE_MIN_N}, ${SIEVE_MAX_N}].`,
      codeLine: 1,
    };
    return;
  }

  const n = rawN;
  const cells: SieveCell[] = Array.from({ length: n - 1 }, (_, idx) => ({
    value: idx + 2,
    state: "UNMARKED",
    eliminatedBy: null,
    colorIndex: -1,
  }));

  const cloneCells = () => cells.map((c) => ({ ...c }));
  let stepIndex = 0;
  let crossOutOps = 0;
  let colorCounter = 0;
  const primesFound: number[] = [];

  yield {
    stepIndex: stepIndex++,
    n,
    cells: cloneCells(),
    currentP: null,
    currentMultiple: null,
    primesFound: [],
    crossOutOps: 0,
    isDone: false,
    message: `Khởi tạo bảng sàng từ 2 đến ${n}. Mọi số ban đầu đều giả định là số nguyên tố.`,
    codeLine: 2,
  };

  for (let p = 2; p * p <= n; p++) {
    const pIdx = p - 2;
    if (cells[pIdx].state === "COMPOSITE") continue;

    const myColor = colorCounter++;
    cells[pIdx].state = "ACTIVE_PRIME";
    cells[pIdx].colorIndex = myColor;
    primesFound.push(p);

    yield {
      stepIndex: stepIndex++,
      n,
      cells: cloneCells(),
      currentP: p,
      currentMultiple: null,
      primesFound: [...primesFound],
      crossOutOps,
      isDone: false,
      message: `Chọn số nguyên tố p = ${p}. Bắt đầu gạch các bội của ${p} từ p² = ${p * p} trở đi.`,
      codeLine: 6,
    };

    for (let m = p * p; m <= n; m += p) {
      const mIdx = m - 2;
      const alreadyComposite = cells[mIdx].state === "COMPOSITE";
      const prevElim = cells[mIdx].eliminatedBy;
      const prevColor = cells[mIdx].colorIndex;

      cells[mIdx].state = "MARKING";
      if (!alreadyComposite) {
        cells[mIdx].eliminatedBy = p;
        cells[mIdx].colorIndex = myColor;
      }
      crossOutOps += 1;

      yield {
        stepIndex: stepIndex++,
        n,
        cells: cloneCells(),
        currentP: p,
        currentMultiple: m,
        primesFound: [...primesFound],
        crossOutOps,
        isDone: false,
        message: alreadyComposite
          ? `Bội m = ${m} đã bị loại trước đó bởi p = ${prevElim}.`
          : `Gạch hợp số m = ${m} = ${p} × ${m / p} (loại bởi p = ${p}).`,
        codeLine: 8,
      };

      cells[mIdx].state = "COMPOSITE";
      if (alreadyComposite) {
        cells[mIdx].eliminatedBy = prevElim;
        cells[mIdx].colorIndex = prevColor;
      }
    }

    cells[pIdx].state = "PRIME";
  }

  // Mark all remaining unmarked numbers (> sqrt(n)) as confirmed primes
  for (let i = 0; i < cells.length; i++) {
    if (cells[i].state === "UNMARKED") {
      cells[i].state = "PRIME";
      primesFound.push(cells[i].value);
    }
  }

  yield {
    stepIndex: stepIndex++,
    n,
    cells: cloneCells(),
    currentP: null,
    currentMultiple: null,
    primesFound: [...primesFound],
    crossOutOps,
    isDone: true,
    message: `Hoàn tất Sàng Eratosthenes! Tìm được π(${n}) = ${primesFound.length} số nguyên tố trong ${crossOutOps} phép đánh dấu bội.`,
    codeLine: 17,
  };
}
