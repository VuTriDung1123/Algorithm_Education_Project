export type KaratsubaBranchRole = "ROOT" | "Z0" | "Z2" | "P";

export type KaratsubaNodeStatus =
  | "PENDING"
  | "ACTIVE"
  | "WAITING_CHILDREN"
  | "COMPLETED";

export type KaratsubaPhase =
  | "SPLIT"
  | "CALL_Z0"
  | "CALL_Z2"
  | "CALL_P"
  | "BASE_CASE"
  | "COMPUTE_Z1"
  | "COMBINE"
  | "DONE"
  | "ERROR";

export type KaratsubaPresetKey =
  | "default4"
  | "large8"
  | "carry99"
  | "unequal"
  | "clean2";

export interface KaratsubaCallNode {
  id: number;
  parentId: number | null;
  childrenIds: number[];
  depth: number;
  role: KaratsubaBranchRole;
  x: string;
  y: string;
  m: number | null;
  basePower: string | null;
  a: string | null;
  b: string | null;
  c: string | null;
  d: string | null;
  aDisplay: string | null;
  bDisplay: string | null;
  cDisplay: string | null;
  dDisplay: string | null;
  sumAB: string | null;
  sumCD: string | null;
  z0: string | null;
  z2: string | null;
  p: string | null;
  z1: string | null;
  result: string | null;
  isBaseCase: boolean;
  baseDigitMults: number;
  status: KaratsubaNodeStatus;
}

export interface KaratsubaStep {
  stepIndex: number;
  phase: KaratsubaPhase;
  inputX: string;
  inputY: string;
  nodes: KaratsubaCallNode[];
  activeNodeId: number;
  inspectorNodeId: number;
  karatsubaSingleDigitMults: number;
  karatsubaBaseCalls: number;
  gradeSchoolMults: number;
  finalResult: string | null;
  verifiedEqual: boolean | null;
  message: string;
  codeLine: number;
}

export interface KaratsubaPreset {
  key: KaratsubaPresetKey;
  label: string;
  x: string;
  y: string;
  description: string;
}

export interface KaratsubaValidationResult {
  valid: boolean;
  normalizedX?: string;
  normalizedY?: string;
  error?: string;
}

export const KARATSUBA_MAX_DIGITS = 8;
export const KARATSUBA_INPUT_REGEX = /^\d{1,8}$/;
export const KARATSUBA_MAX_STEPS = 1200;

const ZERO = BigInt(0);
const TEN = BigInt(10);

export const KARATSUBA_PRESETS: Record<KaratsubaPresetKey, KaratsubaPreset> = {
  default4: {
    key: "default4",
    label: "1234 × 5678",
    x: "1234",
    y: "5678",
    description: "Ví dụ chuẩn 4 chữ số kinh điển của thuật toán Karatsuba",
  },
  large8: {
    key: "large8",
    label: "8 chữ số",
    x: "12345678",
    y: "87654321",
    description: "Số lớn 8 chữ số — thể hiện rõ sức mạnh O(n^1.585) so với O(n²)",
  },
  carry99: {
    key: "carry99",
    label: "99 × 99 (Nhớ hàng)",
    x: "99",
    y: "99",
    description: "Trường hợp tổng (a + b) bị nhớ sang hàng tiếp theo (9 + 9 = 18)",
  },
  unequal: {
    key: "unequal",
    label: "1205 × 48 (Lệch độ dài)",
    x: "1205",
    y: "48",
    description: "Hai số khác số chữ số và có chữ số 0 ở nửa thấp",
  },
  clean2: {
    key: "clean2",
    label: "12 × 34 (3 vs 4)",
    x: "12",
    y: "34",
    description: "Minh họa tinh gọn: đúng 3 phép nhân 1 chữ số thay vì 4",
  },
};

function pow10BigInt(exp: number): bigint {
  if (exp <= 0) return BigInt(1);
  return BigInt("1" + "0".repeat(exp));
}

function digitCount(n: bigint): number {
  return n.toString().length;
}

export function formatBigIntGrouped(decimalStr: string): string {
  const negative = decimalStr.startsWith("-");
  const body = negative ? decimalStr.slice(1) : decimalStr;
  const grouped = body.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return negative ? `-${grouped}` : grouped;
}

