import {
  ArrayNode,
  DSAnimationStep,
  DSAuxiliary,
  MemoryState,
} from "./types";
import { FenwickCodeKey } from "./fenwickCode";

export const FENWICK_MIN_LEN = 2;
export const FENWICK_MAX_LEN = 12;
export const FENWICK_MIN_VAL = -999;
export const FENWICK_MAX_VAL = 999;

export const DEFAULT_FENWICK_ARRAY: readonly number[] = [
  3, 2, -1, 6, 5, 4, -3, 3,
];

export interface BitwiseInspectorState {
  currentI: number;
  lsb: number;
  nextI: number;
  direction: "UP" | "DOWN";
  currentBinary: string;
  negBinary: string;
  lsbBinary: string;
  nextBinary: string;
  lsbBitPosFromRight: number;
  formula: string;
  outOfBoundsNext: boolean;
}

export type FenwickRangePhase = "SUM_R" | "SUM_L_MINUS_1" | "SUBTRACT";

export interface FenwickStepMeta {
  code: FenwickCodeKey;
  baseArray: number[];
  bitArray: number[];
  inspector: BitwiseInspectorState | null;
  runningSum?: number | null;
  finalResult?: number | null;
  visitedBitIndices?: number[];
  visitedRIndices?: number[];
  visitedLIndices?: number[];
  rangePhase?: FenwickRangePhase | null;
  rangeBounds?: [number, number] | null;
  sumR?: number | null;
  sumLMinus1?: number | null;
  targetIndex?: number | null;
  delta?: number | null;
  activeBitIndex?: number | null;
  error?: boolean;
}

export function lowbit(i: number): number {
  return i & -i;
}

export function getResponsibilityRange(i: number): [number, number] {
  const lsb = lowbit(i);
  return [i - lsb + 1, i];
}

export function getBitWidthForLength(n: number): number {
  return n >= 16 ? 5 : 4;
}

export function toBinaryPadded(value: number, width = 4): string {
  if (value <= 0) {
    return "0".padStart(width, "0");
  }
  const raw = value.toString(2);
  return raw.length >= width ? raw : raw.padStart(width, "0");
}

export function getLowestSetBitPosFromRight(i: number): number {
  if (i <= 0) return -1;
  let pos = 0;
  let v = i;
  while ((v & 1) === 0) {
    v >>= 1;
    pos += 1;
  }
  return pos;
}

export function buildBitwiseInspector(
  currentI: number,
  n: number,
  direction: "UP" | "DOWN"
): BitwiseInspectorState {
  const width = getBitWidthForLength(n);
  const mask = (1 << width) - 1;
  const lsb = lowbit(currentI);
  const nextI = direction === "UP" ? currentI + lsb : currentI - lsb;
  const currentBinary = toBinaryPadded(currentI, width);
  const negBinary = ((-currentI) & mask).toString(2).padStart(width, "0");
  const lsbBinary = toBinaryPadded(lsb, width);
  const nextBinary = toBinaryPadded(Math.max(0, nextI), width);
  const lsbBitPosFromRight = getLowestSetBitPosFromRight(currentI);
  const op = direction === "UP" ? "+" : "-";
  const formula = `${currentI} ${op} (${currentI} & -${currentI}) = ${currentI} ${op} ${lsb} = ${nextI}`;
  const outOfBoundsNext = direction === "UP" ? nextI > n : nextI <= 0;

  return {
    currentI,
    lsb,
    nextI,
    direction,
    currentBinary,
    negBinary,
    lsbBinary,
    nextBinary,
    lsbBitPosFromRight,
    formula,
    outOfBoundsNext,
  };
}

export function isValidFenwickValue(value: number): boolean {
  return (
    Number.isSafeInteger(value) &&
    value >= FENWICK_MIN_VAL &&
    value <= FENWICK_MAX_VAL
  );
}

