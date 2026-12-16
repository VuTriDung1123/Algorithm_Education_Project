export type Matrix = number[][];
export type StrassenSize = 2 | 4;
export type QuadrantId = "11" | "12" | "21" | "22";
export type ProductId = "M1" | "M2" | "M3" | "M4" | "M5" | "M6" | "M7";
export type StrassenPresetKey = "basic2x2" | "signed2x2" | "block4x4" | "signed4x4";

export type StrassenPhase =
  | "PARTITION"
  | "PREPARE_PRODUCT"
  | "COMPUTE_PRODUCT"
  | "COMBINE_QUADRANT"
  | "DONE"
  | "ERROR";

export type ProductStatus = "PENDING" | "PREPARING" | "COMPUTED" | "COMBINING";

export interface SubProductDetail {
  id: ProductId;
  formula: string;
  value: number;
}

export interface StrassenProductState {
  id: ProductId;
  formula: string;
  leftLabel: string;
  rightLabel: string;
  aQuadrants: QuadrantId[];
  bQuadrants: QuadrantId[];
  leftValue: Matrix | null;
  rightValue: Matrix | null;
  result: Matrix | null;
  status: ProductStatus;
  combineSign: 1 | -1 | null;
  scalarMultsUsed: number;
  subProducts: SubProductDetail[] | null;
}

export interface StrassenStep {
  stepIndex: number;
  phase: StrassenPhase;
  size: StrassenSize;
  matrixA: Matrix;
  matrixB: Matrix;
  matrixC: (number | null)[][];
  activeProduct: ProductId | null;
  activeAQuadrants: QuadrantId[];
  activeBQuadrants: QuadrantId[];
  activeCQuadrant: QuadrantId | null;
  activeCombineFormula: string | null;
  completedCQuadrants: QuadrantId[];
  products: StrassenProductState[];
  strassenMults: number;
  standardMults: number;
  additionsCount: number;
  verifiedEqual: boolean | null;
  message: string;
  codeLine: number;
}

export interface StrassenPreset {
  key: StrassenPresetKey;
  label: string;
  size: StrassenSize;
  description: string;
  matrixA: Matrix;
  matrixB: Matrix;
}

export interface StrassenValidationResult {
  valid: boolean;
  size?: StrassenSize;
  error?: string;
}

export const STRASSEN_MIN_VAL = -99;
export const STRASSEN_MAX_VAL = 99;
export const STRASSEN_MAX_STEPS = 100;

export const STRASSEN_PRESETS: Record<StrassenPresetKey, StrassenPreset> = {
  basic2x2: {
    key: "basic2x2",
    label: "2×2 Cơ bản",
    size: 2,
    description: "7 phép nhân vô hướng M1..M7 thay vì 8 phép nhân truyền thống",
    matrixA: [
      [1, 3],
      [7, 5],
    ],
    matrixB: [
      [6, 8],
      [4, 2],
    ],
  },
  signed2x2: {
    key: "signed2x2",
    label: "2×2 Có số âm",
    size: 2,
    description: "Ma trận 2×2 với phần tử âm dương đan xen",
    matrixA: [
      [4, -2],
      [3, 5],
    ],
    matrixB: [
      [-1, 6],
      [2, -3],
    ],
  },
  block4x4: {
    key: "block4x4",
    label: "4×4 Chia khối",
    size: 4,
    description: "Chia 4 khối 2×2 — chỉ 49 phép nhân vô hướng thay vì 64",
    matrixA: [
      [1, 2, 3, 4],
      [5, 6, 7, 8],
      [2, 1, 0, 3],
      [4, 0, 2, 1],
    ],
    matrixB: [
      [2, 0, 1, 3],
      [1, 2, 0, 1],
      [3, 1, 2, 0],
      [0, 2, 1, 2],
    ],
  },
  signed4x4: {
    key: "signed4x4",
    label: "4×4 Hỗn hợp (±)",
    size: 4,
    description: "Ma trận 4×4 gồm cả số âm và số dương",
    matrixA: [
      [3, -1, 2, 4],
      [0, 5, -2, 1],
      [-3, 2, 4, -1],
      [2, -4, 1, 3],
    ],
    matrixB: [
      [1, 2, -1, 3],
      [-2, 0, 4, 1],
      [3, -1, 2, -2],
      [0, 3, -2, 1],
    ],
  },
};

