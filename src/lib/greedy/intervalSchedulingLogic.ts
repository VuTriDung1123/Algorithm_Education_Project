export type IntervalStatus = "PENDING" | "COMPARE" | "ASSIGNED";

export type IntervalStage =
  | "INIT"
  | "SORT"
  | "EVALUATE"
  | "REUSE_ROOM"
  | "NEW_ROOM"
  | "COMPLETE";

export interface IntervalInput {
  id: string;
  start: number;
  end: number;
}

export interface IntervalVisualItem extends IntervalInput {
  status: IntervalStatus;
  roomId: number | null;
}

export interface HeapRoomEntry {
  roomId: number;
  endTime: number;
  lastIntervalId: string;
}

export interface RoomLaneState {
  roomId: number;
  intervals: IntervalInput[];
  endTime: number;
  highlight: "NORMAL" | "REUSED" | "NEW" | "PEEKED_BUSY" | "PEEKED_FREE";
}

export interface IntervalPartitioningStep {
  stage: IntervalStage;
  intervals: IntervalVisualItem[];
  rooms: RoomLaneState[];
  minHeap: HeapRoomEntry[];
  activeIntervalId: string | null;
  activeRoomId: number | null;
  maxTime: number;
  maxConcurrencyDepth: number;
  roomsUsed: number;
  isSorted: boolean;
  canReuseRoot: boolean | null;
  message: string;
  codeLine: number;
}

export type IntervalPresetId = "lectures" | "conference";

export interface IntervalPreset {
  id: IntervalPresetId;
  label: string;
  subtitle: string;
  intervals: IntervalInput[];
}

export const INTERVAL_MIN_TIME = 0;
export const INTERVAL_MAX_TIME = 24;
export const INTERVAL_MAX_COUNT = 10;

export const INTERVAL_PRESETS: IntervalPreset[] = [
  {
    id: "lectures",
    label: "Lịch giảng đường (8 lớp · Tối thiểu 3 phòng)",
    subtitle:
      "L1, L2, L3 chồng lấp mở 3 phòng; các lớp sau lần lượt tái sử dụng phòng trống sớm nhất từ Min-Heap.",
    intervals: [
      { id: "L4", start: 4, end: 9 },
      { id: "L1", start: 1, end: 4 },
      { id: "L6", start: 8, end: 12 },
      { id: "L3", start: 3, end: 6 },
      { id: "L8", start: 11, end: 15 },
      { id: "L2", start: 2, end: 8 },
      { id: "L5", start: 6, end: 10 },
      { id: "L7", start: 9, end: 14 },
    ],
  },
  {
    id: "conference",
    label: "Cao điểm hội nghị (8 phiên · Tối thiểu 4 phòng)",
    subtitle:
      "4 phiên M1..M4 đồng thời chạy tại t=4 tạo độ chồng lấp cực đại d=4, sau đó Min-Heap điều phối gọn trên đúng 4 phòng.",
    intervals: [
      { id: "M5", start: 5, end: 11 },
      { id: "M2", start: 2, end: 5 },
      { id: "M8", start: 10, end: 14 },
      { id: "M1", start: 1, end: 6 },
      { id: "M4", start: 4, end: 7 },
      { id: "M7", start: 8, end: 13 },
      { id: "M3", start: 3, end: 9 },
      { id: "M6", start: 6, end: 10 },
    ],
  },
];

export function cloneIntervalInputs(items: IntervalInput[]): IntervalInput[] {
  return items.map((item) => ({
    id: item.id,
    start: item.start,
    end: item.end,
  }));
}

export function validateSingleInterval(
  start: number,
  end: number
): string | null {
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end)) {
    return "Thời gian bắt đầu và kết thúc phải là số nguyên hợp lệ.";
  }
  if (
    start < INTERVAL_MIN_TIME ||
    start >= INTERVAL_MAX_TIME ||
    end <= INTERVAL_MIN_TIME ||
    end > INTERVAL_MAX_TIME
  ) {
    return `Thời gian phải thỏa mãn ${INTERVAL_MIN_TIME} ≤ start < end ≤ ${INTERVAL_MAX_TIME}.`;
  }
  if (start >= end) {
    return "Thời gian bắt đầu (start) phải nhỏ hơn nghiêm ngặt thời gian kết thúc (end).";
  }
  return null;
}

