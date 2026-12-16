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
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  CalendarClock,
} from "lucide-react";
import { HankoSeal, KintsugiDivider } from "@/components/JapaneseDecor";
import {
  ACTIVITY_MAX_COUNT,
  ACTIVITY_MAX_TIME,
  ACTIVITY_MIN_TIME,
  ACTIVITY_PRESETS,
  ActivityInput,
  ActivityPresetId,
  ActivityStage,
  ActivityStatus,
  ActivityStep,
  ActivityVisualItem,
  cloneActivityInputs,
  generateActivitySelection,
  validateActivityList,
  validateSingleActivity,
} from "@/lib/greedy/activitySelectionLogic";
import { activitySelectionSnippets } from "@/lib/greedy/activitySelectionCode";

const MAX_STEPS = 500;
const CODE_LINES = activitySelectionSnippets.javascript.split("\n");

function parseStrictInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  const num = Number(trimmed);
  return Number.isSafeInteger(num) ? num : null;
}

function getNextActivityId(existing: ActivityInput[]): string {
  const used = new Set(existing.map((item) => item.id));
  for (let i = 1; i <= 99; i++) {
    const candidate = `A${i}`;
    if (!used.has(candidate)) return candidate;
  }
  return `A${existing.length + 1}`;
}

function getStageBadge(stage: ActivityStage): { text: string; className: string } {
  switch (stage) {
    case "SORT":
      return {
        text: "Sắp xếp theo Finish ↑",
        className: "bg-sky-500/20 border-sky-400/50 text-sky-200",
      };
    case "EVALUATE":
      return {
        text: "Đang kiểm tra giao nhau",
        className: "bg-amber-500/20 border-amber-400/50 text-amber-200",
      };
    case "SELECT":
      return {
        text: "Chọn hoạt động (Hợp lệ)",
        className: "bg-emerald-500/20 border-emerald-400/50 text-emerald-200",
      };
    case "REJECT":
      return {
        text: "Loại bỏ (Trùng lịch)",
        className: "bg-rose-500/20 border-rose-400/50 text-rose-200",
      };
    case "COMPLETE":
      return {
        text: "Hoàn thành · Tối ưu toàn cục",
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

function getBarClasses(status: ActivityStatus): string {
  switch (status) {
    case "COMPARE":
      return "bg-amber-500/35 border-amber-400 text-amber-100 ring-2 ring-amber-400/45 shadow-lg shadow-amber-500/20 z-20";
    case "SELECTED":
      return "bg-emerald-600/40 border-emerald-400 text-emerald-100 shadow-md shadow-emerald-500/15 z-10";
    case "REJECTED":
      return "bg-rose-950/60 border-rose-500/45 text-rose-300/70 opacity-60";
    case "DEFAULT":
    default:
      return "bg-slate-800/90 border-[#d4a359]/35 text-slate-200 hover:border-[#d4a359]/60";
  }
}

function ActivitySelectionTheory() {
  return (
    <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
      <p>
        <strong>Bài toán Chọn Hoạt Động (Activity Selection)</strong> yêu cầu chọn ra{" "}
        <strong className="text-[#e9c987]">số lượng lớn nhất</strong> các hoạt động không
        chồng lấp nhau trên cùng <strong>một tài nguyên đơn</strong> (ví dụ: một hội trường
        duy nhất). Hai hoạt động <code>[s₁, f₁]</code> và <code>[s₂, f₂]</code> tương thích
        nếu <code>f₁ ≤ s₂</code> hoặc <code>f₂ ≤ s₁</code>.
      </p>

      <ul className="list-disc pl-5 space-y-2">
        <li>
          <strong>Chiến lược Tham lam (Earliest Finish Time First):</strong> Sắp xếp toàn bộ
          hoạt động theo <code className="text-amber-300">finish</code> tăng dần. Luôn chọn
          hoạt động kết thúc sớm nhất trước, sau đó duyệt lần lượt và chọn mỗi hoạt động kế
          tiếp thỏa mãn <code className="text-emerald-300">start ≥ lastFinish</code>.
        </li>
        <li>
          <strong>Chứng minh Tính chọn Tham lam (Exchange Argument):</strong> Giả sử lời giải
          tối ưu <code>OPT</code> chọn hoạt động đầu tiên <code>b</code> thay vì hoạt động{" "}
          <code>a</code> có thời gian kết thúc sớm nhất (<code>f(a) ≤ f(b)</code>). Khi thay{" "}
          <code>b</code> bằng <code>a</code> trong <code>OPT</code>, vì <code>f(a) ≤ f(b)</code>{" "}
          nên <code>a</code> chắc chắn không trùng với mọi hoạt động sau <code>b</code> trong{" "}
          <code>OPT</code> → thu được lời giải tối ưu mới có cùng số lượng hoạt động nhưng
          chứa lựa chọn tham lam <code>a</code>!
        </li>
        <li>
          <strong>Tại sao các chiến lược khác bị sai?</strong>
          <ul className="list-disc pl-5 mt-1 space-y-1 text-slate-400">
            <li>
              <strong>Bắt đầu sớm nhất (Earliest Start):</strong> Một hoạt động dài{" "}
              <code>[0, 18]</code> sẽ chiếm trọn tài nguyên và chặn toàn bộ các hoạt động
              ngắn hơn bên trong.
            </li>
            <li>
              <strong>Thời lượng ngắn nhất (Shortest Duration):</strong> Một hoạt động rất
              ngắn nằm vắt qua ranh giới giữa hai hoạt động dài hơn (như{" "}
              <code>[4, 6]</code> chặn cả <code>[1, 5]</code> và <code>[5, 9]</code>) làm mất
              lời giải tối ưu.
            </li>
          </ul>
        </li>
        <li>
          <strong>Độ phức tạp:</strong> Sắp xếp mất{" "}
          <span className="text-emerald-400 font-semibold font-mono">O(n log n)</span>, vòng
          duyệt tham lam mất{" "}
          <span className="text-emerald-400 font-semibold font-mono">O(n)</span> → Tổng{" "}
          <span className="text-[#e9c987] font-semibold font-mono">O(n log n)</span> thời
          gian, <span className="font-mono">O(n)</span> bộ nhớ (nếu đã sắp xếp sẵn thì chỉ{" "}
          <span className="font-mono">O(n)</span>).
        </li>
      </ul>
    </div>
  );
}

export default function ActivitySelectionPage() {
  const [presetId, setPresetId] = useState<ActivityPresetId>("clrs");
  const [activities, setActivities] = useState<ActivityInput[]>(() =>
    cloneActivityInputs(ACTIVITY_PRESETS[0].activities)
  );
  const [startInput, setStartInput] = useState("2");
  const [finishInput, setFinishInput] = useState("6");
  const [inputError, setInputError] = useState<string | null>(null);

  const [timeline, setTimeline] = useState<ActivityStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speed, setSpeed] = useState(700);
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);

  const activePreset =
    ACTIVITY_PRESETS.find((p) => p.id === presetId) ?? ACTIVITY_PRESETS[0];

  const collectSteps = useCallback((items: ActivityInput[]): ActivityStep[] => {
    const steps: ActivityStep[] = [];
    for (const step of generateActivitySelection(items)) {
      steps.push(step);
      if (steps.length >= MAX_STEPS) break;
    }
    return steps;
  }, []);

  const resetPlayback = useCallback(() => {
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
    setInputError(null);
  }, []);

  const handlePresetChange = (nextId: ActivityPresetId) => {
    const preset = ACTIVITY_PRESETS.find((p) => p.id === nextId);
    if (!preset) return;
    setPresetId(nextId);
    setActivities(cloneActivityInputs(preset.activities));
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
    setInputError(null);
  };

  const handleAddActivity = () => {
    if (isAnimating) return;
    if (activities.length >= ACTIVITY_MAX_COUNT) {
      setInputError(`Tối đa chỉ được thêm ${ACTIVITY_MAX_COUNT} hoạt động.`);
      return;
    }
    const start = parseStrictInt(startInput);
    const finish = parseStrictInt(finishInput);
    if (start === null || finish === null) {
      setInputError("Thời gian start và finish phải là số nguyên hợp lệ.");
      return;
    }
    const err = validateSingleActivity(start, finish);
    if (err) {
      setInputError(err);
      return;
    }
    const nextId = getNextActivityId(activities);
    const nextList: ActivityInput[] = [
      ...activities,
      { id: nextId, start, finish },
    ];
    setActivities(nextList);
    setTimeline([]);
    setCurrentStep(0);
    setInputError(null);
  };

  const handleRemoveActivity = (idToRemove: string) => {
    if (isAnimating) return;
    if (activities.length <= 1) {
      setInputError("Cần giữ lại ít nhất 1 hoạt động để mô phỏng.");
      return;
    }
    setActivities((prev) => prev.filter((item) => item.id !== idToRemove));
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

  const previewItems: ActivityVisualItem[] = useMemo(
    () =>
      activities.map((item) => ({
        ...item,
        status: "DEFAULT" as ActivityStatus,
      })),
    [activities]
  );

  const previewMaxTime = useMemo(() => {
    if (activities.length === 0) return 12;
    return Math.max(1, ...activities.map((a) => a.finish));
  }, [activities]);

  const displayedActivities = activeStep?.activities ?? previewItems;
  const displayedMaxTime = activeStep?.maxTime ?? previewMaxTime;
  const lastFinish = activeStep?.lastFinish ?? null;
  const selectedIds = activeStep?.selectedIds ?? [];
  const totalDuration = activeStep?.totalDuration ?? 0;
  const stage: ActivityStage = activeStep?.stage ?? "INIT";
  const stageBadge = getStageBadge(stage);
  const currentMessage =
    activeStep?.message ??
    `Sẵn sàng mô phỏng Activity Selection với ${activities.length} hoạt động. Nhấn "Bắt đầu" hoặc "Tiến" để sắp xếp theo thời gian kết thúc và chọn tham lam.`;

  const selectedActivities = useMemo(
    () => displayedActivities.filter((a) => a.status === "SELECTED"),
    [displayedActivities]
  );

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

  const buildValidatedTimeline = (): ActivityStep[] | null => {
    if (activities.length === 0) {
      setInputError("Danh sách hoạt động đang trống.");
      return null;
    }
    const err = validateActivityList(activities);
    if (err) {
      setInputError(err);
      return null;
    }
    setInputError(null);
    return collectSteps(activities);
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

  const sweepPercent =
    lastFinish !== null ? (lastFinish / displayedMaxTime) * 100 : null;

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
                  <HankoSeal kanji="選" title="Activity Selection" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0]">
                    Lý thuyết Chọn Hoạt Động (Activity Selection)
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
              <ActivitySelectionTheory />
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
          aria-label="Mở lý thuyết Activity Selection"
        >
          <BookOpen size={18} />
          <span>Lý thuyết</span>
        </button>
      </div>

      {/* HEADER */}
      <div className="flex items-center gap-3 mb-1.5">
        <HankoSeal kanji="選" title="区間スケジューリング" size="md" />
        <h1 className="text-3xl md:text-4xl font-extrabold bg-linear-to-r from-[#f4ece0] via-[#e9c987] to-[#d4a359] bg-clip-text text-transparent">
          Activity Selection (Greedy)
        </h1>
      </div>
      <p className="text-slate-400 text-sm mb-3 text-center max-w-2xl">
        Chọn tối đa hoạt động không chồng lấp trên 1 tài nguyên bằng chiến lược Kết thúc sớm nhất (貪欲法 · O(n log n))
      </p>
      <KintsugiDivider className="w-full max-w-md mb-5" />

      {/* PRESET SELECTOR */}
      <div className="flex flex-wrap items-center justify-center gap-2 bg-slate-900 border border-[#d4a359]/25 p-1.5 rounded-xl mb-1">
        {ACTIVITY_PRESETS.map((preset) => (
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
          {/* GANTT TIMELINE CARD */}
          <div className="jp-shoji-panel rounded-xl p-4 md:p-5 flex flex-col gap-4">
            {/* TOP METRICS */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-slate-950/85 border border-[#d4a359]/30 rounded-lg p-3 flex items-center justify-between">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">
                    Đã chọn tối ưu
                  </span>
                  <div className="text-2xl font-mono font-extrabold text-emerald-400">
                    {selectedIds.length}
                    <span className="text-sm text-slate-500 font-normal">
                      {" "}
                      / {displayedActivities.length}
                    </span>
                  </div>
                </div>
                <CheckCircle2 size={22} className="text-emerald-400/80 shrink-0" />
              </div>

              <div className="bg-slate-950/85 border border-slate-800 rounded-lg p-3 flex items-center justify-between">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">
                    Mốc quét lastFinish
                  </span>
                  <div className="text-2xl font-mono font-extrabold text-[#e9c987]">
                    {lastFinish !== null ? lastFinish : "—"}
                  </div>
                </div>
                <Clock size={20} className="text-[#d4a359]/80 shrink-0" />
              </div>

              <div className="bg-slate-950/85 border border-slate-800 rounded-lg p-3 flex flex-col justify-between gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    Trạng thái
                  </span>
                  <Sparkles size={14} className="text-amber-400" />
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold border truncate w-fit ${stageBadge.className}`}
                >
                  {stageBadge.text}
                </span>
              </div>
            </div>

            {/* GANTT CHART AREA */}
            <div className="bg-slate-950/75 border border-slate-800/90 rounded-xl p-4 overflow-x-auto">
              <div className="min-w-[540px]">
                {/* Header bar with sort state */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
                    <CalendarClock size={14} className="text-[#d4a359]" />
                    <span className="font-semibold text-[#f4ece0]">
                      Biểu đồ Gantt (Trục thời gian 0 .. {displayedMaxTime})
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] border ${
                        activeStep?.isSorted
                          ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                          : "bg-slate-800 border-slate-700 text-slate-400"
                      }`}
                    >
                      {activeStep?.isSorted
                        ? "Đã sắp xếp finish ↑"
                        : "Thứ tự nhập ban đầu"}
                    </span>
                  </div>
                  {lastFinish !== null && (
                    <span className="text-[11px] font-mono text-amber-300 bg-amber-500/15 border border-amber-400/40 px-2 py-0.5 rounded">
                      Đường quét: start ≥ {lastFinish}
                    </span>
                  )}
                </div>

                {/* Timeline Grid & Bars */}
                <div className="relative pl-14 pr-3 pt-6 pb-2">
                  {/* Vertical Grid Lines + Axis Ticks */}
                  <div className="absolute inset-y-0 left-14 right-3 pointer-events-none">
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

                    {/* Shaded Occupied Region (0 .. lastFinish) */}
                    {sweepPercent !== null && (
                      <motion.div
                        initial={false}
                        animate={{ width: `${sweepPercent}%` }}
                        transition={{ duration: 0.35, ease: "easeOut" }}
                        className="absolute top-5 bottom-0 left-0 bg-[#d4a359]/6 pointer-events-none"
                      />
                    )}

                    {/* Vertical Dashed Sweep Line at lastFinish */}
                    {sweepPercent !== null && (
                      <motion.div
                        initial={false}
                        animate={{ left: `${sweepPercent}%` }}
                        transition={{ duration: 0.35, ease: "easeOut" }}
                        className="absolute top-4 bottom-0 border-l-2 border-dashed border-[#e9c987] z-30 pointer-events-none"
                      >
                        <span className="absolute -top-4 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#d4a359] text-slate-950 font-mono text-[10px] font-bold whitespace-nowrap shadow">
                          f={lastFinish}
                        </span>
                      </motion.div>
                    )}
                  </div>

                  {/* Activity Rows */}
                  <div className="space-y-2.5 relative z-10 mt-2">
                    {displayedActivities.map((act) => {
                      const leftPct = (act.start / displayedMaxTime) * 100;
                      const widthPct =
                        ((act.finish - act.start) / displayedMaxTime) * 100;
                      return (
                        <motion.div
                          layout
                          key={act.id}
                          transition={{ duration: 0.3 }}
                          className="relative h-9 flex items-center"
                        >
                          {/* Row label on the left */}
                          <div className="absolute -left-14 w-12 pr-2 text-right font-mono text-xs font-bold text-slate-300 truncate">
                            {act.id}
                          </div>

                          {/* Track background */}
                          <div className="w-full h-7 rounded-md bg-slate-900/50 border border-slate-800/60 relative">
                            {/* Activity Bar */}
                            <motion.div
                              layout
                              style={{
                                left: `${leftPct}%`,
                                width: `${Math.max(widthPct, 3)}%`,
                              }}
                              className={`absolute top-0 bottom-0 rounded-md border px-2 flex items-center justify-between gap-1 text-[11px] font-mono font-bold transition-colors overflow-hidden whitespace-nowrap ${getBarClasses(
                                act.status
                              )}`}
                              title={`${act.id}: [${act.start}–${act.finish}]${act.reason ? ` · ${act.reason}` : ""}`}
                            >
                              <span className="truncate">
                                {act.id} ({act.start}–{act.finish})
                              </span>
                              {act.status === "SELECTED" && (
                                <CheckCircle2
                                  size={13}
                                  className="text-emerald-300 shrink-0"
                                />
                              )}
                              {act.status === "REJECTED" && (
                                <XCircle
                                  size={13}
                                  className="text-rose-400 shrink-0"
                                />
                              )}
                            </motion.div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>

                {/* Single-Resource Consolidated Timeline Strip */}
                <div className="mt-5 pt-4 border-t border-slate-800/80">
                  <div className="flex items-center justify-between mb-2 text-xs font-mono">
                    <span className="text-[#e9c987] font-semibold">
                      Lịch kết quả trên 1 tài nguyên (0 chồng lấp):
                    </span>
                    <span className="text-slate-400">
                      {selectedActivities.length > 0
                        ? `${selectedActivities.map((a) => a.id).join(" → ")} · Tổng thời lượng: ${totalDuration}`
                        : "Chưa chọn hoạt động nào"}
                    </span>
                  </div>
                  <div className="pl-14 pr-3">
                    <div className="w-full h-10 rounded-lg bg-slate-900/90 border border-[#d4a359]/30 relative overflow-hidden">
                      {selectedActivities.map((act) => {
                        const leftPct = (act.start / displayedMaxTime) * 100;
                        const widthPct =
                          ((act.finish - act.start) / displayedMaxTime) * 100;
                        return (
                          <motion.div
                            key={act.id}
                            initial={{ opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.28 }}
                            style={{
                              left: `${leftPct}%`,
                              width: `${Math.max(widthPct, 3)}%`,
                            }}
                            className="absolute top-1 bottom-1 rounded bg-emerald-500/35 border border-emerald-400/90 text-emerald-100 font-mono text-[11px] font-bold flex items-center justify-center px-1 truncate shadow-inner"
                            title={`${act.id} (${act.start}–${act.finish})`}
                          >
                            {act.id} [{act.start}–{act.finish}]
                          </motion.div>
                        );
                      })}
                      {selectedActivities.length === 0 && (
                        <div className="h-full flex items-center justify-center text-xs font-mono text-slate-600 italic">
                          Các hoạt động được chọn sẽ ghép nối tiếp vào đây
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* LEGEND */}
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[11px] font-mono text-slate-400 border-t border-slate-800/80 pt-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-slate-800 border border-[#d4a359]/50 inline-block" />
                Chưa xét
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-amber-500/40 border border-amber-400 inline-block" />
                Đang xét (Compare)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-600/45 border border-emerald-400 inline-block" />
                Được chọn (Selected)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-rose-950/70 border border-rose-500/60 inline-block" />
                Loại bỏ (Trùng lịch)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-0.5 border-t-2 border-dashed border-[#e9c987] inline-block" />
                Đường quét lastFinish
              </span>
            </div>
          </div>

          {/* LIVE MESSAGE BAR */}
          <div
            className={`bg-slate-900 border-l-4 ${
              stage === "COMPLETE" || stage === "SELECT"
                ? "border-emerald-400"
                : stage === "REJECT"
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
                  stage === "COMPLETE" || stage === "SELECT"
                    ? "text-emerald-400 shrink-0"
                    : stage === "REJECT"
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
                Tùy chỉnh danh sách hoạt động ({activities.length}/{ACTIVITY_MAX_COUNT})
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                Ràng buộc: {ACTIVITY_MIN_TIME} ≤ start &lt; finish ≤ {ACTIVITY_MAX_TIME}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <label className="flex flex-col gap-1 text-xs text-slate-400">
                <span>Bắt đầu (start: 0–23)</span>
                <input
                  type="number"
                  min={ACTIVITY_MIN_TIME}
                  max={ACTIVITY_MAX_TIME - 1}
                  value={startInput}
                  onChange={(e) => setStartInput(e.target.value)}
                  disabled={isAnimating}
                  className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white font-mono focus:outline-none focus:border-[#d4a359] disabled:opacity-50"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-slate-400">
                <span>Kết thúc (finish: 1–24)</span>
                <input
                  type="number"
                  min={ACTIVITY_MIN_TIME + 1}
                  max={ACTIVITY_MAX_TIME}
                  value={finishInput}
                  onChange={(e) => setFinishInput(e.target.value)}
                  disabled={isAnimating}
                  className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white font-mono focus:outline-none focus:border-[#d4a359] disabled:opacity-50"
                />
              </label>
              <button
                type="button"
                onClick={handleAddActivity}
                disabled={isAnimating || activities.length >= ACTIVITY_MAX_COUNT}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-[#d4a359]/40 text-[#e9c987] rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Plus size={16} /> Thêm hoạt động
              </button>
            </div>

            {inputError && (
              <p className="text-xs font-mono text-rose-400 bg-rose-950/35 border border-rose-500/35 rounded-lg px-3 py-2">
                {inputError}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              {activities.map((item) => (
                <div
                  key={item.id}
                  className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-950/90 border border-slate-800 text-xs font-mono text-slate-200"
                >
                  <span className="font-bold text-[#e9c987]">{item.id}</span>
                  <span className="text-slate-400">
                    [{item.start}–{item.finish}]
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveActivity(item.id)}
                    disabled={isAnimating || activities.length <= 1}
                    aria-label={`Xóa hoạt động ${item.id}`}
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
