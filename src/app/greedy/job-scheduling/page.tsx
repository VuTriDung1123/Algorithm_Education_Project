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
  Coins,
  CalendarCheck2,
  Briefcase,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
} from "lucide-react";
import { HankoSeal, KintsugiDivider } from "@/components/JapaneseDecor";
import {
  JOB_MAX_COUNT,
  JOB_MAX_DEADLINE,
  JOB_MAX_PROFIT,
  JOB_MIN_DEADLINE,
  JOB_MIN_PROFIT,
  JOB_PRESETS,
  JobInput,
  JobPresetId,
  JobSchedulingStep,
  JobStage,
  JobStatus,
  JobVisualItem,
  SlotHighlight,
  TimeSlotState,
  cloneJobInputs,
  generateJobScheduling,
  validateJobList,
  validateSingleJob,
} from "@/lib/greedy/jobSchedulingLogic";
import { jobSchedulingSnippets } from "@/lib/greedy/jobSchedulingCode";

const MAX_STEPS = 500;
const CODE_LINES = jobSchedulingSnippets.javascript.split("\n");

function parseStrictInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  const num = Number(trimmed);
  return Number.isSafeInteger(num) ? num : null;
}

function getNextJobId(existing: JobInput[]): string {
  const used = new Set(existing.map((j) => j.id));
  for (let i = 1; i <= 99; i++) {
    const candidate = `J${i}`;
    if (!used.has(candidate)) return candidate;
  }
  return `J${existing.length + 1}`;
}

