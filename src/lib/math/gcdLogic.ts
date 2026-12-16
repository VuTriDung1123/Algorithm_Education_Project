export type GcdPhase =
  | "INIT"
  | "EDGE_ZERO"
  | "CHECK_LOOP"
  | "DIVIDE"
  | "SHIFT"
  | "RETURN_GCD"
  | "DONE"
  | "ERROR";

export type GcdPresetKey =
  | "classic"
  | "euclid"
  | "fibonacci"
  | "swapped"
  | "zeroEdge";

export interface GcdDivisionRow {
  stepNo: number;
  a: number;
  b: number;
  q: number;
  r: number;
  equation: string;
  isSwapStep: boolean;
  isTerminalZero: boolean;
  colorIndex: number;
}

export interface GcdTile {
  id: string;
  stepNo: number;
  x: number;
  y: number;
  width: number;
  height: number;
  side: number;
  count: number;
  isGrouped: boolean;
  colorIndex: number;
  isFinalGcd: boolean;
}

export interface GcdRemainingRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface GcdStep {
  stepIndex: number;
  phase: GcdPhase;
  inputA: number;
  inputB: number;
  currentA: number;
  currentB: number;
  currentQ: number | null;
  currentR: number | null;
  rows: GcdDivisionRow[];
  activeRowIndex: number;
  isShifting: boolean;
  shiftFromB: number | null;
  shiftFromR: number | null;
  rectWidth: number;
  rectHeight: number;
  tiles: GcdTile[];
  activeStepTilesNo: number | null;
  remainingRect: GcdRemainingRect | null;
  gcdResult: number | null;
  lcmResult: number | null;
  divisionCount: number;
  message: string;
  codeLine: number;
}

export interface GcdPreset {
  key: GcdPresetKey;
  label: string;
  a: number;
  b: number;
  description: string;
}

export interface GcdValidationResult {
  valid: boolean;
  a?: number;
  b?: number;
  error?: string;
}

export const GCD_MIN_VAL = 0;
export const GCD_MAX_VAL = 99999;
export const GCD_MAX_STEPS = 400;
const MAX_INDIVIDUAL_TILES_PER_STEP = 16;

export const GCD_PRESETS: Record<GcdPresetKey, GcdPreset> = {
  classic: {
    key: "classic",
    label: "(252, 105) → 21",
    a: 252,
    b: 105,
    description: "Ví dụ kinh điển: 3 phép chia Euclid, lát kín hình chữ nhật bằng ô 21×21",
  },
  euclid: {
    key: "euclid",
    label: "(1071, 462) → 21",
    a: 1071,
    b: 462,
    description: "Ví dụ sách giáo khoa cổ điển với 3 bước chia gọn",
  },
  fibonacci: {
    key: "fibonacci",
    label: "(89, 55) Fibonacci",
    a: 89,
    b: 55,
    description: "Trường hợp xấu nhất (Định lý Lamé): 2 số Fibonacci liên tiếp nguyên tố cùng nhau",
  },
  swapped: {
    key: "swapped",
    label: "(48, 180) a < b",
    a: 48,
    b: 180,
    description: "Khi a < b, bước chia đầu tiên tự động hoán đổi (a, b) → (b, a)",
  },
  zeroEdge: {
    key: "zeroEdge",
    label: "(42, 0) Biên b = 0",
    a: 42,
    b: 0,
    description: "Trường hợp biên b = 0: vòng lặp kết thúc ngay, GCD(42, 0) = 42, LCM = 0",
  },
};

export function validateGcdNumbers(a: number, b: number): GcdValidationResult {
  if (!Number.isSafeInteger(a) || a < GCD_MIN_VAL || a > GCD_MAX_VAL) {
    return {
      valid: false,
      error: `Số nguyên a phải nằm trong đoạn [${GCD_MIN_VAL}, ${GCD_MAX_VAL}].`,
    };
  }
  if (!Number.isSafeInteger(b) || b < GCD_MIN_VAL || b > GCD_MAX_VAL) {
    return {
      valid: false,
      error: `Số nguyên b phải nằm trong đoạn [${GCD_MIN_VAL}, ${GCD_MAX_VAL}].`,
    };
  }
  return { valid: true, a, b };
}

