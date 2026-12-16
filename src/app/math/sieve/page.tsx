"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  BookOpen,
  Code2,
  Activity,
  Play,
  Pause,
  RotateCcw,
  StepBack,
  StepForward,
  X,
  Gauge,
  AlertCircle,
  CheckCircle2,
  Grid3X3,
  Sparkles,
} from "lucide-react";
import { HankoSeal, KintsugiDivider } from "@/components/JapaneseDecor";
import {
  SIEVE_MAX_N,
  SIEVE_MAX_STEPS,
  SIEVE_MIN_N,
  SieveStep,
  generateSieveSteps,
  validateSieveInput,
} from "@/lib/math/sieveLogic";
import { sieveSnippets } from "@/lib/math/sieveCode";

const PRIME_COLORS = [
  { bg: "bg-[#c93b32]/25", border: "border-[#c93b32]/60", badge: "bg-[#c93b32] text-white" },
  { bg: "bg-sky-500/20", border: "border-sky-500/55", badge: "bg-sky-600 text-white" },
  { bg: "bg-amber-500/20", border: "border-amber-500/55", badge: "bg-amber-600 text-slate-950" },
  { bg: "bg-violet-500/20", border: "border-violet-500/55", badge: "bg-violet-600 text-white" },
  { bg: "bg-teal-500/20", border: "border-teal-500/55", badge: "bg-teal-600 text-white" },
  { bg: "bg-pink-500/20", border: "border-pink-500/55", badge: "bg-pink-600 text-white" },
];

const SIEVE_PRESETS = [
  { label: "N = 30", value: 30, desc: "Nhanh gọn — 10 số nguyên tố (chỉ cần duyệt p = 2, 3, 5)" },
  { label: "N = 50", value: 50, desc: "Cân bằng — 15 số nguyên tố (p = 2, 3, 5, 7)" },
  { label: "N = 100", value: 100, desc: "Bảng 10×10 đầy đủ — 25 số nguyên tố" },
];

const SieveTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong className="text-[#e9c987]">Sàng Eratosthenes (Sieve of Eratosthenes)</strong> là thuật
      toán kinh điển do nhà toán học Hy Lạp cổ đại Eratosthenes sáng tạo, dùng để liệt kê toàn bộ{" "}
      <strong className="text-white">số nguyên tố không vượt quá N</strong> một cách cực nhanh.
    </p>
    <div className="p-3.5 rounded-xl bg-slate-950/90 border border-[#d4a359]/30 font-mono text-xs text-[#e9c987] space-y-1">
      <div>1. Giả sử tất cả các số từ 2..N đều là số nguyên tố.</div>
      <div>2. Với mỗi p chưa bị gạch và p² ≤ N:</div>
      <div>&nbsp;&nbsp;&nbsp;Gạch mọi bội m = p², p² + p, p² + 2p, ... ≤ N.</div>
      <div className="text-emerald-300">
        3. Mọi số còn lại chưa bị gạch đều chắc chắn là số nguyên tố!
      </div>
    </div>
    <ul className="list-disc pl-5 space-y-1.5">
      <li>
        <strong className="text-[#f4ece0]">Tại sao bắt đầu từ p²?</strong> Mọi bội nhỏ hơn{" "}
        <code>p²</code> có dạng <code>k · p</code> với <code>2 ≤ k &lt; p</code> đều đã bị gạch trước
        đó bởi một ước nguyên tố nhỏ hơn <code>p</code>.
      </li>
      <li>
        <strong className="text-[#f4ece0]">Độ phức tạp thời gian:</strong>{" "}
        <span className="text-emerald-400 font-mono">O(N log log N)</span> (nhờ tổng nghịch đảo số
        nguyên tố <code>Σ 1/p ≈ ln(ln N)</code>) — gần như tuyến tính!
      </li>
      <li>
        <strong className="text-[#f4ece0]">Độ phức tạp không gian:</strong>{" "}
        <span className="text-sky-400 font-mono">O(N)</span> cho mảng đánh dấu <code>isPrime</code>.
      </li>
    </ul>
  </div>
);

function buildTimeline(n: number): SieveStep[] {
  const steps: SieveStep[] = [];
  for (const step of generateSieveSteps(n)) {
    steps.push(step);
    if (steps.length >= SIEVE_MAX_STEPS) break;
  }
  return steps;
}