export function validateWorkingFenwickArray(arr: number[]): string | null {
  if (!Array.isArray(arr)) {
    return "Dữ liệu mảng không hợp lệ.";
  }
  if (arr.length < FENWICK_MIN_LEN || arr.length > FENWICK_MAX_LEN) {
    return `Độ dài mảng phải từ ${FENWICK_MIN_LEN} đến ${FENWICK_MAX_LEN} phần tử.`;
  }
  for (let i = 0; i < arr.length; i++) {
    if (!Number.isSafeInteger(arr[i])) {
      return `Phần tử A[${i + 1}] không phải số nguyên an toàn.`;
    }
  }
  return null;
}

export function validateFenwickArray(arr: number[]): string | null {
  const baseErr = validateWorkingFenwickArray(arr);
  if (baseErr) return baseErr;
  for (let i = 0; i < arr.length; i++) {
    if (!isValidFenwickValue(arr[i])) {
      return `Phần tử A[${i + 1}] phải là số nguyên trong đoạn [${FENWICK_MIN_VAL}, ${FENWICK_MAX_VAL}].`;
    }
  }
  return null;
}

export function parseFenwickArrayInput(raw: string): {
  values: number[] | null;
  error: string | null;
} {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return {
      values: null,
      error: `Vui lòng nhập từ ${FENWICK_MIN_LEN} đến ${FENWICK_MAX_LEN} số nguyên cách nhau bằng dấu phẩy.`,
    };
  }
  const tokens = trimmed.split(",").map((part) => part.trim());
  const parsed: number[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (!/^-?\d+$/.test(token)) {
      return {
        values: null,
        error: `Giá trị "${token || "(trống)"}" tại vị trí A[${i + 1}] không phải số nguyên hợp lệ.`,
      };
    }
    const num = Number(token);
    if (!isValidFenwickValue(num)) {
      return {
        values: null,
        error: `Giá trị ${token} vượt ngoài đoạn an toàn [${FENWICK_MIN_VAL}, ${FENWICK_MAX_VAL}].`,
      };
    }
    parsed.push(num);
  }
  const arrErr = validateFenwickArray(parsed);
  if (arrErr) {
    return { values: null, error: arrErr };
  }
  return { values: parsed, error: null };
}

export function validateFenwickIndex(idx: number, n: number): string | null {
  if (!Number.isSafeInteger(idx)) {
    return "Chỉ số idx phải là số nguyên hợp lệ.";
  }
  if (idx < 1 || idx > n) {
    return `Chỉ số idx phải nằm trong phạm vi 1-indexed [1, ${n}].`;
  }
  return null;
}

export function validateFenwickRange(
  ql: number,
  qr: number,
  n: number
): string | null {
  if (!Number.isSafeInteger(ql) || !Number.isSafeInteger(qr)) {
    return "Chỉ số L và R phải là số nguyên hợp lệ.";
  }
  if (ql < 1 || qr < 1 || ql > n || qr > n) {
    return `Chỉ số L và R phải nằm trong phạm vi 1-indexed [1, ${n}].`;
  }
  if (ql > qr) {
    return `Phải thỏa mãn 1 ≤ L ≤ R ≤ ${n} (hiện tại L = ${ql} > R = ${qr}).`;
  }
  return null;
}

/**
 * Computes 1-indexed Fenwick Tree array BIT[1..n] (BIT[0] = 0) in O(n).
 */
export function computeFenwickTree(arr: readonly number[]): number[] {
  const n = arr.length;
  const bit = Array.from({ length: n + 1 }, () => 0);
  for (let i = 1; i <= n; i++) {
    bit[i] += arr[i - 1];
    const parent = i + lowbit(i);
    if (parent <= n) {
      bit[parent] += bit[i];
    }
  }
  return bit;
}

function createOriginalNodes(
  values: readonly number[],
  states?: MemoryState[]
): ArrayNode[] {
  return values.map((val, zeroIdx) => {
    const oneIdx = zeroIdx + 1;
    return {
      id: `fw-a-${oneIdx}`,
      index: oneIdx,
      value: val,
      address: `A[${oneIdx}]`,
      state: states ? states[oneIdx] ?? "DEFAULT" : "DEFAULT",
      isVisible: true,
    };
  });
}

