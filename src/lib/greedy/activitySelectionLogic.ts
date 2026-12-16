export type ActivityStatus = "DEFAULT" | "COMPARE" | "SELECTED" | "REJECTED";

export type ActivityStage =
  | "INIT"
  | "SORT"
  | "EVALUATE"
  | "SELECT"
  | "REJECT"
  | "COMPLETE";

export interface ActivityInput {
  id: string;
  start: number;
  finish: number;
}

export interface ActivityVisualItem extends ActivityInput {
  status: ActivityStatus;
  reason?: string;
}

export interface ActivityStep {
  stage: ActivityStage;
  activities: ActivityVisualItem[];
  selectedIds: string[];
  activeId: string | null;
  lastFinish: number | null;
  maxTime: number;
  isSorted: boolean;
  totalDuration: number;
  message: string;
  codeLine: number;
}

export type ActivityPresetId = "clrs" | "counterexample";

export interface ActivityPreset {
  id: ActivityPresetId;
  label: string;
  subtitle: string;
  activities: ActivityInput[];
}

export const ACTIVITY_MIN_TIME = 0;
export const ACTIVITY_MAX_TIME = 24;
export const ACTIVITY_MAX_COUNT = 10;

export const ACTIVITY_PRESETS: ActivityPreset[] = [
  {
    id: "clrs",
    label: "Kinh điển CLRS (8 hoạt động · Tối ưu = 4)",
    subtitle:
      "Minh họa sắp xếp theo finish tăng dần và trường hợp biên chạm nhau (start === lastFinish = 11).",
    activities: [
      { id: "A1", start: 5, finish: 9 },
      { id: "A2", start: 1, finish: 4 },
      { id: "A3", start: 11, finish: 14 },
      { id: "A4", start: 0, finish: 6 },
      { id: "A5", start: 5, finish: 7 },
      { id: "A6", start: 3, finish: 5 },
      { id: "A7", start: 8, finish: 11 },
      { id: "A8", start: 6, finish: 10 },
    ],
  },
  {
    id: "counterexample",
    label: "Bẫy Tham lam sai (7 hoạt động · Tối ưu = 4)",
    subtitle:
      "Chứng minh chọn bắt đầu sớm nhất (chỉ 1) hay ngắn nhất (chỉ 3) đều thua chọn kết thúc sớm nhất (4).",
    activities: [
      { id: "B1", start: 0, finish: 18 },
      { id: "B3", start: 4, finish: 6 },
      { id: "B6", start: 9, finish: 13 },
      { id: "B2", start: 1, finish: 5 },
      { id: "B5", start: 8, finish: 10 },
      { id: "B7", start: 13, finish: 17 },
      { id: "B4", start: 5, finish: 9 },
    ],
  },
];

export function cloneActivityInputs(items: ActivityInput[]): ActivityInput[] {
  return items.map((item) => ({
    id: item.id,
    start: item.start,
    finish: item.finish,
  }));
}

export function validateSingleActivity(
  start: number,
  finish: number
): string | null {
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(finish)) {
    return "Thời gian bắt đầu và kết thúc phải là số nguyên hợp lệ.";
  }
  if (
    start < ACTIVITY_MIN_TIME ||
    start >= ACTIVITY_MAX_TIME ||
    finish <= ACTIVITY_MIN_TIME ||
    finish > ACTIVITY_MAX_TIME
  ) {
    return `Thời gian phải thỏa mãn ${ACTIVITY_MIN_TIME} ≤ start < finish ≤ ${ACTIVITY_MAX_TIME}.`;
  }
  if (start >= finish) {
    return "Thời gian bắt đầu (start) phải nhỏ hơn nghiêm ngặt thời gian kết thúc (finish).";
  }
  return null;
}

export function validateActivityList(items: ActivityInput[]): string | null {
  if (items.length > ACTIVITY_MAX_COUNT) {
    return `Tối đa chỉ hỗ trợ ${ACTIVITY_MAX_COUNT} hoạt động.`;
  }
  const seenIds = new Set<string>();
  for (const item of items) {
    const trimmedId = item.id.trim();
    if (!trimmedId) {
      return "Mã hoạt động không được để trống.";
    }
    if (seenIds.has(trimmedId)) {
      return `Trùng mã hoạt động "${trimmedId}".`;
    }
    seenIds.add(trimmedId);
    const err = validateSingleActivity(item.start, item.finish);
    if (err) {
      return `Hoạt động ${trimmedId}: ${err}`;
    }
  }
  return null;
}

function cloneVisualItems(items: ActivityVisualItem[]): ActivityVisualItem[] {
  return items.map((item) => ({
    id: item.id,
    start: item.start,
    finish: item.finish,
    status: item.status,
    ...(item.reason !== undefined ? { reason: item.reason } : {}),
  }));
}

function computeMaxTime(items: ActivityInput[]): number {
  if (items.length === 0) return 12;
  let maxFinish = 0;
  for (const item of items) {
    if (item.finish > maxFinish) maxFinish = item.finish;
  }
  return Math.max(maxFinish, 1);
}

