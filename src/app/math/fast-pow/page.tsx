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
  Binary,
  Zap,
  CheckCircle2,
  AlertTriangle,
  ArrowUp,
  Table2,
  Sparkles,
} from "lucide-react";
import { HankoSeal, KintsugiDivider } from "@/components/JapaneseDecor";
import {
  FAST_POW_MAX_BASE,
  FAST_POW_MAX_EXP,
  FAST_POW_MAX_STEPS,
  FAST_POW_MIN_BASE,
  FAST_POW_MIN_EXP,
  FAST_POW_PRESETS,
  FastPowBitCell,
  FastPowPresetKey,
  FastPowStep,
  formatBaseLabel,
  formatBigIntGrouped,
  generateFastPowSteps,
  validateFastPowInput,
} from "@/lib/math/fastPowLogic";
import { fastPowSnippets } from "@/lib/math/fastPowCode";

const CODE_LINES = fastPowSnippets.javascript.split("\n");

const FastPowTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong>Lũy thừa nhanh (Binary Exponentiation / Exponentiation by Squaring)</strong> là
      kỹ thuật tính chính xác <code>a^b</code> chỉ trong <code>O(log b)</code> phép nhân thay vì{" "}
      <code>O(b)</code> phép nhân liên tiếp theo cách ngây thơ.
    </p>

    <div className="bg-slate-950/90 border border-[#d4a359]/30 rounded-xl p-3.5 font-mono text-xs md:text-sm text-[#e9c987] space-y-1.5">
      <div>b = (b_k ··· b_2 b_1 b_0)₂ = Σ b_i · 2^i</div>
      <div className="text-emerald-300">
        a^b = ∏ (a^(2^i)) với mọi vị trí bit b_i = 1
      </div>
      <div className="text-slate-300">
        Ví dụ: 3¹³ = 3^(1101₂) = 3⁸ · 3⁴ · 3¹ = 6,561 × 81 × 3 = 1,594,323
      </div>
    </div>

    <div className="space-y-2">
      <h3 className="text-base font-bold text-[#f4ece0]">
        Cơ chế dịch bit &amp; bình phương liên tiếp (Vòng lặp)
      </h3>
      <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 font-mono text-xs text-slate-200 space-y-1">
        <div>1. Khởi tạo result = 1, curBase = a (đại diện cho a^(2^0)), e = b.</div>
        <div>2. Kiểm tra bit thấp nhất (LSB): nếu (e &amp; 1) === 1 thì result *= curBase.</div>
        <div>3. Dịch phải e = e &gt;&gt; 1; nếu e &gt; 0 thì bình phương curBase = curBase².</div>
        <div className="text-emerald-300 pt-1">
          ⇒ Sau tối đa ⌊log₂ b⌋ + 1 vòng lặp, e về 0 và result chính là a^b!
        </div>
      </div>
    </div>

    <ul className="list-disc pl-5 space-y-1.5">
      <li>
        <strong>Độ phức tạp thời gian:</strong> Tối đa <code>2 · ⌊log₂ b⌋</code> phép nhân (
        <code>O(log b)</code> phép toán số học) và bộ nhớ <code>O(1)</code> (không tốn ngăn xếp
        đệ quy).
      </li>
      <li>
        <strong>Chính xác tuyệt đối với BigInt:</strong> Số nguyên chuẩn IEEE-754 (<code>Number</code>)
        chỉ chính xác đến <code>2^53 − 1 ≈ 9×10¹⁵</code>, trong khi <code>20^30</code> có tới 40 chữ
        số. Dùng <code>BigInt</code> bảo toàn toàn bộ chữ số không bị làm tròn.
      </li>
      <li>
        <strong>Các trường hợp biên:</strong> Với <code>b = 0</code>, vòng lặp không chạy và trả về{" "}
        <code>1</code> (theo quy ước đại số / tổ hợp <code>a⁰ = 1</code> và <code>0⁰ = 1</code>). Cơ
        số âm được giữ nguyên dấu chính xác (mũ chẵn ra dương, mũ lẻ ra âm).
      </li>
      <li>
        <strong>Ứng dụng thực tế:</strong> Nhân ma trận nhanh (tính Fibonacci thứ <code>10¹⁸</code>{" "}
        trong <code>O(log n)</code>), lũy thừa modulo trong mật mã học RSA/Diffie-Hellman, và tính
        nghịch đảo modulo theo định lý Fermat nhỏ.
      </li>
    </ul>
  </div>
);

