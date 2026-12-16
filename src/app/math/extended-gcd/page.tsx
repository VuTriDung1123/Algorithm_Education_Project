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
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Table2,
  Sparkles,
} from "lucide-react";
import { HankoSeal, KintsugiDivider } from "@/components/JapaneseDecor";
import {
  EXTENDED_GCD_PRESETS,
  EXT_GCD_MAX_STEPS,
  EXT_GCD_MAX_VAL,
  EXT_GCD_MIN_VAL,
  ExtendedGcdPresetKey,
  ExtendedGcdStep,
  generateExtendedGcdSteps,
  validateExtendedGcdInput,
} from "@/lib/math/extendedGcdLogic";
import { extendedGcdSnippets } from "@/lib/math/extendedGcdCode";

const ExtendedGcdTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong className="text-[#e9c987]">Thuật toán Euclid mở rộng (Extended Euclidean Algorithm)</strong>{" "}
      không chỉ tính <strong className="text-white">Ước chung lớn nhất</strong> <code>g = gcd(a, b)</code>,
      mà còn đồng thời tìm hai số nguyên <code>x, y</code> (gọi là{" "}
      <strong className="text-[#e9c987]">hệ số Bézout</strong>) thỏa mãn đẳng thức Bézout:
    </p>
    <div className="p-3.5 rounded-xl bg-slate-950/90 border border-[#d4a359]/30 font-mono text-xs text-[#e9c987] space-y-1">
      <div>a · x + b · y = gcd(a, b)</div>
      <div className="text-emerald-300">
        Khi gcd(a, b) = 1: &nbsp; a · x ≡ 1 (mod b) &nbsp; ⇒ &nbsp; a⁻¹ mod b = ((x mod b) + b) mod b
      </div>
    </div>
    <ul className="list-disc pl-5 space-y-1.5">
      <li>
        <strong className="text-[#f4ece0]">Cập nhật lặp tiến (Iterative Forward):</strong> Khởi tạo hai
        hàng gốc <code>(r₀=a, x₀=1, y₀=0)</code> và <code>(r₁=b, x₁=0, y₁=1)</code>. Ở mỗi bước với thương{" "}
        <code>q = ⌊r_(k-1) / r_k⌋</code>, ta cập nhật đồng thời <code>r, x, y</code> theo cùng công thức{" "}
        <code>next = old − q · cur</code>.
      </li>
      <li>
        <strong className="text-[#f4ece0]">Bất biến tại mọi hàng:</strong> Đẳng thức{" "}
        <code>a · x_k + b · y_k = r_k</code> luôn đúng ở từng bước cho đến khi <code>r = 0</code>.
      </li>
      <li>
        <strong className="text-[#f4ece0]">Độ phức tạp:</strong> Thời gian{" "}
        <span className="text-emerald-400 font-mono">O(log(min(a, b)))</span>, bộ nhớ{" "}
        <span className="text-sky-400 font-mono">O(1)</span>.
      </li>
      <li>
        <strong className="text-[#f4ece0]">Ứng dụng mật mã học:</strong> Tính khóa bí mật{" "}
        <code>d = e⁻¹ mod φ(n)</code> trong RSA, giải phương trình Diophantine tuyến tính{" "}
        <code>ax + by = c</code>, và xây dựng Định lý Số dư Trung Hoa (CRT).
      </li>
    </ul>
  </div>
);

function buildTimeline(a: number, b: number): ExtendedGcdStep[] {
  const steps: ExtendedGcdStep[] = [];
  for (const step of generateExtendedGcdSteps(a, b)) {
    steps.push(step);
    if (steps.length >= EXT_GCD_MAX_STEPS) break;
  }
  return steps;
}