export function cloneMatrix(m: Matrix): Matrix {
  return m.map((row) => [...row]);
}

function cloneNullableMatrix(m: (number | null)[][]): (number | null)[][] {
  return m.map((row) => [...row]);
}

function cloneProductState(p: StrassenProductState): StrassenProductState {
  return {
    id: p.id,
    formula: p.formula,
    leftLabel: p.leftLabel,
    rightLabel: p.rightLabel,
    aQuadrants: [...p.aQuadrants],
    bQuadrants: [...p.bQuadrants],
    leftValue: p.leftValue ? cloneMatrix(p.leftValue) : null,
    rightValue: p.rightValue ? cloneMatrix(p.rightValue) : null,
    result: p.result ? cloneMatrix(p.result) : null,
    status: p.status,
    combineSign: p.combineSign,
    scalarMultsUsed: p.scalarMultsUsed,
    subProducts: p.subProducts
      ? p.subProducts.map((sp) => ({
          id: sp.id,
          formula: sp.formula,
          value: sp.value,
        }))
      : null,
  };
}

export function validateStrassenInput(
  A: Matrix,
  B: Matrix
): StrassenValidationResult {
  if (!Array.isArray(A) || !Array.isArray(B)) {
    return { valid: false, error: "Ma trận A và B phải là mảng 2 chiều hợp lệ." };
  }

  const n = A.length;
  if (n !== 2 && n !== 4) {
    return {
      valid: false,
      error: "Strassen Visualizer chỉ hỗ trợ ma trận vuông kích thước 2×2 hoặc 4×4.",
    };
  }

  if (B.length !== n) {
    return {
      valid: false,
      error: `Ma trận A (${n}×${n}) và B (${B.length}×...) phải có cùng kích thước.`,
    };
  }

  for (let r = 0; r < n; r++) {
    if (!Array.isArray(A[r]) || A[r].length !== n) {
      return {
        valid: false,
        error: `Hàng ${r + 1} của ma trận A không đủ ${n} phần tử.`,
      };
    }
    if (!Array.isArray(B[r]) || B[r].length !== n) {
      return {
        valid: false,
        error: `Hàng ${r + 1} của ma trận B không đủ ${n} phần tử.`,
      };
    }
    for (let c = 0; c < n; c++) {
      const aVal = A[r][c];
      const bVal = B[r][c];
      if (
        !Number.isSafeInteger(aVal) ||
        aVal < STRASSEN_MIN_VAL ||
        aVal > STRASSEN_MAX_VAL
      ) {
        return {
          valid: false,
          error: `Phần tử A[${r + 1}][${c + 1}] phải là số nguyên trong đoạn [${STRASSEN_MIN_VAL}, ${STRASSEN_MAX_VAL}].`,
        };
      }
      if (
        !Number.isSafeInteger(bVal) ||
        bVal < STRASSEN_MIN_VAL ||
        bVal > STRASSEN_MAX_VAL
      ) {
        return {
          valid: false,
          error: `Phần tử B[${r + 1}][${c + 1}] phải là số nguyên trong đoạn [${STRASSEN_MIN_VAL}, ${STRASSEN_MAX_VAL}].`,
        };
      }
    }
  }

  return { valid: true, size: n };
}

export function addMatrices(X: Matrix, Y: Matrix): Matrix {
  const n = X.length;
  return Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (_, c) => X[r][c] + Y[r][c])
  );
}

export function subMatrices(X: Matrix, Y: Matrix): Matrix {
  const n = X.length;
  return Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (_, c) => X[r][c] - Y[r][c])
  );
}