function getStageBadge(stage: JobStage): { text: string; className: string } {
  switch (stage) {
    case "SORT":
      return {
        text: "Sắp xếp Profit ↓",
        className: "bg-sky-500/20 border-sky-400/50 text-sky-200",
      };
    case "EVALUATE":
      return {
        text: "Đang chọn công việc",
        className: "bg-amber-500/20 border-amber-400/50 text-amber-200",
      };
    case "SCAN_SLOT":
      return {
        text: "Quét ngược tìm Slot",
        className: "bg-amber-500/25 border-amber-400 text-amber-100",
      };
    case "SCHEDULED":
      return {
        text: "Đã xếp vào Slot",
        className: "bg-emerald-500/20 border-emerald-400/50 text-emerald-200",
      };
    case "REJECTED":
      return {
        text: "Từ chối · Hết khung giờ",
        className: "bg-rose-500/20 border-rose-400/50 text-rose-200",
      };
    case "COMPLETE":
      return {
        text: "Hoàn thành · Lợi nhuận tối đa",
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

function getSlotClasses(state: SlotHighlight): string {
  switch (state) {
    case "SCANNING_FREE":
      return "bg-amber-500/25 border-amber-400 ring-2 ring-amber-400/60 shadow-lg shadow-amber-500/20";
    case "SCANNING_OCCUPIED":
      return "bg-amber-950/60 border-amber-400 ring-2 ring-rose-500/60 shadow-lg shadow-amber-500/20";
    case "JUST_PLACED":
      return "bg-emerald-500/30 border-emerald-400 ring-2 ring-emerald-400/60 shadow-lg shadow-emerald-500/25";
    case "OCCUPIED":
      return "bg-slate-900/95 border-[#d4a359]/55 shadow-md";
    case "EMPTY":
    default:
      return "bg-slate-950/70 border-dashed border-slate-700/80";
  }
}

function getJobStatusBadge(
  status: JobStatus,
  assignedSlot: number | null
): { text: string; className: string } {
  switch (status) {
    case "EVALUATING":
      return {
        text: "Đang xét (Evaluating)",
        className: "bg-amber-500/20 border-amber-400/50 text-amber-200",
      };
    case "SCHEDULED":
      return {
        text: `Đã xếp → Slot ${assignedSlot ?? "?"}`,
        className: "bg-emerald-500/20 border-emerald-400/50 text-emerald-200",
      };
    case "REJECTED":
      return {
        text: "Từ chối — Hết khung giờ",
        className: "bg-rose-500/20 border-rose-500/50 text-rose-300",
      };
    case "PENDING":
    default:
      return {
        text: "Chờ xét (Pending)",
        className: "bg-slate-800/80 border-slate-700 text-slate-400",
      };
  }
}

function JobSchedulingTheory() {
  return (
    <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
      <p>
        <strong>Bài toán Lên Lịch Công Việc kèm Hạn Chót &amp; Lợi Nhuận (Job Sequencing with Deadlines)</strong>{" "}
        cho <code>n</code> công việc, mỗi công việc tốn đúng <strong>1 đơn vị thời gian</strong>,
        có hạn chót <code>deadline</code> và lợi nhuận <code>profit</code> nếu hoàn thành trước
        hoặc đúng hạn. Mục tiêu là chọn tập công việc không trùng khung giờ để{" "}
        <strong className="text-[#e9c987]">tổng lợi nhuận đạt cực đại</strong>.
      </p>

      <ul className="list-disc pl-5 space-y-2">
        <li>
          <strong>Chiến lược Tham lam 2 bước:</strong>
          <ol className="list-decimal pl-5 mt-1 space-y-1 text-slate-400">
            <li>
              Sắp xếp tất cả công việc theo{" "}
              <code className="text-amber-300">profit</code> giảm dần (ưu tiên việc sinh lời
              cao nhất).
            </li>
            <li>
              Với mỗi công việc có hạn <code>d</code>, quét ngược từ{" "}
              <code className="text-emerald-300">t = min(d, maxDeadline)</code> về{" "}
              <code>1</code> để đặt vào <strong>khung giờ trống muộn nhất có thể</strong>. Nếu
              mọi slot <code>1..d</code> đều đã kín, từ chối công việc đó.
            </li>
          </ol>
        </li>
        <li>
          <strong>Tại sao phải đặt vào khung giờ TRỐNG MUỘN NHẤT?</strong> Đặt một việc có hạn{" "}
          <code>d = 3</code> vào <code>Slot 3</code> (thay vì <code>Slot 1</code>) giúp{" "}
          <em>bảo toàn tối đa</em> các khung giờ sớm hơn (<code>Slot 1, Slot 2</code>) cho những
          công việc sau đó có hạn chót gấp hơn (<code>d = 1</code> hoặc <code>d = 2</code>).
        </li>
        <li>
          <strong>Tính tối ưu (Cấu trúc Matroid):</strong> Tập các công việc có thể lên lịch hợp
          lệ tạo thành một <em>Matroid</em>. Theo định lý Rado–Edmonds, thuật toán tham lam xét
          theo trọng số lợi nhuận giảm dần luôn cho ra tổng lợi nhuận{" "}
          <strong className="text-emerald-400">tối ưu toàn cục</strong>!
        </li>
        <li>
          <strong>Độ phức tạp:</strong> Sắp xếp tốn <code>O(n log n)</code>; quét ngược tìm slot
          tốn <span className="text-[#e9c987] font-mono font-semibold">O(n · D)</span> với{" "}
          <code>D = maxDeadline</code> (có thể tối ưu tiếp xuống{" "}
          <span className="text-emerald-400 font-mono font-semibold">O(n log n)</span> bằng cấu
          trúc Disjoint Set Union — DSU).
        </li>
      </ul>
    </div>
  );
}

export default function JobSchedulingPage() {
  const [presetId, setPresetId] = useState<JobPresetId>("classic");
  const [jobs, setJobs] = useState<JobInput[]>(() =>
    cloneJobInputs(JOB_PRESETS[0].jobs)
  );
  const [deadlineInput, setDeadlineInput] = useState("2");
  const [profitInput, setProfitInput] = useState("85");
  const [inputError, setInputError] = useState<string | null>(null);

  const [timeline, setTimeline] = useState<JobSchedulingStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speed, setSpeed] = useState(650);
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);

  const activePreset =
    JOB_PRESETS.find((p) => p.id === presetId) ?? JOB_PRESETS[0];

  const collectSteps = useCallback((items: JobInput[]): JobSchedulingStep[] => {
    const steps: JobSchedulingStep[] = [];
    for (const step of generateJobScheduling(items)) {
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

  const handlePresetChange = (nextId: JobPresetId) => {
    const preset = JOB_PRESETS.find((p) => p.id === nextId);
    if (!preset) return;
    setPresetId(nextId);
    setJobs(cloneJobInputs(preset.jobs));
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
    setInputError(null);
  };

  const handleAddJob = () => {
    if (isAnimating) return;
    if (jobs.length >= JOB_MAX_COUNT) {
      setInputError(`Tối đa chỉ được thêm ${JOB_MAX_COUNT} công việc.`);
      return;
    }
    const deadline = parseStrictInt(deadlineInput);
    const profit = parseStrictInt(profitInput);
    if (deadline === null || profit === null) {
      setInputError("Deadline và Profit phải là số nguyên hợp lệ.");
      return;
    }
    const err = validateSingleJob(deadline, profit);
    if (err) {
      setInputError(err);
      return;
    }
    const nextId = getNextJobId(jobs);
    setJobs((prev) => [...prev, { id: nextId, deadline, profit }]);
    setTimeline([]);
    setCurrentStep(0);
    setInputError(null);
  };

  const handleRemoveJob = (idToRemove: string) => {
    if (isAnimating) return;
    if (jobs.length <= 1) {
      setInputError("Cần giữ lại ít nhất 1 công việc để mô phỏng.");
      return;
    }
    setJobs((prev) => prev.filter((j) => j.id !== idToRemove));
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

  const previewJobs: JobVisualItem[] = useMemo(
    () =>
      jobs.map((job) => ({
        ...job,
        status: "PENDING" as JobStatus,
        assignedSlot: null,
      })),
    [jobs]
  );

  const previewMaxDeadline = useMemo(() => {
    if (jobs.length === 0) return 0;
    return Math.max(...jobs.map((j) => j.deadline));
  }, [jobs]);

  const previewSlots: TimeSlotState[] = useMemo(() => {
    const result: TimeSlotState[] = [];
    for (let t = 1; t <= previewMaxDeadline; t++) {
      result.push({
        slotNumber: t,
        jobId: null,
        profit: null,
        deadline: null,
        state: "EMPTY",
      });
    }
    return result;
  }, [previewMaxDeadline]);

  const displayedJobs = activeStep?.jobs ?? previewJobs;
  const displayedSlots = activeStep?.slots ?? previewSlots;
  const maxDeadline = activeStep?.maxDeadline ?? previewMaxDeadline;
  const totalProfit = activeStep?.totalProfit ?? 0;
  const scheduledCount = activeStep?.scheduledCount ?? 0;
  const activeJobId = activeStep?.activeJobId ?? null;
  const scanningSlot = activeStep?.scanningSlot ?? null;
  const stage: JobStage = activeStep?.stage ?? "INIT";
  const stageBadge = getStageBadge(stage);

  const activeJob = useMemo(
    () => displayedJobs.find((j) => j.id === activeJobId) ?? null,
    [displayedJobs, activeJobId]
  );

  const currentMessage =
    activeStep?.message ??
    `Sẵn sàng mô phỏng Job Scheduling với ${jobs.length} công việc (maxDeadline = ${previewMaxDeadline}). Nhấn "Bắt đầu" hoặc "Tiến" để sắp xếp theo lợi nhuận và quét ngược khung giờ.`;

  const buildValidatedTimeline = (): JobSchedulingStep[] | null => {
    if (jobs.length === 0) {
      setInputError("Danh sách công việc đang trống.");
      return null;
    }
    const err = validateJobList(jobs);
    if (err) {
      setInputError(err);
      return null;
    }
    setInputError(null);
    return collectSteps(jobs);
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
                  <HankoSeal kanji="務" title="Job Scheduling" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0]">
                    Lý thuyết Job Scheduling (Deadlines &amp; Profits)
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
              <JobSchedulingTheory />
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
          aria-label="Mở lý thuyết Job Scheduling"
        >
          <BookOpen size={18} />
          <span>Lý thuyết</span>
        </button>
      </div>

      {/* HEADER */}
      <div className="flex items-center gap-3 mb-1.5">
        <HankoSeal kanji="務" title="ジョブスケジューリング" size="md" />
        <h1 className="text-3xl md:text-4xl font-extrabold bg-linear-to-r from-[#f4ece0] via-[#e9c987] to-[#d4a359] bg-clip-text text-transparent text-center">
          Job Scheduling with Deadlines
        </h1>
      </div>
      <p className="text-slate-400 text-sm mb-3 text-center max-w-2xl">
        Sắp xếp công việc theo lợi nhuận giảm dần và quét ngược vào khung giờ trống muộn nhất ≤ deadline (貪欲法 · O(n log n + n·D))
      </p>
      <KintsugiDivider className="w-full max-w-md mb-5" />

      {/* PRESET SELECTOR */}
      <div className="flex flex-wrap items-center justify-center gap-2 bg-slate-900 border border-[#d4a359]/25 p-1.5 rounded-xl mb-1">
        {JOB_PRESETS.map((preset) => (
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
              <div className="bg-slate-950/85 border border-[#d4a359]/40 rounded-lg p-3 flex items-center justify-between">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">
                    Tổng lợi nhuận (Total Profit)
                  </span>
                  <motion.div
                    key={totalProfit}
                    initial={{ scale: 1.08 }}
                    animate={{ scale: 1 }}
                    className="text-2xl font-mono font-extrabold text-[#e9c987]"
                  >
                    {totalProfit}
                  </motion.div>
                </div>
                <Coins size={24} className="text-[#d4a359] shrink-0" />
              </div>

              <div className="bg-slate-950/85 border border-slate-800 rounded-lg p-3 flex items-center justify-between">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">
                    Khung giờ đã lấp
                  </span>
                  <div className="text-2xl font-mono font-extrabold text-emerald-400">
                    {scheduledCount}
                    <span className="text-sm text-slate-500 font-normal">
                      {" "}
                      / {maxDeadline} slots
                    </span>
                  </div>
                </div>
                <CalendarCheck2
                  size={22}
                  className="text-emerald-400/80 shrink-0"
                />
              </div>

              <div className="bg-slate-950/85 border border-slate-800 rounded-lg p-3 flex flex-col justify-between gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    Pha hiện tại
                  </span>
                  <Briefcase size={15} className="text-amber-400" />
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold border truncate w-fit ${stageBadge.className}`}
                >
                  {stageBadge.text}
                </span>
              </div>
            </div>

            {/* INTERACTIVE TIME SLOT TIMELINE (Slot 1 .. Slot D) */}
            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#e9c987] flex items-center gap-1.5">
                  <Clock size={14} />
                  Dòng thời gian Khung giờ (Slot 1 .. Slot {maxDeadline})
                </span>
                {activeJob && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/45 text-amber-200 text-xs font-mono">
                    <Search size={12} />
                    Đang xét {activeJob.id} (d={activeJob.deadline}, +{activeJob.profit})
                    {scanningSlot !== null ? ` · Quét Slot ${scanningSlot}` : ""}
                  </span>
                )}
              </div>

              <div
                className="grid gap-3"
                style={{
                  gridTemplateColumns: `repeat(${Math.min(
                    Math.max(displayedSlots.length, 1),
                    4
                  )}, minmax(0, 1fr))`,
                }}
              >
                {displayedSlots.map((slot) => {
                  const isScanning =
                    slot.state === "SCANNING_FREE" ||
                    slot.state === "SCANNING_OCCUPIED";
                  const isWithinActiveDeadline =
                    activeJob !== null && slot.slotNumber <= activeJob.deadline;
                  return (
                    <div key={slot.slotNumber} className="flex flex-col gap-1.5">
                      {/* Slot Header & Scan Pointer */}
                      <div className="flex items-center justify-between text-[11px] font-mono px-0.5">
                        <span
                          className={`font-bold ${
                            isScanning
                              ? "text-amber-300"
                              : isWithinActiveDeadline
                                ? "text-[#e9c987]"
                                : "text-slate-400"
                          }`}
                        >
                          Slot {slot.slotNumber}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          [{slot.slotNumber - 1}→{slot.slotNumber}]
                        </span>
                      </div>

                      {/* Slot Card */}
                      <motion.div
                        layout
                        animate={
                          isScanning
                            ? { scale: [1, 1.03, 1] }
                            : slot.state === "JUST_PLACED"
                              ? { scale: [0.92, 1.04, 1] }
                              : { scale: 1 }
                        }
                        transition={{ duration: 0.3 }}
                        className={`min-h-[104px] rounded-xl border p-3 flex flex-col justify-between relative overflow-hidden transition-colors ${getSlotClasses(
                          slot.state
                        )}`}
                      >
                        {slot.jobId !== null ? (
                          <motion.div
                            key={`${slot.slotNumber}-${slot.jobId}`}
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.25 }}
                            className="flex flex-col justify-between h-full gap-1.5"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-mono text-base font-extrabold text-[#f4ece0]">
                                {slot.jobId}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-mono text-xs font-bold">
                                +{slot.profit}
                              </span>
                            </div>

                            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                              <span>
                                t={slot.slotNumber} ≤ d={slot.deadline}
                              </span>
                              <CheckCircle2
                                size={13}
                                className="text-emerald-400"
                              />
                            </div>

                            {slot.state === "SCANNING_OCCUPIED" && (
                              <span className="text-[10px] font-mono font-bold text-rose-300 bg-rose-950/75 border border-rose-500/50 rounded px-1.5 py-0.5 text-center">
                                Đã kín · Lùi ←
                              </span>
                            )}
                            {slot.state === "JUST_PLACED" && (
                              <span className="text-[10px] font-mono font-bold text-emerald-200 bg-emerald-950/75 border border-emerald-400/50 rounded px-1.5 py-0.5 text-center">
                                Vừa xếp xong!
                              </span>
                            )}
                          </motion.div>
                        ) : (
                          <div className="flex-1 flex flex-col items-center justify-center text-center gap-1">
                            {slot.state === "SCANNING_FREE" ? (
                              <>
                                <span className="text-xs font-mono font-bold text-amber-200">
                                  TRỐNG!
                                </span>
                                <span className="text-[10px] font-mono text-amber-300/90">
                                  Sẵn sàng nhận {activeJobId}
                                </span>
                              </>
                            ) : (
                              <span className="text-xs font-mono text-slate-600">
                                Trống
                              </span>
                            )}
                          </div>
                        )}
                      </motion.div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* SORTED JOB TABLE */}
            <div className="bg-slate-950/75 border border-slate-800 rounded-xl overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-800 bg-slate-900/60">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200">
                  Bảng Công Việc ({displayedJobs.length} mục)
                </span>
                <span
                  className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                    activeStep?.isSorted
                      ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                      : "bg-slate-800 border-slate-700 text-slate-400"
                  }`}
                >
                  {activeStep?.isSorted
                    ? "Đã sắp xếp Profit giảm dần ↓"
                    : "Thứ tự nhập ban đầu"}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-xs md:text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800/90 text-slate-400 bg-slate-950/90 text-[11px] uppercase tracking-wider">
                      <th className="py-2.5 px-4">Job ID</th>
                      <th className="py-2.5 px-4">Deadline (d)</th>
                      <th className="py-2.5 px-4">Profit</th>
                      <th className="py-2.5 px-4">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayedJobs.map((job) => {
                      const badge = getJobStatusBadge(
                        job.status,
                        job.assignedSlot
                      );
                      const rowBg =
                        job.status === "EVALUATING"
                          ? "bg-amber-500/15"
                          : job.status === "SCHEDULED"
                            ? "bg-emerald-950/20"
                            : job.status === "REJECTED"
                              ? "bg-rose-950/20 opacity-75"
                              : "";
                      return (
                        <tr
                          key={job.id}
                          className={`border-b border-slate-800/60 last:border-b-0 transition-colors ${rowBg}`}
                        >
                          <td className="py-2.5 px-4 font-bold text-[#f4ece0]">
                            <span className="inline-flex items-center gap-1.5">
                              {job.status === "SCHEDULED" && (
                                <CheckCircle2
                                  size={14}
                                  className="text-emerald-400"
                                />
                              )}
                              {job.status === "REJECTED" && (
                                <XCircle size={14} className="text-rose-400" />
                              )}
                              {job.id}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-slate-300">
                            Slot ≤ {job.deadline}
                          </td>
                          <td className="py-2.5 px-4 font-bold text-[#e9c987]">
                            +{job.profit}
                          </td>
                          <td className="py-2.5 px-4">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badge.className}`}
                            >
                              {badge.text}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* LEGEND */}
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[11px] font-mono text-slate-400 border-t border-slate-800/80 pt-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-amber-500/35 border border-amber-400 inline-block" />
                Đang quét ngược (t → 1)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-500/35 border border-emerald-400 inline-block" />
                Vừa xếp vào Slot
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-slate-900 border border-[#d4a359]/60 inline-block" />
                Slot đã chiếm
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-rose-950/60 border border-rose-500/50 inline-block" />
                Từ chối (Kín lịch)
              </span>
            </div>
          </div>

          {/* LIVE MESSAGE BAR */}
          <div
            className={`bg-slate-900 border-l-4 ${
              stage === "COMPLETE" || stage === "SCHEDULED"
                ? "border-emerald-400"
                : stage === "REJECTED"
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
                  stage === "COMPLETE" || stage === "SCHEDULED"
                    ? "text-emerald-400 shrink-0"
                    : stage === "REJECTED"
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
                Tùy chỉnh danh sách công việc ({jobs.length}/{JOB_MAX_COUNT})
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                deadline ∈ [{JOB_MIN_DEADLINE}..{JOB_MAX_DEADLINE}] · profit ∈ [
                {JOB_MIN_PROFIT}..{JOB_MAX_PROFIT}]
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <label className="flex flex-col gap-1 text-xs text-slate-400">
                <span>Hạn chót (deadline: 1–8)</span>
                <input
                  type="number"
                  min={JOB_MIN_DEADLINE}
                  max={JOB_MAX_DEADLINE}
                  value={deadlineInput}
                  onChange={(e) => setDeadlineInput(e.target.value)}
                  disabled={isAnimating}
                  className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white font-mono focus:outline-none focus:border-[#d4a359] disabled:opacity-50"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-slate-400">
                <span>Lợi nhuận (profit: 1–999)</span>
                <input
                  type="number"
                  min={JOB_MIN_PROFIT}
                  max={JOB_MAX_PROFIT}
                  value={profitInput}
                  onChange={(e) => setProfitInput(e.target.value)}
                  disabled={isAnimating}
                  className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white font-mono focus:outline-none focus:border-[#d4a359] disabled:opacity-50"
                />
              </label>
              <button
                type="button"
                onClick={handleAddJob}
                disabled={isAnimating || jobs.length >= JOB_MAX_COUNT}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-[#d4a359]/40 text-[#e9c987] rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Plus size={16} /> Thêm công việc
              </button>
            </div>

            {inputError && (
              <p className="text-xs font-mono text-rose-400 bg-rose-950/35 border border-rose-500/35 rounded-lg px-3 py-2">
                {inputError}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              {jobs.map((job) => (
                <div
                  key={job.id}
                  className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-950/90 border border-slate-800 text-xs font-mono text-slate-200"
                >
                  <span className="font-bold text-[#e9c987]">{job.id}</span>
                  <span className="text-slate-400">
                    d={job.deadline} · +{job.profit}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveJob(job.id)}
                    disabled={isAnimating || jobs.length <= 1}
                    aria-label={`Xóa công việc ${job.id}`}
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
                O(n log n + n·D)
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