export function* generateActivitySelection(
  inputActivities: ActivityInput[]
): Generator<ActivityStep> {
  const validationError = validateActivityList(inputActivities);
  if (validationError) {
    throw new Error(validationError);
  }

  const maxTime = computeMaxTime(inputActivities);

  if (inputActivities.length === 0) {
    yield {
      stage: "COMPLETE",
      activities: [],
      selectedIds: [],
      activeId: null,
      lastFinish: null,
      maxTime,
      isSorted: true,
      totalDuration: 0,
      message: "Danh sách trống — chọn được 0 hoạt động.",
      codeLine: 2,
    };
    return;
  }

  const initialItems: ActivityVisualItem[] = inputActivities.map((act) => ({
    id: act.id.trim(),
    start: act.start,
    finish: act.finish,
    status: "DEFAULT",
  }));

  yield {
    stage: "INIT",
    activities: cloneVisualItems(initialItems),
    selectedIds: [],
    activeId: null,
    lastFinish: null,
    maxTime,
    isSorted: false,
    totalDuration: 0,
    message: `Khởi tạo ${initialItems.length} hoạt động chưa sắp xếp. Chuẩn bị sắp xếp tăng dần theo thời gian kết thúc (finish).`,
    codeLine: 1,
  };

  // Bước 1: Sắp xếp tăng dần theo finish (tie-break theo start rồi id)
  const sorted: ActivityVisualItem[] = cloneVisualItems(initialItems).sort(
    (a, b) => a.finish - b.finish || a.start - b.start || a.id.localeCompare(b.id)
  );

  yield {
    stage: "SORT",
    activities: cloneVisualItems(sorted),
    selectedIds: [],
    activeId: null,
    lastFinish: null,
    maxTime,
    isSorted: true,
    totalDuration: 0,
    message: `Đã sắp xếp theo finish tăng dần: ${sorted
      .map((a) => `${a.id}[${a.start}–${a.finish}]`)
      .join(", ")}.`,
    codeLine: 4,
  };

  // Chọn hoạt động đầu tiên (kết thúc sớm nhất)
  sorted[0].status = "COMPARE";
  yield {
    stage: "EVALUATE",
    activities: cloneVisualItems(sorted),
    selectedIds: [],
    activeId: sorted[0].id,
    lastFinish: null,
    maxTime,
    isSorted: true,
    totalDuration: 0,
    message: `Xét hoạt động đầu tiên ${sorted[0].id} [${sorted[0].start}–${sorted[0].finish}] — có thời gian kết thúc sớm nhất (${sorted[0].finish}).`,
    codeLine: 6,
  };

  const selectedIds: string[] = [sorted[0].id];
  let lastFinish = sorted[0].finish;
  let totalDuration = sorted[0].finish - sorted[0].start;
  sorted[0].status = "SELECTED";
  sorted[0].reason = "Kết thúc sớm nhất";

  yield {
    stage: "SELECT",
    activities: cloneVisualItems(sorted),
    selectedIds: [...selectedIds],
    activeId: sorted[0].id,
    lastFinish,
    maxTime,
    isSorted: true,
    totalDuration,
    message: `Chọn ${sorted[0].id} [${sorted[0].start}–${sorted[0].finish}]! Cập nhật mốc kết thúc lastFinish = ${lastFinish}.`,
    codeLine: 7,
  };

  // Bước 2: Duyệt tham lam các hoạt động còn lại
  for (let i = 1; i < sorted.length; i++) {
    const act = sorted[i];
    act.status = "COMPARE";

    yield {
      stage: "EVALUATE",
      activities: cloneVisualItems(sorted),
      selectedIds: [...selectedIds],
      activeId: act.id,
      lastFinish,
      maxTime,
      isSorted: true,
      totalDuration,
      message: `Xét ${act.id} [${act.start}–${act.finish}]: kiểm tra điều kiện start (${act.start}) ≥ lastFinish (${lastFinish})?`,
      codeLine: 12,
    };

    if (act.start >= lastFinish) {
      act.status = "SELECTED";
      act.reason = `${act.start} ≥ ${lastFinish}`;
      selectedIds.push(act.id);
      const prevFinish = lastFinish;
      lastFinish = act.finish;
      totalDuration += act.finish - act.start;

      yield {
        stage: "SELECT",
        activities: cloneVisualItems(sorted),
        selectedIds: [...selectedIds],
        activeId: act.id,
        lastFinish,
        maxTime,
        isSorted: true,
        totalDuration,
        message: `Thỏa mãn (${act.start} ≥ ${prevFinish}) → Chọn ${act.id} [${act.start}–${act.finish}]! Cập nhật lastFinish = ${lastFinish}.`,
        codeLine: 14,
      };
    } else {
      act.status = "REJECTED";
      act.reason = `Trùng (${act.start} < ${lastFinish})`;

      yield {
        stage: "REJECT",
        activities: cloneVisualItems(sorted),
        selectedIds: [...selectedIds],
        activeId: act.id,
        lastFinish,
        maxTime,
        isSorted: true,
        totalDuration,
        message: `Xung đột (${act.start} < ${lastFinish}) → Loại bỏ ${act.id} [${act.start}–${act.finish}] vì trùng lịch.`,
        codeLine: 16,
      };
    }
  }

  yield {
    stage: "COMPLETE",
    activities: cloneVisualItems(sorted),
    selectedIds: [...selectedIds],
    activeId: null,
    lastFinish,
    maxTime,
    isSorted: true,
    totalDuration,
    message: `Hoàn tất! Chọn tối ưu ${selectedIds.length}/${sorted.length} hoạt động không chồng lấp: ${selectedIds.join(" → ")} (tổng thời lượng = ${totalDuration}).`,
    codeLine: 19,
  };
}