export function splitQuadrants(M: Matrix): Record<QuadrantId, Matrix> {
  const half = M.length / 2;
  const sliceBlock = (rowStart: number, colStart: number): Matrix =>
    Array.from({ length: half }, (_, r) =>
      Array.from({ length: half }, (_, c) => M[rowStart + r][colStart + c])
    );

  return {
    "11": sliceBlock(0, 0),
    "12": sliceBlock(0, half),
    "21": sliceBlock(half, 0),
    "22": sliceBlock(half, half),
  };
}

export function combineQuadrants(
  C11: Matrix,
  C12: Matrix,
  C21: Matrix,
  C22: Matrix
): Matrix {
  const half = C11.length;
  const n = half * 2;
  const result: Matrix = Array.from({ length: n }, () => Array<number>(n).fill(0));
  for (let r = 0; r < half; r++) {
    for (let c = 0; c < half; c++) {
      result[r][c] = C11[r][c];
      result[r][c + half] = C12[r][c];
      result[r + half][c] = C21[r][c];
      result[r + half][c + half] = C22[r][c];
    }
  }
  return result;
}

export function standardMatrixMultiply(A: Matrix, B: Matrix): Matrix {
  const n = A.length;
  const C: Matrix = Array.from({ length: n }, () => Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      let sum = 0;
      for (let k = 0; k < n; k++) {
        sum += A[i][k] * B[k][j];
      }
      C[i][j] = sum;
    }
  }
  return C;
}

export function matricesEqual(X: Matrix, Y: Matrix): boolean {
  if (X.length !== Y.length) return false;
  for (let r = 0; r < X.length; r++) {
    if (X[r].length !== Y[r].length) return false;
    for (let c = 0; c < X[r].length; c++) {
      if (X[r][c] !== Y[r][c]) return false;
    }
  }
  return true;
}

export interface RecursiveStrassenResult {
  result: Matrix;
  scalarMults: number;
  additions: number;
  subProducts: SubProductDetail[] | null;
}

/**
 * Pure recursive Strassen implementation for n = 2^k (1, 2, 4, ...).
 * Counts exact scalar multiplications (7^k) and scalar additions/subtractions.
 */
export function strassenMultiply(A: Matrix, B: Matrix): RecursiveStrassenResult {
  const n = A.length;
  if (n === 1) {
    return {
      result: [[A[0][0] * B[0][0]]],
      scalarMults: 1,
      additions: 0,
      subProducts: null,
    };
  }

  const qA = splitQuadrants(A);
  const qB = splitQuadrants(B);
  const half = n / 2;
  const blockOps = half * half;

  const s1 = addMatrices(qA["11"], qA["22"]);
  const s2 = addMatrices(qB["11"], qB["22"]);
  const s3 = addMatrices(qA["21"], qA["22"]);
  const s4 = subMatrices(qB["12"], qB["22"]);
  const s5 = subMatrices(qB["21"], qB["11"]);
  const s6 = addMatrices(qA["11"], qA["12"]);
  const s7 = subMatrices(qA["21"], qA["11"]);
  const s8 = addMatrices(qB["11"], qB["12"]);
  const s9 = subMatrices(qA["12"], qA["22"]);
  const s10 = addMatrices(qB["21"], qB["22"]);

  const r1 = strassenMultiply(s1, s2);
  const r2 = strassenMultiply(s3, qB["11"]);
  const r3 = strassenMultiply(qA["11"], s4);
  const r4 = strassenMultiply(qA["22"], s5);
  const r5 = strassenMultiply(s6, qB["22"]);
  const r6 = strassenMultiply(s7, s8);
  const r7 = strassenMultiply(s9, s10);

  const C11 = addMatrices(subMatrices(addMatrices(r1.result, r4.result), r5.result), r7.result);
  const C12 = addMatrices(r3.result, r5.result);
  const C21 = addMatrices(r2.result, r4.result);
  const C22 = addMatrices(addMatrices(subMatrices(r1.result, r2.result), r3.result), r6.result);

  const totalScalarMults =
    r1.scalarMults +
    r2.scalarMults +
    r3.scalarMults +
    r4.scalarMults +
    r5.scalarMults +
    r6.scalarMults +
    r7.scalarMults;

  // 10 block additions/subtractions before recursion + 8 block additions/subtractions to assemble C = 18 block ops
  const totalAdditions =
    18 * blockOps +
    r1.additions +
    r2.additions +
    r3.additions +
    r4.additions +
    r5.additions +
    r6.additions +
    r7.additions;

  const subProducts: SubProductDetail[] | null =
    n === 2
      ? [
          { id: "M1", formula: "(a11+a22)(b11+b22)", value: r1.result[0][0] },
          { id: "M2", formula: "(a21+a22)b11", value: r2.result[0][0] },
          { id: "M3", formula: "a11(b12-b22)", value: r3.result[0][0] },
          { id: "M4", formula: "a22(b21-b11)", value: r4.result[0][0] },
          { id: "M5", formula: "(a11+a12)b22", value: r5.result[0][0] },
          { id: "M6", formula: "(a21-a11)(b11+b12)", value: r6.result[0][0] },
          { id: "M7", formula: "(a12-a22)(b21+b22)", value: r7.result[0][0] },
        ]
      : null;

  return {
    result: combineQuadrants(C11, C12, C21, C22),
    scalarMults: totalScalarMults,
    additions: totalAdditions,
    subProducts,
  };
}