export function validateGcdInput(
  rawA: string,
  rawB: string
): GcdValidationResult {
  const trimA = rawA.trim();
  const trimB = rawB.trim();

  if (!/^\d{1,5}$/.test(trimA)) {
    return {
      valid: false,
      error: `Số a phải là số nguyên không âm trong đoạn [${GCD_MIN_VAL}, ${GCD_MAX_VAL}].`,
    };
  }
  if (!/^\d{1,5}$/.test(trimB)) {
    return {
      valid: false,
      error: `Số b phải là số nguyên không âm trong đoạn [${GCD_MIN_VAL}, ${GCD_MAX_VAL}].`,
    };
  }

  return validateGcdNumbers(Number(trimA), Number(trimB));
}

export function computeGcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  if (x === 0 && y === 0) return 0;
  while (y !== 0) {
    const r = x % y;
    x = y;
    y = r;
  }
  return x;
}

export function computeLcm(a: number, b: number): number {
  const x = Math.abs(Math.trunc(a));
  const y = Math.abs(Math.trunc(b));
  const g = computeGcd(x, y);
  if (g === 0) return 0;
  return (x / g) * y;
}

function cloneRow(row: GcdDivisionRow): GcdDivisionRow {
  return { ...row };
}

function cloneTile(tile: GcdTile): GcdTile {
  return { ...tile };
}

function cloneRect(rect: GcdRemainingRect | null): GcdRemainingRect | null {
  return rect ? { ...rect } : null;
}

