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
  Scissors,
  GitBranch,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import { HankoSeal, KintsugiDivider } from "@/components/JapaneseDecor";
import {
  KARATSUBA_MAX_DIGITS,
  KARATSUBA_MAX_STEPS,
  KARATSUBA_PRESETS,
  KaratsubaBranchRole,
  KaratsubaCallNode,
  KaratsubaPresetKey,
  KaratsubaStep,
  flattenCallTreeDFS,
  formatBigIntGrouped,
  generateKaratsubaSteps,
  validateKaratsubaInput,
} from "@/lib/dc/karatsubaLogic";
import { karatsubaSnippets } from "@/lib/dc/karatsubaCode";

const CODE_LINES = karatsubaSnippets.javascript.split("\n");

function getRoleBadgeStyle(role: KaratsubaBranchRole): {
  label: string;
  className: string;
} {
  switch (role) {
    case "ROOT":
      return {
        label: "ROOT",
        className: "bg-[#d4a359]/20 text-[#e9c987] border-[#d4a359]/50",
      };
    case "Z0":
      return {
        label: "z0 (b×d)",
        className: "bg-sky-500/15 text-sky-300 border-sky-400/40",
      };
    case "Z2":
      return {
        label: "z2 (a×c)",
        className: "bg-amber-500/15 text-amber-300 border-amber-400/40",
      };
    case "P":
      return {
        label: "p ((a+b)(c+d))",
        className: "bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-400/40",
      };
  }
}

const KaratsubaTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong>Thuật toán Karatsuba (Anatolii Karatsuba, 1960)</strong> là thuật toán nhân số nguyên
      lớn đầu tiên phá vỡ rào cản <code>O(n²)</code> của phép nhân đặt tính tiểu học. Sử dụng chiến
      lược <strong>Chia để trị (Divide &amp; Conquer)</strong>, thuật toán giảm số phép nhân đệ quy
      ở mỗi tầng từ <strong>4 xuống còn 3</strong>.
    </p>

    <div className="bg-slate-950/90 border border-[#d4a359]/30 rounded-xl p-3.5 font-mono text-xs md:text-sm text-[#e9c987] space-y-1.5">
      <div>X = a · 10^m + b &nbsp;|&nbsp; Y = c · 10^m + d &nbsp;(m = ⌊n / 2⌋)</div>
      <div className="text-slate-300">
        X · Y = (a·c)·10^(2m) + (a·d + b·c)·10^m + (b·d)
      </div>
      <div className="text-emerald-300">
        Mẹo Karatsuba: a·d + b·c = (a + b)(c + d) − a·c − b·d
      </div>
    </div>

    <div className="space-y-2">
      <h3 className="text-base font-bold text-[#f4ece0]">
        3 lời gọi đệ quy thay vì 4
      </h3>
      <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 font-mono text-xs text-slate-200 space-y-1">
        <div>1. z0 = karatsuba(b, d) &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;// Tích phần thấp</div>
        <div>2. z2 = karatsuba(a, c) &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;// Tích phần cao</div>
        <div>3. p &nbsp;= karatsuba(a + b, c + d) &nbsp;// Tích tổng chéo</div>
        <div className="text-emerald-300 pt-1">
          ⇒ z1 = p − z2 − z0 &nbsp;&nbsp;và&nbsp;&nbsp; X × Y = z2·10^(2m) + z1·10^m + z0
        </div>
      </div>
    </div>

    <ul className="list-disc pl-5 space-y-1.5">
      <li>
        <strong>Độ phức tạp thời gian:</strong> Theo Định lý Thợ (Master Theorem),{" "}
        <code>T(n) = 3·T(n/2) + O(n) ⇒ Θ(n^(log₂ 3)) ≈ Θ(n^1.585)</code>, vượt trội hoàn toàn so
        với <code>Θ(n²)</code> khi nhân các số nguyên hàng trăm đến hàng triệu chữ số (mã hóa RSA,
        thư viện <code>BigInt</code>).
      </li>
      <li>
        <strong>Xử lý nhớ hàng (Carry in a + b):</strong> Khi <code>a + b</code> hoặc{" "}
        <code>c + d</code> có thêm 1 chữ số (ví dụ <code>9 + 9 = 18</code> trong{" "}
        <code>99 × 99</code>), nhánh <code>p</code> sẽ đệ quy thêm 1 tầng nhỏ — nhưng công thức vẫn
        chính xác tuyệt đối nhờ số học nguyên <code>BigInt</code> không tràn số dấu phẩy động!
      </li>
      <li>
        <strong>So sánh số phép nhân 1 chữ số:</strong> Ở số rất nhỏ (2 chữ số có nhớ), chi phí cộng
        và nhớ hàng có thể ngang ngửa nhân thường; nhưng từ 4–8 chữ số trở lên (như{" "}
        <code>12345678 × 87654321</code>), số phép nhân 1 chữ số giảm mạnh so với <code>n² = 64</code>.
      </li>
    </ul>
  </div>
);