export function validateIntervalList(items: IntervalInput[]): string | null {
  if (items.length > INTERVAL_MAX_COUNT) {
    return `Tối đa chỉ hỗ trợ ${INTERVAL_MAX_COUNT} khoảng thời gian.`;
  }
  const seenIds = new Set<string>();
  for (const item of items) {
    const trimmedId = item.id.trim();
    if (!trimmedId) {
      return "Mã khoảng thời gian không được để trống.";
    }
    if (seenIds.has(trimmedId)) {
      return `Trùng mã khoảng "${trimmedId}".`;
    }
    seenIds.add(trimmedId);
    const err = validateSingleInterval(item.start, item.end);
    if (err) {
      return `Khoảng ${trimmedId}: ${err}`;
    }
  }
  return null;
}

/**
 * Computes exact maximum overlapping concurrency depth via sweep-line.
 * Intervals are half-open [start, end): ending at t frees the room before starting at t.
 */
export function computeMaxConcurrencyDepth(items: IntervalInput[]): number {
  if (items.length === 0) return 0;
  const events: Array<{ time: number; delta: number }> = [];
  for (const item of items) {
    events.push({ time: item.start, delta: 1 });
    events.push({ time: item.end, delta: -1 });
  }
  // Process END (-1) strictly before START (+1) at equal timestamps
  events.sort((a, b) => a.time - b.time || a.delta - b.delta);

  let current = 0;
  let maxDepth = 0;
  for (const ev of events) {
    current += ev.delta;
    if (current > maxDepth) maxDepth = current;
  }
  return maxDepth;
}

class RoomEndMinHeap {
  private data: HeapRoomEntry[] = [];

  private compare(a: HeapRoomEntry, b: HeapRoomEntry): number {
    return a.endTime !== b.endTime
      ? a.endTime - b.endTime
      : a.roomId - b.roomId;
  }

  public peek(): HeapRoomEntry | undefined {
    return this.data[0];
  }

  public push(entry: HeapRoomEntry): void {
    this.data.push({ ...entry });
    this.siftUp(this.data.length - 1);
  }

  public pop(): HeapRoomEntry | undefined {
    if (this.data.length === 0) return undefined;
    const top = this.data[0];
    const last = this.data.pop();
    if (this.data.length > 0 && last !== undefined) {
      this.data[0] = last;
      this.siftDown(0);
    }
    return top;
  }

  public snapshot(): HeapRoomEntry[] {
    return this.data.map((entry) => ({
      roomId: entry.roomId,
      endTime: entry.endTime,
      lastIntervalId: entry.lastIntervalId,
    }));
  }

  private siftUp(index: number): void {
    let i = index;
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (this.compare(this.data[i], this.data[parent]) < 0) {
        const tmp = this.data[i];
        this.data[i] = this.data[parent];
        this.data[parent] = tmp;
        i = parent;
      } else {
        break;
      }
    }
  }

  private siftDown(index: number): void {
    let i = index;
    const n = this.data.length;
    while (true) {
      const left = 2 * i + 1;
      const right = 2 * i + 2;
      let smallest = i;

      if (left < n && this.compare(this.data[left], this.data[smallest]) < 0) {
        smallest = left;
      }
      if (
        right < n &&
        this.compare(this.data[right], this.data[smallest]) < 0
      ) {
        smallest = right;
      }
      if (smallest !== i) {
        const tmp = this.data[i];
        this.data[i] = this.data[smallest];
        this.data[smallest] = tmp;
        i = smallest;
      } else {
        break;
      }
    }
  }
}

function cloneVisualIntervals(
  items: IntervalVisualItem[]
): IntervalVisualItem[] {
  return items.map((item) => ({
    id: item.id,
    start: item.start,
    end: item.end,
    status: item.status,
    roomId: item.roomId,
  }));
}

interface InternalRoom {
  roomId: number;
  intervals: IntervalInput[];
  endTime: number;
}

