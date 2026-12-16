import {
  ArrayNode,
  DSAnimationStep,
  DSAuxiliary,
  MemoryState,
  TreeNodeData,
} from "./types";
import { SegmentTreeCodeKey } from "./segmentTreeCode";

export const SEGMENT_TREE_MIN_LEN = 2;
export const SEGMENT_TREE_MAX_LEN = 8;
export const SEGMENT_TREE_MIN_VAL = -999;
export const SEGMENT_TREE_MAX_VAL = 999;

export const DEFAULT_SEGMENT_ARRAY: readonly number[] = [2, 5, 1, 4, 9, 3, 6, 8];

export type SegmentOverlapCase =
  | "NO_OVERLAP"
  | "TOTAL_OVERLAP"
  | "PARTIAL_OVERLAP";

export interface SegmentTreeStepMeta {
  code: SegmentTreeCodeKey;
  baseArray: number[];
  runningSum?: number;
  finalSum?: number;
  queryRange?: [number, number];
  overlapCase?: SegmentOverlapCase;
  contributingRanges?: string[];
  activeNodeRange?: string;
  updateIndex?: number;
  updateOldVal?: number;
  updateNewVal?: number;
  error?: boolean;
}

interface InternalSegNode {
  nodeIdx: number;
  id: string;
  l: number;
  r: number;
  depth: number;
  x: number;
  y: number;
  leftIdx: number | null;
  rightIdx: number | null;
  value: number | string | null;
  state: MemoryState;
}

export function isValidSegmentValue(value: number): boolean {
  return (
    Number.isSafeInteger(value) &&
    value >= SEGMENT_TREE_MIN_VAL &&
    value <= SEGMENT_TREE_MAX_VAL
  );
}

export function validateSegmentArray(arr: number[]): string | null {
  if (!Array.isArray(arr)) {
    return "Dữ liệu mảng không hợp lệ.";
  }
  if (arr.length < SEGMENT_TREE_MIN_LEN || arr.length > SEGMENT_TREE_MAX_LEN) {
    return `Độ dài mảng phải từ ${SEGMENT_TREE_MIN_LEN} đến ${SEGMENT_TREE_MAX_LEN} phần tử.`;
  }
  for (let i = 0; i < arr.length; i++) {
    if (!isValidSegmentValue(arr[i])) {
      return `Phần tử tại chỉ số ${i} phải là số nguyên trong đoạn [${SEGMENT_TREE_MIN_VAL}, ${SEGMENT_TREE_MAX_VAL}].`;
    }
  }
  return null;
}

export function parseSegmentArrayInput(raw: string): {
  values: number[] | null;
  error: string | null;
} {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return {
      values: null,
      error: `Vui lòng nhập từ ${SEGMENT_TREE_MIN_LEN} đến ${SEGMENT_TREE_MAX_LEN} số nguyên cách nhau bằng dấu phẩy.`,
    };
  }
  const tokens = trimmed.split(",").map((part) => part.trim());
  const parsed: number[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (!/^-?\d+$/.test(token)) {
      return {
        values: null,
        error: `Giá trị "${token || "(trống)"}" tại vị trí ${i} không phải số nguyên hợp lệ.`,
      };
    }
    const num = Number(token);
    if (!isValidSegmentValue(num)) {
      return {
        values: null,
        error: `Giá trị ${token} vượt ngoài khoảng an toàn [${SEGMENT_TREE_MIN_VAL}, ${SEGMENT_TREE_MAX_VAL}].`,
      };
    }
    parsed.push(num);
  }
  const arrayError = validateSegmentArray(parsed);
  if (arrayError) {
    return { values: null, error: arrayError };
  }
  return { values: parsed, error: null };
}

export function validateSegmentRange(
  ql: number,
  qr: number,
  n: number
): string | null {
  if (!Number.isSafeInteger(ql) || !Number.isSafeInteger(qr)) {
    return "Chỉ số đoạn [L, R] phải là số nguyên hợp lệ.";
  }
  if (ql < 0 || qr < 0 || ql >= n || qr >= n) {
    return `Chỉ số L và R phải nằm trong phạm vi [0, ${n - 1}].`;
  }
  if (ql > qr) {
    return `Phải thỏa mãn L ≤ R (hiện tại L = ${ql} > R = ${qr}).`;
  }
  return null;
}

