import { FRACTIONAL_KNAPSACK_CODE_LINES } from "./fractionalKnapsackCode";

export const FRACTIONAL_KNAPSACK_LIMITS = {
  MIN_CAPACITY: 1,
  MAX_CAPACITY: 200,
  MIN_WEIGHT: 1,
  MAX_WEIGHT: 100,
  MIN_VALUE: 1,
  MAX_VALUE: 999,
  MIN_ITEMS: 1,
  MAX_ITEMS: 8,
} as const;

export type KnapsackItemStatus =
  | "PENDING"
  | "EVALUATING"
  | "FULL"
  | "PARTIAL"
  | "SKIPPED";

export type FractionalKnapsackPhase =
  | "INIT"
  | "COMPUTE_RATIO"
  | "SORT"
  | "PACKING"
  | "DONE";

export interface KnapsackItemInput {
  id: string;
  name: string;
  weight: number;
  value: number;
  colorIndex?: number;
}

export interface FractionalKnapsackItemState {
  id: string;
  originalIndex: number;
  name: string;
  weight: number;
  value: number;
  ratio: number;
  fraction: number;
  takenWeight: number;
  takenValue: number;
  status: KnapsackItemStatus;
  colorIndex: number;
}

export interface KnapsackPackedSegment {
  itemId: string;
  name: string;
  takenWeight: number;
  originalWeight: number;
  takenValue: number;
  fraction: number;
  isPartial: boolean;
  colorIndex: number;
}

export interface FractionalKnapsackStep {
  items: FractionalKnapsackItemState[];
  packedSegments: KnapsackPackedSegment[];
  capacity: number;
  usedWeight: number;
  remainingCapacity: number;
  totalValue: number;
  activeItemId: string | null;
  phase: FractionalKnapsackPhase;
  ratiosComputed: boolean;
  isSorted: boolean;
  message: string;
  codeLine: number;
}

export interface FractionalKnapsackPreset {
  id: string;
  label: string;
  subtitle: string;
  capacity: number;
  items: readonly KnapsackItemInput[];
}

export const FRACTIONAL_KNAPSACK_PRESETS: readonly FractionalKnapsackPreset[] = [
  {
    id: "classic",
    label: "Kinh điển (W = 50)",
    subtitle: "4 bảo vật — cắt phân số vật phẩm thứ 3",
    capacity: 50,
    items: [
      { id: "item-1", name: "Vàng thỏi", weight: 10, value: 60, colorIndex: 0 },
      { id: "item-2", name: "Ngọc bích", weight: 20, value: 100, colorIndex: 1 },
      { id: "item-3", name: "Lụa tơ tằm", weight: 30, value: 120, colorIndex: 2 },
      { id: "item-4", name: "Gốm sứ cổ", weight: 15, value: 45, colorIndex: 3 },
    ],
  },
  {
    id: "unsorted-gems",
    label: "Đa tỉ lệ (W = 60)",
    subtitle: "5 vật phẩm chưa sắp xếp — ưu tiên v/w cao nhất",
    capacity: 60,
    items: [
      { id: "item-a", name: "Trầm hương", weight: 15, value: 90, colorIndex: 0 },
      { id: "item-b", name: "Trà đạo", weight: 25, value: 125, colorIndex: 1 },
      { id: "item-c", name: "Gấm vóc", weight: 12, value: 84, colorIndex: 2 },
      { id: "item-d", name: "Sứ men lam", weight: 20, value: 70, colorIndex: 3 },
      { id: "item-e", name: "Hương liệu", weight: 18, value: 81, colorIndex: 4 },
    ],
  },
];

const EPSILON = 1e-9;
const MAX_CODE_LINE = FRACTIONAL_KNAPSACK_CODE_LINES.length;

function clampCodeLine(line: number): number {
  return Math.max(1, Math.min(MAX_CODE_LINE, Math.trunc(line)));
}

export function formatDecimal(value: number, digits = 2): string {
  const safe = Math.abs(value) < EPSILON ? 0 : value;
  return safe.toFixed(digits);
}

export function formatPercent(fraction: number): string {
  const pct = Math.max(0, Math.min(100, fraction * 100));
  if (Math.abs(pct - Math.round(pct)) < 1e-6) {
    return `${Math.round(pct)}%`;
  }
  return `${pct.toFixed(1)}%`;
}