function cloneRooms(
  rooms: InternalRoom[],
  highlightRoomId: number | null = null,
  highlightType: RoomLaneState["highlight"] = "NORMAL"
): RoomLaneState[] {
  return rooms.map((room) => ({
    roomId: room.roomId,
    intervals: room.intervals.map((iv) => ({
      id: iv.id,
      start: iv.start,
      end: iv.end,
    })),
    endTime: room.endTime,
    highlight: room.roomId === highlightRoomId ? highlightType : "NORMAL",
  }));
}

function computeMaxTime(items: IntervalInput[]): number {
  if (items.length === 0) return 12;
  let maxEnd = 0;
  for (const item of items) {
    if (item.end > maxEnd) maxEnd = item.end;
  }
  return Math.max(maxEnd, 1);
}

export function* generateIntervalPartitioning(
  inputIntervals: IntervalInput[]
): Generator<IntervalPartitioningStep> {
  const validationError = validateIntervalList(inputIntervals);
  if (validationError) {
    throw new Error(validationError);
  }

  const maxTime = computeMaxTime(inputIntervals);
  const maxConcurrencyDepth = computeMaxConcurrencyDepth(inputIntervals);

  if (inputIntervals.length === 0) {
    yield {
      stage: "COMPLETE",
      intervals: [],
      rooms: [],
      minHeap: [],
      activeIntervalId: null,
      activeRoomId: null,
      maxTime,
      maxConcurrencyDepth: 0,
      roomsUsed: 0,
      isSorted: true,
      canReuseRoot: null,
      message: "Danh sách khoảng thời gian trống — Cần tối thiểu 0 phòng.",
      codeLine: 2,
    };
    return;
  }

  const initialItems: IntervalVisualItem[] = inputIntervals.map((iv) => ({
    id: iv.id.trim(),
    start: iv.start,
    end: iv.end,
    status: "PENDING",
    roomId: null,
  }));

  yield {
    stage: "INIT",
    intervals: cloneVisualIntervals(initialItems),
    rooms: [],
    minHeap: [],
    activeIntervalId: null,
    activeRoomId: null,
    maxTime,
    maxConcurrencyDepth,
    roomsUsed: 0,
    isSorted: false,
    canReuseRoot: null,
    message: `Khởi tạo ${initialItems.length} khoảng thời gian cần xếp toàn bộ vào ít phòng nhất. Chuẩn bị sắp xếp tăng dần theo thời gian bắt đầu (start).`,
    codeLine: 1,
  };

  // Bước 1: Sắp xếp tăng dần theo start (tie-break theo end rồi id)
  const sorted: IntervalVisualItem[] = cloneVisualIntervals(initialItems).sort(
    (a, b) => a.start - b.start || a.end - b.end || a.id.localeCompare(b.id)
  );

  yield {
    stage: "SORT",
    intervals: cloneVisualIntervals(sorted),
    rooms: [],
    minHeap: [],
    activeIntervalId: null,
    activeRoomId: null,
    maxTime,
    maxConcurrencyDepth,
    roomsUsed: 0,
    isSorted: true,
    canReuseRoot: null,
    message: `Đã sắp xếp theo start tăng dần: ${sorted
      .map((iv) => `${iv.id}[${iv.start}–${iv.end}]`)
      .join(", ")}. Khởi tạo Min-Heap rỗng.`,
    codeLine: 6,
  };

  const minHeap = new RoomEndMinHeap();
  const rooms: InternalRoom[] = [];

  // Bước 2: Duyệt từng khoảng theo start tăng dần
  for (let i = 0; i < sorted.length; i++) {
    const iv = sorted[i];
    iv.status = "COMPARE";
    const earliest = minHeap.peek();

    const canReuse = earliest !== undefined && earliest.endTime <= iv.start;

    yield {
      stage: "EVALUATE",
      intervals: cloneVisualIntervals(sorted),
      rooms: cloneRooms(
        rooms,
        earliest ? earliest.roomId : null,
        canReuse ? "PEEKED_FREE" : "PEEKED_BUSY"
      ),
      minHeap: minHeap.snapshot(),
      activeIntervalId: iv.id,
      activeRoomId: earliest ? earliest.roomId : null,
      maxTime,
      maxConcurrencyDepth,
      roomsUsed: rooms.length,
      isSorted: true,
      canReuseRoot: earliest ? canReuse : false,
      message: earliest
        ? `Xét ${iv.id} [${iv.start}–${iv.end}]: đỉnh Min-Heap là Phòng ${earliest.roomId} (end = ${earliest.endTime}). Kiểm tra ${earliest.endTime} ≤ ${iv.start}? → ${
            canReuse ? "ĐÚNG (Tái sử dụng)" : "SAI (Mọi phòng đang bận)"
          }.`
        : `Xét ${iv.id} [${iv.start}–${iv.end}]: Min-Heap đang rỗng → cần mở Phòng 1.`,
      codeLine: 12,
    };

    if (earliest !== undefined && earliest.endTime <= iv.start) {
      const popped = minHeap.pop();
      const targetRoomId = popped ? popped.roomId : earliest.roomId;
      const roomObj = rooms[targetRoomId - 1];
      roomObj.intervals.push({ id: iv.id, start: iv.start, end: iv.end });
      roomObj.endTime = iv.end;

      minHeap.push({
        roomId: targetRoomId,
        endTime: iv.end,
        lastIntervalId: iv.id,
      });

      iv.status = "ASSIGNED";
      iv.roomId = targetRoomId;

      yield {
        stage: "REUSE_ROOM",
        intervals: cloneVisualIntervals(sorted),
        rooms: cloneRooms(rooms, targetRoomId, "REUSED"),
        minHeap: minHeap.snapshot(),
        activeIntervalId: iv.id,
        activeRoomId: targetRoomId,
        maxTime,
        maxConcurrencyDepth,
        roomsUsed: rooms.length,
        isSorted: true,
        canReuseRoot: true,
        message: `Tái sử dụng Phòng ${targetRoomId} cho ${iv.id} [${iv.start}–${iv.end}] (vì ${earliest.endTime} ≤ ${iv.start}). Cập nhật endTime trong Min-Heap thành ${iv.end}.`,
        codeLine: 16,
      };
    } else {
      const newRoomId = rooms.length + 1;
      rooms.push({
        roomId: newRoomId,
        intervals: [{ id: iv.id, start: iv.start, end: iv.end }],
        endTime: iv.end,
      });

      minHeap.push({
        roomId: newRoomId,
        endTime: iv.end,
        lastIntervalId: iv.id,
      });

      iv.status = "ASSIGNED";
      iv.roomId = newRoomId;

      yield {
        stage: "NEW_ROOM",
        intervals: cloneVisualIntervals(sorted),
        rooms: cloneRooms(rooms, newRoomId, "NEW"),
        minHeap: minHeap.snapshot(),
        activeIntervalId: iv.id,
        activeRoomId: newRoomId,
        maxTime,
        maxConcurrencyDepth,
        roomsUsed: rooms.length,
        isSorted: true,
        canReuseRoot: false,
        message: earliest
          ? `Không phòng nào rảnh trước t=${iv.start} (sớm nhất là Phòng ${earliest.roomId} kết thúc lúc ${earliest.endTime}) → Mở Phòng ${newRoomId} cho ${iv.id} [${iv.start}–${iv.end}].`
          : `Mở Phòng ${newRoomId} và xếp ${iv.id} [${iv.start}–${iv.end}] vào phòng đầu tiên, đẩy (end=${iv.end}, Phòng ${newRoomId}) vào Min-Heap.`,
        codeLine: 21,
      };
    }
  }

  yield {
    stage: "COMPLETE",
    intervals: cloneVisualIntervals(sorted),
    rooms: cloneRooms(rooms),
    minHeap: minHeap.snapshot(),
    activeIntervalId: null,
    activeRoomId: null,
    maxTime,
    maxConcurrencyDepth,
    roomsUsed: rooms.length,
    isSorted: true,
    canReuseRoot: null,
    message: `Hoàn tất! Đã xếp 100% (${sorted.length}/${sorted.length}) khoảng thời gian không chồng lấp trên tối thiểu ${rooms.length} phòng (= độ chồng lấp cực đại d = ${maxConcurrencyDepth}).`,
    codeLine: 24,
  };
}