export default function ExtendedGcdPage() {
  const [inputA, setInputA] = useState<string>(String(EXTENDED_GCD_PRESETS.coprime17.a));
  const [inputB, setInputB] = useState<string>(String(EXTENDED_GCD_PRESETS.coprime17.b));
  const [activePreset, setActivePreset] = useState<ExtendedGcdPresetKey | null>("coprime17");
  const [inputError, setInputError] = useState<string | null>(null);

  const [timeline, setTimeline] = useState<ExtendedGcdStep[]>(() =>
    buildTimeline(EXTENDED_GCD_PRESETS.coprime17.a, EXTENDED_GCD_PRESETS.coprime17.b)
  );
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(750);
  const [isTheoryOpen, setIsTheoryOpen] = useState<boolean>(false);

  const activeStep = timeline[currentStep] ?? timeline[0];
  const codeLines = useMemo(() => extendedGcdSnippets.javascript.split("\n"), []);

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

  const applyInputs = useCallback((rawA: string, rawB: string, autoPlay: boolean) => {
    const check = validateExtendedGcdInput(rawA, rawB);
    if (!check.valid || check.a === undefined || check.b === undefined) {
      setInputError(check.error ?? "Dữ liệu không hợp lệ.");
      return;
    }
    setInputError(null);
    const steps = buildTimeline(check.a, check.b);
    setTimeline(steps);
    setCurrentStep(0);
    setIsAnimating(autoPlay && steps.length > 1);
  }, []);

  const handleSelectPreset = (key: ExtendedGcdPresetKey) => {
    const p = EXTENDED_GCD_PRESETS[key];
    setActivePreset(key);
    setInputA(String(p.a));
    setInputB(String(p.b));
    applyInputs(String(p.a), String(p.b), false);
  };

  const handleRun = () => {
    applyInputs(inputA, inputB, true);
  };

  const handleTogglePlay = () => {
    if (timeline.length <= 1) return;
    if (!isAnimating && currentStep >= timeline.length - 1) {
      setCurrentStep(0);
      setIsAnimating(true);
    } else {
      setIsAnimating((prev) => !prev);
    }
  };

  const handleReset = () => {
    setIsAnimating(false);
    setCurrentStep(0);
  };

  const handleStepBack = () => {
    setIsAnimating(false);
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  const handleStepForward = () => {
    setIsAnimating(false);
    setCurrentStep((prev) => Math.min(timeline.length - 1, prev + 1));
  };

  const isDone = activeStep?.phase === "DONE";
  const hasInverse = isDone && activeStep.modInverse !== null;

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
                  <HankoSeal kanji="拡" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0] font-serif">
                    Lý thuyết: Extended Euclidean Algorithm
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
              <ExtendedGcdTheory />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top bar */}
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
            <span>Lý thuyết &amp; Bézout</span>
          </button>
        </div>

        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-3">
            <HankoSeal kanji="互" size="sm" />
            <h1 className="text-2xl md:text-4xl font-extrabold font-serif tracking-tight text-[#f4ece0]">
              Extended Euclidean Algorithm
            </h1>
          </div>
          <p className="text-sm text-slate-400 max-w-2xl mx-auto">
            Tìm đồng thời <code>gcd(a, b)</code>, cặp hệ số Bézout <code>(x, y)</code> thỏa{" "}
            <code>a·x + b·y = gcd(a, b)</code> và nghịch đảo modulo <code>a⁻¹ mod b</code>.
          </p>
        </div>

        <KintsugiDivider />

        {/* Input & Presets */}
        <section className="jp-shoji-panel rounded-2xl p-4 md:p-5 border border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#d4a359] mr-1">
              Bộ mẫu:
            </span>
            {(Object.keys(EXTENDED_GCD_PRESETS) as ExtendedGcdPresetKey[]).map((key) => {
              const p = EXTENDED_GCD_PRESETS[key];
              const isSelected = activePreset === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectPreset(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border transition-all ${
                    isSelected
                      ? "bg-[#c93b32]/20 border-[#c93b32] text-[#f4ece0]"
                      : "bg-slate-950/70 border-slate-800 text-slate-300 hover:border-[#d4a359]/50"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="ext-gcd-a" className="text-xs text-slate-400 font-medium">
                Số nguyên dương a ({EXT_GCD_MIN_VAL}..{EXT_GCD_MAX_VAL})
              </label>
              <input
                id="ext-gcd-a"
                type="text"
                inputMode="numeric"
                value={inputA}
                onChange={(e) => {
                  setInputA(e.target.value);
                  setActivePreset(null);
                  setInputError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleRun();
                }}
                className="w-36 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono text-white focus:outline-none focus:border-[#d4a359]"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="ext-gcd-b" className="text-xs text-slate-400 font-medium">
                Số nguyên dương b / Modulo ({EXT_GCD_MIN_VAL}..{EXT_GCD_MAX_VAL})
              </label>
              <input
                id="ext-gcd-b"
                type="text"
                inputMode="numeric"
                value={inputB}
                onChange={(e) => {
                  setInputB(e.target.value);
                  setActivePreset(null);
                  setInputError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleRun();
                }}
                className="w-36 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono text-white focus:outline-none focus:border-[#d4a359]"
              />
            </div>

            <button
              type="button"
              onClick={handleRun}
              className="px-4 py-2 rounded-xl bg-[#c93b32] hover:bg-[#b5332b] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors shadow-lg shadow-[#c93b32]/20"
            >
              <Play size={16} />
              <span>Chạy mô phỏng</span>
            </button>

            <div className="ml-auto flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleStepBack}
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
                onClick={handleStepForward}
                disabled={currentStep >= timeline.length - 1}
                className="p-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 hover:border-[#d4a359] disabled:opacity-40"
                title="Bước kế tiếp"
              >
                <StepForward size={16} />
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="p-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:text-white"
                title="Về bước đầu"
              >
                <RotateCcw size={16} />
              </button>

              <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
                <Gauge size={14} className="text-[#d4a359]" />
                <input
                  type="range"
                  min={200}
                  max={1500}
                  step={50}
                  value={1700 - speed}
                  onChange={(e) => setSpeed(1700 - Number(e.target.value))}
                  className="w-24 accent-[#d4a359]"
                  aria-label="Tốc độ mô phỏng"
                />
              </div>
            </div>
          </div>

          {activePreset && (
            <p className="text-xs text-slate-400">
              <span className="text-[#d4a359] font-semibold">Mô tả mẫu: </span>
              {EXTENDED_GCD_PRESETS[activePreset].description}
            </p>
          )}

          {inputError && (
            <div className="flex items-center gap-2 text-xs text-rose-300 bg-rose-950/50 border border-rose-700/50 rounded-xl px-3 py-2">
              <AlertCircle size={15} className="shrink-0" />
              <span>{inputError}</span>
            </div>
          )}
        </section>

        {/* Main 2-column grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 cols: Visualization */}
          <div className="lg:col-span-2 space-y-5">
            {/* Step Banner */}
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

            {/* Result Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Bézout Identity Card */}
              <div
                className={`rounded-2xl p-4 border transition-all ${
                  isDone
                    ? "bg-[#5d8f6b]/15 border-[#5d8f6b]/60"
                    : "bg-slate-900/90 border-slate-800"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#d4a359] flex items-center gap-1.5">
                    <Sparkles size={14} /> Đẳng thức Bézout
                  </span>
                  {isDone && <CheckCircle2 size={16} className="text-emerald-400" />}
                </div>
                {isDone &&
                activeStep.gcdResult !== null &&
                activeStep.xResult !== null &&
                activeStep.yResult !== null ? (
                  <div className="space-y-1.5">
                    <div className="font-mono text-base md:text-lg font-bold text-[#f4ece0]">
                      {activeStep.inputA}·({activeStep.xResult}) + {activeStep.inputB}·(
                      {activeStep.yResult}) ={" "}
                      <span className="text-emerald-400">{activeStep.gcdResult}</span>
                    </div>
                    <div className="text-xs font-mono text-slate-300">
                      gcd = <strong className="text-emerald-300">{activeStep.gcdResult}</strong>
                      {" · "}x = <strong className="text-[#e9c987]">{activeStep.xResult}</strong>
                      {" · "}y = <strong className="text-sky-300">{activeStep.yResult}</strong>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs font-mono text-slate-400">
                    Đang tính lặp các hệ số (x, y) sao cho{" "}
                    {activeStep?.inputA ?? "?"}·x + {activeStep?.inputB ?? "?"}·y = r...
                  </div>
                )}
              </div>

              {/* Modular Inverse Card */}
              <div
                className={`rounded-2xl p-4 border transition-all ${
                  hasInverse
                    ? "bg-[#d4a359]/15 border-[#d4a359]/60"
                    : isDone
                    ? "bg-rose-950/25 border-rose-800/50"
                    : "bg-slate-900/90 border-slate-800"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#d4a359] flex items-center gap-1.5">
                    <KeyRound size={14} /> Nghịch đảo Modulo (a⁻¹ mod b)
                  </span>
                </div>
                {isDone ? (
                  hasInverse ? (
                    <div className="space-y-1.5">
                      <div className="font-mono text-base md:text-lg font-bold text-[#e9c987]">
                        {activeStep.inputA}⁻¹ mod {activeStep.inputB} ={" "}
                        <span className="text-emerald-300">{activeStep.modInverse}</span>
                      </div>
                      <div className="text-xs font-mono text-slate-300">
                        Kiểm chứng: {activeStep.inputA} × {activeStep.modInverse} ={" "}
                        {activeStep.inputA * (activeStep.modInverse ?? 0)} ≡{" "}
                        <span className="text-emerald-400 font-bold">1</span> (mod{" "}
                        {activeStep.inputB}) ✓
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-rose-300 leading-relaxed">
                      Không tồn tại nghịch đảo modulo {activeStep.inputB} vì{" "}
                      <code className="font-mono text-white">
                        gcd({activeStep.inputA}, {activeStep.inputB}) = {activeStep.gcdResult} ≠ 1
                      </code>
                      .
                    </div>
                  )
                ) : (
                  <div className="text-xs font-mono text-slate-400">
                    Sẽ có kết quả nếu gcd({activeStep?.inputA ?? "?"},{" "}
                    {activeStep?.inputB ?? "?"}) = 1.
                  </div>
                )}
              </div>
            </div>

            {/* Iterative Bézout Table */}
            <div className="jp-shoji-panel rounded-2xl border border-slate-800 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-800 bg-slate-950/70 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Table2 size={16} className="text-[#d4a359]" />
                  <h2 className="text-sm font-bold text-[#f4ece0]">
                    Bảng cập nhật tuyến tính Extended Euclid (r | q | x | y)
                  </h2>
                </div>
                {activeStep?.currentQ !== null && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#c93b32]/20 border border-[#c93b32]/50 text-xs font-mono text-[#f4ece0]">
                    q = {activeStep.currentQ}
                  </span>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse font-mono text-xs md:text-sm">
                  <thead>
                    <tr className="bg-slate-950/90 text-slate-400 border-b border-slate-800">
                      <th className="py-2.5 px-3">Hàng</th>
                      <th className="py-2.5 px-3">Thương q</th>
                      <th className="py-2.5 px-3">Số dư r</th>
                      <th className="py-2.5 px-3">Hệ số x</th>
                      <th className="py-2.5 px-3">Hệ số y</th>
                      <th className="py-2.5 px-3">Bất biến a·x + b·y = r</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(activeStep?.rows ?? []).map((row, idx) => {
                      const isActiveRow = idx === activeStep.activeRowIndex;
                      const isAnswerRow = isDone && idx === activeStep.rows.length - 2;
                      const isZeroRow = row.r === 0;
                      return (
                        <tr
                          key={row.stepNo}
                          className={`border-b border-slate-800/70 transition-colors ${
                            isAnswerRow
                              ? "bg-emerald-900/25 text-emerald-100"
                              : isActiveRow
                              ? "bg-[#d4a359]/15 text-[#f4ece0]"
                              : isZeroRow
                              ? "bg-slate-900/40 text-slate-500"
                              : "text-slate-300"
                          }`}
                        >
                          <td className="py-2.5 px-3 font-bold">
                            #{row.stepNo}
                            {isAnswerRow && (
                              <span className="ml-1.5 px-1.5 py-0.5 text-[10px] rounded bg-emerald-500/25 text-emerald-300">
                                KQ
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-[#e9c987]">
                            {row.q === null ? "—" : row.q}
                          </td>
                          <td className="py-2.5 px-3 font-bold">{row.r}</td>
                          <td className="py-2.5 px-3 text-[#e9c987]">{row.x}</td>
                          <td className="py-2.5 px-3 text-sky-300">{row.y}</td>
                          <td className="py-2.5 px-3 text-xs text-slate-300">{row.bezoutCheck}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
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
                <span className="text-[11px] font-mono text-slate-400">O(log min(a,b))</span>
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