export function validateFractionalKnapsackInput(
  items: readonly KnapsackItemInput[],
  capacity: number
): string | null {
  if (
    !Number.isFinite(capacity) ||
    !Number.isInteger(capacity) ||
    capacity < FRACTIONAL_KNAPSACK_LIMITS.MIN_CAPACITY ||
    capacity > FRACTIONAL_KNAPSACK_LIMITS.MAX_CAPACITY
  ) {
    return `Sức chứa túi phải là số nguyên trong khoảng [${FRACTIONAL_KNAPSACK_LIMITS.MIN_CAPACITY}, ${FRACTIONAL_KNAPSACK_LIMITS.MAX_CAPACITY}].`;
  }

  if (
    !Array.isArray(items) ||
    items.length < FRACTIONAL_KNAPSACK_LIMITS.MIN_ITEMS ||
    items.length > FRACTIONAL_KNAPSACK_LIMITS.MAX_ITEMS
  ) {
    return `Số lượng vật phẩm phải từ ${FRACTIONAL_KNAPSACK_LIMITS.MIN_ITEMS} đến ${FRACTIONAL_KNAPSACK_LIMITS.MAX_ITEMS}.`;
  }

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const label = item.name.trim() || `Vật phẩm #${i + 1}`;
    if (
      !Number.isFinite(item.weight) ||
      !Number.isInteger(item.weight) ||
      item.weight < FRACTIONAL_KNAPSACK_LIMITS.MIN_WEIGHT ||
      item.weight > FRACTIONAL_KNAPSACK_LIMITS.MAX_WEIGHT
    ) {
      return `Khối lượng của "${label}" phải là số nguyên trong [${FRACTIONAL_KNAPSACK_LIMITS.MIN_WEIGHT}, ${FRACTIONAL_KNAPSACK_LIMITS.MAX_WEIGHT}].`;
    }
    if (
      !Number.isFinite(item.value) ||
      !Number.isInteger(item.value) ||
      item.value < FRACTIONAL_KNAPSACK_LIMITS.MIN_VALUE ||
      item.value > FRACTIONAL_KNAPSACK_LIMITS.MAX_VALUE
    ) {
      return `Giá trị của "${label}" phải là số nguyên trong [${FRACTIONAL_KNAPSACK_LIMITS.MIN_VALUE}, ${FRACTIONAL_KNAPSACK_LIMITS.MAX_VALUE}].`;
    }
  }

  return null;
}

function cloneItems(
  items: readonly FractionalKnapsackItemState[]
): FractionalKnapsackItemState[] {
  return items.map((item) => ({ ...item }));
}

function cloneSegments(
  segments: readonly KnapsackPackedSegment[]
): KnapsackPackedSegment[] {
  return segments.map((seg) => ({ ...seg }));
}

function makeSnapshot(
  items: readonly FractionalKnapsackItemState[],
  packedSegments: readonly KnapsackPackedSegment[],
  capacity: number,
  usedWeight: number,
  remainingCapacity: number,
  totalValue: number,
  activeItemId: string | null,
  phase: FractionalKnapsackPhase,
  ratiosComputed: boolean,
  isSorted: boolean,
  message: string,
  codeLine: number
): FractionalKnapsackStep {
  const safeUsed = Math.min(capacity, Math.max(0, Math.abs(usedWeight) < EPSILON ? 0 : usedWeight));
  const safeRemaining = Math.max(
    0,
    Math.abs(remainingCapacity) < EPSILON ? 0 : remainingCapacity
  );
  const safeValue = Math.abs(totalValue) < EPSILON ? 0 : totalValue;

  return {
    items: cloneItems(items),
    packedSegments: cloneSegments(packedSegments),
    capacity,
    usedWeight: safeUsed,
    remainingCapacity: safeRemaining,
    totalValue: safeValue,
    activeItemId,
    phase,
    ratiosComputed,
    isSorted,
    message,
    codeLine: clampCodeLine(codeLine),
  };
}

