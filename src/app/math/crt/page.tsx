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
  XCircle,
  Plus,
  Trash2,
  Table2,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { HankoSeal, KintsugiDivider } from "@/components/JapaneseDecor";
import {
  CRT_MAX_A,
  CRT_MAX_EQUATIONS,
  CRT_MAX_M,
  CRT_MAX_STEPS,
  CRT_MIN_A,
  CRT_MIN_EQUATIONS,
  CRT_MIN_M,
  CRT_PRESETS,
  CrtEquationInput,
  CrtPresetKey,
  CrtStep,
  generateCrtSteps,
  validateCrtEquations,
} from "@/lib/math/crtLogic";
import { crtSnippets } from "@/lib/math/crtCode";

interface RawEquationRow {
  a: string;
  m: string;
}

const CrtTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong className="text-[#e9c987]">
        Định lý Số dư Trung Hoa (Chinese Remainder Theorem — CRT)
      </strong>{" "}
      giải hệ <code>k</code> phương trình đồng dư tuyến tính đồng thời khi các modulo{" "}
      <code>m₁, m₂, ..., m_k</code>{" "}
      <strong className="text-white">đôi một nguyên tố cùng nhau</strong> (<code>gcd(m_i, m_j) = 1</code>{" "}
      với mọi <code>i ≠ j</code>).
    </p>
    <div className="p-3.5 rounded-xl bg-slate-950/90 border border-[#d4a359]/30 font-mono text-xs text-[#e9c987] space-y-1">
      <div>M = m₁ × m₂ × ··· × m_k</div>
      <div>M_i = M / m_i, &nbsp; tìm nghịch đảo y_i = M_i⁻¹ mod m_i</div>
      <div className="text-emerald-300">
        x = ( Σ a_i · M_i · y_i ) mod M &nbsp; (nghiệm duy nhất trong [0, M − 1])
      </div>
    </div>
    <ul className="list-disc pl-5 space-y-1.5">
      <li>
        <strong className="text-[#f4ece0]">Tại sao công thức đúng?</strong> Với mỗi <code>j ≠ i</code>,{" "}
        <code>M_i</code> chia hết cho <code>m_j</code> nên hạng tử thứ <code>i</code> đồng dư{" "}
        <code>0 (mod m_j)</code>; còn theo <code>mod m_i</code> thì <code>M_i · y_i ≡ 1</code> nên hạng
        tử đóng góp đúng <code>a_i</code>!
      </li>
      <li>
        <strong className="text-[#f4ece0]">Độ phức tạp:</strong>{" "}
        <span className="text-emerald-400 font-mono">O(k² log M)</span> cho kiểm tra nguyên tố cùng
        nhau và tính các nghịch đảo bằng Extended Euclid.
      </li>
      <li>
        <strong className="text-[#f4ece0]">Ứng dụng thực tế:</strong> Tăng tốc giải mã{" "}
        <strong className="text-[#e9c987]">RSA-CRT</strong> lên ~4 lần, tính toán số lớn song song
        (RNS), và lập lịch chu kỳ giao nhau.
      </li>
    </ul>
  </div>
);

function buildTimeline(eqs: CrtEquationInput[]): CrtStep[] {
  const steps: CrtStep[] = [];
  for (const step of generateCrtSteps(eqs)) {
    steps.push(step);
    if (steps.length >= CRT_MAX_STEPS) break;
  }
  return steps;
}

function toRawRows(eqs: CrtEquationInput[]): RawEquationRow[] {
  return eqs.map((e) => ({ a: String(e.a), m: String(e.m) }));
}