export function validateKaratsubaInput(
  rawX: string,
  rawY: string
): KaratsubaValidationResult {
  const trimmedX = rawX.trim();
  const trimmedY = rawY.trim();

  if (!KARATSUBA_INPUT_REGEX.test(trimmedX)) {
    return {
      valid: false,
      error: `Số X phải là số nguyên không âm từ 1 đến ${KARATSUBA_MAX_DIGITS} chữ số (chỉ gồm 0–9).`,
    };
  }
  if (!KARATSUBA_INPUT_REGEX.test(trimmedY)) {
    return {
      valid: false,
      error: `Số Y phải là số nguyên không âm từ 1 đến ${KARATSUBA_MAX_DIGITS} chữ số (chỉ gồm 0–9).`,
    };
  }

  return {
    valid: true,
    normalizedX: BigInt(trimmedX).toString(),
    normalizedY: BigInt(trimmedY).toString(),
  };
}

/**
 * Pure recursive BigInt Karatsuba implementation (zero floating-point overflow).
 */
export function karatsubaBigInt(x: bigint, y: bigint): bigint {
  if (x < ZERO || y < ZERO) {
    throw new Error("Karatsuba chỉ nhận số nguyên không âm.");
  }
  if (x < TEN || y < TEN) {
    return x * y;
  }

  const n = Math.max(digitCount(x), digitCount(y));
  const m = Math.floor(n / 2);
  const base = pow10BigInt(m);

  const a = x / base;
  const b = x % base;
  const c = y / base;
  const d = y % base;

  const z0 = karatsubaBigInt(b, d);
  const z2 = karatsubaBigInt(a, c);
  const p = karatsubaBigInt(a + b, c + d);
  const z1 = p - z2 - z0;

  return z2 * base * base + z1 * base + z0;
}

function cloneCallNode(node: KaratsubaCallNode): KaratsubaCallNode {
  return {
    ...node,
    childrenIds: [...node.childrenIds],
  };
}

export function flattenCallTreeDFS(
  nodes: KaratsubaCallNode[]
): KaratsubaCallNode[] {
  if (nodes.length === 0) return [];
  const byId = new Map<number, KaratsubaCallNode>();
  for (const node of nodes) {
    byId.set(node.id, node);
  }
  const ordered: KaratsubaCallNode[] = [];
  const visit = (id: number) => {
    const node = byId.get(id);
    if (!node) return;
    ordered.push(node);
    for (const childId of node.childrenIds) {
      visit(childId);
    }
  };
  visit(nodes[0].id);
  return ordered;
}

function createPendingNode(
  id: number,
  parentId: number | null,
  depth: number,
  role: KaratsubaBranchRole,
  x: bigint,
  y: bigint
): KaratsubaCallNode {
  return {
    id,
    parentId,
    childrenIds: [],
    depth,
    role,
    x: x.toString(),
    y: y.toString(),
    m: null,
    basePower: null,
    a: null,
    b: null,
    c: null,
    d: null,
    aDisplay: null,
    bDisplay: null,
    cDisplay: null,
    dDisplay: null,
    sumAB: null,
    sumCD: null,
    z0: null,
    z2: null,
    p: null,
    z1: null,
    result: null,
    isBaseCase: x < TEN || y < TEN,
    baseDigitMults: 0,
    status: "PENDING",
  };
}

function roleLabel(role: KaratsubaBranchRole): string {
  switch (role) {
    case "ROOT":
      return "Gốc";
    case "Z0":
      return "z0 (b×d)";
    case "Z2":
      return "z2 (a×c)";
    case "P":
      return "p ((a+b)(c+d))";
  }
}