function createBitNodes(
  bitValues: readonly number[],
  n: number,
  states?: MemoryState[]
): ArrayNode[] {
  const width = getBitWidthForLength(n);
  const nodes: ArrayNode[] = [];
  for (let i = 1; i <= n; i++) {
    const lsb = lowbit(i);
    const [rangeStart, rangeEnd] = getResponsibilityRange(i);
    nodes.push({
      id: `fw-bit-${i}`,
      index: i,
      value: bitValues[i],
      address: `BIT[${i}]`,
      state: states ? states[i] ?? "DEFAULT" : "DEFAULT",
      isVisible: true,
      auxiliary: {
        lsb,
        rangeStart,
        rangeEnd,
        binary: toBinaryPadded(i, width),
        lsbBitPosFromRight: getLowestSetBitPosFromRight(i),
      },
    });
  }
  return nodes;
}

function cloneInspector(
  inspector: BitwiseInspectorState | null
): BitwiseInspectorState | null {
  return inspector ? { ...inspector } : null;
}

function makeStep(
  arr: readonly number[],
  aStates: MemoryState[],
  bit: readonly number[],
  bitStates: MemoryState[],
  message: string,
  codeLine: number,
  meta: FenwickStepMeta
): DSAnimationStep {
  const auxiliary: DSAuxiliary = {
    code: meta.code,
    baseArray: [...meta.baseArray],
    bitArray: [...meta.bitArray],
    inspector: cloneInspector(meta.inspector),
    runningSum: meta.runningSum ?? null,
    finalResult: meta.finalResult ?? null,
    visitedBitIndices: meta.visitedBitIndices ? [...meta.visitedBitIndices] : [],
    visitedRIndices: meta.visitedRIndices ? [...meta.visitedRIndices] : [],
    visitedLIndices: meta.visitedLIndices ? [...meta.visitedLIndices] : [],
    rangePhase: meta.rangePhase ?? null,
    rangeBounds: meta.rangeBounds ? [meta.rangeBounds[0], meta.rangeBounds[1]] : null,
    sumR: meta.sumR ?? null,
    sumLMinus1: meta.sumLMinus1 ?? null,
    targetIndex: meta.targetIndex ?? null,
    delta: meta.delta ?? null,
    activeBitIndex: meta.activeBitIndex ?? null,
    error: meta.error,
  };

  return {
    arrayState: createOriginalNodes(arr, aStates),
    secondArrayState: createBitNodes(bit, arr.length, bitStates),
    message,
    codeLine,
    auxiliary,
  };
}

export function createInitialFenwickState(arr: readonly number[]): {
  arrayState: ArrayNode[];
  secondArrayState: ArrayNode[];
  bitArray: number[];
} {
  const safeArr =
    validateWorkingFenwickArray([...arr]) === null
      ? [...arr]
      : [...DEFAULT_FENWICK_ARRAY];
  const bit = computeFenwickTree(safeArr);
  return {
    arrayState: createOriginalNodes(safeArr),
    secondArrayState: createBitNodes(bit, safeArr.length),
    bitArray: bit,
  };
}