export default function SievePage() {
  const [inputN, setInputN] = useState<string>("50");
  const [inputError, setInputError] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<SieveStep[]>(() => buildTimeline(50));
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(280);
  const [isTheoryOpen, setIsTheoryOpen] = useState<boolean>(false);

  const activeStep = timeline[currentStep] ?? timeline[0];
  const codeLines = useMemo(() => sieveSnippets.javascript.split("\n"), []);

  useEffect(() => {
    if (!isAnimating) return;
    if (currentStep >= timeline.length - 1) {
      const finishTimer = setTimeout(() => setIsAnimating(false), 0);
      return () => clearTimeout(finishTimer);
    }
    const timer = setTimeout(() => {
      setCurrentStep((prev) => Math.min(prev + 1, timeline.length - 1));
    }, speed);
    return () => clearTimeout(timer);
  }, [isAnimating, currentStep, timeline.length, speed]);

  const applyN = useCallback((rawN: string, autoPlay: boolean) => {
    const check = validateSieveInput(rawN);
    if (!check.valid || check.n === undefined) {
      setInputError(check.error ?? "Giá trị N không hợp lệ.");
      return;
    }
    setInputError(null);
    const steps = buildTimeline(check.n);
    setTimeline(steps);
    setCurrentStep(0);
    setIsAnimating(autoPlay && steps.length > 1);
  }, []);

  const handleTogglePlay = () => {
    if (timeline.length <= 1) return;
    if (!isAnimating && currentStep >= timeline.length - 1) {
      setCurrentStep(0);
      setIsAnimating(true);
    } else {
      setIsAnimating((prev) => !prev);
    }
  };

  const sqrtBound = activeStep ? Math.floor(Math.sqrt(activeStep.n)) : 0;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 px-4 py-6 md:px-8 md:py-8 font-sans">
      {/* Theory Modal */}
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
              className="jp-shoji-panel p-6 rounded-2xl w-full max-w-2xl shadow-2xl border border-[#d4a359]/35"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-3">
                  <HankoSeal kanji="素" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0] font-serif">
                    Lý thuyết: Sàng Eratosthenes
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsTheoryOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                  aria-label="Đóng lý thuyết"
                >
                  <X size={20} />
                </button>
              </div>
              <SieveTheory />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Nav */}
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-[#e9c987] transition-colors"
          >
            <ArrowLeft size={18} />
            <span>Trang chủ</span>
          </Link>
          <button
            type="button"
            onClick={() => setIsTheoryOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-[#d4a359]/30 text-[#e9c987] hover:bg-slate-800 text-xs font-semibold transition-colors"
          >
            <BookOpen size={16} />
            <span>Lý thuyết</span>
          </button>
        </div>

        {/* Title */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-3">
            <HankoSeal kanji="篩" size="sm" />
            <h1 className="text-2xl md:text-4xl font-extrabold font-serif tracking-tight text-[#f4ece0]">
              Sàng Eratosthenes
            </h1>
          </div>
          <p className="text-sm text-slate-400 max-w-2xl mx-auto">
            Tìm toàn bộ số nguyên tố trong đoạn <code>[2, N]</code> với độ phức tạp{" "}
            <code>O(N log log N)</code> bằng cách đánh dấu bội từ <code>p²</code>.
          </p>
        </div>

        <KintsugiDivider />

        {/* Controls */}
        <section className="jp-shoji-panel rounded-2xl p-4 md:p-5 border border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#d4a359] mr-1">
              Mức N mẫu:
            </span>
            {SIEVE_PRESETS.map((preset) => {
              const isSelected = activeStep?.n === preset.value;
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => {
                    setInputN(String(preset.value));
                    applyN(String(preset.value), false);
                  }}
                  title={preset.desc}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border transition-all ${
                    isSelected
                      ? "bg-[#c93b32]/20 border-[#c93b32] text-[#f4ece0]"
                      : "bg-slate-950/70 border-slate-800 text-slate-300 hover:border-[#d4a359]/50"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="sieve-n" className="text-xs text-slate-400 font-medium">
                Giới hạn N ({SIEVE_MIN_N}..{SIEVE_MAX_N})
              </label>
              <input
                id="sieve-n"
                type="text"
                inputMode="numeric"
                value={inputN}
                onChange={(e) => {
                  setInputN(e.target.value);
                  setInputError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") applyN(inputN, true);
                }}
                className="w-32 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono text-white focus:outline-none focus:border-[#d4a359]"
              />
            </div>

            <button
              type="button"
              onClick={() => applyN(inputN, true)}
              className="px-4 py-2 rounded-xl bg-[#c93b32] hover:bg-[#b5332b] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors shadow-lg shadow-[#c93b32]/20"
            >
              <Play size={16} />
              <span>Bắt đầu sàng</span>
            </button>

            <div className="ml-auto flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsAnimating(false);
                  setCurrentStep((p) => Math.max(0, p - 1));
                }}
                disabled={currentStep <= 0}
                className="p-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 hover:border-[#d4a359] disabled:opacity-40"
                title="Bước trước"
              >
                <StepBack size={16} />
              </button>
              <button
                type="button"
                onClick={handleTogglePlay}
                className="px-3.5 py-2 rounded-lg bg-slate-900 border border-[#d4a359]/40 text-[#e9c987] hover:bg-slate-800 text-xs font-bold inline-flex items-center gap-1.5"
              >
                {isAnimating ? <Pause size={15} /> : <Play size={15} />}
                <span>{isAnimating ? "Tạm dừng" : "Phát"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAnimating(false);
                  setCurrentStep((p) => Math.min(timeline.length - 1, p + 1));
                }}
                disabled={currentStep >= timeline.length - 1}
                className="p-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 hover:border-[#d4a359] disabled:opacity-40"
                title="Bước kế tiếp"
              >
                <StepForward size={16} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAnimating(false);
                  setCurrentStep(0);
                }}
                className="p-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:text-white"
                title="Đặt lại"
              >
                <RotateCcw size={16} />
              </button>

              <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
                <Gauge size={14} className="text-[#d4a359]" />
                <input
                  type="range"
                  min={50}
                  max={900}
                  step={25}
                  value={950 - speed}
                  onChange={(e) => setSpeed(950 - Number(e.target.value))}
                  className="w-24 accent-[#d4a359]"
                  aria-label="Tốc độ mô phỏng"
                />
              </div>
            </div>
          </div>

          {inputError && (
            <div className="flex items-center gap-2 text-xs text-rose-300 bg-rose-950/50 border border-rose-700/50 rounded-xl px-3 py-2">
              <AlertCircle size={15} className="shrink-0" />
              <span>{inputError}</span>
            </div>
          )}
        </section>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 cols */}
          <div className="lg:col-span-2 space-y-5">
            {/* Status message */}
            <div className="jp-shoji-panel rounded-xl border-l-4 border-[#d4a359] p-4 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <Activity size={18} className="text-[#d4a359] shrink-0 mt-0.5" />
                <p className="font-mono text-xs md:text-sm text-[#f4ece0] leading-relaxed">
                  {activeStep?.message ?? "Sẵn sàng."}
                </p>
              </div>
              <span className="text-xs font-mono text-slate-400 shrink-0">
                Bước {currentStep + 1}/{timeline.length}
              </span>
            </div>

            {/* Live metrics strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3">
                <div className="text-[11px] text-slate-400">Ngưỡng ⌊√N⌋</div>
                <div className="font-mono text-lg font-bold text-[#f4ece0]">{sqrtBound}</div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3">
                <div className="text-[11px] text-slate-400">p đang xét / p²</div>
                <div className="font-mono text-lg font-bold text-[#e9c987]">
                  {activeStep?.currentP !== null
                    ? `${activeStep.currentP} / ${activeStep.currentP * activeStep.currentP}`
                    : "—"}
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3">
                <div className="text-[11px] text-slate-400">Số nguyên tố π(N)</div>
                <div className="font-mono text-lg font-bold text-emerald-400">
                  {activeStep?.primesFound.length ?? 0}
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3">
                <div className="text-[11px] text-slate-400">Lượt gạch bội</div>
                <div className="font-mono text-lg font-bold text-sky-300">
                  {activeStep?.crossOutOps ?? 0}
                </div>
              </div>
            </div>

            {/* 10-column Number Grid */}
            <div className="jp-shoji-panel rounded-2xl border border-slate-800 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Grid3X3 size={16} className="text-[#d4a359]" />
                  <h2 className="text-sm font-bold text-[#f4ece0]">
                    Bảng số từ 2 đến {activeStep?.n ?? 50}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/70 inline-block" />
                    Nguyên tố
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#d4a359] inline-block" />
                    p hiện tại
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#c93b32] inline-block" />
                    Đang gạch
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-slate-800 border border-slate-600 inline-block" />
                    Hợp số (×p)
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                {(activeStep?.cells ?? []).map((cell) => {
                  const palette =
                    cell.colorIndex >= 0
                      ? PRIME_COLORS[cell.colorIndex % PRIME_COLORS.length]
                      : null;

                  let cellClasses =
                    "bg-slate-900/90 border-slate-800 text-slate-200";
                  if (cell.state === "ACTIVE_PRIME") {
                    cellClasses =
                      "bg-[#d4a359]/30 border-[#e9c987] text-white ring-2 ring-[#e9c987]/60 scale-105 z-10";
                  } else if (cell.state === "MARKING") {
                    cellClasses =
                      "bg-[#c93b32]/40 border-[#ff7b72] text-white ring-2 ring-[#c93b32] scale-105 z-10";
                  } else if (cell.state === "PRIME") {
                    cellClasses =
                      "bg-emerald-900/35 border-emerald-500/60 text-emerald-200 font-bold";
                  } else if (cell.state === "COMPOSITE") {
                    cellClasses = palette
                      ? `${palette.bg} ${palette.border} text-slate-400`
                      : "bg-slate-950/60 border-slate-800 text-slate-500";
                  }

                  return (
                    <div
                      key={cell.value}
                      className={`relative rounded-xl border p-2 min-h-[52px] flex flex-col items-center justify-center transition-all duration-200 font-mono ${cellClasses}`}
                    >
                      <span
                        className={`text-sm ${
                          cell.state === "COMPOSITE" ? "line-through opacity-75" : "font-bold"
                        }`}
                      >
                        {cell.value}
                      </span>
                      {cell.eliminatedBy !== null && (
                        <span
                          className={`mt-0.5 px-1 rounded text-[9px] font-bold leading-tight ${
                            palette ? palette.badge : "bg-slate-800 text-slate-300"
                          }`}
                        >
                          ×{cell.eliminatedBy}
                        </span>
                      )}
                      {cell.state === "ACTIVE_PRIME" && (
                        <span className="mt-0.5 text-[9px] font-bold text-[#e9c987]">p</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Discovered Primes List */}
            <div className="jp-shoji-panel rounded-2xl border border-slate-800 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#d4a359] flex items-center gap-1.5">
                  <Sparkles size={14} /> Danh sách số nguyên tố đã xác nhận (
                  {activeStep?.primesFound.length ?? 0})
                </span>
                {activeStep?.isDone && (
                  <span className="inline-flex items-center gap-1 text-xs text-emerald-400 font-semibold">
                    <CheckCircle2 size={14} /> Hoàn tất
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(activeStep?.primesFound ?? []).length > 0 ? (
                  activeStep.primesFound.map((prime) => (
                    <span
                      key={prime}
                      className="px-2.5 py-1 rounded-lg bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 font-mono text-xs font-bold"
                    >
                      {prime}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500 italic">
                    Nhấn Phát để bắt đầu sàng lọc số nguyên tố...
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right 1 col: Pseudocode */}
          <div className="lg:col-span-1">
            <div className="jp-shoji-panel rounded-2xl border border-slate-800 overflow-hidden sticky top-6">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950/90">
                <div className="flex items-center gap-2">
                  <Code2 size={17} className="text-[#d4a359]" />
                  <span className="text-sm font-bold text-[#f4ece0]">Mã giả (JavaScript)</span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">O(N log log N)</span>
              </div>
              <div className="p-4 bg-[#120e10] overflow-x-auto">
                <table className="w-full border-collapse font-mono text-xs">
                  <tbody>
                    {codeLines.map((line, i) => {
                      const lineNo = i + 1;
                      const isActive = activeStep?.codeLine === lineNo;
                      return (
                        <tr
                          key={lineNo}
                          className={
                            isActive
                              ? "bg-[#d4a359]/20 border-l-2 border-[#d4a359]"
                              : "border-l-2 border-transparent"
                          }
                        >
                          <td className="w-7 pr-3 py-1 text-right text-slate-600 select-none">
                            {lineNo}
                          </td>
                          <td
                            className={`pl-2 py-1 whitespace-pre ${
                              isActive ? "text-[#f4ece0] font-bold" : "text-slate-300"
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
      </div>
    </main>
  );
}
