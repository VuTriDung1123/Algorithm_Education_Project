export type JobStatus = "PENDING" | "EVALUATING" | "SCHEDULED" | "REJECTED";

export type SlotHighlight =
  | "EMPTY"
  | "OCCUPIED"
  | "SCANNING_FREE"
  | "SCANNING_OCCUPIED"
  | "JUST_PLACED";

export type JobStage =
  | "INIT"
  | "SORT"
  | "EVALUATE"
  | "SCAN_SLOT"
  | "SCHEDULED"
  | "REJECTED"
  | "COMPLETE";

export interface JobInput {
  id: string;
  deadline: number;
  profit: number;
}

export interface JobVisualItem extends JobInput {
  status: JobStatus;
  assignedSlot: number | null;
}

export interface TimeSlotState {
  slotNumber: number;
  jobId: string | null;
  profit: number | null;
  deadline: number | null;
  state: SlotHighlight;
}

export interface JobSchedulingStep {
  stage: JobStage;
  jobs: JobVisualItem[];
  slots: TimeSlotState[];
  maxDeadline: number;
  activeJobId: string | null;
  scanningSlot: number | null;
  totalProfit: number;
  scheduledCount: number;
  isSorted: boolean;
  message: string;
  codeLine: number;
}

export type JobPresetId = "classic" | "cascade";

export interface JobPreset {
  id: JobPresetId;
  label: string;
  subtitle: string;
  jobs: JobInput[];
}

export const JOB_MIN_DEADLINE = 1;
export const JOB_MAX_DEADLINE = 8;
export const JOB_MIN_PROFIT = 1;
export const JOB_MAX_PROFIT = 999;
export const JOB_MAX_COUNT = 10;

export const JOB_PRESETS: JobPreset[] = [
  {
    id: "classic",
    label: "Kinh điển (6 việc · Lợi nhuận = 202)",
    subtitle:
      "J1 (d=2, p=100) chiếm Slot 2 để nhường Slot 1 cho J3 (d=2, p=27), trong khi J4 và J2 bị loại vì kín hạn d=1.",
    jobs: [
      { id: "J2", deadline: 1, profit: 19 },
      { id: "J5", deadline: 3, profit: 15 },
      { id: "J1", deadline: 2, profit: 100 },
      { id: "J4", deadline: 1, profit: 25 },
      { id: "J6", deadline: 4, profit: 60 },
      { id: "J3", deadline: 2, profit: 27 },
    ],
  },
  {
    id: "cascade",
    label: "Quét ngược dày đặc (7 việc · Lợi nhuận = 1090)",
    subtitle:
      "Ba việc cùng hạn d=3 (W1, W2, W3) nối tiếp lấp kín Slot 3 → 2 → 1, buộc W4 và W7 quét ngược toàn phần rồi bị từ chối.",
    jobs: [
      { id: "W4", deadline: 2, profit: 120 },
      { id: "W1", deadline: 3, profit: 250 },
      { id: "W7", deadline: 5, profit: 90 },
      { id: "W5", deadline: 5, profit: 300 },
      { id: "W2", deadline: 3, profit: 200 },
      { id: "W6", deadline: 4, profit: 160 },
      { id: "W3", deadline: 3, profit: 180 },
    ],
  },
];

export function cloneJobInputs(jobs: JobInput[]): JobInput[] {
  return jobs.map((job) => ({
    id: job.id,
    deadline: job.deadline,
    profit: job.profit,
  }));
}

export function validateSingleJob(
  deadline: number,
  profit: number
): string | null {
  if (!Number.isSafeInteger(deadline) || !Number.isSafeInteger(profit)) {
    return "Deadline và lợi nhuận phải là số nguyên hợp lệ.";
  }
  if (deadline < JOB_MIN_DEADLINE || deadline > JOB_MAX_DEADLINE) {
    return `Hạn chót (deadline) phải nằm trong khoảng [${JOB_MIN_DEADLINE}, ${JOB_MAX_DEADLINE}].`;
  }
  if (profit < JOB_MIN_PROFIT || profit > JOB_MAX_PROFIT) {
    return `Lợi nhuận (profit) phải nằm trong khoảng [${JOB_MIN_PROFIT}, ${JOB_MAX_PROFIT}].`;
  }
  return null;
}

