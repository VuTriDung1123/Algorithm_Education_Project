"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  BookOpen,
  X,
  Code2,
  Activity,
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Plus,
  Trash2,
  DoorOpen,
  Layers,
  ArrowDownUp,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { HankoSeal, KintsugiDivider } from "@/components/JapaneseDecor";
import {
  INTERVAL_MAX_COUNT,
  INTERVAL_MAX_TIME,
  INTERVAL_MIN_TIME,
  INTERVAL_PRESETS,
  IntervalInput,
  IntervalPartitioningStep,
  IntervalPresetId,
  IntervalStage,
  IntervalStatus,
  IntervalVisualItem,
  RoomLaneState,
  cloneIntervalInputs,
  computeMaxConcurrencyDepth,
  generateIntervalPartitioning,
  validateIntervalList,
  validateSingleInterval,
} from "@/lib/greedy/intervalSchedulingLogic";
import { intervalSchedulingSnippets } from "@/lib/greedy/intervalSchedulingCode";

const MAX_STEPS = 500;
const CODE_LINES = intervalSchedulingSnippets.javascript.split("\n");

const ROOM_PALETTE = [
  {
    bar: "bg-[#d4a359]/35 border-[#e9c987] text-[#faf5ec]",
    badge: "bg-[#d4a359]/20 border-[#d4a359]/50 text-[#e9c987]",
  },
  {
    bar: "bg-emerald-600/35 border-emerald-400 text-emerald-100",
    badge: "bg-emerald-500/20 border-emerald-400/50 text-emerald-200",
  },
  {
    bar: "bg-sky-600/35 border-sky-400 text-sky-100",
    badge: "bg-sky-500/20 border-sky-400/50 text-sky-200",
  },
  {
    bar: "bg-rose-600/35 border-rose-400 text-rose-100",
    badge: "bg-rose-500/20 border-rose-400/50 text-rose-200",
  },
  {
    bar: "bg-purple-600/35 border-purple-400 text-purple-100",
    badge: "bg-purple-500/20 border-purple-400/50 text-purple-200",
  },
  {
    bar: "bg-teal-600/35 border-teal-400 text-teal-100",
    badge: "bg-teal-500/20 border-teal-400/50 text-teal-200",
  },
];

function getRoomStyle(roomId: number) {
  return ROOM_PALETTE[(roomId - 1) % ROOM_PALETTE.length];
}

function parseStrictInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  const num = Number(trimmed);
  return Number.isSafeInteger(num) ? num : null;
}

function getNextIntervalId(existing: IntervalInput[]): string {
  const used = new Set(existing.map((item) => item.id));
  for (let i = 1; i <= 99; i++) {
    const candidate = `I${i}`;
    if (!used.has(candidate)) return candidate;
  }
  return `I${existing.length + 1}`;
}

function getStageBadge(stage: IntervalStage): {
  text: string;
  className: string;
} {
  switch (stage) {
    case "SORT":
      return {
        text: "Sắp xếp theo Start ↑",
        className: "bg-sky-500/20 border-sky-400/50 text-sky-200",
      };
    case "EVALUATE":
      return {
        text: "Kiểm tra đỉnh Min-Heap",
        className: "bg-amber-500/20 border-amber-400/50 text-amber-200",
      };
    case "REUSE_ROOM":
      return {
        text: "Tái sử dụng phòng cũ",
        className: "bg-emerald-500/20 border-emerald-400/50 text-emerald-200",
      };
    case "NEW_ROOM":
      return {
        text: "Mở thêm phòng mới",
        className: "bg-rose-500/20 border-rose-400/50 text-rose-200",
      };
    case "COMPLETE":
      return {
        text: "Hoàn thành · Số phòng = Độ sâu d",
        className: "bg-emerald-500/20 border-emerald-400/50 text-emerald-200",
      };
    case "INIT":
    default:
      return {
        text: "Sẵn sàng",
        className: "bg-slate-800 border-slate-700 text-slate-300",
      };
  }
}

function getLaneHighlightClasses(highlight: RoomLaneState["highlight"]): string {
  switch (highlight) {
    case "REUSED":
      return "border-emerald-400/80 bg-emerald-950/25 ring-1 ring-emerald-400/40";
    case "NEW":
      return "border-[#e9c987]/85 bg-amber-950/25 ring-1 ring-[#d4a359]/45";
    case "PEEKED_FREE":
      return "border-emerald-400/60 bg-emerald-950/15";
    case "PEEKED_BUSY":
      return "border-rose-500/65 bg-rose-950/20";
    case "NORMAL":
    default:
      return "border-slate-800 bg-slate-900/60";
  }
}