export function validateSegmentIndex(idx: number, n: number): string | null {
  if (!Number.isSafeInteger(idx)) {
    return "Chỉ số cập nhật phải là số nguyên hợp lệ.";
  }
  if (idx < 0 || idx >= n) {
    return `Chỉ số idx phải nằm trong phạm vi [0, ${n - 1}].`;
  }
  return null;
}

function createArrayState(
  values: number[],
  states?: MemoryState[]
): ArrayNode[] {
  return values.map((val, index) => ({
    id: `seg-arr-${index}`,
    index,
    value: val,
    address: `0x${(0x100 + index * 4).toString(16).toUpperCase()}`,
    state: states ? states[index] ?? "DEFAULT" : "DEFAULT",
    isVisible: true,
  }));
}

function buildSkeleton(
  n: number,
  fillFromArray: number[] | null
): Map<number, InternalSegNode> {
  const nodes = new Map<number, InternalSegNode>();

  const leafX = (idx: number): number => {
    if (n <= 1) return 50;
    return 8 + (idx * (92 - 8)) / (n - 1);
  };

  function createRec(nodeIdx: number, l: number, r: number, depth: number): InternalSegNode {
    const id = `seg-${nodeIdx}`;
    const y = 24 + depth * 88;
    if (l === r) {
      const leaf: InternalSegNode = {
        nodeIdx,
        id,
        l,
        r,
        depth,
        x: leafX(l),
        y,
        leftIdx: null,
        rightIdx: null,
        value: fillFromArray ? fillFromArray[l] : "?",
        state: "DEFAULT",
      };
      nodes.set(nodeIdx, leaf);
      return leaf;
    }
    const mid = Math.floor((l + r) / 2);
    const leftChild = createRec(2 * nodeIdx, l, mid, depth + 1);
    const rightChild = createRec(2 * nodeIdx + 1, mid + 1, r, depth + 1);
    const sumVal =
      fillFromArray !== null &&
      typeof leftChild.value === "number" &&
      typeof rightChild.value === "number"
        ? leftChild.value + rightChild.value
        : "?";

    const internal: InternalSegNode = {
      nodeIdx,
      id,
      l,
      r,
      depth,
      x: (leftChild.x + rightChild.x) / 2,
      y,
      leftIdx: leftChild.nodeIdx,
      rightIdx: rightChild.nodeIdx,
      value: sumVal,
      state: "DEFAULT",
    };
    nodes.set(nodeIdx, internal);
    return internal;
  }

  createRec(1, 0, n - 1, 0);
  return nodes;
}

function serializeTree(nodes: Map<number, InternalSegNode>): TreeNodeData[] {
  const ordered = Array.from(nodes.values()).sort((a, b) => a.nodeIdx - b.nodeIdx);
  return ordered.map((node) => ({
    id: node.id,
    value: node.value,
    state: node.state,
    x: node.x,
    y: node.y,
    left: node.leftIdx !== null ? `seg-${node.leftIdx}` : null,
    right: node.rightIdx !== null ? `seg-${node.rightIdx}` : null,
    isVisible: true,
    auxiliary: {
      range: `[${node.l}..${node.r}]`,
      segLeft: node.l,
      segRight: node.r,
      segIndex: node.nodeIdx,
    },
  }));
}

function makeStep(
  arrValues: number[],
  arrStates: MemoryState[],
  nodes: Map<number, InternalSegNode>,
  message: string,
  codeLine: number,
  meta: SegmentTreeStepMeta
): DSAnimationStep {
  const auxiliary: DSAuxiliary = {
    code: meta.code,
    baseArray: [...meta.baseArray],
    runningSum: meta.runningSum,
    finalSum: meta.finalSum,
    queryRange: meta.queryRange ? [meta.queryRange[0], meta.queryRange[1]] : undefined,
    overlapCase: meta.overlapCase,
    contributingRanges: meta.contributingRanges ? [...meta.contributingRanges] : undefined,
    activeNodeRange: meta.activeNodeRange,
    updateIndex: meta.updateIndex,
    updateOldVal: meta.updateOldVal,
    updateNewVal: meta.updateNewVal,
    error: meta.error,
  };

  return {
    arrayState: createArrayState(arrValues, arrStates),
    treeState: serializeTree(nodes),
    message,
    codeLine,
    auxiliary,
  };
}