export default function CrtPage() {
  const [rawRows, setRawRows] = useState<RawEquationRow[]>(() =>
    toRawRows(CRT_PRESETS.sunzi.equations)
  );
  const [activePreset, setActivePreset] = useState<CrtPresetKey | null>("sunzi");
  const [inputError, setInputError] = useState<string | null>(null);

  const [timeline, setTimeline] = useState<CrtStep[]>(() =>
    buildTimeline(CRT_PRESETS.sunzi.equations)
  );
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(750);
  const [isTheoryOpen, setIsTheoryOpen] = useState<boolean>(false);

  const activeStep = timeline[currentStep] ?? timeline[0];
  const codeLines = useMemo(() => crtSnippets.javascript.split("\n"), []);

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

  const applyRows = useCallback((rows: RawEquationRow[], autoPlay: boolean) => {
    const check = validateCrtEquations(rows);
    if (!check.valid || !check.equations) {
      setInputError(check.error ?? "Dữ liệu không hợp lệ.");
      return;
    }
    setInputError(null);
    const steps = buildTimeline(check.equations);
    setTimeline(steps);
    setCurrentStep(0);
    setIsAnimating(autoPlay && steps.length > 1);
  }, []);

  const handleSelectPreset = (key: CrtPresetKey) => {
    const p = CRT_PRESETS[key];
    const nextRaw = toRawRows(p.equations);
    setActivePreset(key);
    setRawRows(nextRaw);
    applyRows(nextRaw, false);
  };

  const handleRowChange = (index: number, field: "a" | "m", value: string) => {
    setRawRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
    setActivePreset(null);
    setInputError(null);
  };

  const handleAddRow = () => {
    if (rawRows.length >= CRT_MAX_EQUATIONS) return;
    const defaultPrimes = [3, 5, 7, 11];
    const usedM = new Set(rawRows.map((r) => Number(r.m)));
    const nextM = defaultPrimes.find((p) => !usedM.has(p)) ?? 11;
    setRawRows((prev) => [...prev, { a: "1", m: String(nextM) }]);
    setActivePreset(null);
    setInputError(null);
  };

  const handleRemoveRow = (index: number) => {
    if (rawRows.length <= CRT_MIN_EQUATIONS) return;
    setRawRows((prev) => prev.filter((_, idx) => idx !== index));
    setActivePreset(null);
    setInputError(null);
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

  const isConflict = activeStep?.phase === "COPRIME_ERROR";
  const isDone = activeStep?.phase === "DONE" || activeStep?.phase === "VERIFY";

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
                  <HankoSeal kanji="孫" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0] font-serif">
                    Lý thuyết: Chinese Remainder Theorem (CRT)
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
              <CrtTheory />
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
            <span>Lý thuyết CRT</span>
          </button>
        </div>

        {/* Title */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-3">
            <HankoSeal kanji="余" size="sm" />
            <h1 className="text-2xl md:text-4xl font-extrabold font-serif tracking-tight text-[#f4ece0]">
              Chinese Remainder Theorem (CRT)
            </h1>
          </div>
          <p className="text-sm text-slate-400 max-w-2xl mx-auto">
            Giải hệ <code>2..4</code> phương trình đồng dư <code>x ≡ a_i (mod m_i)</code> theo
            từng bước: kiểm tra nguyên tố cùng nhau, tính <code>M_i</code>, nghịch đảo{" "}
            <code>y_i</code> và kiểm chứng nghiệm <code>x mod M</code>.
          </p>
        </div>

        <KintsugiDivider />

        {/* Inputs & Presets */}
        <section className="jp-shoji-panel rounded-2xl p-4 md:p-5 border border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#d4a359] mr-1">
              Bộ mẫu:
            </span>
            {(Object.keys(CRT_PRESETS) as CrtPresetKey[]).map((key) => {
              const p = CRT_PRESETS[key];
              const isSelected = activePreset === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectPreset(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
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

          {/* Editable Equations */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {rawRows.map((row, idx) => {
              const isConflictingMod =
                activeStep?.conflictPair !== null &&
                (activeStep.conflictPair[0] === idx || activeStep.conflictPair[1] === idx);
              return (
                <div
                  key={idx}
                  className={`rounded-xl p-3 border transition-colors ${
                    isConflictingMod
                      ? "bg-rose-950/40 border-rose-500/80"
                      : "bg-slate-950/75 border-slate-800"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#d4a359]">
                      PT #{idx + 1}
                    </span>
                    {rawRows.length > CRT_MIN_EQUATIONS && (
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(idx)}
                        className="text-slate-500 hover:text-rose-400"
                        title="Xóa phương trình"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-xs">
                    <span className="text-slate-400">x ≡</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label={`Số dư a_${idx + 1}`}
                      value={row.a}
                      onChange={(e) => handleRowChange(idx, "a", e.target.value)}
                      className="w-16 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-center text-white focus:outline-none focus:border-[#d4a359]"
                      placeholder={`${CRT_MIN_A}..${CRT_MAX_A}`}
                    />
                    <span className="text-slate-400">(mod</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label={`Modulo m_${idx + 1}`}
                      value={row.m}
                      onChange={(e) => handleRowChange(idx, "m", e.target.value)}
                      className={`w-14 px-2 py-1.5 rounded-lg bg-slate-900 border text-center text-white focus:outline-none ${
                        isConflictingMod
                          ? "border-rose-500 text-rose-200"
                          : "border-slate-700 focus:border-[#d4a359]"
                      }`}
                      placeholder={`${CRT_MIN_M}..${CRT_MAX_M}`}
                    />
                    <span className="text-slate-400">)</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Action bar */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => applyRows(rawRows, true)}
              className="px-4 py-2 rounded-xl bg-[#c93b32] hover:bg-[#b5332b] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors shadow-lg shadow-[#c93b32]/20"
            >
              <Play size={16} />
              <span>Giải hệ đồng dư</span>
            </button>

            {rawRows.length < CRT_MAX_EQUATIONS && (
              <button
                type="button"
                onClick={handleAddRow}
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-[#d4a359] text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus size={14} />
                <span>Thêm PT ({rawRows.length}/{CRT_MAX_EQUATIONS})</span>
              </button>
            )}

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
              {CRT_PRESETS[activePreset].description}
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
            {/* Step Banner */}
            <div
              className={`jp-shoji-panel rounded-xl border-l-4 p-4 flex items-start justify-between gap-3 ${
                isConflict ? "border-rose-500 bg-rose-950/25" : "border-[#d4a359]"
              }`}
            >
              <div className="flex items-start gap-3">
                {isConflict ? (
                  <ShieldAlert size={18} className="text-rose-400 shrink-0 mt-0.5" />
                ) : (
                  <Activity size={18} className="text-[#d4a359] shrink-0 mt-0.5" />
                )}
                <p className="font-mono text-xs md:text-sm text-[#f4ece0] leading-relaxed">
                  {activeStep?.message ?? "Sẵn sàng."}
                </p>
              </div>
              <span className="text-xs font-mono text-slate-400 shrink-0">
                Bước {currentStep + 1}/{timeline.length}
              </span>
            </div>

            {/* Pairwise Coprime Checks */}
            <div className="jp-shoji-panel rounded-2xl border border-slate-800 p-4 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[#d4a359]">
                Bước 1 — Kiểm tra nguyên tố cùng nhau đôi một gcd(m_i, m_j) = 1
              </div>
              <div className="flex flex-wrap gap-2">
                {(activeStep?.coprimeChecks ?? []).length > 0 ? (
                  activeStep.coprimeChecks.map((chk) => (
                    <span
                      key={`${chk.i}-${chk.j}`}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono text-xs border ${
                        chk.ok
                          ? "bg-emerald-950/50 border-emerald-500/40 text-emerald-300"
                          : "bg-rose-950/60 border-rose-500 text-rose-200 font-bold"
                      }`}
                    >
                      {chk.ok ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                      gcd(m_{chk.i + 1}={chk.mi}, m_{chk.j + 1}={chk.mj}) = {chk.g}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500 italic">
                    Chưa kiểm tra cặp modulo nào...
                  </span>
                )}
              </div>
            </div>

            {/* M and Final x Banner */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4">
                <div className="text-xs font-bold uppercase tracking-wider text-[#d4a359] mb-1">
                  Tích toàn phần M = Π m_i
                </div>
                <div className="font-mono text-xl font-extrabold text-[#f4ece0]">
                  {activeStep?.totalM ?? "—"}
                </div>
                <div className="text-xs font-mono text-slate-400 mt-1">
                  Tổng tích lũy hiện tại: <strong className="text-sky-300">{activeStep?.runningSum ?? "0"}</strong>
                </div>
              </div>

              <div
                className={`rounded-2xl p-4 border ${
                  isConflict
                    ? "bg-rose-950/30 border-rose-600/60"
                    : isDone && activeStep?.finalX !== null
                    ? "bg-emerald-950/35 border-emerald-500/60"
                    : "bg-slate-900/90 border-slate-800"
                }`}
              >
                <div className="text-xs font-bold uppercase tracking-wider text-[#d4a359] mb-1 flex items-center gap-1.5">
                  <Sparkles size={14} /> Nghiệm duy nhất (mod M)
                </div>
                {isConflict ? (
                  <div className="text-xs font-mono text-rose-300">
                    Không áp dụng CRT chuẩn do tồn tại cặp modulo có ước chung &gt; 1.
                  </div>
                ) : activeStep?.finalX !== null && activeStep?.totalM !== null ? (
                  <div className="space-y-1">
                    <div className="font-mono text-xl font-extrabold text-emerald-300">
                      x = {activeStep.finalX}
                    </div>
                    <div className="text-xs font-mono text-slate-300">
                      Họ nghiệm: x ≡ {activeStep.finalX} (mod {activeStep.totalM})
                    </div>
                  </div>
                ) : (
                  <div className="font-mono text-sm text-slate-500">Đang tính các hạng tử...</div>
                )}
              </div>
            </div>

            {/* Term Computation & Verification Table */}
            <div className="jp-shoji-panel rounded-2xl border border-slate-800 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-800 bg-slate-950/70 flex items-center gap-2">
                <Table2 size={16} className="text-[#d4a359]" />
                <h2 className="text-sm font-bold text-[#f4ece0]">
                  Bảng tính M_i, nghịch đảo y_i và kiểm chứng đồng dư
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse font-mono text-xs">
                  <thead>
                    <tr className="bg-slate-950/90 text-slate-400 border-b border-slate-800">
                      <th className="py-2.5 px-3">PT</th>
                      <th className="py-2.5 px-3">a_i (mod m_i)</th>
                      <th className="py-2.5 px-3">M_i = M/m_i</th>
                      <th className="py-2.5 px-3">y_i = M_i⁻¹</th>
                      <th className="py-2.5 px-3">a_i·M_i·y_i</th>
                      <th className="py-2.5 px-3">Kiểm chứng</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(activeStep?.rows ?? []).map((row) => {
                      const isActive = activeStep?.activeRowIndex === row.index;
                      const isConf =
                        activeStep?.conflictPair !== null &&
                        (activeStep.conflictPair[0] === row.index ||
                          activeStep.conflictPair[1] === row.index);
                      return (
                        <tr
                          key={row.index}
                          className={`border-b border-slate-800/70 transition-colors ${
                            isConf
                              ? "bg-rose-950/40 text-rose-200"
                              : isActive
                              ? "bg-[#d4a359]/15 text-[#f4ece0]"
                              : row.verifiedOk
                              ? "bg-emerald-950/20 text-slate-200"
                              : "text-slate-300"
                          }`}
                        >
                          <td className="py-2.5 px-3 font-bold">#{row.index + 1}</td>
                          <td className="py-2.5 px-3">
                            {row.aNorm} (mod {row.m})
                            {row.aRaw !== row.aNorm && (
                              <span className="text-[10px] text-slate-500 ml-1">
                                [gốc {row.aRaw}]
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-[#e9c987]">{row.Mi}</td>
                          <td className="py-2.5 px-3 text-sky-300">{row.yi}</td>
                          <td className="py-2.5 px-3 font-bold text-[#f4ece0]">
                            {row.termProduct}
                          </td>
                          <td className="py-2.5 px-3">
                            {row.verifiedOk !== null ? (
                              <span
                                className={`inline-flex items-center gap-1 font-bold ${
                                  row.verifiedOk ? "text-emerald-400" : "text-rose-400"
                                }`}
                              >
                                {row.verifiedOk ? (
                                  <CheckCircle2 size={13} />
                                ) : (
                                  <XCircle size={13} />
                                )}
                                mod {row.m} = {row.verifiedRem}
                              </span>
                            ) : (
                              <span className="text-slate-500">—</span>
                            )}
                          </td>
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
                <span className="text-[11px] font-mono text-slate-400">O(k² log M)</span>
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