export function validateJobList(jobs: JobInput[]): string | null {
  if (jobs.length > JOB_MAX_COUNT) {
    return `Tối đa chỉ hỗ trợ ${JOB_MAX_COUNT} công việc.`;
  }
  const seenIds = new Set<string>();
  for (const job of jobs) {
    const trimmedId = job.id.trim();
    if (!trimmedId) {
      return "Mã công việc không được để trống.";
    }
    if (seenIds.has(trimmedId)) {
      return `Trùng mã công việc "${trimmedId}".`;
    }
    seenIds.add(trimmedId);
    const err = validateSingleJob(job.deadline, job.profit);
    if (err) {
      return `Công việc ${trimmedId}: ${err}`;
    }
  }
  return null;
}

function cloneVisualJobs(jobs: JobVisualItem[]): JobVisualItem[] {
  return jobs.map((job) => ({
    id: job.id,
    deadline: job.deadline,
    profit: job.profit,
    status: job.status,
    assignedSlot: job.assignedSlot,
  }));
}

function cloneSlots(
  baseSlots: Array<JobInput | null>,
  highlightSlot: number | null = null,
  highlightType: SlotHighlight | null = null
): TimeSlotState[] {
  const result: TimeSlotState[] = [];
  for (let t = 1; t < baseSlots.length; t++) {
    const occupant = baseSlots[t];
    let state: SlotHighlight = occupant ? "OCCUPIED" : "EMPTY";
    if (highlightSlot === t && highlightType !== null) {
      state = highlightType;
    }
    result.push({
      slotNumber: t,
      jobId: occupant ? occupant.id : null,
      profit: occupant ? occupant.profit : null,
      deadline: occupant ? occupant.deadline : null,
      state,
    });
  }
  return result;
}