export function* generateFenwickBuild(
  rawArray: readonly number[]
): Generator<DSAnimationStep> {
  const arr = [...rawArray];
  const err = validateFenwickArray(arr);
  if (err) {
    yield {
      arrayState: [],
      secondArrayState: [],
      message: `Lỗi dữ liệu: ${err}`,
      codeLine: 1,
      auxiliary: { code: "BUILD", baseArray: [], bitArray: [], error: true },
    };
    return;
  }

  const n = arr.length;
  const bit = Array.from({ length: n + 1 }, () => 0);
  const aStates: MemoryState[] = Array.from({ length: n + 1 }, () => "DEFAULT");
  const bitStates: MemoryState[] = Array.from({ length: n + 1 }, () => "DEFAULT");

  yield makeStep(
    arr,
    aStates,
    bit,
    bitStates,
    `Khởi tạo BIT[1..${n}] = 0. Xây dựng Fenwick Tree tuyến tính trong O(n) bằng cách cộng A[i] rồi đẩy tổng lên nút cha i + (i & -i).`,
    2,
    {
      code: "BUILD",
      baseArray: arr,
      bitArray: bit,
      inspector: null,
    }
  );

  for (let i = 1; i <= n; i++) {
    for (let k = 1; k <= n; k++) {
      aStates[k] = k < i ? "ACCESS" : "DEFAULT";
      bitStates[k] = k < i ? "ACCESS" : "DEFAULT";
    }

    bit[i] += arr[i - 1];
    aStates[i] = "SELECTED";
    bitStates[i] = "FOUND";
    const inspector = buildBitwiseInspector(i, n, "UP");

    yield makeStep(
      arr,
      aStates,
      bit,
      bitStates,
      `i = ${i}: cộng A[${i}] = ${arr[i - 1]} vào BIT[${i}] → BIT[${i}] = ${bit[i]} (phạm vi [${i - inspector.lsb + 1}..${i}]).`,
      4,
      {
        code: "BUILD",
        baseArray: arr,
        bitArray: bit,
        inspector,
        activeBitIndex: i,
        targetIndex: i,
      }
    );

    const parent = inspector.nextI;
    if (parent <= n) {
      const prevParentVal = bit[parent];
      bit[parent] += bit[i];
      bitStates[i] = "ACCESS";
      bitStates[parent] = "SHIFTING";

      yield makeStep(
        arr,
        aStates,
        bit,
        bitStates,
        `Đẩy tổng BIT[${i}] = ${bit[i]} lên nút cha trực tiếp parent = ${i} + (${i} & -${i}) = ${parent}: BIT[${parent}] = ${prevParentVal} + (${bit[i]}) = ${bit[parent]}.`,
        7,
        {
          code: "BUILD",
          baseArray: arr,
          bitArray: bit,
          inspector,
          activeBitIndex: parent,
          targetIndex: i,
        }
      );
    } else {
      bitStates[i] = "ACCESS";
      yield makeStep(
        arr,
        aStates,
        bit,
        bitStates,
        `Nút cha của i = ${i} là parent = ${i} + ${inspector.lsb} = ${parent} > n (${n}) → không đẩy lên tiếp.`,
        6,
        {
          code: "BUILD",
          baseArray: arr,
          bitArray: bit,
          inspector,
          activeBitIndex: i,
          targetIndex: i,
        }
      );
    }
  }

  yield makeStep(
    arr,
    Array.from({ length: n + 1 }, () => "DEFAULT"),
    bit,
    Array.from({ length: n + 1 }, () => "DEFAULT"),
    `Hoàn tất xây dựng Fenwick Tree (BIT[1..${n}]) trong O(n)! Mỗi ô BIT[i] lưu tổng đoạn [i - LSB(i) + 1 .. i].`,
    7,
    {
      code: "BUILD",
      baseArray: arr,
      bitArray: bit,
      inspector: null,
    }
  );
}