export function* generateGcdSteps(
  inputA: number,
  inputB: number
): Generator<GcdStep> {
  const validation = validateGcdNumbers(inputA, inputB);
  if (!validation.valid || validation.a === undefined || validation.b === undefined) {
    yield {
      stepIndex: 0,
      phase: "ERROR",
      inputA: Number.isFinite(inputA) ? inputA : 0,
      inputB: Number.isFinite(inputB) ? inputB : 0,
      currentA: 0,
      currentB: 0,
      currentQ: null,
      currentR: null,
      rows: [],
      activeRowIndex: -1,
      isShifting: false,
      shiftFromB: null,
      shiftFromR: null,
      rectWidth: 0,
      rectHeight: 0,
      tiles: [],
      activeStepTilesNo: null,
      remainingRect: null,
      gcdResult: null,
      lcmResult: null,
      divisionCount: 0,
      message: `Lỗi đầu vào: ${validation.error ?? "Dữ liệu không hợp lệ."}`,
      codeLine: 1,
    };
    return;
  }

  const a0 = validation.a;
  const b0 = validation.b;
  const hasGeometry = a0 > 0 && b0 > 0;
  const rectWidth = hasGeometry ? Math.max(a0, b0) : 0;
  const rectHeight = hasGeometry ? Math.min(a0, b0) : 0;

  let curA = a0;
  let curB = b0;
  let stepIndex = 0;
  let divisionCount = 0;
  const rows: GcdDivisionRow[] = [];
  const tiles: GcdTile[] = [];
  let remainingRect: GcdRemainingRect | null = hasGeometry
    ? { x: 0, y: 0, width: rectWidth, height: rectHeight }
    : null;

  const makeSnapshot = (
    phase: GcdPhase,
    codeLine: number,
    message: string,
    overrides?: Partial<{
      currentQ: number | null;
      currentR: number | null;
      activeRowIndex: number;
      isShifting: boolean;
      shiftFromB: number | null;
      shiftFromR: number | null;
      activeStepTilesNo: number | null;
      gcdResult: number | null;
      lcmResult: number | null;
    }>
  ): GcdStep => {
    const snap: GcdStep = {
      stepIndex,
      phase,
      inputA: a0,
      inputB: b0,
      currentA: curA,
      currentB: curB,
      currentQ: overrides?.currentQ ?? null,
      currentR: overrides?.currentR ?? null,
      rows: rows.map(cloneRow),
      activeRowIndex: overrides?.activeRowIndex ?? rows.length - 1,
      isShifting: overrides?.isShifting ?? false,
      shiftFromB: overrides?.shiftFromB ?? null,
      shiftFromR: overrides?.shiftFromR ?? null,
      rectWidth,
      rectHeight,
      tiles: tiles.map(cloneTile),
      activeStepTilesNo: overrides?.activeStepTilesNo ?? null,
      remainingRect: cloneRect(remainingRect),
      gcdResult: overrides?.gcdResult ?? null,
      lcmResult: overrides?.lcmResult ?? null,
      divisionCount,
      message,
      codeLine,
    };
    stepIndex += 1;
    return snap;
  };

  yield makeSnapshot(
    "INIT",
    1,
    `Khởi tạo thuật toán Euclid cho cặp số (a = ${a0.toLocaleString("en-US")}, b = ${b0.toLocaleString("en-US")}).`,
    { activeRowIndex: -1 }
  );

  // Edge case: a = 0 && b = 0
  if (curA === 0 && curB === 0) {
    yield makeSnapshot(
      "EDGE_ZERO",
      2,
      "Trường hợp biên đặc biệt: a = 0 và b = 0. Theo quy ước số học lập trình, GCD(0, 0) = 0.",
      { activeRowIndex: -1, gcdResult: 0 }
    );
    yield makeSnapshot(
      "DONE",
      15,
      "Hoàn tất! GCD(0, 0) = 0 và LCM(0, 0) = 0 (không chia cho 0).",
      { activeRowIndex: -1, gcdResult: 0, lcmResult: 0 }
    );
    return;
  }

  // Edge case: b = 0 immediately
  if (curB === 0) {
    yield makeSnapshot(
      "CHECK_LOOP",
      4,
      `Kiểm tra điều kiện while (b !== 0): vì b = 0 ngay từ đầu, vòng lặp kết thúc ngay lập tức.`,
      { activeRowIndex: -1 }
    );
    yield makeSnapshot(
      "RETURN_GCD",
      11,
      `Trả về GCD(${a0}, 0) = a = ${curA} (vì mọi số nguyên đều chia hết 0, ước lớn nhất của ${curA} là chính nó).`,
      { activeRowIndex: -1, gcdResult: curA }
    );
    yield makeSnapshot(
      "DONE",
      15,
      `Hoàn tất! GCD(${a0}, 0) = ${curA}, LCM(${a0}, 0) = (${a0} / ${curA}) × 0 = 0.`,
      { activeRowIndex: -1, gcdResult: curA, lcmResult: 0 }
    );
    return;
  }

  let colorCounter = 0;

  while (curB !== 0) {
    const stepNo = divisionCount + 1;
    const q = Math.floor(curA / curB);
    const r = curA % curB;
    const isSwapStep = q === 0;
    const colorIndex = isSwapStep ? -1 : colorCounter;

    if (!isSwapStep) {
      colorCounter += 1;
    }

    const row: GcdDivisionRow = {
      stepNo,
      a: curA,
      b: curB,
      q,
      r,
      equation: `${curA} = ${curB} · ${q} + ${r}`,
      isSwapStep,
      isTerminalZero: r === 0,
      colorIndex,
    };
    rows.push(row);
    divisionCount += 1;

    // Update geometric rectangle tiling if q > 0 and both inputs > 0
    if (remainingRect && q > 0) {
      const horizontal = remainingRect.width >= remainingRect.height;
      if (horizontal) {
        if (q <= MAX_INDIVIDUAL_TILES_PER_STEP) {
          for (let k = 0; k < q; k++) {
            tiles.push({
              id: `s${stepNo}-k${k}`,
              stepNo,
              x: remainingRect.x + k * curB,
              y: remainingRect.y,
              width: curB,
              height: curB,
              side: curB,
              count: 1,
              isGrouped: false,
              colorIndex,
              isFinalGcd: r === 0,
            });
          }
        } else {
          tiles.push({
            id: `s${stepNo}-grp`,
            stepNo,
            x: remainingRect.x,
            y: remainingRect.y,
            width: q * curB,
            height: curB,
            side: curB,
            count: q,
            isGrouped: true,
            colorIndex,
            isFinalGcd: r === 0,
          });
        }

        remainingRect =
          r === 0
            ? null
            : {
                x: remainingRect.x + q * curB,
                y: remainingRect.y,
                width: r,
                height: curB,
              };
      } else {
        if (q <= MAX_INDIVIDUAL_TILES_PER_STEP) {
          for (let k = 0; k < q; k++) {
            tiles.push({
              id: `s${stepNo}-k${k}`,
              stepNo,
              x: remainingRect.x,
              y: remainingRect.y + k * curB,
              width: curB,
              height: curB,
              side: curB,
              count: 1,
              isGrouped: false,
              colorIndex,
              isFinalGcd: r === 0,
            });
          }
        } else {
          tiles.push({
            id: `s${stepNo}-grp`,
            stepNo,
            x: remainingRect.x,
            y: remainingRect.y,
            width: curB,
            height: q * curB,
            side: curB,
            count: q,
            isGrouped: true,
            colorIndex,
            isFinalGcd: r === 0,
          });
        }

        remainingRect =
          r === 0
            ? null
            : {
                x: remainingRect.x,
                y: remainingRect.y + q * curB,
                width: curB,
                height: r,
              };
      }
    }

    const divideMsg = isSwapStep
      ? `Bước ${stepNo}: ${curA} < ${curB} ⇒ q = 0, r = ${r}. Phép chia tự động chuẩn bị hoán đổi (${curA}, ${curB}) → (${curB}, ${r}).`
      : r === 0
        ? `Bước ${stepNo}: ${curA} = ${curB} · ${q} + 0. Chia hết! Lát kín phần còn lại bằng ${q} hình vuông cạnh ${curB}.`
        : `Bước ${stepNo}: ${curA} = ${curB} · ${q} + ${r}. Cắt ${q} hình vuông cạnh ${curB}, còn dư hình chữ nhật ${curB} × ${r}.`;

    yield makeSnapshot("DIVIDE", 6, divideMsg, {
      currentQ: q,
      currentR: r,
      activeRowIndex: rows.length - 1,
      activeStepTilesNo: isSwapStep ? null : stepNo,
    });

    const prevB = curB;
    curA = prevB;
    curB = r;

    yield makeSnapshot(
      "SHIFT",
      7,
      `Trượt biến: a ← b (${prevB}) và b ← r (${r}). Cặp mới: (${curA}, ${curB}).`,
      {
        currentQ: q,
        currentR: r,
        activeRowIndex: rows.length - 1,
        isShifting: true,
        shiftFromB: prevB,
        shiftFromR: r,
        activeStepTilesNo: isSwapStep ? null : stepNo,
      }
    );
  }

  const gcdVal = curA;
  const lcmVal = gcdVal === 0 ? 0 : (a0 / gcdVal) * b0;

  yield makeSnapshot(
    "RETURN_GCD",
    11,
    `Vòng lặp dừng vì b = 0! Ước chung lớn nhất GCD(${a0}, ${b0}) = ${gcdVal}.`,
    {
      activeRowIndex: rows.length - 1,
      gcdResult: gcdVal,
    }
  );

  yield makeSnapshot(
    "DONE",
    15,
    `Hoàn tất sau ${divisionCount} phép chia! GCD(${a0}, ${b0}) = ${gcdVal.toLocaleString("en-US")} · LCM(${a0}, ${b0}) = (${a0} / ${gcdVal}) × ${b0} = ${lcmVal.toLocaleString("en-US")}.`,
    {
      activeRowIndex: rows.length - 1,
      gcdResult: gcdVal,
      lcmResult: lcmVal,
    }
  );
}
