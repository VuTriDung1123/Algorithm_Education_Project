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
  Binary,
  ShieldCheck,
  Table2,
  ArrowRight,
} from "lucide-react";
import { HankoSeal, KintsugiDivider } from "@/components/JapaneseDecor";
import {
  MOD_POW_MAX_BASE,
  MOD_POW_MAX_EXP,
  MOD_POW_MAX_MOD,
  MOD_POW_MAX_STEPS,
  MOD_POW_MIN_BASE,
  MOD_POW_MIN_EXP,
  MOD_POW_MIN_MOD,
  MOD_POW_PRESETS,
  ModPowBitCell,
  ModPowPresetKey,
  ModPowStep,
  formatBigIntGrouped,
  generateModPowSteps,
  validateModPowInput,
} from "@/lib/math/modPowLogic";
import { modPowSnippets } from "@/lib/math/modPowCode";

const ModPowTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong className="text-[#e9c987]">Lũy thừa Modulo (Modular Exponentiation)</strong> tính chính
      xác <code>(a^b) mod m</code> trong thời gian <code>O(log b)</code> mà{" "}
      <strong className="text-white">không bao giờ cần tính số khổng lồ a^b</strong> trước rồi mới
      chia lấy dư.
    </p>
    <div className="p-3.5 rounded-xl bg-slate-950/90 border border-[#d4a359]/30 font-mono text-xs text-[#e9c987] space-y-1">
      <div>(x · y) mod m = ((x mod m) · (y mod m)) mod m</div>
      <div className="text-emerald-300">
        Rút gọn mod m ngay sau mỗi phép nhân / bình phương ⇒ mọi tích trung gian luôn &lt; m²!
      </div>
    </div>
    <ul className="list-disc pl-5 space-y-1.5">
      <li>
        <strong className="text-[#f4ece0]">Ví dụ trực quan:</strong> <code>2¹⁰⁰⁰</code> có tới{" "}
        <strong className="text-white">302 chữ số</strong>, nhưng khi tính <code>2¹⁰⁰⁰ mod 1007</code>{" "}
        bằng lũy thừa nhị phân modulo, chỉ mất vài phép nhân và mọi tích trung gian đều nhỏ hơn{" "}
        <code>1007² = 1,014,049</code>.
      </li>
      <li>
        <strong className="text-[#f4ece0]">Trường hợp biên:</strong> Nếu <code>m = 1</code> thì kết quả
        luôn là <code>0</code>; nếu <code>b = 0</code> (và <code>m &gt; 1</code>) thì kết quả là{" "}
        <code>1 mod m = 1</code>.
      </li>
      <li>
        <strong className="text-[#f4ece0]">Trụ cột của mật mã hiện đại:</strong> Mọi hệ mã khóa công
        khai như <strong className="text-[#e9c987]">RSA</strong> (<code>c = M^e mod n</code>,{" "}
        <code>M = c^d mod n</code>), trao đổi khóa{" "}
        <strong className="text-[#e9c987]">Diffie-Hellman</strong> và phép kiểm tra nguyên tố{" "}
        <strong className="text-[#e9c987]">Miller-Rabin</strong> đều vận hành dựa trên thuật toán này.
      </li>
    </ul>
  </div>
);

function buildTimeline(a: number, b: number, m: number): ModPowStep[] {
  const steps: ModPowStep[] = [];
  for (const step of generateModPowSteps(a, b, m)) {
    steps.push(step);
    if (steps.length >= MOD_POW_MAX_STEPS) break;
  }
  return steps;
}

function bitCellClass(cell: ModPowBitCell): string {
  if (cell.status === "ACTIVE") {
    return "bg-[#d4a359]/30 border-[#e9c987] text-white ring-2 ring-[#e9c987]/60 scale-105";
  }
  if (cell.status === "USED") {
    return "bg-emerald-900/40 border-emerald-500/60 text-emerald-200";
  }
  if (cell.status === "SKIPPED") {
    return "bg-slate-900/50 border-slate-800 text-slate-500";
  }
  return cell.bit === 1
    ? "bg-slate-900 border-slate-700 text-[#f4ece0]"
    : "bg-slate-950/70 border-slate-800 text-slate-400";
}