export function createInitialFractionalKnapsackStep(
  rawItems: readonly KnapsackItemInput[],
  capacity: number
): FractionalKnapsackStep {
  const items: FractionalKnapsackItemState[] = rawItems.map((item, index) => ({
    id: item.id,
    originalIndex: index,
    name: item.name.trim() || `Vật phẩm ${index + 1}`,
    weight: item.weight,
    value: item.value,
    ratio: item.weight > 0 ? item.value / item.weight : 0,
    fraction: 0,
    takenWeight: 0,
    takenValue: 0,
    status: "PENDING",
    colorIndex: item.colorIndex ?? index % 8,
  }));

  return makeSnapshot(
    items,
    [],
    capacity,
    0,
    capacity,
    0,
    null,
    "INIT",
    false,
    false,
    `Sẵn sàng mô phỏng Cái túi phân số với ${items.length} vật phẩm và sức chứa W = ${capacity}.`,
    1
  );
}

export function computeOptimalFractionalKnapsack(
  rawItems: readonly KnapsackItemInput[],
  capacity: number
): {
  totalValue: number;
  usedWeight: number;
  remainingCapacity: number;
  packedCount: number;
  hasPartial: boolean;
} {
  const sorted = rawItems
    .map((item, idx) => ({
      ...item,
      originalIndex: idx,
      ratio: item.value / item.weight,
    }))
    .sort(
      (a, b) =>
        b.ratio - a.ratio ||
        b.value - a.value ||
        a.originalIndex - b.originalIndex
    );

  let remaining = capacity;
  let totalValue = 0;
  let usedWeight = 0;
  let packedCount = 0;
  let hasPartial = false;

  for (const item of sorted) {
    if (remaining <= EPSILON) break;
    if (item.weight <= remaining + EPSILON) {
      usedWeight += item.weight;
      remaining -= item.weight;
      totalValue += item.value;
      packedCount += 1;
    } else {
      const fraction = remaining / item.weight;
      usedWeight += remaining;
      totalValue += (item.value * remaining) / item.weight;
      remaining = 0;
      packedCount += 1;
      hasPartial = fraction > EPSILON && fraction < 1 - EPSILON;
    }
  }

  return {
    totalValue: Math.abs(totalValue) < EPSILON ? 0 : totalValue,
    usedWeight: Math.min(capacity, usedWeight),
    remainingCapacity: remaining < EPSILON ? 0 : remaining,
    packedCount,
    hasPartial,
  };
}