export function* generateKaratsubaSteps(
  rawX: string,
  rawY: string
): Generator<KaratsubaStep> {
  const validation = validateKaratsubaInput(rawX, rawY);
  if (!validation.valid || !validation.normalizedX || !validation.normalizedY) {
    yield {
      stepIndex: 0,
      phase: "ERROR",
      inputX: rawX,
      inputY: rawY,
      nodes: [],
      activeNodeId: -1,
      inspectorNodeId: -1,
      karatsubaSingleDigitMults: 0,
      karatsubaBaseCalls: 0,
      gradeSchoolMults: 0,
      finalResult: null,
      verifiedEqual: false,
      message: `Lỗi đầu vào: ${validation.error ?? "Dữ liệu không hợp lệ."}`,
      codeLine: 1,
    };
    return;
  }

  const inputX = validation.normalizedX;
  const inputY = validation.normalizedY;
  const bigX = BigInt(inputX);
  const bigY = BigInt(inputY);
  const gradeSchoolMults = inputX.length * inputY.length;

  const nodes: KaratsubaCallNode[] = [];
  let nextNodeId = 0;
  let stepIndex = 0;
  let karatsubaSingleDigitMults = 0;
  let karatsubaBaseCalls = 0;

  const pushNode = (
    parentId: number | null,
    depth: number,
    role: KaratsubaBranchRole,
    x: bigint,
    y: bigint
  ): KaratsubaCallNode => {
    const node = createPendingNode(nextNodeId, parentId, depth, role, x, y);
    nextNodeId += 1;
    nodes.push(node);
    return node;
  };

  const makeSnapshot = (
    phase: KaratsubaPhase,
    activeNodeId: number,
    inspectorNodeId: number,
    message: string,
    codeLine: number,
    finalResult: string | null = null,
    verifiedEqual: boolean | null = null
  ): KaratsubaStep => {
    const step: KaratsubaStep = {
      stepIndex,
      phase,
      inputX,
      inputY,
      nodes: nodes.map(cloneCallNode),
      activeNodeId,
      inspectorNodeId,
      karatsubaSingleDigitMults,
      karatsubaBaseCalls,
      gradeSchoolMults,
      finalResult,
      verifiedEqual,
      message,
      codeLine,
    };
    stepIndex += 1;
    return step;
  };

  const updateParentSlot = (child: KaratsubaCallNode, valueStr: string) => {
    if (child.parentId === null) return;
    const parent = nodes[child.parentId];
    if (!parent) return;
    if (child.role === "Z0") parent.z0 = valueStr;
    else if (child.role === "Z2") parent.z2 = valueStr;
    else if (child.role === "P") parent.p = valueStr;
  };

  function* solve(node: KaratsubaCallNode, x: bigint, y: bigint): Generator<KaratsubaStep, bigint> {
    node.status = "ACTIVE";

    if (x < TEN || y < TEN) {
      const prod = x * y;
      const prodStr = prod.toString();
      const digitMults = digitCount(x) * digitCount(y);
      node.isBaseCase = true;
      node.baseDigitMults = digitMults;
      node.result = prodStr;
      node.status = "COMPLETED";
      updateParentSlot(node, prodStr);
      karatsubaSingleDigitMults += digitMults;
      karatsubaBaseCalls += 1;

      const inspectorId = node.parentId !== null ? node.parentId : node.id;
      yield makeSnapshot(
        "BASE_CASE",
        node.id,
        inspectorId,
        `Trường hợp cơ sở [${roleLabel(node.role)}]: ${x.toString()} × ${y.toString()} = ${prodStr} (+${digitMults} phép nhân 1 chữ số).`,
        3
      );
      return prod;
    }

    const n = Math.max(digitCount(x), digitCount(y));
    const m = Math.floor(n / 2);
    const base = pow10BigInt(m);

    const a = x / base;
    const b = x % base;
    const c = y / base;
    const d = y % base;
    const sumAB = a + b;
    const sumCD = c + d;

    node.m = m;
    node.basePower = base.toString();
    node.a = a.toString();
    node.b = b.toString();
    node.c = c.toString();
    node.d = d.toString();
    node.aDisplay = a.toString();
    node.bDisplay = a > ZERO ? b.toString().padStart(m, "0") : b.toString();
    node.cDisplay = c.toString();
    node.dDisplay = c > ZERO ? d.toString().padStart(m, "0") : d.toString();
    node.sumAB = sumAB.toString();
    node.sumCD = sumCD.toString();

    const childZ0 = pushNode(node.id, node.depth + 1, "Z0", b, d);
    const childZ2 = pushNode(node.id, node.depth + 1, "Z2", a, c);
    const childP = pushNode(node.id, node.depth + 1, "P", sumAB, sumCD);
    node.childrenIds = [childZ0.id, childZ2.id, childP.id];

    yield makeSnapshot(
      "SPLIT",
      node.id,
      node.id,
      `Tách karatsuba(${x.toString()}, ${y.toString()}) với m = ${m} (10^${m} = ${base.toString()}): a=${a.toString()}, b=${b.toString()} | c=${c.toString()}, d=${d.toString()}. Xếp hàng 3 lời gọi con: z0, z2, p.`,
      10
    );

    // 1. Call z0 = karatsuba(b, d)
    node.status = "WAITING_CHILDREN";
    childZ0.status = "ACTIVE";
    yield makeSnapshot(
      "CALL_Z0",
      childZ0.id,
      node.id,
      `Gọi nhánh 1/3 — z0 = karatsuba(b, d) = karatsuba(${b.toString()}, ${d.toString()}).`,
      13
    );
    const z0Val = yield* solve(childZ0, b, d);
    node.z0 = z0Val.toString();

    // 2. Call z2 = karatsuba(a, c)
    node.status = "WAITING_CHILDREN";
    childZ2.status = "ACTIVE";
    yield makeSnapshot(
      "CALL_Z2",
      childZ2.id,
      node.id,
      `Gọi nhánh 2/3 — z2 = karatsuba(a, c) = karatsuba(${a.toString()}, ${c.toString()}).`,
      14
    );
    const z2Val = yield* solve(childZ2, a, c);
    node.z2 = z2Val.toString();

    // 3. Call p = karatsuba(a + b, c + d)
    node.status = "WAITING_CHILDREN";
    childP.status = "ACTIVE";
    yield makeSnapshot(
      "CALL_P",
      childP.id,
      node.id,
      `Gọi nhánh 3/3 — p = karatsuba(a + b, c + d) = karatsuba(${sumAB.toString()}, ${sumCD.toString()}).`,
      15
    );
    const pVal = yield* solve(childP, sumAB, sumCD);
    node.p = pVal.toString();

    // 4. Compute z1 = p - z2 - z0
    node.status = "ACTIVE";
    const z1Val = pVal - z2Val - z0Val;
    node.z1 = z1Val.toString();

    yield makeSnapshot(
      "COMPUTE_Z1",
      node.id,
      node.id,
      `Mẹo Karatsuba: z1 = p − z2 − z0 = ${pVal.toString()} − ${z2Val.toString()} − ${z0Val.toString()} = ${z1Val.toString()} (thay 2 phép nhân ad + bc bằng 1 phép nhân!).`,
      17
    );

    // 5. Combine result = z2 * 10^(2m) + z1 * 10^m + z0
    const resultVal = z2Val * base * base + z1Val * base + z0Val;
    const resultStr = resultVal.toString();
    node.result = resultStr;
    node.status = "COMPLETED";
    updateParentSlot(node, resultStr);

    yield makeSnapshot(
      "COMBINE",
      node.id,
      node.id,
      `Gộp kết quả: ${z2Val.toString()}·10^${2 * m} + ${z1Val.toString()}·10^${m} + ${z0Val.toString()} = ${formatBigIntGrouped(resultStr)}.`,
      18
    );

    return resultVal;
  }

  const rootNode = pushNode(null, 0, "ROOT", bigX, bigY);
  const computedBig = yield* solve(rootNode, bigX, bigY);
  const expectedBig = bigX * bigY;
  const verifiedEqual = computedBig === expectedBig;
  const finalStr = computedBig.toString();

  yield makeSnapshot(
    "DONE",
    rootNode.id,
    rootNode.id,
    `Hoàn tất! ${formatBigIntGrouped(inputX)} × ${formatBigIntGrouped(inputY)} = ${formatBigIntGrouped(finalStr)} — Karatsuba dùng ${karatsubaSingleDigitMults} phép nhân 1 chữ số (${karatsubaBaseCalls} lá đệ quy) so với ${gradeSchoolMults} phép nhân truyền thống.`,
    18,
    finalStr,
    verifiedEqual
  );
}