export function* generateJobScheduling(
  inputJobs: JobInput[]
): Generator<JobSchedulingStep> {
  const validationError = validateJobList(inputJobs);
  if (validationError) {
    throw new Error(validationError);
  }

  if (inputJobs.length === 0) {
    yield {
      stage: "COMPLETE",
      jobs: [],
      slots: [],
      maxDeadline: 0,
      activeJobId: null,
      scanningSlot: null,
      totalProfit: 0,
      scheduledCount: 0,
      isSorted: true,
      message: "Danh sách công việc trống — Tổng lợi nhuận = 0.",
      codeLine: 2,
    };
    return;
  }

  const initialJobs: JobVisualItem[] = inputJobs.map((job) => ({
    id: job.id.trim(),
    deadline: job.deadline,
    profit: job.profit,
    status: "PENDING",
    assignedSlot: null,
  }));

  const maxDeadline = Math.max(...initialJobs.map((j) => j.deadline));
  // 1-indexed array: slots[1..maxDeadline]
  const slots: Array<JobInput | null> = Array<JobInput | null>(
    maxDeadline + 1
  ).fill(null);

  yield {
    stage: "INIT",
    jobs: cloneVisualJobs(initialJobs),
    slots: cloneSlots(slots),
    maxDeadline,
    activeJobId: null,
    scanningSlot: null,
    totalProfit: 0,
    scheduledCount: 0,
    isSorted: false,
    message: `Khởi tạo ${initialJobs.length} công việc với maxDeadline = ${maxDeadline}. Chuẩn bị sắp xếp giảm dần theo lợi nhuận.`,
    codeLine: 1,
  };

  // Bước 1: Sắp xếp giảm dần theo lợi nhuận (tie-break ổn định theo deadline giảm dần rồi id)
  const sorted: JobVisualItem[] = cloneVisualJobs(initialJobs).sort(
    (a, b) =>
      b.profit - a.profit || b.deadline - a.deadline || a.id.localeCompare(b.id)
  );

  yield {
    stage: "SORT",
    jobs: cloneVisualJobs(sorted),
    slots: cloneSlots(slots),
    maxDeadline,
    activeJobId: null,
    scanningSlot: null,
    totalProfit: 0,
    scheduledCount: 0,
    isSorted: true,
    message: `Đã sắp xếp giảm dần theo profit: ${sorted
      .map((j) => `${j.id}(+${j.profit}, d=${j.deadline})`)
      .join(" → ")}. Tạo ${maxDeadline} khung giờ trống [Slot 1 .. Slot ${maxDeadline}].`,
    codeLine: 6,
  };

  let totalProfit = 0;
  let scheduledCount = 0;

  // Bước 2: Duyệt từng công việc và quét ngược từ min(deadline, maxDeadline) về 1
  for (let i = 0; i < sorted.length; i++) {
    const job = sorted[i];
    job.status = "EVALUATING";
    const startSlot = Math.min(job.deadline, maxDeadline);

    yield {
      stage: "EVALUATE",
      jobs: cloneVisualJobs(sorted),
      slots: cloneSlots(slots),
      maxDeadline,
      activeJobId: job.id,
      scanningSlot: null,
      totalProfit,
      scheduledCount,
      isSorted: true,
      message: `Xét ${job.id} (deadline = ${job.deadline}, profit = +${job.profit}). Quét ngược tìm khung giờ trống muộn nhất từ Slot ${startSlot} → Slot 1.`,
      codeLine: 10,
    };

    let placed = false;

    for (let t = startSlot; t >= 1; t--) {
      const occupant = slots[t];
      if (occupant === null) {
        yield {
          stage: "SCAN_SLOT",
          jobs: cloneVisualJobs(sorted),
          slots: cloneSlots(slots, t, "SCANNING_FREE"),
          maxDeadline,
          activeJobId: job.id,
          scanningSlot: t,
          totalProfit,
          scheduledCount,
          isSorted: true,
          message: `Kiểm tra Slot ${t}: TRỐNG! Đây là khung giờ muộn nhất ≤ ${job.deadline} dành cho ${job.id}.`,
          codeLine: 13,
        };

        slots[t] = { id: job.id, deadline: job.deadline, profit: job.profit };
        job.status = "SCHEDULED";
        job.assignedSlot = t;
        totalProfit += job.profit;
        scheduledCount += 1;
        placed = true;

        yield {
          stage: "SCHEDULED",
          jobs: cloneVisualJobs(sorted),
          slots: cloneSlots(slots, t, "JUST_PLACED"),
          maxDeadline,
          activeJobId: job.id,
          scanningSlot: t,
          totalProfit,
          scheduledCount,
          isSorted: true,
          message: `Xếp ${job.id} vào Slot ${t} (hoàn thành lúc t=${t} ≤ d=${job.deadline}) → Tổng lợi nhuận tăng lên ${totalProfit} (+${job.profit})!`,
          codeLine: 15,
        };
        break;
      } else {
        yield {
          stage: "SCAN_SLOT",
          jobs: cloneVisualJobs(sorted),
          slots: cloneSlots(slots, t, "SCANNING_OCCUPIED"),
          maxDeadline,
          activeJobId: job.id,
          scanningSlot: t,
          totalProfit,
          scheduledCount,
          isSorted: true,
          message: `Kiểm tra Slot ${t}: đã bị chiếm bởi ${occupant.id} (+${occupant.profit}) → tiếp tục lùi về ${
            t > 1 ? `Slot ${t - 1}` : "hết khung giờ"
          }.`,
          codeLine: 12,
        };
      }
    }

    if (!placed) {
      job.status = "REJECTED";
      yield {
        stage: "REJECTED",
        jobs: cloneVisualJobs(sorted),
        slots: cloneSlots(slots),
        maxDeadline,
        activeJobId: job.id,
        scanningSlot: null,
        totalProfit,
        scheduledCount,
        isSorted: true,
        message: `Từ chối ${job.id} (d=${job.deadline}, +${job.profit}): mọi khung giờ từ Slot 1 đến Slot ${startSlot} đều đã kín.`,
        codeLine: 21,
      };
    }
  }

  const finalScheduleSummary = cloneSlots(slots)
    .filter((s) => s.jobId !== null)
    .map((s) => `Slot ${s.slotNumber}: ${s.jobId}(+${s.profit})`)
    .join(" · ");

  yield {
    stage: "COMPLETE",
    jobs: cloneVisualJobs(sorted),
    slots: cloneSlots(slots),
    maxDeadline,
    activeJobId: null,
    scanningSlot: null,
    totalProfit,
    scheduledCount,
    isSorted: true,
    message: `Hoàn tất! Đã lên lịch ${scheduledCount}/${sorted.length} công việc với Tổng lợi nhuận tối ưu = ${totalProfit} (${finalScheduleSummary || "không có"}).`,
    codeLine: 24,
  };
}