export function createInitialSegmentTree(arr: readonly number[]): {
  arrayState: ArrayNode[];
  treeState: TreeNodeData[];
} {
  const safeArr =
    validateSegmentArray([...arr]) === null ? [...arr] : [...DEFAULT_SEGMENT_ARRAY];
  const nodes = buildSkeleton(safeArr.length, safeArr);
  return {
    arrayState: createArrayState(safeArr),
    treeState: serializeTree(nodes),
  };
}

export function* generateSegmentTreeBuild(
  rawArray: readonly number[]
): Generator<DSAnimationStep> {
  const arr = [...rawArray];
  const err = validateSegmentArray(arr);
  if (err) {
    yield {
      arrayState: [],
      treeState: [],
      message: `Lỗi dữ liệu: ${err}`,
      codeLine: 1,
      auxiliary: { code: "BUILD", baseArray: [], error: true },
    };
    return;
  }

  const n = arr.length;
  const nodes = buildSkeleton(n, null);
  const arrStates: MemoryState[] = Array.from({ length: n }, () => "DEFAULT");

  yield makeStep(
    arr,
    arrStates,
    nodes,
    `Bắt đầu xây dựng Segment Tree từ mảng ${n} phần tử [${arr.join(", ")}] theo thứ tự đệ quy từ lá lên gốc.`,
    1,
    {
      code: "BUILD",
      baseArray: arr,
      activeNodeRange: `[0..${n - 1}]`,
    }
  );

  function* buildRec(nodeIdx: number, l: number, r: number): Generator<DSAnimationStep> {
    const node = nodes.get(nodeIdx);
    if (!node) return;

    if (l === r) {
      node.value = arr[l];
      node.state = "FOUND";
      arrStates[l] = "FOUND";
      yield makeStep(
        arr,
        arrStates,
        nodes,
        `Nút lá [${l}..${r}]: gán tree[${nodeIdx}] = arr[${l}] = ${arr[l]}.`,
        3,
        {
          code: "BUILD",
          baseArray: arr,
          activeNodeRange: `[${l}..${r}]`,
        }
      );
      node.state = "ACCESS";
      arrStates[l] = "ACCESS";
      return;
    }

    const mid = Math.floor((l + r) / 2);
    node.state = "SELECTED";
    for (let i = l; i <= r; i++) {
      arrStates[i] = "SELECTED";
    }
    yield makeStep(
      arr,
      arrStates,
      nodes,
      `Chia đoạn [${l}..${r}] tại mid = ${mid} → xây dựng nhánh trái [${l}..${mid}] và nhánh phải [${mid + 1}..${r}].`,
      5,
      {
        code: "BUILD",
        baseArray: arr,
        activeNodeRange: `[${l}..${r}]`,
      }
    );
    for (let i = l; i <= r; i++) {
      arrStates[i] = "DEFAULT";
    }
    node.state = "DEFAULT";

    yield* buildRec(2 * nodeIdx, l, mid);
    yield* buildRec(2 * nodeIdx + 1, mid + 1, r);

    const leftNode = nodes.get(2 * nodeIdx);
    const rightNode = nodes.get(2 * nodeIdx + 1);
    const leftVal = typeof leftNode?.value === "number" ? leftNode.value : 0;
    const rightVal = typeof rightNode?.value === "number" ? rightNode.value : 0;
    const combined = leftVal + rightVal;

    node.value = combined;
    node.state = "FOUND";
    if (leftNode) leftNode.state = "SHIFTING";
    if (rightNode) rightNode.state = "SHIFTING";
    for (let i = l; i <= r; i++) {
      arrStates[i] = "ACCESS";
    }

    yield makeStep(
      arr,
      arrStates,
      nodes,
      `Tổng hợp nút [${l}..${r}]: tree[${nodeIdx}] = tree[${2 * nodeIdx}] (${leftVal}) + tree[${2 * nodeIdx + 1}] (${rightVal}) = ${combined}.`,
      8,
      {
        code: "BUILD",
        baseArray: arr,
        activeNodeRange: `[${l}..${r}]`,
      }
    );

    node.state = "ACCESS";
    if (leftNode) leftNode.state = "DEFAULT";
    if (rightNode) rightNode.state = "DEFAULT";
    for (let i = l; i <= r; i++) {
      arrStates[i] = "DEFAULT";
    }
  }

  yield* buildRec(1, 0, n - 1);

  for (const node of nodes.values()) {
    node.state = "DEFAULT";
  }
  const rootValue = nodes.get(1)?.value ?? 0;

  yield makeStep(
    arr,
    Array.from({ length: n }, () => "DEFAULT"),
    nodes,
    `Hoàn tất xây dựng Segment Tree trong O(n) với ${nodes.size} nút! Tổng toàn mảng [0..${n - 1}] = ${rootValue}.`,
    8,
    {
      code: "BUILD",
      baseArray: arr,
      activeNodeRange: `[0..${n - 1}]`,
    }
  );
}