export function* generateFenwickPointAdd(
  rawArray: readonly number[],
  idx: number,
  delta: number
): Generator<DSAnimationStep> {
  const arr = [...rawArray];
  const arrErr = validateWorkingFenwickArray(arr);
  if (arrErr) {
    yield {
      arrayState: [],
      secondArrayState: [],
      message: `Lỗi dữ liệu: ${arrErr}`,
      codeLine: 1,
      auxiliary: { code: "UPDATE", baseArray: [], bitArray: [], error: true },
    };
    return;
  }

  const n = arr.length;
  const idxErr = validateFenwickIndex(idx, n);
  if (idxErr) {
    const snapshot = createInitialFenwickState(arr);
    yield {
      arrayState: snapshot.arrayState,
      secondArrayState: snapshot.secondArrayState,
      message: `Lỗi cập nhật: ${idxErr}`,
      codeLine: 1,
      auxiliary: {
        code: "UPDATE",
        baseArray: arr,
        bitArray: snapshot.bitArray,
        error: true,
      },
    };
    return;
  }

  if (!isValidFenwickValue(delta)) {
    const snapshot = createInitialFenwickState(arr);
    yield {
      arrayState: snapshot.arrayState,
      secondArrayState: snapshot.secondArrayState,
      message: `Giá trị delta phải là số nguyên trong đoạn [${FENWICK_MIN_VAL}, ${FENWICK_MAX_VAL}].`,
      codeLine: 1,
      auxiliary: {
        code: "UPDATE",
        baseArray: arr,
        bitArray: snapshot.bitArray,
        error: true,
      },
    };
    return;
  }

  const workingArr = [...arr];
  const bit = computeFenwickTree(workingArr);
  const oldVal = workingArr[idx - 1];
  const nextVal = oldVal + delta;
  if (!Number.isSafeInteger(nextVal)) {
    const snapshot = createInitialFenwickState(arr);
    yield {
      arrayState: snapshot.arrayState,
      secondArrayState: snapshot.secondArrayState,
      message: "Giá trị mới sau khi cộng vượt quá phạm vi số nguyên an toàn.",
      codeLine: 1,
      auxiliary: {
        code: "UPDATE",
        baseArray: arr,
        bitArray: snapshot.bitArray,
        error: true,
      },
    };
    return;
  }

  workingArr[idx - 1] = nextVal;
  const aStates: MemoryState[] = Array.from({ length: n + 1 }, () => "DEFAULT");
  const bitStates: MemoryState[] = Array.from({ length: n + 1 }, () => "DEFAULT");
  aStates[idx] = "FOUND";
  const visited: number[] = [];

  const deltaLabel = delta >= 0 ? `+${delta}` : `${delta}`;

  yield makeStep(
    workingArr,
    aStates,
    bit,
    bitStates,
    `Cập nhật A[${idx}]: ${oldVal} + (${deltaLabel}) = ${nextVal}. Bắt đầu nhảy lên từ i = ${idx} với bước nhảy i += i & -i.`,
    2,
    {
      code: "UPDATE",
      baseArray: workingArr,
      bitArray: bit,
      inspector: buildBitwiseInspector(idx, n, "UP"),
      visitedBitIndices: visited,
      targetIndex: idx,
      delta,
      activeBitIndex: idx,
    }
  );

  let i = idx;
  while (i <= n) {
    const inspector = buildBitwiseInspector(i, n, "UP");
    const [rangeStart, rangeEnd] = getResponsibilityRange(i);
    const prevBit = bit[i];
    bit[i] += delta;
    visited.push(i);

    for (let k = 1; k <= n; k++) {
      bitStates[k] = visited.includes(k) ? "ACCESS" : "DEFAULT";
    }
    bitStates[i] = "SHIFTING";

    yield makeStep(
      workingArr,
      aStates,
      bit,
      bitStates,
      `Cập nhật BIT[${i}] (phụ trách [${rangeStart}..${rangeEnd}] chứa ${idx}): ${prevBit} + (${deltaLabel}) = ${bit[i]}.`,
      5,
      {
        code: "UPDATE",
        baseArray: workingArr,
        bitArray: bit,
        inspector,
        visitedBitIndices: visited,
        targetIndex: idx,
        delta,
        activeBitIndex: i,
      }
    );

    bitStates[i] = "FOUND";
    yield makeStep(
      workingArr,
      aStates,
      bit,
      bitStates,
      `Nhảy lên nút cha: i = ${i} + (${i} & -${i}) = ${i} + ${inspector.lsb} = ${inspector.nextI}${
        inspector.outOfBoundsNext ? ` > ${n} → dừng vòng lặp.` : "."
      }`,
      6,
      {
        code: "UPDATE",
        baseArray: workingArr,
        bitArray: bit,
        inspector,
        visitedBitIndices: visited,
        targetIndex: idx,
        delta,
        activeBitIndex: i,
      }
    );

    i = inspector.nextI;
  }

  for (let k = 1; k <= n; k++) {
    bitStates[k] = visited.includes(k) ? "FOUND" : "DEFAULT";
  }

  yield makeStep(
    workingArr,
    aStates,
    bit,
    bitStates,
    `Hoàn tất Point Add(idx=${idx}, delta=${deltaLabel}) trong O(log n)! Đã cập nhật ${visited.length} nút BIT: ${visited
      .map((k) => `BIT[${k}]`)
      .join(" → ")}.`,
    6,
    {
      code: "UPDATE",
      baseArray: workingArr,
      bitArray: bit,
      inspector: null,
      visitedBitIndices: visited,
      targetIndex: idx,
      delta,
      activeBitIndex: null,
    }
  );
}