export function* generateFractionalKnapsackSteps(
  rawItems: readonly KnapsackItemInput[],
  capacity: number
): Generator<FractionalKnapsackStep> {
  const error = validateFractionalKnapsackInput(rawItems, capacity);
  if (error) {
    throw new Error(error);
  }

  // Defensive copy of input items
  const items: FractionalKnapsackItemState[] = rawItems.map((item, index) => ({
    id: item.id,
    originalIndex: index,
    name: item.name.trim() || `Vật phẩm ${index + 1}`,
    weight: item.weight,
    value: item.value,
    ratio: item.value / item.weight,
    fraction: 0,
    takenWeight: 0,
    takenValue: 0,
    status: "PENDING",
    colorIndex: item.colorIndex ?? index % 8,
  }));

  const packedSegments: KnapsackPackedSegment[] = [];
  let usedWeight = 0;
  let remaining = capacity;
  let totalValue = 0;

  // Step 1: Initial state
  yield makeSnapshot(
    items,
    packedSegments,
    capacity,
    usedWeight,
    remaining,
    totalValue,
    null,
    "INIT",
    false,
    false,
    `Khởi tạo bài toán với ${items.length} vật phẩm và sức chứa tối đa W = ${capacity}.`,
    1
  );

  // Step 2: Compute value/weight ratio for each item
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    item.status = "EVALUATING";
    yield makeSnapshot(
      items,
      packedSegments,
      capacity,
      usedWeight,
      remaining,
      totalValue,
      item.id,
      "COMPUTE_RATIO",
      true,
      false,
      `Tính mật độ giá trị cho "${item.name}": v / w = ${item.value} / ${item.weight} = ${formatDecimal(item.ratio)} giá trị/đv.`,
      3
    );
    item.status = "PENDING";
  }

  // Step 3: Sort descending by ratio (deterministic tie-break)
  items.sort(
    (a, b) =>
      b.ratio - a.ratio ||
      b.value - a.value ||
      a.originalIndex - b.originalIndex
  );

  const sortedOrderLabel = items
    .map((it) => `${it.name} (${formatDecimal(it.ratio)})`)
    .join(" → ");

  yield makeSnapshot(
    items,
    packedSegments,
    capacity,
    usedWeight,
    remaining,
    totalValue,
    null,
    "SORT",
    true,
    true,
    `Sắp xếp giảm dần theo tỉ lệ v/w: ${sortedOrderLabel}.`,
    4
  );

  // Step 4: Initialize knapsack capacity tracking
  yield makeSnapshot(
    items,
    packedSegments,
    capacity,
    usedWeight,
    remaining,
    totalValue,
    null,
    "PACKING",
    true,
    true,
    `Khởi tạo sức chứa còn lại remaining = ${capacity}, tổng giá trị totalValue = 0.00. Bắt đầu chọn tham lam.`,
    5
  );

  // Step 5: Greedy packing loop
  for (let i = 0; i < items.length; i++) {
    const item = items[i];

    if (remaining <= EPSILON) {
      item.status = "SKIPPED";
      item.fraction = 0;
      item.takenWeight = 0;
      item.takenValue = 0;
      yield makeSnapshot(
        items,
        packedSegments,
        capacity,
        usedWeight,
        0,
        totalValue,
        item.id,
        "PACKING",
        true,
        true,
        `Sức chứa còn lại = 0 (túi đã đầy) → bỏ qua "${item.name}" (w = ${item.weight}, v = ${item.value}).`,
        8
      );
      continue;
    }

    item.status = "EVALUATING";
    yield makeSnapshot(
      items,
      packedSegments,
      capacity,
      usedWeight,
      remaining,
      totalValue,
      item.id,
      "PACKING",
      true,
      true,
      `Xét "${item.name}" (w = ${item.weight}, v = ${item.value}, tỉ lệ ${formatDecimal(item.ratio)}) với sức chứa còn lại ${formatDecimal(remaining)}.`,
      6
    );

    if (item.weight <= remaining + EPSILON) {
      item.status = "FULL";
      item.fraction = 1;
      item.takenWeight = item.weight;
      item.takenValue = item.value;
      usedWeight = Math.min(capacity, usedWeight + item.weight);
      remaining = Math.max(0, remaining - item.weight);
      if (remaining < EPSILON) remaining = 0;
      totalValue += item.value;

      packedSegments.push({
        itemId: item.id,
        name: item.name,
        takenWeight: item.weight,
        originalWeight: item.weight,
        takenValue: item.value,
        fraction: 1,
        isPartial: false,
        colorIndex: item.colorIndex,
      });

      yield makeSnapshot(
        items,
        packedSegments,
        capacity,
        usedWeight,
        remaining,
        totalValue,
        item.id,
        "PACKING",
        true,
        true,
        `Vì w = ${item.weight} ≤ còn lại → lấy trọn 100% "${item.name}" (+${item.weight} đv, +${formatDecimal(item.value)}). Còn trống: ${formatDecimal(remaining)}, Tổng giá trị: ${formatDecimal(totalValue)}.`,
        11
      );
    } else {
      const takenWeight = remaining;
      const fraction = takenWeight / item.weight;
      const takenValue = (item.value * takenWeight) / item.weight;

      item.status = "PARTIAL";
      item.fraction = fraction;
      item.takenWeight = takenWeight;
      item.takenValue = takenValue;
      usedWeight = capacity;
      remaining = 0;
      totalValue += takenValue;

      packedSegments.push({
        itemId: item.id,
        name: item.name,
        takenWeight,
        originalWeight: item.weight,
        takenValue,
        fraction,
        isPartial: true,
        colorIndex: item.colorIndex,
      });

      yield makeSnapshot(
        items,
        packedSegments,
        capacity,
        usedWeight,
        remaining,
        totalValue,
        item.id,
        "PACKING",
        true,
        true,
        `Vì w = ${item.weight} > còn lại ${formatDecimal(takenWeight)} → cắt lấy ${formatPercent(fraction)} của "${item.name}" (+${formatDecimal(takenWeight)} đv, +${formatDecimal(takenValue)}). Túi đã đầy 100%!`,
        14
      );
    }
  }

  // Final DONE summary step
  yield makeSnapshot(
    items,
    packedSegments,
    capacity,
    usedWeight,
    remaining,
    totalValue,
    null,
    "DONE",
    true,
    true,
    `Hoàn tất! Tổng giá trị tối ưu = ${formatDecimal(totalValue)} với khối lượng đã dùng ${formatDecimal(usedWeight)} / ${capacity} (${packedSegments.length} vật phẩm được đóng gói).`,
    16
  );
}