export function* generateSegmentTreeQuery(
  rawArray: readonly number[],
  ql: number,
  qr: number
): Generator<DSAnimationStep> {
  const arr = [...rawArray];
  const arrErr = validateSegmentArray(arr);
  if (arrErr) {
    yield {
      arrayState: [],
      treeState: [],
      message: `Lỗi dữ liệu: ${arrErr}`,
      codeLine: 1,
      auxiliary: { code: "QUERY", baseArray: [], error: true },
    };
    return;
  }

  const n = arr.length;
  const rangeErr = validateSegmentRange(ql, qr, n);
  if (rangeErr) {
    const snapshot = createInitialSegmentTree(arr);
    yield {
      arrayState: snapshot.arrayState,
      treeState: snapshot.treeState,
      message: `Lỗi truy vấn: ${rangeErr}`,
      codeLine: 1,
      auxiliary: { code: "QUERY", baseArray: arr, error: true },
    };
    return;
  }

  const nodes = buildSkeleton(n, arr);
  const arrStates: MemoryState[] = Array.from({ length: n }, (_, idx) =>
    idx >= ql && idx <= qr ? "SELECTED" : "DEFAULT"
  );
  let runningSum = 0;
  const contributingRanges: string[] = [];

  yield makeStep(
    arr,
    arrStates,
    nodes,
    `Bắt đầu truy vấn tổng đoạn [${ql}..${qr}] từ nút gốc [0..${n - 1}].`,
    1,
    {
      code: "QUERY",
      baseArray: arr,
      runningSum,
      queryRange: [ql, qr],
      contributingRanges,
      activeNodeRange: `[0..${n - 1}]`,
    }
  );

  function* queryRec(
    nodeIdx: number,
    l: number,
    r: number
  ): Generator<DSAnimationStep, number> {
    const node = nodes.get(nodeIdx);
    if (!node) return 0;

    // Case 1: No overlap
    if (r < ql || l > qr) {
      node.state = "DELETED";
      yield makeStep(
        arr,
        arrStates,
        nodes,
        `Không giao (No overlap): nút [${l}..${r}] nằm hoàn toàn ngoài [${ql}..${qr}] → bỏ qua, trả về 0.`,
        3,
        {
          code: "QUERY",
          baseArray: arr,
          runningSum,
          queryRange: [ql, qr],
          overlapCase: "NO_OVERLAP",
          contributingRanges,
          activeNodeRange: `[${l}..${r}]`,
        }
      );
      return 0;
    }

    // Case 2: Total overlap
    if (ql <= l && r <= qr) {
      const val = typeof node.value === "number" ? node.value : 0;
      node.state = "FOUND";
      for (let i = l; i <= r; i++) {
        arrStates[i] = "FOUND";
      }
      runningSum += val;
      contributingRanges.push(`[${l}..${r}] = ${val}`);
      yield makeStep(
        arr,
        arrStates,
        nodes,
        `Bao phủ hoàn toàn (Total overlap): [${l}..${r}] ⊆ [${ql}..${qr}] → lấy trọn tree[${nodeIdx}] = ${val}. Tổng tích lũy = ${runningSum}.`,
        5,
        {
          code: "QUERY",
          baseArray: arr,
          runningSum,
          queryRange: [ql, qr],
          overlapCase: "TOTAL_OVERLAP",
          contributingRanges,
          activeNodeRange: `[${l}..${r}]`,
        }
      );
      return val;
    }

    // Case 3: Partial overlap
    const mid = Math.floor((l + r) / 2);
    node.state = "SELECTED";
    yield makeStep(
      arr,
      arrStates,
      nodes,
      `Giao một phần (Partial overlap): [${l}..${r}] giao với [${ql}..${qr}] → chia tại mid = ${mid} để duyệt trái [${l}..${mid}] và phải [${mid + 1}..${r}].`,
      6,
      {
        code: "QUERY",
        baseArray: arr,
        runningSum,
        queryRange: [ql, qr],
        overlapCase: "PARTIAL_OVERLAP",
        contributingRanges,
        activeNodeRange: `[${l}..${r}]`,
      }
    );

    const leftSum = yield* queryRec(2 * nodeIdx, l, mid);
    const rightSum = yield* queryRec(2 * nodeIdx + 1, mid + 1, r);
    const combined = leftSum + rightSum;

    node.state = "ACCESS";
    yield makeStep(
      arr,
      arrStates,
      nodes,
      `Gộp kết quả tại [${l}..${r}]: trái (${leftSum}) + phải (${rightSum}) = ${combined}.`,
      9,
      {
        code: "QUERY",
        baseArray: arr,
        runningSum,
        queryRange: [ql, qr],
        overlapCase: "PARTIAL_OVERLAP",
        contributingRanges,
        activeNodeRange: `[${l}..${r}]`,
      }
    );

    return combined;
  }

  const finalSum = yield* queryRec(1, 0, n - 1);

  yield makeStep(
    arr,
    arrStates,
    nodes,
    `Hoàn tất truy vấn tổng đoạn [${ql}..${qr}] = ${finalSum} (gộp từ ${contributingRanges.length} nút bao phủ).`,
    9,
    {
      code: "QUERY",
      baseArray: arr,
      runningSum: finalSum,
      finalSum,
      queryRange: [ql, qr],
      contributingRanges,
      activeNodeRange: `[${ql}..${qr}]`,
    }
  );
}