export default function KaratsubaPage() {
  const [activePreset, setActivePreset] = useState<KaratsubaPresetKey | "custom">("default4");
  const [rawX, setRawX] = useState(KARATSUBA_PRESETS.default4.x);
  const [rawY, setRawY] = useState(KARATSUBA_PRESETS.default4.y);
  const [inputError, setInputError] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<KaratsubaStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speed, setSpeed] = useState(650);
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);

  const clearPlayback = useCallback(() => {
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
  }, []);

  const handleSelectPreset = (key: KaratsubaPresetKey) => {
    if (isAnimating) return;
    const preset = KARATSUBA_PRESETS[key];
    setActivePreset(key);
    setRawX(preset.x);
    setRawY(preset.y);
    setInputError(null);
    clearPlayback();
  };

  const handleInputChange = (target: "X" | "Y", value: string) => {
    if (isAnimating) return;
    if (!/^\d{0,8}$/.test(value)) return;
    if (target === "X") setRawX(value);
    else setRawY(value);
    setActivePreset("custom");
    setInputError(null);
    if (timeline.length > 0) {
      clearPlayback();
    }
  };

  const buildTimeline = useCallback((): KaratsubaStep[] | null => {
    const validation = validateKaratsubaInput(rawX, rawY);
    if (!validation.valid) {
      setInputError(validation.error ?? "Dữ liệu đầu vào không hợp lệ.");
      return null;
    }
    setInputError(null);
    const steps: KaratsubaStep[] = [];
    for (const step of generateKaratsubaSteps(rawX, rawY)) {
      steps.push(step);
      if (steps.length >= KARATSUBA_MAX_STEPS) break;
    }
    return steps;
  }, [rawX, rawY]);

  useEffect(() => {
    if (!isAnimating || timeline.length === 0) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (currentStep < timeline.length - 1) {
      timer = setTimeout(() => setCurrentStep((prev) => prev + 1), speed);
    } else {
      timer = setTimeout(() => setIsAnimating(false), Math.min(speed, 380));
    }
    return () => {
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [isAnimating, currentStep, timeline.length, speed]);

  const handlePlayPause = () => {
    if (isAnimating) {
      setIsAnimating(false);
      return;
    }
    if (timeline.length === 0) {
      const steps = buildTimeline();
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

  const handleStepBack = () => {
    if (isAnimating || timeline.length === 0 || currentStep <= 0) return;
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  const handleStepForward = () => {
    if (isAnimating) return;
    if (timeline.length === 0) {
      const steps = buildTimeline();
      if (!steps || steps.length === 0) return;
      setTimeline(steps);
      setCurrentStep(0);
      return;
    }
    if (currentStep < timeline.length - 1) {
      setCurrentStep((prev) => Math.min(timeline.length - 1, prev + 1));
    }
  };

  const activeStep = timeline.length > 0 ? timeline[currentStep] : undefined;
  const isCompleted = timeline.length > 0 && currentStep >= timeline.length - 1;
  const isDone = activeStep?.phase === "DONE";

  const orderedNodes = useMemo(
    () => (activeStep ? flattenCallTreeDFS(activeStep.nodes) : []),
    [activeStep]
  );

  const activeNode: KaratsubaCallNode | null = useMemo(() => {
    if (!activeStep || activeStep.activeNodeId < 0) return null;
    return activeStep.nodes.find((n) => n.id === activeStep.activeNodeId) ?? null;
  }, [activeStep]);

  const inspectorNode: KaratsubaCallNode | null = useMemo(() => {
    if (!activeStep || activeStep.inspectorNodeId < 0) return null;
    return (
      activeStep.nodes.find((n) => n.id === activeStep.inspectorNodeId) ?? null
    );
  }, [activeStep]);

  const previewGradeSchool = useMemo(() => {
    const val = validateKaratsubaInput(rawX, rawY);
    if (!val.valid || !val.normalizedX || !val.normalizedY) return 0;
    return val.normalizedX.length * val.normalizedY.length;
  }, [rawX, rawY]);

  const gradeSchoolMults = activeStep?.gradeSchoolMults ?? previewGradeSchool;
  const karatsubaMults = activeStep?.karatsubaSingleDigitMults ?? 0;
  const karatsubaBaseCalls = activeStep?.karatsubaBaseCalls ?? 0;

  const nodeCounts = useMemo(() => {
    let completed = 0;
    let pending = 0;
    let running = 0;
    for (const n of orderedNodes) {
      if (n.status === "COMPLETED") completed += 1;
      else if (n.status === "PENDING") pending += 1;
      else running += 1;
    }
    return { total: orderedNodes.length, completed, pending, running };
  }, [orderedNodes]);

  const currentMessage =
    activeStep?.message ??
    `Sẵn sàng. Nhập hai số nguyên không âm X và Y (tối đa ${KARATSUBA_MAX_DIGITS} chữ số) hoặc chọn ví dụ mẫu rồi nhấn Bắt đầu.`;

  const playLabel = isAnimating
    ? "Tạm dừng"
    : timeline.length === 0
      ? "Bắt đầu"
      : isCompleted
        ? "Chạy lại"
        : "Tiếp tục";

  const hasCarryAB =
    inspectorNode !== null &&
    inspectorNode.m !== null &&
    inspectorNode.sumAB !== null &&
    inspectorNode.sumAB.length > Math.max(inspectorNode.a?.length ?? 0, inspectorNode.m);

  const hasCarryCD =
    inspectorNode !== null &&
    inspectorNode.m !== null &&
    inspectorNode.sumCD !== null &&
    inspectorNode.sumCD.length > Math.max(inspectorNode.c?.length ?? 0, inspectorNode.m);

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
              className="jp-shoji-panel p-6 rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-4 border-b border-[#d4a359]/25 pb-3">
                <div className="flex items-center gap-2.5">
                  <HankoSeal kanji="算" title="Karatsuba" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0]">
                    Lý thuyết Nhân số lớn Karatsuba (Chia để trị)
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
              <KaratsubaTheory />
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
          aria-label="Mở lý thuyết Karatsuba"
        >
          <BookOpen size={18} />
          <span>Lý thuyết</span>
        </button>
      </div>

      {/* HEADER */}
      <div className="flex items-center gap-3 mb-1.5">
        <HankoSeal kanji="算" title="高速乗算 · Karatsuba" size="md" />
        <h1 className="text-3xl md:text-4xl font-extrabold text-center bg-linear-to-r from-[#faf5ec] via-[#e9c987] to-[#77b6a8] bg-clip-text text-transparent">
          Karatsuba Fast Multiplication
        </h1>
      </div>
      <p className="text-slate-400 text-sm mb-3 text-center">
        Nhân số nguyên lớn Chia để trị (カラツバ法) — 3 phép nhân đệ quy{" "}
        <span className="font-mono text-[#e9c987]">z0, z2, z1</span> thay vì 4 ·{" "}
        <span className="font-mono text-[#77b6a8]">O(n^1.585)</span> · BigInt chính xác tuyệt đối
      </p>
      <KintsugiDivider className="w-56 mb-5" />

      {/* PRESET BAR */}
      <div className="jp-shoji-panel flex flex-wrap items-center justify-center gap-2 p-1.5 rounded-xl">
        {(Object.keys(KARATSUBA_PRESETS) as KaratsubaPresetKey[]).map((key) => {
          const preset = KARATSUBA_PRESETS[key];
          const isSelected = activePreset === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleSelectPreset(key)}
              disabled={isAnimating}
              className={`px-3.5 py-2 rounded-lg text-xs md:text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                isSelected
                  ? "bg-[#d4a359] text-slate-950 font-bold shadow"
                  : "text-slate-300 hover:text-[#f4ece0] hover:bg-slate-800/70"
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* MAIN GRID */}
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        {/* LEFT 2 COLUMNS */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          {/* INPUTS + METRICS + ACTIVE SPLIT INSPECTOR */}
          <div className="jp-shoji-panel rounded-2xl p-4 md:p-5 flex flex-col gap-5">
            {/* INPUT CONTROLS */}
            <div className="flex flex-wrap items-end justify-center gap-3 bg-slate-950/75 border border-slate-800 rounded-xl p-3.5">
              <label className="flex-1 min-w-[160px] flex flex-col gap-1 text-xs text-slate-400">
                <span>Số thứ nhất X (tối đa {KARATSUBA_MAX_DIGITS} chữ số)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={KARATSUBA_MAX_DIGITS}
                  value={rawX}
                  onChange={(e) => handleInputChange("X", e.target.value)}
                  disabled={isAnimating}
                  placeholder="1234"
                  className="px-3.5 py-2 bg-slate-900 border border-[#d4a359]/35 rounded-lg text-base text-[#f4ece0] font-mono font-bold tracking-wider focus:outline-none focus:border-[#e9c987] disabled:opacity-60"
                />
              </label>

              <span className="font-serif text-2xl font-bold text-[#d4a359] pb-1.5 select-none">
                ×
              </span>

              <label className="flex-1 min-w-[160px] flex flex-col gap-1 text-xs text-slate-400">
                <span>Số thứ hai Y (tối đa {KARATSUBA_MAX_DIGITS} chữ số)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={KARATSUBA_MAX_DIGITS}
                  value={rawY}
                  onChange={(e) => handleInputChange("Y", e.target.value)}
                  disabled={isAnimating}
                  placeholder="5678"
                  className="px-3.5 py-2 bg-slate-900 border border-sky-400/35 rounded-lg text-base text-[#f4ece0] font-mono font-bold tracking-wider focus:outline-none focus:border-sky-300 disabled:opacity-60"
                />
              </label>
            </div>

            {inputError && (
              <div className="px-3.5 py-2.5 rounded-xl bg-red-950/60 border border-red-500/50 flex items-center gap-2.5 text-red-200 text-xs md:text-sm font-semibold">
                <AlertTriangle size={18} className="text-red-400 shrink-0" />
                <span>{inputError}</span>
              </div>
            )}

            {/* METRICS STRIP */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="bg-slate-950/85 border border-emerald-500/30 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  Nhân 1 chữ số (Karatsuba)
                </span>
                <span className="font-mono text-base font-bold text-emerald-400">
                  {karatsubaMults}
                  <span className="text-[11px] text-slate-500 font-normal ml-1.5">
                    ({karatsubaBaseCalls} lá)
                  </span>
                </span>
              </div>

              <div className="bg-slate-950/85 border border-slate-800 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  Nhân tiểu học (n²)
                </span>
                <span className="font-mono text-base font-bold text-[#e05246]">
                  {gradeSchoolMults}
                  {isDone && gradeSchoolMults > 0 && karatsubaMults < gradeSchoolMults && (
                    <span className="text-[11px] text-emerald-400 font-normal ml-1">
                      (−{Math.round(((gradeSchoolMults - karatsubaMults) / gradeSchoolMults) * 100)}%)
                    </span>
                  )}
                </span>
              </div>

              <div className="bg-slate-950/85 border border-slate-800 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  Cây lời gọi đệ quy
                </span>
                <span className="font-mono text-base font-bold text-[#e9c987]">
                  {nodeCounts.completed}{" "}
                  <span className="text-xs text-slate-500">/ {nodeCounts.total}</span>
                </span>
              </div>

              <div className="bg-slate-950/85 border border-[#d4a359]/30 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  Kết quả X × Y
                </span>
                <span className="font-mono text-sm font-bold text-[#faf5ec] break-all">
                  {activeStep?.finalResult
                    ? formatBigIntGrouped(activeStep.finalResult)
                    : "—"}
                </span>
              </div>
            </div>

            {/* COMPLETION VERIFIED BANNER */}
            {isDone && activeStep?.finalResult && activeStep.verifiedEqual && (
              <div className="px-3.5 py-2.5 rounded-xl bg-emerald-950/60 border border-emerald-400/50 flex flex-wrap items-center justify-between gap-2 text-emerald-200 text-xs md:text-sm font-semibold">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                  <span>
                    BigInt kiểm chứng chính xác:{" "}
                    <strong className="font-mono text-emerald-100">
                      {formatBigIntGrouped(activeStep.inputX)} ×{" "}
                      {formatBigIntGrouped(activeStep.inputY)} ={" "}
                      {formatBigIntGrouped(activeStep.finalResult)}
                    </strong>
                  </span>
                </div>
                <span className="font-mono text-xs px-2.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200">
                  {karatsubaMults} vs {gradeSchoolMults} phép nhân 1 chữ số
                </span>
              </div>
            )}

            {/* 1. ACTIVE SPLIT INSPECTOR */}
            <div className="bg-slate-950/85 border border-[#d4a359]/35 rounded-xl p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#e9c987]">
                  <Scissors size={14} className="text-[#77b6a8]" />
                  <span>Bộ soi tách số &amp; ghép tích (Active Split Inspector)</span>
                </div>
                {inspectorNode && (
                  <span className="font-mono text-[11px] px-2.5 py-0.5 rounded bg-slate-900 border border-[#d4a359]/35 text-slate-200">
                    Tầng {inspectorNode.depth} · karatsuba({inspectorNode.x}, {inspectorNode.y})
                  </span>
                )}
              </div>

              {/* Active Base-Case Leaf Callout when a leaf just computed */}
              {activeStep?.phase === "BASE_CASE" && activeNode && (
                <div className="px-3 py-2 rounded-lg bg-amber-500/15 border border-amber-400/50 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-amber-100">
                  <div className="flex items-center gap-2">
                    <Sparkles size={14} className="text-amber-300 shrink-0" />
                    <span>
                      Trường hợp cơ sở ({getRoleBadgeStyle(activeNode.role).label}):{" "}
                      <strong>
                        {activeNode.x} × {activeNode.y} = {activeNode.result}
                      </strong>
                    </span>
                  </div>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-amber-400/20 text-amber-200">
                    +{activeNode.baseDigitMults} phép nhân 1 chữ số
                  </span>
                </div>
              )}

              {!inspectorNode ? (
                <div className="py-6 text-center text-sm text-slate-500 italic">
                  Nhấn &ldquo;Bắt đầu&rdquo; để quan sát cách tách X = a·10^m + b, Y = c·10^m + d và
                  tính z0, z2, z1 trực tiếp.
                </div>
              ) : inspectorNode.m === null ? (
                /* Single-digit root base case */
                <div className="py-4 flex flex-col items-center gap-2">
                  <span className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
                    Trường hợp cơ sở trực tiếp (x &lt; 10 hoặc y &lt; 10)
                  </span>
                  <div className="font-mono text-2xl font-extrabold text-[#faf5ec] bg-slate-900 border border-emerald-400/40 px-5 py-2.5 rounded-xl">
                    {inspectorNode.x} × {inspectorNode.y} ={" "}
                    <span className="text-emerald-300">{inspectorNode.result}</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* X and Y visual split row */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-slate-400">
                          X = <strong className="text-[#f4ece0]">{inspectorNode.x}</strong>
                        </span>
                        <span className="text-[#e9c987] bg-[#d4a359]/10 border border-[#d4a359]/30 px-2 py-0.5 rounded text-[11px]">
                          10^{inspectorNode.m} = {inspectorNode.basePower}
                        </span>
                      </div>
                      <div className="flex items-center justify-center gap-2 py-1 font-mono">
                        <div className="flex flex-col items-center">
                          <span className="text-[10px] text-amber-300 mb-0.5">cao (a)</span>
                          <span className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/60 text-amber-100 font-extrabold text-lg tracking-widest">
                            {inspectorNode.aDisplay}
                          </span>
                        </div>
                        <span className="text-slate-500 text-xs mt-4">· 10^{inspectorNode.m} +</span>
                        <div className="flex flex-col items-center">
                          <span className="text-[10px] text-sky-300 mb-0.5">thấp (b)</span>
                          <span className="px-3 py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/60 text-sky-100 font-extrabold text-lg tracking-widest">
                            {inspectorNode.bDisplay}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-slate-400">
                          Y = <strong className="text-[#f4ece0]">{inspectorNode.y}</strong>
                        </span>
                        <span className="text-slate-400 text-[11px]">
                          m = {inspectorNode.m} chữ số thấp
                        </span>
                      </div>
                      <div className="flex items-center justify-center gap-2 py-1 font-mono">
                        <div className="flex flex-col items-center">
                          <span className="text-[10px] text-amber-300 mb-0.5">cao (c)</span>
                          <span className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/60 text-amber-100 font-extrabold text-lg tracking-widest">
                            {inspectorNode.cDisplay}
                          </span>
                        </div>
                        <span className="text-slate-500 text-xs mt-4">· 10^{inspectorNode.m} +</span>
                        <div className="flex flex-col items-center">
                          <span className="text-[10px] text-sky-300 mb-0.5">thấp (d)</span>
                          <span className="px-3 py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/60 text-sky-100 font-extrabold text-lg tracking-widest">
                            {inspectorNode.dDisplay}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 4 LIVE SUB-CALCULATION CARDS: z0, z2, p, z1 */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
                    {/* z0 */}
                    <div
                      className={`rounded-xl border p-2.5 transition-all ${
                        activeStep?.phase === "CALL_Z0" ||
                        (activeStep?.phase === "BASE_CASE" && activeNode?.role === "Z0")
                          ? "border-sky-400 bg-sky-500/15 ring-1 ring-sky-400/60"
                          : inspectorNode.z0 !== null
                            ? "border-sky-500/35 bg-slate-900/90"
                            : "border-slate-800 bg-slate-900/50 opacity-75"
                      }`}
                    >
                      <div className="text-[11px] font-mono font-bold text-sky-300 mb-1">
                        1. z0 = b × d
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        k({inspectorNode.b}, {inspectorNode.d})
                      </div>
                      <div className="mt-1.5 pt-1.5 border-t border-slate-800 font-mono text-sm font-bold text-[#f4ece0] break-all">
                        {inspectorNode.z0 !== null
                          ? formatBigIntGrouped(inspectorNode.z0)
                          : "Đang chờ..."}
                      </div>
                    </div>

                    {/* z2 */}
                    <div
                      className={`rounded-xl border p-2.5 transition-all ${
                        activeStep?.phase === "CALL_Z2" ||
                        (activeStep?.phase === "BASE_CASE" && activeNode?.role === "Z2")
                          ? "border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/60"
                          : inspectorNode.z2 !== null
                            ? "border-amber-500/35 bg-slate-900/90"
                            : "border-slate-800 bg-slate-900/50 opacity-75"
                      }`}
                    >
                      <div className="text-[11px] font-mono font-bold text-amber-300 mb-1">
                        2. z2 = a × c
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        k({inspectorNode.a}, {inspectorNode.c})
                      </div>
                      <div className="mt-1.5 pt-1.5 border-t border-slate-800 font-mono text-sm font-bold text-[#f4ece0] break-all">
                        {inspectorNode.z2 !== null
                          ? formatBigIntGrouped(inspectorNode.z2)
                          : "Đang chờ..."}
                      </div>
                    </div>

                    {/* p = (a+b)(c+d) */}
                    <div
                      className={`rounded-xl border p-2.5 transition-all ${
                        activeStep?.phase === "CALL_P" ||
                        (activeStep?.phase === "BASE_CASE" && activeNode?.role === "P")
                          ? "border-fuchsia-400 bg-fuchsia-500/15 ring-1 ring-fuchsia-400/60"
                          : inspectorNode.p !== null
                            ? "border-fuchsia-500/35 bg-slate-900/90"
                            : "border-slate-800 bg-slate-900/50 opacity-75"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-[11px] font-mono font-bold text-fuchsia-300">
                          3. p = (a+b)(c+d)
                        </span>
                        {(hasCarryAB || hasCarryCD) && (
                          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-200 border border-amber-400/40">
                            nhớ
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        k({inspectorNode.sumAB}, {inspectorNode.sumCD})
                      </div>
                      <div className="mt-1.5 pt-1.5 border-t border-slate-800 font-mono text-sm font-bold text-[#f4ece0] break-all">
                        {inspectorNode.p !== null
                          ? formatBigIntGrouped(inspectorNode.p)
                          : "Đang chờ..."}
                      </div>
                    </div>

                    {/* z1 = p - z2 - z0 */}
                    <div
                      className={`rounded-xl border p-2.5 transition-all ${
                        activeStep?.phase === "COMPUTE_Z1"
                          ? "border-emerald-400 bg-emerald-500/20 ring-1 ring-emerald-400/70"
                          : inspectorNode.z1 !== null
                            ? "border-emerald-500/40 bg-slate-900/90"
                            : "border-slate-800 bg-slate-900/50 opacity-75"
                      }`}
                    >
                      <div className="text-[11px] font-mono font-bold text-emerald-300 mb-1">
                        z1 = p − z2 − z0
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        = a·d + b·c
                      </div>
                      <div className="mt-1.5 pt-1.5 border-t border-slate-800 font-mono text-sm font-bold text-emerald-200 break-all">
                        {inspectorNode.z1 !== null
                          ? formatBigIntGrouped(inspectorNode.z1)
                          : "Chờ đủ z0, z2, p"}
                      </div>
                    </div>
                  </div>

                  {/* RECOMBINATION FORMULA BAR */}
                  <div
                    className={`rounded-xl border px-3.5 py-2.5 font-mono text-xs md:text-sm transition-all ${
                      activeStep?.phase === "COMBINE" || isDone
                        ? "border-emerald-400/60 bg-emerald-950/45 text-emerald-100"
                        : "border-slate-800 bg-slate-900/80 text-slate-300"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="break-all">
                        <strong className="text-[#e9c987]">Gộp:</strong>{" "}
                        {inspectorNode.z2 ?? "z2"}·10^{inspectorNode.m * 2} +{" "}
                        {inspectorNode.z1 ?? "z1"}·10^{inspectorNode.m} +{" "}
                        {inspectorNode.z0 ?? "z0"}
                      </span>
                      <span className="font-extrabold text-emerald-300 text-sm md:text-base">
                        ={" "}
                        {inspectorNode.result !== null
                          ? formatBigIntGrouped(inspectorNode.result)
                          : "?"}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 2. LIVE RECURSION CALL TREE */}
            <div className="bg-slate-950/85 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#e9c987]">
                  <GitBranch size={14} className="text-[#d4a359]" />
                  <span>Cây lời gọi đệ quy (Recursion Call Tree)</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-mono">
                  <span className="text-emerald-400">✓ {nodeCounts.completed} xong</span>
                  <span className="text-slate-600">·</span>
                  <span className="text-amber-300">● {nodeCounts.running} đang chạy</span>
                  <span className="text-slate-600">·</span>
                  <span className="text-slate-400">○ {nodeCounts.pending} đang chờ</span>
                </div>
              </div>

              {orderedNodes.length === 0 ? (
                <p className="text-xs text-slate-500 italic py-4 text-center">
                  Cây đệ quy sẽ mở rộng dần theo từng bước tách 3 nhánh z0, z2, p khi chạy mô phỏng.
                </p>
              ) : (
                <div className="max-h-[340px] overflow-y-auto pr-1 space-y-1.5 custom-scrollbar">
                  {orderedNodes.map((node) => {
                    const isActive = activeStep?.activeNodeId === node.id;
                    const isInspector = activeStep?.inspectorNodeId === node.id;
                    const roleBadge = getRoleBadgeStyle(node.role);

                    const rowStyle = isActive
                      ? "bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/50"
                      : node.status === "COMPLETED"
                        ? "bg-emerald-950/30 border-emerald-500/30"
                        : node.status === "WAITING_CHILDREN"
                          ? isInspector
                            ? "bg-slate-900 border-[#d4a359]/50"
                            : "bg-slate-900/90 border-sky-500/30"
                          : "bg-slate-900/50 border-slate-800/80 opacity-65";

                    const statusBadge =
                      node.status === "COMPLETED"
                        ? { text: "Xong", cls: "bg-emerald-500/20 text-emerald-300" }
                        : node.status === "ACTIVE"
                          ? { text: "Đang chạy", cls: "bg-amber-400 text-slate-950 font-bold" }
                          : node.status === "WAITING_CHILDREN"
                            ? { text: "Chờ con", cls: "bg-sky-500/20 text-sky-300" }
                            : { text: "Đang chờ", cls: "bg-slate-800 text-slate-400" };

                    return (
                      <div
                        key={node.id}
                        style={{ marginLeft: `${Math.min(node.depth, 6) * 18}px` }}
                        className={`rounded-lg border px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-mono transition-all duration-150 ${rowStyle}`}
                      >
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          {node.depth > 0 && (
                            <span className="text-slate-600 select-none">└─</span>
                          )}
                          <span
                            className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${roleBadge.className}`}
                          >
                            {roleBadge.label}
                          </span>
                          <span className="text-[#f4ece0] font-semibold">
                            k({node.x}, {node.y})
                          </span>
                          {node.isBaseCase && node.status === "COMPLETED" && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-200 border border-amber-400/30">
                              Base · +{node.baseDigitMults}×
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {node.result !== null && (
                            <span className="text-emerald-300 font-bold">
                              = {formatBigIntGrouped(node.result)}
                            </span>
                          )}
                          <span className={`px-2 py-0.5 rounded text-[10px] ${statusBadge.cls}`}>
                            {statusBadge.text}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* STATUS MESSAGE BAR */}
          <div
            className={`bg-slate-900 border-l-4 ${
              inputError
                ? "border-red-500"
                : isDone
                  ? "border-emerald-400"
                  : "border-[#d4a359]"
            } p-4 rounded-r-xl shadow-lg flex items-center justify-between gap-3`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <Activity
                size={18}
                className={
                  inputError
                    ? "text-red-400 shrink-0"
                    : isDone
                      ? "text-emerald-400 shrink-0"
                      : "text-[#e9c987] shrink-0"
                }
              />
              <p className="font-mono text-slate-200 text-sm break-words">
                {currentMessage}
              </p>
            </div>
            {timeline.length > 0 && (
              <span className="text-xs font-mono text-slate-400 shrink-0">
                Bước {currentStep + 1} / {timeline.length}
              </span>
            )}
          </div>

          {/* PLAYBACK CONTROLS */}
          <div className="jp-shoji-panel rounded-2xl p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handlePlayPause}
                className="px-5 py-2 bg-[#d4a359] hover:bg-[#e9c987] text-slate-950 rounded-lg font-bold flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isAnimating ? <Pause size={18} /> : <Play size={18} />}
                {playLabel}
              </button>

              <button
                type="button"
                onClick={handleStepBack}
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
                onClick={clearPlayback}
                className="px-3.5 py-2 bg-slate-800/70 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw size={16} /> Reset
              </button>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2 border-t border-slate-800">
              <span className="text-xs text-slate-400">Nhanh</span>
              <input
                type="range"
                min={120}
                max={1400}
                step={40}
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
        </div>

        {/* RIGHT COLUMN: SYNCHRONIZED PSEUDOCODE */}
        <div className="lg:col-span-1">
          <div className="jp-shoji-panel rounded-2xl overflow-hidden sticky top-6">
            <div className="flex items-center justify-between p-4 border-b border-[#d4a359]/20 bg-slate-950/90">
              <div className="flex items-center gap-2">
                <Code2 size={18} className="text-[#e9c987]" />
                <span className="font-bold text-slate-200">Pseudocode</span>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#d4a359]/15 border border-[#d4a359]/40 text-[#e9c987]">
                3 calls · O(n^1.585)
              </span>
            </div>
            <div className="p-4 bg-[#161214] overflow-x-auto min-h-[420px]">
              <table className="w-full border-collapse font-mono text-xs md:text-sm">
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
                        <td className="w-6 text-right pr-3 py-0.5 text-slate-600 border-r border-slate-700/50 select-none">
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