export function* generateFenwickPrefixSum(
  rawArray: readonly number[],
  idx: number
): Generator<DSAnimationStep> {
  const arr = [...rawArray];
  const arrErr = validateWorkingFenwickArray(arr);
  if (arrErr) {
    yield {
      arrayState: [],
      secondArrayState: [],
      message: `Lỗi dữ liệu: ${arrErr}`,
      codeLine: 1,
      auxiliary: { code: "PREFIX_SUM", baseArray: [], bitArray: [], error: true },
    };
    return;
  }

  const n = arr.length;
  const idxErr = validateFenwickIndex(idx, n);
  if (idxErr) {
    const snapshot = createInitialFenwickState(arr);
    yield {
      arrayState: snapshot.arrayState,
      secondArrayState: snapshot.secondArrayState,
      message: `Lỗi truy vấn: ${idxErr}`,
      codeLine: 1,
      auxiliary: {
        code: "PREFIX_SUM",
        baseArray: arr,
        bitArray: snapshot.bitArray,
        error: true,
      },
    };
    return;
  }

  const bit = computeFenwickTree(arr);
  const aStates: MemoryState[] = Array.from({ length: n + 1 }, (_, k) =>
    k >= 1 && k <= idx ? "SELECTED" : "DEFAULT"
  );
  const bitStates: MemoryState[] = Array.from({ length: n + 1 }, () => "DEFAULT");
  const visited: number[] = [];
  let sum = 0;

  yield makeStep(
    arr,
    aStates,
    bit,
    bitStates,
    `Bắt đầu tính tổng tiền tố prefixSum(${idx}) = A[1] + ... + A[${idx}]. Khởi tạo sum = 0, i = ${idx}.`,
    2,
    {
      code: "PREFIX_SUM",
      baseArray: arr,
      bitArray: bit,
      inspector: buildBitwiseInspector(idx, n, "DOWN"),
      runningSum: sum,
      visitedBitIndices: visited,
      targetIndex: idx,
      activeBitIndex: idx,
    }
  );

  let i = idx;
  while (i > 0) {
    const inspector = buildBitwiseInspector(i, n, "DOWN");
    const [rangeStart, rangeEnd] = getResponsibilityRange(i);
    sum += bit[i];
    visited.push(i);

    for (let k = 1; k <= n; k++) {
      bitStates[k] = visited.includes(k) ? "ACCESS" : "DEFAULT";
    }
    bitStates[i] = "FOUND";
    for (let k = rangeStart; k <= rangeEnd; k++) {
      aStates[k] = "FOUND";
    }

    yield makeStep(
      arr,
      aStates,
      bit,
      bitStates,
      `Cộng BIT[${i}] = ${bit[i]} (bao phủ đoạn [${rangeStart}..${rangeEnd}]) → sum = ${sum}.`,
      5,
      {
        code: "PREFIX_SUM",
        baseArray: arr,
        bitArray: bit,
        inspector,
        runningSum: sum,
        visitedBitIndices: visited,
        targetIndex: idx,
        activeBitIndex: i,
      }
    );

    yield makeStep(
      arr,
      aStates,
      bit,
      bitStates,
      `Tắt bit 1 thấp nhất: i = ${i} - (${i} & -${i}) = ${i} - ${inspector.lsb} = ${inspector.nextI}${
        inspector.outOfBoundsNext ? " → kết thúc vòng lặp." : "."
      }`,
      6,
      {
        code: "PREFIX_SUM",
        baseArray: arr,
        bitArray: bit,
        inspector,
        runningSum: sum,
        visitedBitIndices: visited,
        targetIndex: idx,
        activeBitIndex: i,
      }
    );

    for (let k = rangeStart; k <= rangeEnd; k++) {
      aStates[k] = "ACCESS";
    }
    i = inspector.nextI;
  }

  for (let k = 1; k <= n; k++) {
    aStates[k] = k <= idx ? "FOUND" : "DEFAULT";
    bitStates[k] = visited.includes(k) ? "FOUND" : "DEFAULT";
  }

  yield makeStep(
    arr,
    aStates,
    bit,
    bitStates,
    `Hoàn tất prefixSum(${idx}) = ${sum} trong O(log n) từ ${visited.length} nút: ${visited
      .map((k) => `BIT[${k}]`)
      .join(" + ")}.`,
    6,
    {
      code: "PREFIX_SUM",
      baseArray: arr,
      bitArray: bit,
      inspector: null,
      runningSum: sum,
      finalResult: sum,
      visitedBitIndices: visited,
      targetIndex: idx,
      activeBitIndex: null,
    }
  );
}