export function generateRandomMatrix(size: StrassenSize): Matrix {
  return Array.from({ length: size }, () =>
    Array.from({ length: size }, () => Math.floor(Math.random() * 19) - 9)
  );
}

export function getCellQuadrant(
  row: number,
  col: number,
  size: StrassenSize
): QuadrantId {
  const half = size / 2;
  const rBit = row < half ? "1" : "2";
  const cBit = col < half ? "1" : "2";
  return `${rBit}${cBit}` as QuadrantId;
}

interface ProductSpec {
  id: ProductId;
  formula: string;
  leftLabel: string;
  rightLabel: string;
  aQuadrants: QuadrantId[];
  bQuadrants: QuadrantId[];
  codeLine: number;
  prepareBlockAdds: number;
  computeLeft: (qA: Record<QuadrantId, Matrix>) => Matrix;
  computeRight: (qB: Record<QuadrantId, Matrix>) => Matrix;
}

const PRODUCT_SPECS: ProductSpec[] = [
  {
    id: "M1",
    formula: "(A11 + A22)(B11 + B22)",
    leftLabel: "A11 + A22",
    rightLabel: "B11 + B22",
    aQuadrants: ["11", "22"],
    bQuadrants: ["11", "22"],
    codeLine: 8,
    prepareBlockAdds: 2,
    computeLeft: (qA) => addMatrices(qA["11"], qA["22"]),
    computeRight: (qB) => addMatrices(qB["11"], qB["22"]),
  },
  {
    id: "M2",
    formula: "(A21 + A22)B11",
    leftLabel: "A21 + A22",
    rightLabel: "B11",
    aQuadrants: ["21", "22"],
    bQuadrants: ["11"],
    codeLine: 9,
    prepareBlockAdds: 1,
    computeLeft: (qA) => addMatrices(qA["21"], qA["22"]),
    computeRight: (qB) => cloneMatrix(qB["11"]),
  },
  {
    id: "M3",
    formula: "A11(B12 − B22)",
    leftLabel: "A11",
    rightLabel: "B12 − B22",
    aQuadrants: ["11"],
    bQuadrants: ["12", "22"],
    codeLine: 10,
    prepareBlockAdds: 1,
    computeLeft: (qA) => cloneMatrix(qA["11"]),
    computeRight: (qB) => subMatrices(qB["12"], qB["22"]),
  },
  {
    id: "M4",
    formula: "A22(B21 − B11)",
    leftLabel: "A22",
    rightLabel: "B21 − B11",
    aQuadrants: ["22"],
    bQuadrants: ["21", "11"],
    codeLine: 11,
    prepareBlockAdds: 1,
    computeLeft: (qA) => cloneMatrix(qA["22"]),
    computeRight: (qB) => subMatrices(qB["21"], qB["11"]),
  },
  {
    id: "M5",
    formula: "(A11 + A12)B22",
    leftLabel: "A11 + A12",
    rightLabel: "B22",
    aQuadrants: ["11", "12"],
    bQuadrants: ["22"],
    codeLine: 12,
    prepareBlockAdds: 1,
    computeLeft: (qA) => addMatrices(qA["11"], qA["12"]),
    computeRight: (qB) => cloneMatrix(qB["22"]),
  },
  {
    id: "M6",
    formula: "(A21 − A11)(B11 + B12)",
    leftLabel: "A21 − A11",
    rightLabel: "B11 + B12",
    aQuadrants: ["21", "11"],
    bQuadrants: ["11", "12"],
    codeLine: 13,
    prepareBlockAdds: 2,
    computeLeft: (qA) => subMatrices(qA["21"], qA["11"]),
    computeRight: (qB) => addMatrices(qB["11"], qB["12"]),
  },
  {
    id: "M7",
    formula: "(A12 − A22)(B21 + B22)",
    leftLabel: "A12 − A22",
    rightLabel: "B21 + B22",
    aQuadrants: ["12", "22"],
    bQuadrants: ["21", "22"],
    codeLine: 14,
    prepareBlockAdds: 2,
    computeLeft: (qA) => subMatrices(qA["12"], qA["22"]),
    computeRight: (qB) => addMatrices(qB["21"], qB["22"]),
  },
];