function IntervalPartitioningTheory() {
  return (
    <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
      <p>
        <strong>Bài toán Phân hoạch Khoảng / Số Phòng Họp Tối Thiểu (Interval Partitioning / Classroom Allocation)</strong>{" "}
        khác căn bản với <em>Activity Selection</em>: thay vì loại bớt để chọn tập con trên 1
        phòng, ta phải <strong className="text-[#e9c987]">xếp TẤT CẢ các khoảng thời gian</strong>{" "}
        sao cho không có hai khoảng nào trùng nhau trong cùng một phòng và{" "}
        <strong className="text-emerald-400">số phòng sử dụng là ít nhất</strong>.
      </p>

      <ul className="list-disc pl-5 space-y-2">
        <li>
          <strong>Chiến lược Tham lam + Min-Heap:</strong>
          <ol className="list-decimal pl-5 mt-1 space-y-1 text-slate-400">
            <li>
              Sắp xếp tất cả khoảng tăng dần theo{" "}
              <code className="text-amber-300">start</code> (khác với Activity Selection vốn
              sắp xếp theo <code>finish</code>!).
            </li>
            <li>
              Duy trì một <strong className="text-[#e9c987]">Min-Heap</strong> lưu thời điểm
              kết thúc <code>(endTime, roomId)</code> của các phòng đang mở. Đỉnh Heap luôn là
              phòng giải phóng sớm nhất!
            </li>
            <li>
              Khi xét khoảng <code>[s, e]</code>: nếu đỉnh Heap thỏa{" "}
              <code className="text-emerald-300">earliestEnd ≤ s</code>, ta rút đỉnh ra, tái
              sử dụng phòng đó và đẩy lại <code>(e, roomId)</code>. Ngược lại, mọi phòng hiện
              có đều đang bận tại thời điểm <code>s</code> → bắt buộc mở phòng mới!
            </li>
          </ol>
        </li>
        <li>
          <strong>Chứng minh Tối ưu tuyệt đối (Cận dưới Độ sâu d):</strong> Gọi{" "}
          <code>d</code> là <em>độ chồng lấp cực đại (max concurrency depth)</em> — số lượng
          khoảng lớn nhất cùng hoạt động tại một thời điểm. Bất kỳ cách xếp hợp lệ nào cũng
          cần ít nhất <code>d</code> phòng. Khi thuật toán mở phòng thứ <code>k</code> cho
          khoảng <code>I</code>, toàn bộ <code>k - 1</code> phòng trước đó đều đang có khoảng
          bắt đầu <code>≤ I.start</code> và kết thúc <code>&gt; I.start</code> → tồn tại{" "}
          <code>k</code> khoảng đồng thời chồng lấp tại <code>I.start</code>, suy ra{" "}
          <code>k ≤ d</code>. Do đó số phòng dùng luôn đạt đúng{" "}
          <strong className="text-emerald-400">k = d (tối ưu tuyệt đối)</strong>!
        </li>
        <li>
          <strong>Độ phức tạp:</strong> Sắp xếp <code>O(n log n)</code> + tối đa{" "}
          <code>n</code> thao tác <code>pop/push</code> trên Min-Heap kích thước{" "}
          <code>≤ n</code> → Tổng{" "}
          <span className="text-[#e9c987] font-mono font-semibold">O(n log n)</span> thời
          gian, <span className="font-mono">O(n)</span> bộ nhớ.
        </li>
      </ul>
    </div>
  );
}