export default function FastPowPage() {
  const [activePreset, setActivePreset] = useState<FastPowPresetKey | "custom">("classic3_13");
  const [rawBase, setRawBase] = useState(String(FAST_POW_PRESETS.classic3_13.base));
  const [rawExp, setRawExp] = useState(String(FAST_POW_PRESETS.classic3_13.exp));
  const [inputError, setInputError] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<FastPowStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speed, setSpeed] = useState(720);
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);

  const clearPlayback = useCallback(() => {
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
  }, []);

  const handleSelectPreset = (key: FastPowPresetKey) => {
    if (isAnimating) return;
    const preset = FAST_POW_PRESETS[key];
    setActivePreset(key);
    setRawBase(String(preset.base));
    setRawExp(String(preset.exp));
    setInputError(null);
    clearPlayback();
  };

  const handleBaseChange = (value: string) => {
    if (isAnimating) return;
    if (!/^-?\d{0,3}$/.test(value)) return;
    setRawBase(value);
    setActivePreset("custom");
    setInputError(null);
    if (timeline.length > 0) clearPlayback();
  };

  const handleExpChange = (value: string) => {
    if (isAnimating) return;
    if (!/^\d{0,2}$/.test(value)) return;
    setRawExp(value);
    setActivePreset("custom");
    setInputError(null);
    if (timeline.length > 0) clearPlayback();
  };

  const buildTimeline = useCallback((): FastPowStep[] | null => {
    const validation = validateFastPowInput(rawBase, rawExp);
    if (!validation.valid || validation.base === undefined || validation.exp === undefined) {
      setInputError(validation.error ?? "Dữ liệu đầu vào không hợp lệ.");
      return null;
    }
    setInputError(null);
    const steps: FastPowStep[] = [];
    for (const step of generateFastPowSteps(validation.base, validation.exp)) {
      steps.push(step);
      if (steps.length >= FAST_POW_MAX_STEPS) break;
    }
    return steps;
  }, [rawBase, rawExp]);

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

  const previewMeta = useMemo(() => {
    const val = validateFastPowInput(rawBase, rawExp);
    if (!val.valid || val.base === undefined || val.exp === undefined) {
      return {
        valid: false,
        base: 0,
        exp: 0,
        binaryStr: "0",
        bits: [] as FastPowBitCell[],
        naiveMults: 0,
      };
    }
    const binaryStr = val.exp.toString(2);
    const len = binaryStr.length;
    const bits: FastPowBitCell[] = [];
    for (let idx = 0; idx < len; idx += 1) {
      const bitPos = len - 1 - idx;
      bits.push({
        bitPosition: bitPos,
        bit: binaryStr[idx] === "1" ? 1 : 0,
        weight: 1 << bitPos,
        status: "PENDING",
      });
    }
    return {
      valid: true,
      base: val.base,
      exp: val.exp,
      binaryStr,
      bits,
      naiveMults: val.exp,
    };
  }, [rawBase, rawExp]);

  const displayedBits = activeStep ? activeStep.bits : previewMeta.bits;
  const displayedBase = activeStep ? activeStep.base : previewMeta.base;
  const displayedExp = activeStep ? activeStep.exp : previewMeta.exp;
  const displayedBinary = activeStep ? activeStep.binaryStr : previewMeta.binaryStr;
  const baseLabel = formatBaseLabel(displayedBase);

  const totalMults = activeStep?.totalMults ?? 0;
  const resultMults = activeStep?.resultMults ?? 0;
  const squareMults = activeStep?.squareMults ?? 0;
  const naiveMults = activeStep?.naiveMults ?? previewMeta.naiveMults;
  const savedPct =
    isDone && naiveMults > 0 && totalMults < naiveMults
      ? Math.round(((naiveMults - totalMults) / naiveMults) * 100)
      : null;

  const currentMessage =
    activeStep?.message ??
    `Sẵn sàng. Nhập cơ số a ∈ [${FAST_POW_MIN_BASE}, ${FAST_POW_MAX_BASE}] và số mũ b ∈ [${FAST_POW_MIN_EXP}, ${FAST_POW_MAX_EXP}], hoặc chọn ví dụ mẫu rồi nhấn Bắt đầu.`;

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
              className="jp-shoji-panel p-6 rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-4 border-b border-[#d4a359]/25 pb-3">
                <div className="flex items-center gap-2.5">
                  <HankoSeal kanji="冪" title="Lũy thừa nhanh" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0]">
                    Lý thuyết Lũy thừa nhanh (Binary Exponentiation)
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
              <FastPowTheory />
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
          aria-label="Mở lý thuyết Lũy thừa nhanh"
        >
          <BookOpen size={18} />
          <span>Lý thuyết</span>
        </button>
      </div>

      {/* HEADER */}
      <div className="flex items-center gap-3 mb-1.5">
        <HankoSeal kanji="冪" title="二分累乗法 · Fast Exponentiation" size="md" />
        <h1 className="text-3xl md:text-4xl font-extrabold text-center bg-linear-to-r from-[#faf5ec] via-[#e9c987] to-[#77b6a8] bg-clip-text text-transparent">
          Fast Exponentiation (aᵇ)
        </h1>
      </div>
      <p className="text-slate-400 text-sm mb-3 text-center">
        Lũy thừa nhị phân (二分累乗法) — Tách số mũ thành bit nhị phân &amp; bình phương liên tiếp ·{" "}
        <span className="font-mono text-emerald-300">O(log b)</span> thay vì{" "}
        <span className="font-mono text-[#e05246]">O(b)</span> · BigInt chính xác tuyệt đối
      </p>
      <KintsugiDivider className="w-56 mb-5" />

      {/* PRESET BAR */}
      <div className="jp-shoji-panel flex flex-wrap items-center justify-center gap-2 p-1.5 rounded-xl">
        {(Object.keys(FAST_POW_PRESETS) as FastPowPresetKey[]).map((key) => {
          const preset = FAST_POW_PRESETS[key];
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
          <div className="jp-shoji-panel rounded-2xl p-4 md:p-5 flex flex-col gap-5">
            {/* INPUT CONTROLS */}
            <div className="flex flex-wrap items-end justify-center gap-3 bg-slate-950/75 border border-slate-800 rounded-xl p-3.5">
              <label className="flex-1 min-w-[150px] flex flex-col gap-1 text-xs text-slate-400">
                <span>
                  Cơ số a ({FAST_POW_MIN_BASE} đến {FAST_POW_MAX_BASE})
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={rawBase}
                  onChange={(e) => handleBaseChange(e.target.value)}
                  disabled={isAnimating}
                  placeholder="3"
                  className="px-3.5 py-2 bg-slate-900 border border-[#d4a359]/35 rounded-lg text-base text-[#f4ece0] font-mono font-bold tracking-wider focus:outline-none focus:border-[#e9c987] disabled:opacity-60"
                />
              </label>

              <span className="font-serif text-2xl font-bold text-[#d4a359] pb-1.5 select-none">
                ^
              </span>

              <label className="flex-1 min-w-[150px] flex flex-col gap-1 text-xs text-slate-400">
                <span>
                  Số mũ b ({FAST_POW_MIN_EXP} đến {FAST_POW_MAX_EXP})
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={rawExp}
                  onChange={(e) => handleExpChange(e.target.value)}
                  disabled={isAnimating}
                  placeholder="13"
                  className="px-3.5 py-2 bg-slate-900 border border-sky-400/35 rounded-lg text-base text-[#f4ece0] font-mono font-bold tracking-wider focus:outline-none focus:border-sky-300 disabled:opacity-60"
                />
              </label>

              <div className="px-3.5 py-2 rounded-lg bg-slate-900/90 border border-emerald-500/30 text-center min-w-[165px]">
                <span className="block text-[10px] uppercase tracking-wider text-slate-500">
                  Hiệu suất phép nhân
                </span>
                <span className="font-mono text-xs font-bold text-emerald-300">
                  O(log b): {totalMults} vs O(b): {naiveMults}
                </span>
              </div>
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
                  Lũy thừa nhanh O(log b)
                </span>
                <span className="font-mono text-base font-bold text-emerald-400">
                  {totalMults} phép nhân
                </span>
                <span className="block text-[10px] font-mono text-slate-500">
                  {resultMults} nhân + {squareMults} bình phương
                </span>
              </div>

              <div className="bg-slate-950/85 border border-slate-800 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  Ngây thơ O(b)
                </span>
                <span className="font-mono text-base font-bold text-[#e05246]">
                  {naiveMults} phép nhân
                  {savedPct !== null && (
                    <span className="text-[11px] text-emerald-400 font-normal ml-1">
                      (−{savedPct}%)
                    </span>
                  )}
                </span>
                <span className="block text-[10px] font-mono text-slate-500">
                  Vòng lặp nhân b lần
                </span>
              </div>

              <div className="bg-slate-950/85 border border-slate-800 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  Số bit của b
                </span>
                <span className="font-mono text-base font-bold text-[#e9c987]">
                  {displayedBits.length} bit
                </span>
                <span className="block text-[10px] font-mono text-slate-400">
                  {displayedExp} = {displayedBinary}₂
                </span>
              </div>

              <div className="bg-slate-950/85 border border-[#d4a359]/30 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  Kết quả {baseLabel}^{displayedExp}
                </span>
                <span className="font-mono text-sm font-bold text-[#faf5ec] break-all">
                  {activeStep?.finalResult
                    ? formatBigIntGrouped(activeStep.finalResult)
                    : "—"}
                </span>
              </div>
            </div>

            {/* COMPLETION BANNER */}
            {isDone && activeStep?.finalResult && activeStep.verifiedEqual && (
              <div className="px-3.5 py-2.5 rounded-xl bg-emerald-950/60 border border-emerald-400/50 flex flex-wrap items-center justify-between gap-2 text-emerald-200 text-xs md:text-sm font-semibold">
                <div className="flex items-center gap-2 min-w-0">
                  <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                  <span className="break-all">
                    BigInt chính xác tuyệt đối:{" "}
                    <strong className="font-mono text-emerald-100">
                      {baseLabel}^{activeStep.exp} = {formatBigIntGrouped(activeStep.finalResult)}
                    </strong>
                  </span>
                </div>
                <span className="font-mono text-xs px-2.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 shrink-0">
                  O(log b): {totalMults} vs Naive O(b): {naiveMults}
                </span>
              </div>
            )}

            {/* 1. BINARY EXPONENT STRIP */}
            <div className="bg-slate-950/85 border border-[#d4a359]/35 rounded-xl p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#e9c987]">
                  <Binary size={14} className="text-[#77b6a8]" />
                  <span>Dải nhị phân số mũ b (Quét LSB từ phải sang trái)</span>
                </div>
                <span className="font-mono text-xs px-2.5 py-0.5 rounded bg-slate-900 border border-[#d4a359]/30 text-[#f4ece0]">
                  b = {displayedExp} = <strong className="text-[#e9c987]">{displayedBinary}₂</strong>
                </span>
              </div>

              {displayedBits.length === 0 ? (
                <p className="text-xs text-slate-500 italic text-center py-3">
                  Nhập số mũ hợp lệ để hiển thị biểu diễn nhị phân của b.
                </p>
              ) : (
                <div className="flex flex-wrap items-start justify-center gap-2.5 py-2">
                  {displayedBits.map((cell) => {
                    const isActive = activeStep?.activeBitPosition === cell.bitPosition;
                    const cellStyle = isActive
                      ? cell.bit === 1
                        ? "border-emerald-400 bg-emerald-500/25 text-emerald-100 ring-2 ring-emerald-400/60 scale-105"
                        : "border-amber-400 bg-amber-500/20 text-amber-100 ring-2 ring-amber-400/60 scale-105"
                      : cell.status === "USED"
                        ? "border-emerald-500/50 bg-emerald-950/45 text-emerald-200"
                        : cell.status === "SKIPPED"
                          ? "border-slate-700 bg-slate-900/50 text-slate-500 opacity-70"
                          : "border-[#d4a359]/30 bg-slate-900/90 text-[#f4ece0]";

                    return (
                      <div
                        key={cell.bitPosition}
                        className="flex flex-col items-center gap-1 min-w-[60px]"
                      >
                        <span className="text-[10px] font-mono text-slate-400">
                          b<sub>{cell.bitPosition}</sub> ({cell.weight})
                        </span>
                        <div
                          className={`w-12 h-12 rounded-xl border-2 flex items-center justify-center font-mono text-xl font-extrabold transition-all duration-200 ${cellStyle}`}
                        >
                          {cell.bit}
                        </div>
                        <span className="text-[10px] font-mono text-slate-400">
                          {baseLabel}
                          <sup>{cell.weight}</sup>
                        </span>
                        <div className="h-5 flex items-center justify-center">
                          {isActive ? (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-mono font-bold text-amber-300">
                              <ArrowUp size={12} /> LSB
                            </span>
                          ) : cell.status === "USED" ? (
                            <span className="text-[10px] font-mono text-emerald-400 font-semibold">
                              ✓ Nhân
                            </span>
                          ) : cell.status === "SKIPPED" ? (
                            <span className="text-[10px] font-mono text-slate-500">Bỏ qua</span>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Collected Power Decomposition Strip */}
              <div className="rounded-lg bg-slate-900/85 border border-slate-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <span className="text-slate-400">Phân tích tích lũy:</span>
                <span className="text-[#e9c987] font-semibold break-all">
                  {activeStep && activeStep.collectedPowers.length > 0
                    ? activeStep.collectedPowers
                        .slice()
                        .reverse()
                        .map((p) => `${baseLabel}^${p}`)
                        .join(" × ") + ` = ${formatBigIntGrouped(activeStep.result)}`
                    : displayedExp === 0
                      ? `${baseLabel}^0 = 1 (tích rỗng)`
                      : "result = 1 (chưa nhân bit 1 nào)"}
                </span>
              </div>
            </div>

            {/* 2. LIVE POWER BREAKDOWN CARD */}
            <div className="bg-slate-950/85 border border-slate-800 rounded-xl p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#e9c987]">
                  <Zap size={14} className="text-amber-400" />
                  <span>Trạng thái biến &amp; Phép toán trực tiếp</span>
                </div>
                {activeStep && (
                  <span className="font-mono text-[11px] px-2.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                    Vòng lặp #{activeStep.iteration}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* result */}
                <div
                  className={`rounded-xl border p-3 transition-all ${
                    activeStep?.phase === "MULTIPLY_RESULT" || isDone
                      ? "border-emerald-400 bg-emerald-500/15 ring-1 ring-emerald-400/60"
                      : "border-emerald-500/30 bg-slate-900/85"
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono text-emerald-300 mb-1">
                    <span className="font-bold">result</span>
                    <span>Tích lũy</span>
                  </div>
                  <div className="font-mono text-lg font-extrabold text-[#faf5ec] break-all">
                    {activeStep ? formatBigIntGrouped(activeStep.result) : "1"}
                  </div>
                </div>

                {/* curBase */}
                <div
                  className={`rounded-xl border p-3 transition-all ${
                    activeStep?.phase === "SQUARE_AND_SHIFT"
                      ? "border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/60"
                      : "border-[#d4a359]/35 bg-slate-900/85"
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#e9c987] mb-1">
                    <span className="font-bold">curBase</span>
                    <span>
                      {baseLabel}^{activeStep ? activeStep.curBaseExponent : 1}
                    </span>
                  </div>
                  <div className="font-mono text-lg font-extrabold text-[#faf5ec] break-all">
                    {activeStep ? formatBigIntGrouped(activeStep.curBase) : String(displayedBase)}
                  </div>
                </div>

                {/* remaining exp */}
                <div
                  className={`rounded-xl border p-3 transition-all ${
                    activeStep?.phase === "CHECK_BIT" || activeStep?.phase === "SHIFT_FINAL"
                      ? "border-sky-400 bg-sky-500/15 ring-1 ring-sky-400/60"
                      : "border-sky-500/30 bg-slate-900/85"
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono text-sky-300 mb-1">
                    <span className="font-bold">exp (còn lại)</span>
                    <span>
                      {activeStep ? activeStep.remainingExp.toString(2) : displayedBinary}₂
                    </span>
                  </div>
                  <div className="font-mono text-lg font-extrabold text-[#faf5ec]">
                    {activeStep ? activeStep.remainingExp : displayedExp}
                  </div>
                </div>
              </div>

              {/* Active Action Callout */}
              {activeStep?.actionDetail && (
                <div
                  className={`rounded-xl border px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono ${
                    activeStep.actionDetail.kind === "MULTIPLY"
                      ? "border-emerald-400/60 bg-emerald-950/45 text-emerald-100"
                      : activeStep.actionDetail.kind === "SQUARE"
                        ? "border-amber-400/60 bg-amber-950/40 text-amber-100"
                        : "border-sky-400/50 bg-sky-950/35 text-sky-100"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Sparkles size={14} className="shrink-0" />
                    <span className="font-bold">{activeStep.actionDetail.label}:</span>
                  </div>
                  <span className="break-all font-semibold">{activeStep.actionDetail.formula}</span>
                </div>
              )}
            </div>

            {/* 3. STEP HISTORY TABLE */}
            <div className="bg-slate-950/85 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#e9c987]">
                  <Table2 size={14} className="text-[#d4a359]" />
                  <span>Bảng lịch sử từng vòng lặp</span>
                </div>
                <span className="text-[11px] font-mono text-slate-500">
                  {activeStep?.history.length ?? 0} vòng đã ghi
                </span>
              </div>

              {!activeStep || activeStep.history.length === 0 ? (
                <p className="text-xs text-slate-500 italic text-center py-4">
                  Mỗi vòng dịch bit sẽ được ghi lại tại đây để bạn đối chiếu toàn bộ tiến trình nhân
                  &amp; bình phương.
                </p>
              ) : (
                <div className="overflow-x-auto custom-scrollbar">
                  <table className="w-full text-left border-collapse font-mono text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 text-[11px]">
                        <th className="py-2 pr-3">Vòng</th>
                        <th className="py-2 pr-3">Bit (e&amp;1)</th>
                        <th className="py-2 pr-3">e → e&gt;&gt;1</th>
                        <th className="py-2 pr-3">curBase dùng</th>
                        <th className="py-2 pr-3">result sau bước</th>
                        <th className="py-2">curBase² kế tiếp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeStep.history.map((row, idx) => {
                        const isLatest = idx === activeStep.history.length - 1;
                        return (
                          <tr
                            key={row.iteration}
                            className={`border-b border-slate-800/60 transition-colors ${
                              isLatest ? "bg-amber-500/10 text-[#faf5ec]" : "text-slate-300"
                            }`}
                          >
                            <td className="py-2 pr-3 font-bold text-[#e9c987]">#{row.iteration}</td>
                            <td className="py-2 pr-3">
                              <span
                                className={`px-2 py-0.5 rounded font-bold ${
                                  row.bit === 1
                                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                                    : "bg-slate-800 text-slate-400"
                                }`}
                              >
                                b_{row.bitPosition} = {row.bit}
                              </span>
                            </td>
                            <td className="py-2 pr-3">
                              {row.expBefore} → {row.expAfter}
                            </td>
                            <td className="py-2 pr-3 break-all">
                              {formatBigIntGrouped(row.baseUsed)}
                            </td>
                            <td className="py-2 pr-3 font-bold text-emerald-300 break-all">
                              {formatBigIntGrouped(row.resultAfter)}
                              {row.multiplied && (
                                <span className="ml-1 text-[10px] text-emerald-400">(×)</span>
                              )}
                            </td>
                            <td className="py-2 text-amber-200 break-all">
                              {row.baseAfterSquare !== null
                                ? formatBigIntGrouped(row.baseAfterSquare)
                                : "— (dừng)"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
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
              <p className="font-mono text-slate-200 text-sm break-words">{currentMessage}</p>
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
                  isAnimating || (timeline.length > 0 && currentStep >= timeline.length - 1)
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

        {/* RIGHT COLUMN: SYNCHRONIZED 1-INDEXED PSEUDOCODE */}
        <div className="lg:col-span-1">
          <div className="jp-shoji-panel rounded-2xl overflow-hidden sticky top-6">
            <div className="flex items-center justify-between p-4 border-b border-[#d4a359]/20 bg-slate-950/90">
              <div className="flex items-center gap-2">
                <Code2 size={18} className="text-[#e9c987]" />
                <span className="font-bold text-slate-200">Pseudocode</span>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#d4a359]/15 border border-[#d4a359]/40 text-[#e9c987]">
                O(log b) · BigInt
              </span>
            </div>
            <div className="p-4 bg-[#161214] overflow-x-auto min-h-[380px]">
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