interface CombineSpec {
  quadrant: QuadrantId;
  formula: string;
  terms: { id: ProductId; sign: 1 | -1 }[];
  codeLine: number;
  blockAdds: number;
}

const COMBINE_SPECS: CombineSpec[] = [
  {
    quadrant: "11",
    formula: "C11 = M1 + M4 − M5 + M7",
    terms: [
      { id: "M1", sign: 1 },
      { id: "M4", sign: 1 },
      { id: "M5", sign: -1 },
      { id: "M7", sign: 1 },
    ],
    codeLine: 16,
    blockAdds: 3,
  },
  {
    quadrant: "12",
    formula: "C12 = M3 + M5",
    terms: [
      { id: "M3", sign: 1 },
      { id: "M5", sign: 1 },
    ],
    codeLine: 17,
    blockAdds: 1,
  },
  {
    quadrant: "21",
    formula: "C21 = M2 + M4",
    terms: [
      { id: "M2", sign: 1 },
      { id: "M4", sign: 1 },
    ],
    codeLine: 18,
    blockAdds: 1,
  },
  {
    quadrant: "22",
    formula: "C22 = M1 − M2 + M3 + M6",
    terms: [
      { id: "M1", sign: 1 },
      { id: "M2", sign: -1 },
      { id: "M3", sign: 1 },
      { id: "M6", sign: 1 },
    ],
    codeLine: 19,
    blockAdds: 3,
  },
];

function formatMatrixCompact(M: Matrix): string {
  if (M.length === 1) return `${M[0][0]}`;
  return `[${M.map((row) => `[${row.join(", ")}]`).join(", ")}]`;
}

function writeQuadrantToC(
  matrixC: (number | null)[][],
  quadrant: QuadrantId,
  block: Matrix
): void {
  const half = block.length;
  const rowOffset = quadrant[0] === "2" ? half : 0;
  const colOffset = quadrant[1] === "2" ? half : 0;
  for (let r = 0; r < half; r++) {
    for (let c = 0; c < half; c++) {
      matrixC[rowOffset + r][colOffset + c] = block[r][c];
    }
  }
}

export function createInitialProducts(): StrassenProductState[] {
  return PRODUCT_SPECS.map((spec) => ({
    id: spec.id,
    formula: spec.formula,
    leftLabel: spec.leftLabel,
    rightLabel: spec.rightLabel,
    aQuadrants: [...spec.aQuadrants],
    bQuadrants: [...spec.bQuadrants],
    leftValue: null,
    rightValue: null,
    result: null,
    status: "PENDING",
    combineSign: null,
    scalarMultsUsed: 0,
    subProducts: null,
  }));
}