export function* generateSegmentTreeUpdate(
  rawArray: readonly number[],
  idx: number,
  newVal: number
): Generator<DSAnimationStep> {
  const arr = [...rawArray];
  const arrErr = validateSegmentArray(arr);
  if (arrErr) {
    yield {
      arrayState: [],
      treeState: [],
      message: `Lỗi dữ liệu: ${arrErr}`,
      codeLine: 1,
      auxiliary: { code: "UPDATE", baseArray: [], error: true },
    };
    return;
  }

  const n = arr.length;
  const idxErr = validateSegmentIndex(idx, n);
  if (idxErr) {
    const snapshot = createInitialSegmentTree(arr);
    yield {
      arrayState: snapshot.arrayState,
      treeState: snapshot.treeState,
      message: `Lỗi cập nhật: ${idxErr}`,
      codeLine: 1,
      auxiliary: { code: "UPDATE", baseArray: arr, error: true },
    };
    return;
  }

  if (!isValidSegmentValue(newVal)) {
    const snapshot = createInitialSegmentTree(arr);
    yield {
      arrayState: snapshot.arrayState,
      treeState: snapshot.treeState,
      message: `Giá trị mới phải là số nguyên trong đoạn [${SEGMENT_TREE_MIN_VAL}, ${SEGMENT_TREE_MAX_VAL}].`,
      codeLine: 1,
      auxiliary: { code: "UPDATE", baseArray: arr, error: true },
    };
    return;
  }

  const oldVal = arr[idx];
  const workingArr = [...arr];
  const nodes = buildSkeleton(n, workingArr);
  const arrStates: MemoryState[] = Array.from({ length: n }, (_, i) =>
    i === idx ? "SELECTED" : "DEFAULT"
  );

  yield makeStep(
    workingArr,
    arrStates,
    nodes,
    `Bắt đầu cập nhật điểm arr[${idx}]: ${oldVal} → ${newVal}. Đi từ gốc [0..${n - 1}] xuống nút lá [${idx}..${idx}].`,
    1,
    {
      code: "UPDATE",
      baseArray: workingArr,
      activeNodeRange: `[0..${n - 1}]`,
      updateIndex: idx,
      updateOldVal: oldVal,
      updateNewVal: newVal,
    }
  );

  function* updateRec(nodeIdx: number, l: number, r: number): Generator<DSAnimationStep> {
    const node = nodes.get(nodeIdx);
    if (!node) return;

    if (l === r) {
      workingArr[idx] = newVal;
      node.value = newVal;
      node.state = "FOUND";
      arrStates[idx] = "FOUND";
      yield makeStep(
        workingArr,
        arrStates,
        nodes,
        `Đến nút lá [${idx}..${idx}]: cập nhật arr[${idx}] và tree[${nodeIdx}] từ ${oldVal} thành ${newVal}.`,
        4,
        {
          code: "UPDATE",
          baseArray: workingArr,
          activeNodeRange: `[${idx}..${idx}]`,
          updateIndex: idx,
          updateOldVal: oldVal,
          updateNewVal: newVal,
        }
      );
      return;
    }

    const mid = Math.floor((l + r) / 2);
    node.state = "SELECTED";
    if (idx <= mid) {
      yield makeStep(
        workingArr,
        arrStates,
        nodes,
        `Tại nút [${l}..${r}] (mid = ${mid}): vì idx = ${idx} ≤ ${mid}, đi xuống nhánh trái [${l}..${mid}].`,
        8,
        {
          code: "UPDATE",
          baseArray: workingArr,
          activeNodeRange: `[${l}..${r}]`,
          updateIndex: idx,
          updateOldVal: oldVal,
          updateNewVal: newVal,
        }
      );
      yield* updateRec(2 * nodeIdx, l, mid);
    } else {
      yield makeStep(
        workingArr,
        arrStates,
        nodes,
        `Tại nút [${l}..${r}] (mid = ${mid}): vì idx = ${idx} > ${mid}, đi xuống nhánh phải [${mid + 1}..${r}].`,
        10,
        {
          code: "UPDATE",
          baseArray: workingArr,
          activeNodeRange: `[${l}..${r}]`,
          updateIndex: idx,
          updateOldVal: oldVal,
          updateNewVal: newVal,
        }
      );
      yield* updateRec(2 * nodeIdx + 1, mid + 1, r);
    }

    const leftNode = nodes.get(2 * nodeIdx);
    const rightNode = nodes.get(2 * nodeIdx + 1);
    const leftVal = typeof leftNode?.value === "number" ? leftNode.value : 0;
    const rightVal = typeof rightNode?.value === "number" ? rightNode.value : 0;
    const prevSum = typeof node.value === "number" ? node.value : 0;
    const nextSum = leftVal + rightVal;

    node.value = nextSum;
    node.state = "SHIFTING";
    yield makeStep(
      workingArr,
      arrStates,
      nodes,
      `Lan truyền ngược lên nút [${l}..${r}]: tree[${nodeIdx}] = ${leftVal} + ${rightVal} = ${nextSum} (trước đó: ${prevSum}).`,
      11,
      {
        code: "UPDATE",
        baseArray: workingArr,
        activeNodeRange: `[${l}..${r}]`,
        updateIndex: idx,
        updateOldVal: oldVal,
        updateNewVal: newVal,
      }
    );
    node.state = "ACCESS";
  }

  yield* updateRec(1, 0, n - 1);

  const rootSum = nodes.get(1)?.value ?? 0;
  yield makeStep(
    workingArr,
    arrStates,
    nodes,
    `Hoàn tất cập nhật arr[${idx}] = ${newVal} trong O(log n)! Tổng toàn mảng mới = ${rootSum}.`,
    11,
    {
      code: "UPDATE",
      baseArray: workingArr,
      activeNodeRange: `[0..${n - 1}]`,
      updateIndex: idx,
      updateOldVal: oldVal,
      updateNewVal: newVal,
    }
  );
}