export default function IntervalPartitioningPage() {
  const [presetId, setPresetId] = useState<IntervalPresetId>("lectures");
  const [intervals, setIntervals] = useState<IntervalInput[]>(() =>
    cloneIntervalInputs(INTERVAL_PRESETS[0].intervals)
  );
  const [startInput, setStartInput] = useState("5");
  const [endInput, setEndInput] = useState("9");
  const [inputError, setInputError] = useState<string | null>(null);

  const [timeline, setTimeline] = useState<IntervalPartitioningStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speed, setSpeed] = useState(750);
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);

  const activePreset =
    INTERVAL_PRESETS.find((p) => p.id === presetId) ?? INTERVAL_PRESETS[0];

  const collectSteps = useCallback(
    (items: IntervalInput[]): IntervalPartitioningStep[] => {
      const steps: IntervalPartitioningStep[] = [];
      for (const step of generateIntervalPartitioning(items)) {
        steps.push(step);
        if (steps.length >= MAX_STEPS) break;
      }
      return steps;
    },
    []
  );

  const resetPlayback = useCallback(() => {
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
    setInputError(null);
  }, []);

  const handlePresetChange = (nextId: IntervalPresetId) => {
    const preset = INTERVAL_PRESETS.find((p) => p.id === nextId);
    if (!preset) return;
    setPresetId(nextId);
    setIntervals(cloneIntervalInputs(preset.intervals));
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
    setInputError(null);
  };

  const handleAddInterval = () => {
    if (isAnimating) return;
    if (intervals.length >= INTERVAL_MAX_COUNT) {
      setInputError(`Tối đa chỉ được thêm ${INTERVAL_MAX_COUNT} khoảng thời gian.`);
      return;
    }
    const start = parseStrictInt(startInput);
    const end = parseStrictInt(endInput);
    if (start === null || end === null) {
      setInputError("Thời gian start và end phải là số nguyên hợp lệ.");
      return;
    }
    const err = validateSingleInterval(start, end);
    if (err) {
      setInputError(err);
      return;
    }
    const nextId = getNextIntervalId(intervals);
    setIntervals((prev) => [...prev, { id: nextId, start, end }]);
    setTimeline([]);
    setCurrentStep(0);
    setInputError(null);
  };

  const handleRemoveInterval = (idToRemove: string) => {
    if (isAnimating) return;
    if (intervals.length <= 1) {
      setInputError("Cần giữ lại ít nhất 1 khoảng thời gian để mô phỏng.");
      return;
    }
    setIntervals((prev) => prev.filter((item) => item.id !== idToRemove));
    setTimeline([]);
    setCurrentStep(0);
    setInputError(null);
  };

  useEffect(() => {
    if (!isAnimating || timeline.length === 0) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (currentStep < timeline.length - 1) {
      timer = setTimeout(() => setCurrentStep((prev) => prev + 1), speed);
    } else {
      timer = setTimeout(() => setIsAnimating(false), Math.min(speed, 450));
    }
    return () => {
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [isAnimating, currentStep, timeline.length, speed]);

  const activeStep = timeline[currentStep];

  const previewIntervals: IntervalVisualItem[] = useMemo(
    () =>
      intervals.map((iv) => ({
        ...iv,
        status: "PENDING" as IntervalStatus,
        roomId: null,
      })),
    [intervals]
  );

  const previewMaxTime = useMemo(() => {
    if (intervals.length === 0) return 12;
    return Math.max(1, ...intervals.map((iv) => iv.end));
  }, [intervals]);

  const previewDepth = useMemo(
    () => computeMaxConcurrencyDepth(intervals),
    [intervals]
  );

  const displayedIntervals = activeStep?.intervals ?? previewIntervals;
  const displayedRooms = activeStep?.rooms ?? [];
  const displayedHeap = activeStep?.minHeap ?? [];
  const displayedMaxTime = activeStep?.maxTime ?? previewMaxTime;
  const maxConcurrencyDepth = activeStep?.maxConcurrencyDepth ?? previewDepth;
  const roomsUsed = activeStep?.roomsUsed ?? 0;
  const activeIntervalId = activeStep?.activeIntervalId ?? null;
  const stage: IntervalStage = activeStep?.stage ?? "INIT";
  const stageBadge = getStageBadge(stage);
  const heapRoot = displayedHeap[0] ?? null;

  const activeInterval = useMemo(
    () => displayedIntervals.find((iv) => iv.id === activeIntervalId) ?? null,
    [displayedIntervals, activeIntervalId]
  );

  const currentMessage =
    activeStep?.message ??
    `Sẵn sàng phân hoạch ${intervals.length} khoảng vào số phòng tối thiểu (độ chồng lấp cực đại d = ${previewDepth}). Nhấn "Bắt đầu" hoặc "Tiến" để sắp xếp theo start và điều phối bằng Min-Heap.`;

  const axisTicks = useMemo(() => {
    const tickStep = displayedMaxTime > 16 ? 2 : 1;
    const ticks: number[] = [];
    for (let t = 0; t <= displayedMaxTime; t += tickStep) {
      ticks.push(t);
    }
    if (ticks[ticks.length - 1] !== displayedMaxTime) {
      ticks.push(displayedMaxTime);
    }
    return ticks;
  }, [displayedMaxTime]);

  const buildValidatedTimeline = (): IntervalPartitioningStep[] | null => {
    if (intervals.length === 0) {
      setInputError("Danh sách khoảng thời gian đang trống.");
      return null;
    }
    const err = validateIntervalList(intervals);
    if (err) {
      setInputError(err);
      return null;
    }
    setInputError(null);
    return collectSteps(intervals);
  };

  const handlePlayPause = () => {
    if (isAnimating) {
      setIsAnimating(false);
      return;
    }
    if (timeline.length === 0) {
      const steps = buildValidatedTimeline();
      if (!steps || steps.length === 0) return;
      setTimeline(steps);
      setCurrentStep(0);
      setIsAnimating(true);
      return;
    }
    if (currentStep >= timeline.length - 1) {
      setCurrentStep(0);
    }
    setIsAnimating(true);
  };

  const handleStepBackward = () => {
    if (isAnimating || timeline.length === 0 || currentStep <= 0) return;
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  const handleStepForward = () => {
    if (isAnimating) return;
    if (timeline.length === 0) {
      const steps = buildValidatedTimeline();
      if (!steps || steps.length === 0) return;
      setTimeline(steps);
      setCurrentStep(0);
      return;
    }
    if (currentStep < timeline.length - 1) {
      setCurrentStep((prev) => Math.min(timeline.length - 1, prev + 1));
    }
  };

  const isCompleted = timeline.length > 0 && currentStep >= timeline.length - 1;
  const playLabel = isAnimating
    ? "Tạm dừng"
    : timeline.length === 0
      ? "Bắt đầu"
      : isCompleted
        ? "Chạy lại"
        : "Tiếp tục";

  return (
    <main className="flex min-h-screen flex-col items-center bg-slate-950 text-white p-4 md:p-8 relative font-sans">
      {/* THEORY MODAL */}
      <AnimatePresence>
        {isTheoryOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
            onClick={() => setIsTheoryOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-[#d4a359]/40 p-6 rounded-2xl w-full max-w-2xl shadow-2xl max-h-[85vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-4 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <HankoSeal kanji="室" title="Interval Partitioning" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0]">
                    Lý thuyết Phân hoạch Khoảng (Minimum Rooms)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsTheoryOpen(false)}
                  className="text-slate-400 hover:text-white p-1"
                  aria-label="Đóng lý thuyết"
                >
                  <X size={20} />
                </button>
              </div>
              <IntervalPartitioningTheory />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TOP BAR */}
      <div className="w-full max-w-7xl mb-5 flex justify-between items-center">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900/90 border border-slate-800 text-slate-300 hover:text-[#e9c987] hover:border-[#d4a359]/50 transition-colors text-sm"
        >
          <ArrowLeft size={18} />
          <span>Dashboard</span>
        </Link>
        <button
          type="button"
          onClick={() => setIsTheoryOpen(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900 border border-[#d4a359]/35 text-[#e9c987] hover:bg-slate-800 transition-colors text-sm font-medium"
          aria-label="Mở lý thuyết Interval Partitioning"
        >
          <BookOpen size={18} />
          <span>Lý thuyết</span>
        </button>
      </div>

      {/* HEADER */}
      <div className="flex items-center gap-3 mb-1.5">
        <HankoSeal kanji="室" title="区間分割" size="md" />
        <h1 className="text-3xl md:text-4xl font-extrabold bg-linear-to-r from-[#f4ece0] via-[#e9c987] to-[#d4a359] bg-clip-text text-transparent text-center">
          Interval Partitioning (Min Rooms)
        </h1>
      </div>
      <p className="text-slate-400 text-sm mb-3 text-center max-w-2xl">
        Xếp toàn bộ khoảng thời gian vào số phòng ít nhất bằng cách sắp xếp theo Start ↑ kết hợp Min-Heap thời điểm kết thúc (貪欲法 · O(n log n))
      </p>
      <KintsugiDivider className="w-full max-w-md mb-5" />

      {/* PRESET SELECTOR */}
      <div className="flex flex-wrap items-center justify-center gap-2 bg-slate-900 border border-[#d4a359]/25 p-1.5 rounded-xl mb-1">
        {INTERVAL_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => handlePresetChange(preset.id)}
            disabled={isAnimating}
            className={`px-4 py-2 rounded-lg text-xs md:text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              presetId === preset.id
                ? "bg-[#d4a359] text-slate-950 shadow"
                : "text-slate-300 hover:text-white hover:bg-slate-800/80"
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>
      <p className="text-xs text-slate-500 mb-6 text-center max-w-2xl">
        {activePreset.subtitle}
      </p>

      {/* MAIN GRID */}
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          {/* VISUALIZATION CARD */}
          <div className="jp-shoji-panel rounded-xl p-4 md:p-5 flex flex-col gap-5">
            {/* TOP METRICS */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-slate-950/85 border border-[#d4a359]/35 rounded-lg p-3 flex items-center justify-between">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">
                    Số phòng tối thiểu
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-mono font-extrabold text-[#e9c987]">
                      {roomsUsed}
                    </span>
                    {stage === "COMPLETE" && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-bold">
                        = d (Tối ưu)
                      </span>
                    )}
                  </div>
                </div>
                <DoorOpen size={22} className="text-[#d4a359] shrink-0" />
              </div>

              <div className="bg-slate-950/85 border border-slate-800 rounded-lg p-3 flex items-center justify-between">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">
                    Độ chồng lấp cực đại (d)
                  </span>
                  <div className="text-2xl font-mono font-extrabold text-sky-300">
                    {maxConcurrencyDepth}
                    <span className="text-xs text-slate-500 font-normal ml-1">
                      phòng cận dưới
                    </span>
                  </div>
                </div>
                <Layers size={20} className="text-sky-400/80 shrink-0" />
              </div>

              <div className="bg-slate-950/85 border border-slate-800 rounded-lg p-3 flex flex-col justify-between gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    Đỉnh Min-Heap
                  </span>
                  <Sparkles size={14} className="text-amber-400" />
                </div>
                {heapRoot ? (
                  <div className="flex items-center justify-between gap-2 font-mono text-xs">
                    <span className="font-bold text-emerald-300">
                      Phòng {heapRoot.roomId}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-900 border border-[#d4a359]/40 text-[#e9c987] font-bold">
                      end = {heapRoot.endTime}
                    </span>
                  </div>
                ) : (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold border truncate w-fit ${stageBadge.className}`}
                  >
                    {stageBadge.text}
                  </span>
                )}
              </div>
            </div>

            {/* INTERVAL QUEUE STRIP (SORTED BY START) */}
            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <span className="text-[11px] font-mono uppercase tracking-wider font-bold text-slate-300 flex items-center gap-1.5">
                  <ArrowDownUp size={13} className="text-[#d4a359]" />
                  Hàng đợi khoảng thời gian ({displayedIntervals.length})
                </span>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                    activeStep?.isSorted
                      ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                      : "bg-slate-800 border-slate-700 text-slate-400"
                  }`}
                >
                  {activeStep?.isSorted
                    ? "Đã sắp xếp Start tăng dần ↑"
                    : "Thứ tự nhập ban đầu"}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {displayedIntervals.map((iv) => {
                  const roomStyle =
                    iv.roomId !== null ? getRoomStyle(iv.roomId) : null;
                  return (
                    <motion.div
                      layout
                      key={iv.id}
                      className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs flex items-center gap-2 transition-colors ${
                        iv.status === "COMPARE"
                          ? "bg-amber-500/25 border-amber-400 text-amber-100 ring-2 ring-amber-400/40 font-bold"
                          : iv.status === "ASSIGNED" && roomStyle
                            ? `${roomStyle.badge} opacity-95`
                            : "bg-slate-900/90 border-slate-700 text-slate-300"
                      }`}
                    >
                      <span className="font-bold">{iv.id}</span>
                      <span className="opacity-85">
                        [{iv.start}–{iv.end}]
                      </span>
                      {iv.roomId !== null && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-950/75 border border-current/30 font-bold">
                          P{iv.roomId}
                        </span>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* MULTI-LANE ROOM GANTT CHART */}
            <div className="bg-slate-950/75 border border-slate-800/90 rounded-xl p-4 overflow-x-auto">
              <div className="min-w-[540px]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <span className="text-xs font-mono font-bold text-[#f4ece0] flex items-center gap-1.5">
                    <DoorOpen size={14} className="text-[#d4a359]" />
                    Sơ đồ Gantt Đa Làn Phòng Học (0 .. {displayedMaxTime})
                  </span>
                  {activeInterval && (
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/45 text-amber-200">
                      Đang phân bổ: {activeInterval.id} [{activeInterval.start}–
                      {activeInterval.end}]
                    </span>
                  )}
                </div>

                {displayedRooms.length === 0 ? (
                  <div className="min-h-[140px] rounded-lg border border-dashed border-slate-800 flex flex-col items-center justify-center text-center p-6 gap-2">
                    <DoorOpen size={24} className="text-slate-600" />
                    <p className="text-xs font-mono text-slate-500">
                      Chưa mở phòng nào. Nhấn &ldquo;Bắt đầu&rdquo; hoặc
                      &ldquo;Tiến&rdquo; để quan sát các làn Phòng 1, Phòng 2, ...
                      tự động mở rộng theo nhu cầu thực tế.
                    </p>
                  </div>
                ) : (
                  <div className="relative pl-24 pr-3 pt-6 pb-2">
                    {/* Vertical Grid Lines + Axis Ticks */}
                    <div className="absolute inset-y-0 left-24 right-3 pointer-events-none">
                      {axisTicks.map((tick) => {
                        const pct = (tick / displayedMaxTime) * 100;
                        return (
                          <div
                            key={tick}
                            className="absolute top-0 bottom-0 border-l border-slate-800/80"
                            style={{ left: `${pct}%` }}
                          >
                            <span className="absolute -top-0.5 -translate-x-1/2 text-[10px] font-mono text-slate-500 bg-slate-950 px-1">
                              {tick}
                            </span>
                          </div>
                        );
                      })}

                      {/* Active Interval Evaluation Band */}
                      {activeInterval && stage === "EVALUATE" && (
                        <div
                          style={{
                            left: `${(activeInterval.start / displayedMaxTime) * 100}%`,
                            width: `${((activeInterval.end - activeInterval.start) / displayedMaxTime) * 100}%`,
                          }}
                          className="absolute top-5 bottom-0 bg-amber-400/12 border-x border-dashed border-amber-400/65 z-10 pointer-events-none"
                        />
                      )}

                      {/* Heap Root Earliest-End Vertical Marker during evaluation */}
                      {heapRoot && stage === "EVALUATE" && (
                        <div
                          style={{
                            left: `${(heapRoot.endTime / displayedMaxTime) * 100}%`,
                          }}
                          className={`absolute top-4 bottom-0 border-l-2 border-dashed z-20 pointer-events-none ${
                            activeStep?.canReuseRoot
                              ? "border-emerald-400"
                              : "border-rose-400"
                          }`}
                        >
                          <span
                            className={`absolute -top-4 -translate-x-1/2 px-1.5 py-0.5 rounded font-mono text-[10px] font-bold whitespace-nowrap ${
                              activeStep?.canReuseRoot
                                ? "bg-emerald-500 text-slate-950"
                                : "bg-rose-500 text-white"
                            }`}
                          >
                            minEnd={heapRoot.endTime}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Dynamic Room Lanes */}
                    <div className="space-y-3 relative z-10 mt-2">
                      <AnimatePresence initial={false}>
                        {displayedRooms.map((room) => {
                          const style = getRoomStyle(room.roomId);
                          return (
                            <motion.div
                              key={room.roomId}
                              initial={{ opacity: 0, y: 12 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.3 }}
                              className="relative h-11 flex items-center"
                            >
                              {/* Lane Label */}
                              <div className="absolute -left-24 w-22 pr-2 flex flex-col items-end justify-center">
                                <span
                                  className={`px-2 py-0.5 rounded border font-mono text-[11px] font-bold ${style.badge}`}
                                >
                                  Phòng {room.roomId}
                                </span>
                                <span className="text-[9px] font-mono text-slate-500 mt-0.5">
                                  end={room.endTime}
                                </span>
                              </div>

                              {/* Lane Track */}
                              <div
                                className={`w-full h-10 rounded-lg border relative overflow-hidden transition-colors ${getLaneHighlightClasses(
                                  room.highlight
                                )}`}
                              >
                                {room.intervals.map((iv) => {
                                  const leftPct =
                                    (iv.start / displayedMaxTime) * 100;
                                  const widthPct =
                                    ((iv.end - iv.start) / displayedMaxTime) *
                                    100;
                                  const isJustPlaced =
                                    iv.id === activeIntervalId &&
                                    (stage === "REUSE_ROOM" ||
                                      stage === "NEW_ROOM");
                                  return (
                                    <motion.div
                                      key={iv.id}
                                      initial={{ opacity: 0, y: -12, scale: 0.94 }}
                                      animate={{ opacity: 1, y: 0, scale: 1 }}
                                      transition={{ duration: 0.3 }}
                                      style={{
                                        left: `${leftPct}%`,
                                        width: `${Math.max(widthPct, 3)}%`,
                                      }}
                                      className={`absolute top-1 bottom-1 rounded-md border px-1.5 flex items-center justify-center font-mono text-[11px] font-bold truncate ${
                                        style.bar
                                      } ${
                                        isJustPlaced
                                          ? "ring-2 ring-white/75 shadow-lg z-20"
                                          : "z-10"
                                      }`}
                                      title={`${iv.id}: [${iv.start}–${iv.end}] · Phòng ${room.roomId}`}
                                    >
                                      {iv.id} ({iv.start}–{iv.end})
                                    </motion.div>
                                  );
                                })}
                              </div>
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* LIVE MIN-HEAP OF ROOM END TIMES */}
            <div className="bg-slate-950/80 border border-[#d4a359]/25 rounded-xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#e9c987] flex items-center gap-1.5">
                  <Layers size={14} />
                  Min-Heap Thời Điểm Kết Thúc Phòng (Ưu tiên phòng rảnh sớm nhất)
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  Kích thước Heap: {displayedHeap.length}
                </span>
              </div>

              {displayedHeap.length === 0 ? (
                <p className="text-xs font-mono text-slate-500 py-1">
                  Min-Heap đang rỗng — phòng đầu tiên sẽ được thêm khi xét khoảng
                  đầu tiên.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {displayedHeap.map((entry, idx) => {
                    const isRoot = idx === 0;
                    const style = getRoomStyle(entry.roomId);
                    const rootStatusClass =
                      isRoot && stage === "EVALUATE"
                        ? activeStep?.canReuseRoot
                          ? "border-emerald-400 ring-2 ring-emerald-400/40 bg-emerald-950/35"
                          : "border-rose-400 ring-2 ring-rose-400/40 bg-rose-950/35"
                        : isRoot
                          ? "border-[#e9c987] bg-[#d4a359]/12 ring-1 ring-[#d4a359]/35"
                          : "border-slate-800 bg-slate-900/90";
                    return (
                      <motion.div
                        layout
                        key={entry.roomId}
                        className={`rounded-lg border p-2.5 flex flex-col gap-1 font-mono transition-colors ${rootStatusClass}`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] text-slate-500">
                            heap[{idx}]
                          </span>
                          {isRoot ? (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#d4a359] text-slate-950 font-bold uppercase">
                              MIN · Sớm nhất
                            </span>
                          ) : (
                            <span className="text-[9px] text-slate-500">
                              cha[{Math.floor((idx - 1) / 2)}]
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between mt-0.5">
                          <span
                            className={`text-xs font-bold px-1.5 py-0.5 rounded border ${style.badge}`}
                          >
                            Phòng {entry.roomId}
                          </span>
                          <span className="text-base font-extrabold text-[#f4ece0]">
                            end={entry.endTime}
                          </span>
                        </div>

                        <div className="text-[10px] text-slate-400 flex items-center justify-between">
                          <span>Cuối: {entry.lastIntervalId}</span>
                          {isRoot && stage === "COMPLETE" && (
                            <CheckCircle2
                              size={12}
                              className="text-emerald-400"
                            />
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* LEGEND */}
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[11px] font-mono text-slate-400 border-t border-slate-800/80 pt-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-amber-500/35 border border-amber-400 inline-block" />
                Đang xét (Compare)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-500/35 border border-emerald-400 inline-block" />
                Tái sử dụng (end ≤ start)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#d4a359]/35 border border-[#e9c987] inline-block" />
                Mở phòng mới (end &gt; start)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="px-1 rounded bg-[#d4a359] text-slate-950 font-bold text-[9px]">
                  MIN
                </span>
                Đỉnh Min-Heap (rảnh sớm nhất)
              </span>
            </div>
          </div>

          {/* LIVE MESSAGE BAR */}
          <div
            className={`bg-slate-900 border-l-4 ${
              stage === "COMPLETE" || stage === "REUSE_ROOM"
                ? "border-emerald-400"
                : stage === "NEW_ROOM"
                  ? "border-[#c93b32]"
                  : stage === "SORT"
                    ? "border-sky-400"
                    : "border-[#d4a359]"
            } p-4 rounded-r-xl shadow-lg flex items-center justify-between gap-3`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <Activity
                size={18}
                className={
                  stage === "COMPLETE" || stage === "REUSE_ROOM"
                    ? "text-emerald-400 shrink-0"
                    : stage === "NEW_ROOM"
                      ? "text-[#e05246] shrink-0"
                      : "text-[#e9c987] shrink-0"
                }
              />
              <p className="font-mono text-slate-200 text-sm break-words">
                {currentMessage}
              </p>
            </div>
            {timeline.length > 0 && (
              <span className="text-xs font-mono text-slate-400 shrink-0 bg-slate-950 border border-slate-800 px-2.5 py-1 rounded">
                Bước {currentStep + 1} / {timeline.length}
              </span>
            )}
          </div>

          {/* PLAYBACK CONTROLS */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handlePlayPause}
                className="px-5 py-2 bg-[#d4a359] hover:bg-[#e9c987] text-slate-950 rounded-lg font-bold flex items-center gap-2 transition-colors"
              >
                {isAnimating ? <Pause size={18} /> : <Play size={18} />}
                {playLabel}
              </button>

              <button
                type="button"
                onClick={handleStepBackward}
                disabled={isAnimating || timeline.length === 0 || currentStep <= 0}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <SkipBack size={16} /> Lùi
              </button>

              <button
                type="button"
                onClick={handleStepForward}
                disabled={
                  isAnimating ||
                  (timeline.length > 0 && currentStep >= timeline.length - 1)
                }
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Tiến <SkipForward size={16} />
              </button>

              <div className="h-7 w-px bg-slate-700 mx-1 hidden sm:block" />

              <button
                type="button"
                onClick={resetPlayback}
                className="px-3.5 py-2 bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw size={16} /> Reset
              </button>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2 border-t border-slate-800">
              <span className="text-xs text-slate-400">Nhanh</span>
              <input
                type="range"
                min={200}
                max={1400}
                step={50}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                aria-label="Tốc độ mô phỏng"
                className="w-48 accent-[#d4a359] cursor-pointer"
              />
              <span className="text-xs text-slate-400">Chậm</span>
              <span className="text-xs font-mono text-[#e9c987] bg-slate-950 border border-slate-800 px-2 py-0.5 rounded">
                {speed}ms
              </span>
            </div>
          </div>

          {/* EDITABLE INPUT PANEL */}
          <div className="bg-slate-900 border border-[#d4a359]/20 rounded-2xl p-5 shadow-xl flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#e9c987]">
                Tùy chỉnh danh sách khoảng ({intervals.length}/{INTERVAL_MAX_COUNT})
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                Ràng buộc: {INTERVAL_MIN_TIME} ≤ start &lt; end ≤ {INTERVAL_MAX_TIME}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <label className="flex flex-col gap-1 text-xs text-slate-400">
                <span>Bắt đầu (start: 0–23)</span>
                <input
                  type="number"
                  min={INTERVAL_MIN_TIME}
                  max={INTERVAL_MAX_TIME - 1}
                  value={startInput}
                  onChange={(e) => setStartInput(e.target.value)}
                  disabled={isAnimating}
                  className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white font-mono focus:outline-none focus:border-[#d4a359] disabled:opacity-50"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-slate-400">
                <span>Kết thúc (end: 1–24)</span>
                <input
                  type="number"
                  min={INTERVAL_MIN_TIME + 1}
                  max={INTERVAL_MAX_TIME}
                  value={endInput}
                  onChange={(e) => setEndInput(e.target.value)}
                  disabled={isAnimating}
                  className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white font-mono focus:outline-none focus:border-[#d4a359] disabled:opacity-50"
                />
              </label>
              <button
                type="button"
                onClick={handleAddInterval}
                disabled={isAnimating || intervals.length >= INTERVAL_MAX_COUNT}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-[#d4a359]/40 text-[#e9c987] rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Plus size={16} /> Thêm khoảng
              </button>
            </div>

            {inputError && (
              <p className="text-xs font-mono text-rose-400 bg-rose-950/35 border border-rose-500/35 rounded-lg px-3 py-2">
                {inputError}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              {intervals.map((item) => (
                <div
                  key={item.id}
                  className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-950/90 border border-slate-800 text-xs font-mono text-slate-200"
                >
                  <span className="font-bold text-[#e9c987]">{item.id}</span>
                  <span className="text-slate-400">
                    [{item.start}–{item.end}]
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveInterval(item.id)}
                    disabled={isAnimating || intervals.length <= 1}
                    aria-label={`Xóa khoảng ${item.id}`}
                    className="text-slate-500 hover:text-rose-400 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: SYNCHRONIZED PSEUDOCODE */}
        <div className="lg:col-span-1">
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl sticky top-6">
            <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-950">
              <div className="flex items-center gap-2">
                <Code2 size={18} className="text-[#e9c987]" />
                <span className="font-bold text-slate-200">Pseudocode</span>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#d4a359]/15 border border-[#d4a359]/40 text-[#e9c987]">
                O(n log n)
              </span>
            </div>
            <div className="p-4 bg-[#161214] overflow-x-auto min-h-[420px]">
              <table className="w-full border-collapse font-mono text-xs md:text-[13px]">
                <tbody>
                  {CODE_LINES.map((line, i) => {
                    const isActive =
                      timeline.length > 0 && activeStep?.codeLine === i + 1;
                    return (
                      <tr
                        key={i}
                        className={`${
                          isActive ? "bg-amber-500/20" : ""
                        } transition-colors`}
                      >
                        <td className="w-7 text-right pr-3 py-0.5 text-slate-600 border-r border-slate-700/50 select-none">
                          {i + 1}
                        </td>
                        <td
                          className={`pl-3 py-0.5 whitespace-pre-wrap ${
                            isActive
                              ? "text-amber-100 font-bold"
                              : "text-emerald-300/90"
                          }`}
                        >
                          {line}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