export function* generateStrassenSteps(
  inputA: Matrix,
  inputB: Matrix
): Generator<StrassenStep> {
  const validation = validateStrassenInput(inputA, inputB);
  if (!validation.valid || !validation.size) {
    yield {
      stepIndex: 0,
      phase: "ERROR",
      size: 2,
      matrixA: cloneMatrix(STRASSEN_PRESETS.basic2x2.matrixA),
      matrixB: cloneMatrix(STRASSEN_PRESETS.basic2x2.matrixB),
      matrixC: [
        [null, null],
        [null, null],
      ],
      activeProduct: null,
      activeAQuadrants: [],
      activeBQuadrants: [],
      activeCQuadrant: null,
      activeCombineFormula: null,
      completedCQuadrants: [],
      products: createInitialProducts(),
      strassenMults: 0,
      standardMults: 8,
      additionsCount: 0,
      verifiedEqual: false,
      message: `Lỗi đầu vào: ${validation.error ?? "Dữ liệu ma trận không hợp lệ."}`,
      codeLine: 2,
    };
    return;
  }

  const size = validation.size;
  const half = size / 2;
  const blockSizeOps = half * half;
  const standardMults = size * size * size;
  const matA = cloneMatrix(inputA);
  const matB = cloneMatrix(inputB);
  const matC: (number | null)[][] = Array.from({ length: size }, () =>
    Array<number | null>(size).fill(null)
  );

  const qA = splitQuadrants(matA);
  const qB = splitQuadrants(matB);
  const products = createInitialProducts();
  const productResults: Partial<Record<ProductId, Matrix>> = {};
  const completedCQuadrants: QuadrantId[] = [];

  let stepIndex = 0;
  let strassenMults = 0;
  let additionsCount = 0;

  const makeSnapshot = (
    overrides: Partial<StrassenStep> &
      Pick<StrassenStep, "phase" | "message" | "codeLine">
  ): StrassenStep => {
    const snap: StrassenStep = {
      stepIndex,
      phase: overrides.phase,
      size,
      matrixA: cloneMatrix(matA),
      matrixB: cloneMatrix(matB),
      matrixC: cloneNullableMatrix(matC),
      activeProduct: overrides.activeProduct ?? null,
      activeAQuadrants: overrides.activeAQuadrants
        ? [...overrides.activeAQuadrants]
        : [],
      activeBQuadrants: overrides.activeBQuadrants
        ? [...overrides.activeBQuadrants]
        : [],
      activeCQuadrant: overrides.activeCQuadrant ?? null,
      activeCombineFormula: overrides.activeCombineFormula ?? null,
      completedCQuadrants: [...completedCQuadrants],
      products: products.map(cloneProductState),
      strassenMults,
      standardMults,
      additionsCount,
      verifiedEqual: overrides.verifiedEqual ?? null,
      message: overrides.message,
      codeLine: overrides.codeLine,
    };
    stepIndex += 1;
    return snap;
  };

  // Step 0: Partition A and B into 4 quadrants
  yield makeSnapshot({
    phase: "PARTITION",
    activeAQuadrants: ["11", "12", "21", "22"],
    activeBQuadrants: ["11", "12", "21", "22"],
    message:
      size === 2
        ? "Chia ma trận 2×2 A và B thành 4 phần tử góc phần tư (A11..A22 và B11..B22). Thay vì 8 phép nhân, Strassen chỉ tính 7 tích M1..M7."
        : "Chia khối ma trận 4×4 A và B thành 4 ma trận con 2×2 (A11..A22 và B11..B22). Mỗi tích M1..M7 lại gọi đệ quy Strassen 2×2 (7×7 = 49 phép nhân thay vì 64).",
    codeLine: 5,
  });

  // Steps 1..14: Compute M1..M7 (2 steps each: Prepare operands -> Multiply)
  for (let i = 0; i < PRODUCT_SPECS.length; i++) {
    const spec = PRODUCT_SPECS[i];
    const prod = products[i];

    const leftVal = spec.computeLeft(qA);
    const rightVal = spec.computeRight(qB);
    prod.leftValue = leftVal;
    prod.rightValue = rightVal;
    prod.status = "PREPARING";
    additionsCount += spec.prepareBlockAdds * blockSizeOps;

    yield makeSnapshot({
      phase: "PREPARE_PRODUCT",
      activeProduct: spec.id,
      activeAQuadrants: spec.aQuadrants,
      activeBQuadrants: spec.bQuadrants,
      message: `Chuẩn bị ${spec.id} = ${spec.formula}: tính (${spec.leftLabel}) = ${formatMatrixCompact(leftVal)} và (${spec.rightLabel}) = ${formatMatrixCompact(rightVal)}.`,
      codeLine: spec.codeLine,
    });

    const rec = strassenMultiply(leftVal, rightVal);
    prod.result = rec.result;
    prod.status = "COMPUTED";
    prod.scalarMultsUsed = rec.scalarMults;
    prod.subProducts = rec.subProducts;
    productResults[spec.id] = rec.result;
    strassenMults += rec.scalarMults;
    additionsCount += rec.additions;

    yield makeSnapshot({
      phase: "COMPUTE_PRODUCT",
      activeProduct: spec.id,
      activeAQuadrants: spec.aQuadrants,
      activeBQuadrants: spec.bQuadrants,
      message:
        size === 2
          ? `Tính ${spec.id} = ${leftVal[0][0]} × ${rightVal[0][0]} = ${rec.result[0][0]} (tổng ${strassenMults}/7 phép nhân).`
          : `Đệ quy Strassen 2×2 tính ${spec.id} = ${formatMatrixCompact(rec.result)} bằng 7 phép nhân vô hướng (tổng ${strassenMults}/49 phép nhân).`,
      codeLine: spec.codeLine,
    });
  }

  // Steps 15..18: Combine C11, C12, C21, C22
  for (const spec of COMBINE_SPECS) {
    // Reset product visual combine status
    for (const prod of products) {
      prod.status = "COMPUTED";
      prod.combineSign = null;
    }

    let acc: Matrix = Array.from({ length: half }, () =>
      Array<number>(half).fill(0)
    );

    for (const term of spec.terms) {
      const mVal = productResults[term.id];
      if (!mVal) continue;
      acc = term.sign === 1 ? addMatrices(acc, mVal) : subMatrices(acc, mVal);
      const targetProd = products.find((p) => p.id === term.id);
      if (targetProd) {
        targetProd.status = "COMBINING";
        targetProd.combineSign = term.sign;
      }
    }

    additionsCount += spec.blockAdds * blockSizeOps;
    writeQuadrantToC(matC, spec.quadrant, acc);
    completedCQuadrants.push(spec.quadrant);

    yield makeSnapshot({
      phase: "COMBINE_QUADRANT",
      activeCQuadrant: spec.quadrant,
      activeCombineFormula: spec.formula,
      message: `Tổng hợp góc phần tư ${spec.formula} = ${formatMatrixCompact(acc)}.`,
      codeLine: spec.codeLine,
    });
  }

  // Reset product combine highlights for final overview
  for (const prod of products) {
    prod.status = "COMPUTED";
    prod.combineSign = null;
  }

  const finalC: Matrix = matC.map((row) => row.map((v) => v ?? 0));
  const expectedC = standardMatrixMultiply(matA, matB);
  const verifiedEqual = matricesEqual(finalC, expectedC);
  const savedMults = standardMults - strassenMults;
  const savedPct = ((savedMults / standardMults) * 100).toFixed(1);

  yield makeSnapshot({
    phase: "DONE",
    verifiedEqual,
    message: `Hoàn tất C = A × B! Strassen dùng ${strassenMults} phép nhân vô hướng so với ${standardMults} phép nhân chuẩn (tiết kiệm ${savedMults} phép nhân ≈ ${savedPct}%).`,
    codeLine: 21,
  });
}