export function* generateFenwickRangeSum(
  rawArray: readonly number[],
  ql: number,
  qr: number
): Generator<DSAnimationStep> {
  const arr = [...rawArray];
  const arrErr = validateWorkingFenwickArray(arr);
  if (arrErr) {
    yield {
      arrayState: [],
      secondArrayState: [],
      message: `Lỗi dữ liệu: ${arrErr}`,
      codeLine: 1,
      auxiliary: { code: "RANGE_SUM", baseArray: [], bitArray: [], error: true },
    };
    return;
  }

  const n = arr.length;
  const rangeErr = validateFenwickRange(ql, qr, n);
  if (rangeErr) {
    const snapshot = createInitialFenwickState(arr);
    yield {
      arrayState: snapshot.arrayState,
      secondArrayState: snapshot.secondArrayState,
      message: `Lỗi truy vấn: ${rangeErr}`,
      codeLine: 1,
      auxiliary: {
        code: "RANGE_SUM",
        baseArray: arr,
        bitArray: snapshot.bitArray,
        error: true,
      },
    };
    return;
  }

  const bit = computeFenwickTree(arr);
  const aStates: MemoryState[] = Array.from({ length: n + 1 }, (_, k) =>
    k >= ql && k <= qr ? "SELECTED" : "DEFAULT"
  );
  const bitStates: MemoryState[] = Array.from({ length: n + 1 }, () => "DEFAULT");

  yield makeStep(
    arr,
    aStates,
    bit,
    bitStates,
    `Bắt đầu truy vấn tổng đoạn [${ql}..${qr}] = prefixSum(${qr}) - prefixSum(${ql - 1}).`,
    1,
    {
      code: "RANGE_SUM",
      baseArray: arr,
      bitArray: bit,
      inspector: buildBitwiseInspector(qr, n, "DOWN"),
      rangePhase: "SUM_R",
      rangeBounds: [ql, qr],
      sumR: 0,
      sumLMinus1: ql === 1 ? 0 : null,
      activeBitIndex: qr,
    }
  );

  // Phase 1: prefixSum(R)
  let sumR = 0;
  const visitedR: number[] = [];
  let i = qr;
  while (i > 0) {
    const inspector = buildBitwiseInspector(i, n, "DOWN");
    const [rangeStart, rangeEnd] = getResponsibilityRange(i);
    sumR += bit[i];
    visitedR.push(i);

    for (let k = 1; k <= n; k++) {
      bitStates[k] = visitedR.includes(k) ? "ACCESS" : "DEFAULT";
    }
    bitStates[i] = "FOUND";
    for (let k = rangeStart; k <= rangeEnd; k++) {
      aStates[k] = "FOUND";
    }

    yield makeStep(
      arr,
      aStates,
      bit,
      bitStates,
      `[Bước 1/2 — prefixSum(${qr})] Cộng BIT[${i}] = ${bit[i]} (đoạn [${rangeStart}..${rangeEnd}]) → sumR = ${sumR}. Nhảy xuống ${i} - ${inspector.lsb} = ${inspector.nextI}.`,
      2,
      {
        code: "RANGE_SUM",
        baseArray: arr,
        bitArray: bit,
        inspector,
        runningSum: sumR,
        visitedBitIndices: visitedR,
        visitedRIndices: visitedR,
        rangePhase: "SUM_R",
        rangeBounds: [ql, qr],
        sumR,
        sumLMinus1: ql === 1 ? 0 : null,
        activeBitIndex: i,
      }
    );

    for (let k = rangeStart; k <= rangeEnd; k++) {
      aStates[k] = "ACCESS";
    }
    i = inspector.nextI;
  }

  if (ql === 1) {
    for (let k = 1; k <= n; k++) {
      aStates[k] = k <= qr ? "FOUND" : "DEFAULT";
      bitStates[k] = visitedR.includes(k) ? "FOUND" : "DEFAULT";
    }
    yield makeStep(
      arr,
      aStates,
      bit,
      bitStates,
      `Vì L = 1 nên prefixSum(0) = 0. Kết quả tổng đoạn [1..${qr}] = sumR = ${sumR}!`,
      4,
      {
        code: "RANGE_SUM",
        baseArray: arr,
        bitArray: bit,
        inspector: null,
        runningSum: sumR,
        finalResult: sumR,
        visitedBitIndices: visitedR,
        visitedRIndices: visitedR,
        visitedLIndices: [],
        rangePhase: "SUBTRACT",
        rangeBounds: [ql, qr],
        sumR,
        sumLMinus1: 0,
        activeBitIndex: null,
      }
    );
    return;
  }

  // Phase 2: prefixSum(L - 1)
  let sumLMinus1 = 0;
  const visitedL: number[] = [];
  i = ql - 1;
  while (i > 0) {
    const inspector = buildBitwiseInspector(i, n, "DOWN");
    const [rangeStart, rangeEnd] = getResponsibilityRange(i);
    sumLMinus1 += bit[i];
    visitedL.push(i);

    for (let k = 1; k <= n; k++) {
      if (visitedL.includes(k)) {
        bitStates[k] = "SHIFTING";
      } else if (visitedR.includes(k)) {
        bitStates[k] = "ACCESS";
      } else {
        bitStates[k] = "DEFAULT";
      }
    }
    bitStates[i] = "SELECTED";
    for (let k = rangeStart; k <= rangeEnd; k++) {
      aStates[k] = "DELETED";
    }

    yield makeStep(
      arr,
      aStates,
      bit,
      bitStates,
      `[Bước 2/2 — prefixSum(${ql - 1})] Cộng BIT[${i}] = ${bit[i]} (đoạn [${rangeStart}..${rangeEnd}]) → sum(1..${ql - 1}) = ${sumLMinus1}. Nhảy xuống ${i} - ${inspector.lsb} = ${inspector.nextI}.`,
      5,
      {
        code: "RANGE_SUM",
        baseArray: arr,
        bitArray: bit,
        inspector,
        runningSum: sumLMinus1,
        visitedBitIndices: visitedL,
        visitedRIndices: visitedR,
        visitedLIndices: visitedL,
        rangePhase: "SUM_L_MINUS_1",
        rangeBounds: [ql, qr],
        sumR,
        sumLMinus1,
        activeBitIndex: i,
      }
    );

    i = inspector.nextI;
  }

  // Phase 3: Final subtraction
  const finalResult = sumR - sumLMinus1;
  for (let k = 1; k <= n; k++) {
    if (k >= ql && k <= qr) {
      aStates[k] = "FOUND";
    } else if (k < ql) {
      aStates[k] = "DELETED";
    } else {
      aStates[k] = "DEFAULT";
    }

    const inR = visitedR.includes(k);
    const inL = visitedL.includes(k);
    if (inR && inL) {
      bitStates[k] = "ACCESS";
    } else if (inR) {
      bitStates[k] = "FOUND";
    } else if (inL) {
      bitStates[k] = "SHIFTING";
    } else {
      bitStates[k] = "DEFAULT";
    }
  }

  yield makeStep(
    arr,
    aStates,
    bit,
    bitStates,
    `Hoàn tất tổng đoạn [${ql}..${qr}]: prefixSum(${qr}) - prefixSum(${ql - 1}) = ${sumR} - ${sumLMinus1} = ${finalResult}!`,
    6,
    {
      code: "RANGE_SUM",
      baseArray: arr,
      bitArray: bit,
      inspector: null,
      runningSum: finalResult,
      finalResult,
      visitedBitIndices: [...visitedR, ...visitedL],
      visitedRIndices: visitedR,
      visitedLIndices: visitedL,
      rangePhase: "SUBTRACT",
      rangeBounds: [ql, qr],
      sumR,
      sumLMinus1,
      activeBitIndex: null,
    }
  );
}