export default function ModPowPage() {
  const [inputBase, setInputBase] = useState<string>(String(MOD_POW_PRESETS.rsa7_256_13.base));
  const [inputExp, setInputExp] = useState<string>(String(MOD_POW_PRESETS.rsa7_256_13.exp));
  const [inputMod, setInputMod] = useState<string>(String(MOD_POW_PRESETS.rsa7_256_13.mod));
  const [activePreset, setActivePreset] = useState<ModPowPresetKey | null>("rsa7_256_13");
  const [inputError, setInputError] = useState<string | null>(null);

  const [timeline, setTimeline] = useState<ModPowStep[]>(() =>
    buildTimeline(
      MOD_POW_PRESETS.rsa7_256_13.base,
      MOD_POW_PRESETS.rsa7_256_13.exp,
      MOD_POW_PRESETS.rsa7_256_13.mod
    )
  );
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(680);
  const [isTheoryOpen, setIsTheoryOpen] = useState<boolean>(false);

  const activeStep = timeline[currentStep] ?? timeline[0];
  const codeLines = useMemo(() => modPowSnippets.javascript.split("\n"), []);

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

  const applyInputs = useCallback(
    (rawBase: string, rawExp: string, rawMod: string, autoPlay: boolean) => {
      const check = validateModPowInput(rawBase, rawExp, rawMod);
      if (
        !check.valid ||
        check.base === undefined ||
        check.exp === undefined ||
        check.mod === undefined
      ) {
        setInputError(check.error ?? "Dữ liệu không hợp lệ.");
        return;
      }
      setInputError(null);
      const steps = buildTimeline(check.base, check.exp, check.mod);
      setTimeline(steps);
      setCurrentStep(0);
      setIsAnimating(autoPlay && steps.length > 1);
    },
    []
  );

  const handleSelectPreset = (key: ModPowPresetKey) => {
    const p = MOD_POW_PRESETS[key];
    setActivePreset(key);
    setInputBase(String(p.base));
    setInputExp(String(p.exp));
    setInputMod(String(p.mod));
    applyInputs(String(p.base), String(p.exp), String(p.mod), false);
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

  const isDone =
    activeStep?.phase === "DONE" || activeStep?.phase === "MOD_ONE_TRIVIAL";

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
                  <HankoSeal kanji="剰" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0] font-serif">
                    Lý thuyết: Modular Exponentiation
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
              <ModPowTheory />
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
            <span>Lý thuyết &amp; RSA</span>
          </button>
        </div>

        {/* Title */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-3">
            <HankoSeal kanji="冪" size="sm" />
            <h1 className="text-2xl md:text-4xl font-extrabold font-serif tracking-tight text-[#f4ece0]">
              Modular Exponentiation
            </h1>
          </div>
          <p className="text-sm text-slate-400 max-w-2xl mx-auto">
            Tính <code>(a^b) mod m</code> trong <code>O(log b)</code> phép nhân bằng dịch bit nhị
            phân kết hợp rút gọn modulo liên tục — không bao giờ tràn số.
          </p>
        </div>

        <KintsugiDivider />

        {/* Inputs & Presets */}
        <section className="jp-shoji-panel rounded-2xl p-4 md:p-5 border border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#d4a359] mr-1">
              Bộ mẫu:
            </span>
            {(Object.keys(MOD_POW_PRESETS) as ModPowPresetKey[]).map((key) => {
              const p = MOD_POW_PRESETS[key];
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
              <label htmlFor="modpow-a" className="text-xs text-slate-400 font-medium">
                Cơ số a ({MOD_POW_MIN_BASE}..{MOD_POW_MAX_BASE})
              </label>
              <input
                id="modpow-a"
                type="text"
                inputMode="numeric"
                value={inputBase}
                onChange={(e) => {
                  setInputBase(e.target.value);
                  setActivePreset(null);
                  setInputError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") applyInputs(inputBase, inputExp, inputMod, true);
                }}
                className="w-32 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono text-white focus:outline-none focus:border-[#d4a359]"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="modpow-b" className="text-xs text-slate-400 font-medium">
                Số mũ b ({MOD_POW_MIN_EXP}..{MOD_POW_MAX_EXP})
              </label>
              <input
                id="modpow-b"
                type="text"
                inputMode="numeric"
                value={inputExp}
                onChange={(e) => {
                  setInputExp(e.target.value);
                  setActivePreset(null);
                  setInputError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") applyInputs(inputBase, inputExp, inputMod, true);
                }}
                className="w-32 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono text-white focus:outline-none focus:border-[#d4a359]"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="modpow-m" className="text-xs text-slate-400 font-medium">
                Modulo m ({MOD_POW_MIN_MOD}..{MOD_POW_MAX_MOD})
              </label>
              <input
                id="modpow-m"
                type="text"
                inputMode="numeric"
                value={inputMod}
                onChange={(e) => {
                  setInputMod(e.target.value);
                  setActivePreset(null);
                  setInputError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") applyInputs(inputBase, inputExp, inputMod, true);
                }}
                className="w-32 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono text-white focus:outline-none focus:border-[#d4a359]"
              />
            </div>

            <button
              type="button"
              onClick={() => applyInputs(inputBase, inputExp, inputMod, true)}
              className="px-4 py-2 rounded-xl bg-[#c93b32] hover:bg-[#b5332b] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors shadow-lg shadow-[#c93b32]/20"
            >
              <Play size={16} />
              <span>Tính lũy thừa</span>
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
                title="Về bước đầu"
              >
                <RotateCcw size={16} />
              </button>

              <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
                <Gauge size={14} className="text-[#d4a359]" />
                <input
                  type="range"
                  min={150}
                  max={1400}
                  step={50}
                  value={1550 - speed}
                  onChange={(e) => setSpeed(1550 - Number(e.target.value))}
                  className="w-24 accent-[#d4a359]"
                  aria-label="Tốc độ mô phỏng"
                />
              </div>
            </div>
          </div>

          {activePreset && (
            <p className="text-xs text-slate-400">
              <span className="text-[#d4a359] font-semibold">Mô tả mẫu: </span>
              {MOD_POW_PRESETS[activePreset].description}
            </p>
          )}

          {inputError && (
            <div className="flex items-center gap-2 text-xs text-rose-300 bg-rose-950/50 border border-rose-700/50 rounded-xl px-3 py-2">
              <AlertCircle size={15} className="shrink-0" />
              <span>{inputError}</span>
            </div>
          )}
        </section>

        {/* Main 2-column content */}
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

            {/* State Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3">
                <div className="text-[11px] text-slate-400">result (mod {activeStep?.mod})</div>
                <div className="font-mono text-lg font-bold text-emerald-400">
                  {formatBigIntGrouped(activeStep?.result ?? "1")}
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3">
                <div className="text-[11px] text-slate-400">
                  curBase (a^{activeStep?.curBaseExponent ?? 1} mod m)
                </div>
                <div className="font-mono text-lg font-bold text-[#e9c987]">
                  {formatBigIntGrouped(activeStep?.curBase ?? "0")}
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3">
                <div className="text-[11px] text-slate-400">Số mũ còn lại e</div>
                <div className="font-mono text-lg font-bold text-sky-300">
                  {activeStep?.remainingExp ?? 0}
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3">
                <div className="text-[11px] text-slate-400">Phép nhân modulo</div>
                <div className="font-mono text-lg font-bold text-[#f4ece0]">
                  {activeStep?.totalMults ?? 0}
                </div>
              </div>
            </div>

            {/* Binary Strip */}
            <div className="jp-shoji-panel rounded-2xl border border-slate-800 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Binary size={16} className="text-[#d4a359]" />
                  <h2 className="text-sm font-bold text-[#f4ece0]">
                    Biểu diễn nhị phân của số mũ b = {activeStep?.exp} ={" "}
                    <span className="font-mono text-[#e9c987]">{activeStep?.binaryStr}₂</span>
                  </h2>
                </div>
                <span className="text-[11px] text-slate-400 font-mono">
                  Duyệt từ LSB (phải → trái)
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {(activeStep?.bits ?? []).map((cell) => (
                  <div
                    key={cell.bitPosition}
                    className={`min-w-[54px] rounded-xl border px-2.5 py-2 text-center font-mono transition-all ${bitCellClass(
                      cell
                    )}`}
                  >
                    <div className="text-[10px] opacity-70">2^{cell.bitPosition}</div>
                    <div className="text-base font-extrabold leading-tight">{cell.bit}</div>
                    <div className="text-[10px] opacity-75">b_{cell.bitPosition}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Live Pre-mod vs Post-mod Reduction Panel */}
            {activeStep?.reduction && (
              <div className="rounded-2xl border border-[#d4a359]/40 bg-slate-900/90 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#d4a359] flex items-center gap-1.5">
                    <ShieldCheck size={15} /> {activeStep.reduction.title}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    Giới hạn an toàn: &lt; m² = {formatBigIntGrouped(activeStep.modSquaredBound)}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center font-mono text-xs">
                  <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-3">
                    <div className="text-[10px] uppercase text-slate-400 mb-1">Trước rút gọn</div>
                    <div className="text-sm font-bold text-amber-200 break-all">
                      {activeStep.reduction.unreducedProduct === "—"
                        ? "—"
                        : formatBigIntGrouped(activeStep.reduction.unreducedProduct)}
                    </div>
                  </div>

                  <div className="flex flex-col items-center justify-center text-[#d4a359] gap-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <span>mod {activeStep.reduction.modulus}</span>
                      <ArrowRight size={15} />
                    </div>
                    {activeStep.reduction.quotient !== "—" && (
                      <span className="text-[10px] text-slate-400">
                        thương = {formatBigIntGrouped(activeStep.reduction.quotient)}
                      </span>
                    )}
                  </div>

                  <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/50 p-3">
                    <div className="text-[10px] uppercase text-emerald-300 mb-1">
                      Sau rút gọn (mod m)
                    </div>
                    <div className="text-base font-extrabold text-emerald-300 break-all">
                      {formatBigIntGrouped(activeStep.reduction.reducedValue)}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Final Answer Banner */}
            {isDone && activeStep?.finalResult !== null && (
              <div className="rounded-2xl p-4 bg-emerald-950/35 border border-emerald-500/60 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 size={15} /> Kết quả chính xác (BigInt Verified)
                  </div>
                  <div className="font-mono text-lg md:text-xl font-extrabold text-[#f4ece0]">
                    {activeStep.base}^{activeStep.exp} mod {activeStep.mod} ={" "}
                    <span className="text-emerald-300">
                      {formatBigIntGrouped(activeStep.finalResult)}
                    </span>
                  </div>
                </div>
                <div className="text-xs font-mono text-slate-300 text-right space-y-0.5">
                  <div>
                    a^b nguyên bản ≈{" "}
                    <strong className="text-[#e9c987]">
                      {activeStep.estimatedRawDigits ?? 1} chữ số
                    </strong>
                  </div>
                  <div>
                    Tích trung gian lớn nhất:{" "}
                    <strong className="text-sky-300">
                      {formatBigIntGrouped(activeStep.maxIntermediateSeen)}
                    </strong>
                  </div>
                </div>
              </div>
            )}

            {/* Iteration History Table */}
            <div className="jp-shoji-panel rounded-2xl border border-slate-800 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-800 bg-slate-950/70 flex items-center gap-2">
                <Table2 size={16} className="text-[#d4a359]" />
                <h2 className="text-sm font-bold text-[#f4ece0]">Lịch sử rút gọn từng bit</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse font-mono text-xs">
                  <thead>
                    <tr className="bg-slate-950/90 text-slate-400 border-b border-slate-800">
                      <th className="py-2 px-3">Bit</th>
                      <th className="py-2 px-3">e → e&gt;&gt;1</th>
                      <th className="py-2 px-3">curBase</th>
                      <th className="py-2 px-3">Tích thô (result)</th>
                      <th className="py-2 px-3">result mod m</th>
                      <th className="py-2 px-3">curBase² mod m</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(activeStep?.history ?? []).length > 0 ? (
                      activeStep.history.map((row) => (
                        <tr
                          key={row.stepNum}
                          className="border-b border-slate-800/70 text-slate-300"
                        >
                          <td className="py-2 px-3 font-bold">
                            b_{row.bitPosition} ={" "}
                            <span className={row.bit === 1 ? "text-emerald-400" : "text-slate-500"}>
                              {row.bit}
                            </span>
                          </td>
                          <td className="py-2 px-3">
                            {row.expBefore} → {row.expAfter}
                          </td>
                          <td className="py-2 px-3 text-[#e9c987]">
                            {formatBigIntGrouped(row.baseModM)}
                          </td>
                          <td className="py-2 px-3 text-slate-400">
                            {row.unreducedResultProduct
                              ? formatBigIntGrouped(row.unreducedResultProduct)
                              : "bỏ qua"}
                          </td>
                          <td className="py-2 px-3 font-bold text-emerald-300">
                            {formatBigIntGrouped(row.resultModM)}
                          </td>
                          <td className="py-2 px-3 text-sky-300">
                            {row.baseAfterSquareModM
                              ? formatBigIntGrouped(row.baseAfterSquareModM)
                              : "—"}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-4 px-3 text-center text-slate-500 italic">
                          Chưa có vòng lặp nào hoàn thành.
                        </td>
                      </tr>
                    )}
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
                <span className="text-[11px] font-mono text-slate-400">O(log b)</span>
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
