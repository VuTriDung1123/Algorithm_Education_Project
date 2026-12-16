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
  Shuffle,
  Grid2x2,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { HankoSeal, KintsugiDivider } from "@/components/JapaneseDecor";
import {
  Matrix,
  QuadrantId,
  STRASSEN_MAX_STEPS,
  STRASSEN_MAX_VAL,
  STRASSEN_MIN_VAL,
  STRASSEN_PRESETS,
  StrassenPresetKey,
  StrassenProductState,
  StrassenSize,
  StrassenStep,
  cloneMatrix,
  createInitialProducts,
  generateRandomMatrix,
  generateStrassenSteps,
  getCellQuadrant,
  validateStrassenInput,
} from "@/lib/dc/strassenLogic";
import { strassenSnippets } from "@/lib/dc/strassenCode";

const CODE_LINES = strassenSnippets.javascript.split("\n");

function matrixToRawStrings(m: Matrix): string[][] {
  return m.map((row) => row.map((v) => String(v)));
}

function parseRawMatrix(
  raw: string[][],
  size: StrassenSize,
  name: string
): { matrix: Matrix | null; error: string | null } {
  if (raw.length !== size) {
    return { matrix: null, error: `Ma trận ${name} phải có kích thước ${size}×${size}.` };
  }
  const result: Matrix = [];
  for (let r = 0; r < size; r++) {
    if (raw[r].length !== size) {
      return { matrix: null, error: `Hàng ${r + 1} của ma trận ${name} không đủ ${size} cột.` };
    }
    const rowVals: number[] = [];
    for (let c = 0; c < size; c++) {
      const trimmed = raw[r][c].trim();
      if (!/^-?\d+$/.test(trimmed)) {
        return {
          matrix: null,
          error: `Ô ${name}[${r + 1}][${c + 1}] phải là số nguyên hợp lệ (ví dụ: -5, 0, 12).`,
        };
      }
      const num = Number(trimmed);
      if (
        !Number.isSafeInteger(num) ||
        num < STRASSEN_MIN_VAL ||
        num > STRASSEN_MAX_VAL
      ) {
        return {
          matrix: null,
          error: `Ô ${name}[${r + 1}][${c + 1}] phải nằm trong đoạn [${STRASSEN_MIN_VAL}, ${STRASSEN_MAX_VAL}].`,
        };
      }
      rowVals.push(num);
    }
    result.push(rowVals);
  }
  return { matrix: result, error: null };
}

function MiniMatrixDisplay({
  matrix,
  accentClass = "border-[#d4a359]/35 bg-slate-950/90 text-[#f4ece0]",
}: {
  matrix: Matrix;
  accentClass?: string;
}) {
  if (matrix.length === 1) {
    return (
      <span
        className={`inline-flex items-center justify-center min-w-[2.2rem] px-2 py-0.5 rounded-md border font-mono text-sm font-bold ${accentClass}`}
      >
        {matrix[0][0]}
      </span>
    );
  }

  return (
    <div
      className={`inline-grid grid-cols-2 gap-1 p-1.5 rounded-lg border font-mono text-xs ${accentClass}`}
    >
      {matrix.map((row, r) =>
        row.map((val, c) => (
          <span
            key={`${r}-${c}`}
            className="min-w-[2.1rem] text-center px-1 py-0.5 rounded bg-black/30 font-semibold"
          >
            {val}
          </span>
        ))
      )}
    </div>
  );
}

const StrassenTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong>Thuật toán Strassen (Volker Strassen, 1969)</strong> là bước ngoặt kinh điển của kỹ
      thuật <strong>Chia để trị (Divide &amp; Conquer)</strong> trong đại số tuyến tính: nhân hai ma
      trận vuông <code>n × n</code> nhanh hơn ngưỡng truyền thống <code>O(n³)</code> bằng cách giảm
      số phép nhân đệ quy ở mỗi tầng từ <strong>8 xuống còn 7</strong>.
    </p>

    <div className="bg-slate-950/90 border border-[#d4a359]/30 rounded-xl p-3.5 font-mono text-xs md:text-sm text-[#e9c987] space-y-1">
      <div>Truyền thống: T(n) = 8·T(n/2) + O(n²) ⇒ Θ(n³)</div>
      <div className="text-emerald-300">
        Strassen: &nbsp;&nbsp;&nbsp;&nbsp;T(n) = 7·T(n/2) + O(n²) ⇒ Θ(n^(log₂ 7)) ≈ Θ(n^2.807)
      </div>
    </div>

    <div className="space-y-2">
      <h3 className="text-base font-bold text-[#f4ece0]">
        7 tích trung gian (M1..M7) từ 4 góc phần tư
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 bg-slate-950/80 border border-slate-800 rounded-xl p-3 font-mono text-xs text-slate-200">
        <div>M1 = (A11 + A22)(B11 + B22)</div>
        <div>M2 = (A21 + A22)B11</div>
        <div>M3 = A11(B12 − B22)</div>
        <div>M4 = A22(B21 − B11)</div>
        <div>M5 = (A11 + A12)B22</div>
        <div>M6 = (A21 − A11)(B11 + B12)</div>
        <div className="sm:col-span-2">M7 = (A12 − A22)(B21 + B22)</div>
      </div>
    </div>

    <div className="space-y-2">
      <h3 className="text-base font-bold text-[#f4ece0]">
        Tổng hợp ma trận kết quả C
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 bg-slate-950/80 border border-emerald-500/25 rounded-xl p-3 font-mono text-xs text-emerald-200">
        <div>C11 = M1 + M4 − M5 + M7</div>
        <div>C12 = M3 + M5</div>
        <div>C21 = M2 + M4</div>
        <div>C22 = M1 − M2 + M3 + M6</div>
      </div>
    </div>

    <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
      <li>
        <strong>Đánh đổi nhân lấy cộng/trừ:</strong> Strassen thay 1 phép nhân khối (tốn{" "}
        <code>O(n^2.807)</code>) bằng 18 phép cộng/trừ khối (chỉ tốn <code>O(n²)</code>). Khi{" "}
        <code>n</code> đủ lớn, tiết kiệm từ 7 vs 8 nhân theo cấp số mũ: ở <code>4×4</code> chỉ còn{" "}
        <strong>49</strong> phép nhân vô hướng thay vì <strong>64</strong>; ở <code>1024×1024</code>{" "}
        giảm gần <strong>74%</strong> số phép nhân!
      </li>
      <li>
        <strong>Ứng dụng thực tế:</strong> Trong các thư viện hiệu năng cao (BLAS), Strassen thường
        đệ quy đến ngưỡng kích thước nhỏ (ví dụ <code>n ≤ 64</code>) rồi chuyển sang nhân trực tiếp
        tối ưu bộ nhớ đệm (cache).
      </li>
    </ul>
  </div>
);

export default function StrassenMatrixPage() {
  const [activePreset, setActivePreset] = useState<StrassenPresetKey | "custom">("basic2x2");
  const [size, setSize] = useState<StrassenSize>(2);
  const [rawA, setRawA] = useState<string[][]>(() =>
    matrixToRawStrings(STRASSEN_PRESETS.basic2x2.matrixA)
  );
  const [rawB, setRawB] = useState<string[][]>(() =>
    matrixToRawStrings(STRASSEN_PRESETS.basic2x2.matrixB)
  );
  const [inputError, setInputError] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<StrassenStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speed, setSpeed] = useState(850);
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);

  const clearPlayback = useCallback(() => {
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
  }, []);

  const handleSelectPreset = (key: StrassenPresetKey) => {
    if (isAnimating) return;
    const preset = STRASSEN_PRESETS[key];
    setActivePreset(key);
    setSize(preset.size);
    setRawA(matrixToRawStrings(cloneMatrix(preset.matrixA)));
    setRawB(matrixToRawStrings(cloneMatrix(preset.matrixB)));
    setInputError(null);
    clearPlayback();
  };

  const handleRandomize = () => {
    if (isAnimating) return;
    const randA = generateRandomMatrix(size);
    const randB = generateRandomMatrix(size);
    setActivePreset("custom");
    setRawA(matrixToRawStrings(randA));
    setRawB(matrixToRawStrings(randB));
    setInputError(null);
    clearPlayback();
  };

  const handleCellChange = (
    target: "A" | "B",
    row: number,
    col: number,
    value: string
  ) => {
    if (isAnimating) return;
    if (!/^-?\d{0,3}$/.test(value.trim())) return;
    const updater = (prev: string[][]) =>
      prev.map((rVals, rIdx) =>
        rIdx === row
          ? rVals.map((cell, cIdx) => (cIdx === col ? value : cell))
          : rVals
      );
    if (target === "A") {
      setRawA(updater);
    } else {
      setRawB(updater);
    }
    setActivePreset("custom");
    setInputError(null);
    if (timeline.length > 0) {
      clearPlayback();
    }
  };

  const buildTimeline = useCallback((): StrassenStep[] | null => {
    const parsedA = parseRawMatrix(rawA, size, "A");
    if (!parsedA.matrix) {
      setInputError(parsedA.error ?? "Ma trận A không hợp lệ.");
      return null;
    }
    const parsedB = parseRawMatrix(rawB, size, "B");
    if (!parsedB.matrix) {
      setInputError(parsedB.error ?? "Ma trận B không hợp lệ.");
      return null;
    }

    const validation = validateStrassenInput(parsedA.matrix, parsedB.matrix);
    if (!validation.valid) {
      setInputError(validation.error ?? "Dữ liệu đầu vào không hợp lệ.");
      return null;
    }

    setInputError(null);
    const steps: StrassenStep[] = [];
    for (const step of generateStrassenSteps(parsedA.matrix, parsedB.matrix)) {
      steps.push(step);
      if (steps.length >= STRASSEN_MAX_STEPS) break;
    }
    return steps;
  }, [rawA, rawB, size]);

  useEffect(() => {
    if (!isAnimating || timeline.length === 0) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (currentStep < timeline.length - 1) {
      timer = setTimeout(() => setCurrentStep((prev) => prev + 1), speed);
    } else {
      timer = setTimeout(() => setIsAnimating(false), Math.min(speed, 400));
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

  const displayedC: (number | null)[][] = useMemo(() => {
    if (activeStep) return activeStep.matrixC;
    return Array.from({ length: size }, () => Array<number | null>(size).fill(null));
  }, [activeStep, size]);

  const displayedProducts: StrassenProductState[] = useMemo(
    () => activeStep?.products ?? createInitialProducts(),
    [activeStep]
  );

  const activeProductState = useMemo(() => {
    if (!activeStep?.activeProduct) return null;
    return (
      displayedProducts.find((p) => p.id === activeStep.activeProduct) ?? null
    );
  }, [activeStep, displayedProducts]);

  const targetStrassenMults = size === 2 ? 7 : 49;
  const targetStandardMults = size === 2 ? 8 : 64;
  const currentStrassenMults = activeStep?.strassenMults ?? 0;
  const currentAdditions = activeStep?.additionsCount ?? 0;
  const savedMults = targetStandardMults - targetStrassenMults;
  const savedPct = ((savedMults / targetStandardMults) * 100).toFixed(1);

  const currentMessage =
    activeStep?.message ??
    `Sẵn sàng. Chỉnh sửa trực tiếp các ô của ma trận A, B (số nguyên trong [${STRASSEN_MIN_VAL}, ${STRASSEN_MAX_VAL}]) hoặc chọn mẫu ${size === 2 ? "2×2 / 4×4" : "4×4 / 2×2"}, sau đó nhấn Bắt đầu.`;

  const playLabel = isAnimating
    ? "Tạm dừng"
    : timeline.length === 0
      ? "Bắt đầu"
      : isCompleted
        ? "Chạy lại"
        : "Tiếp tục";

  const renderEditableMatrix = (
    label: "A" | "B",
    rawValues: string[][],
    activeQuadrants: QuadrantId[],
    highlightPalette: "gold" | "sky"
  ) => {
    const half = size / 2;
    const isGold = highlightPalette === "gold";
    return (
      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`font-serif font-bold text-sm px-2 py-0.5 rounded border ${
              isGold
                ? "text-[#e9c987] bg-[#d4a359]/10 border-[#d4a359]/40"
                : "text-sky-300 bg-sky-500/10 border-sky-400/40"
            }`}
          >
            Ma trận {label} ({size}×{size})
          </span>
        </div>

        <div className="relative p-2.5 rounded-xl bg-slate-950/90 border border-[#d4a359]/25 shadow-inner">
          {/* Quadrant divider guides */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-2.5 right-2.5 top-1/2 -translate-y-1/2 border-t border-dashed border-[#d4a359]/35"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2.5 bottom-2.5 left-1/2 -translate-x-1/2 border-l border-dashed border-[#d4a359]/35"
          />

          <div
            className="grid gap-1.5 relative z-10"
            style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
          >
            {rawValues.map((rowVals, r) =>
              rowVals.map((cellStr, c) => {
                const qId = getCellQuadrant(r, c, size);
                const isActive = activeQuadrants.includes(qId);
                const isCornerOfQuadrant =
                  (r === 0 || r === half) && (c === 0 || c === half);
                const marginR = c === half - 1 ? "mr-1" : "";
                const marginB = r === half - 1 ? "mb-1" : "";

                const activeBorder = isActive
                  ? isGold
                    ? "border-amber-400 bg-amber-500/20 text-amber-100 ring-1 ring-amber-400/60 shadow-md shadow-amber-500/15"
                    : "border-sky-400 bg-sky-500/20 text-sky-100 ring-1 ring-sky-400/60 shadow-md shadow-sky-500/15"
                  : "border-slate-700/80 bg-slate-900/90 text-[#f4ece0] hover:border-[#d4a359]/45";

                return (
                  <div
                    key={`${label}-${r}-${c}`}
                    className={`relative ${marginR} ${marginB}`}
                  >
                    {isCornerOfQuadrant && (
                      <span
                        className={`pointer-events-none absolute -top-1.5 -left-1 z-20 px-1 rounded text-[9px] font-mono font-bold leading-tight ${
                          isActive
                            ? isGold
                              ? "bg-amber-400 text-slate-950"
                              : "bg-sky-400 text-slate-950"
                            : "bg-slate-800 text-slate-400 border border-slate-700"
                        }`}
                      >
                        {label}
                        {qId}
                      </span>
                    )}
                    <input
                      type="text"
                      inputMode="numeric"
                      value={cellStr}
                      onChange={(e) => handleCellChange(label, r, c, e.target.value)}
                      disabled={isAnimating}
                      aria-label={`Phần tử ${label}[${r + 1}][${c + 1}]`}
                      className={`${
                        size === 2 ? "w-14 h-14 text-base" : "w-11 h-11 text-xs"
                      } rounded-lg border text-center font-mono font-bold transition-all focus:outline-none focus:border-[#e9c987] disabled:cursor-default ${activeBorder}`}
                    />
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderResultMatrix = () => {
    const half = size / 2;
    const activeQ = activeStep?.activeCQuadrant ?? null;
    const completedQs = activeStep?.completedCQuadrants ?? [];

    return (
      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center gap-2">
          <span className="font-serif font-bold text-sm px-2 py-0.5 rounded border text-emerald-300 bg-emerald-500/10 border-emerald-400/40">
            Kết quả C ({size}×{size})
          </span>
        </div>

        <div className="relative p-2.5 rounded-xl bg-slate-950/90 border border-emerald-500/30 shadow-inner">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-2.5 right-2.5 top-1/2 -translate-y-1/2 border-t border-dashed border-emerald-500/35"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2.5 bottom-2.5 left-1/2 -translate-x-1/2 border-l border-dashed border-emerald-500/35"
          />

          <div
            className="grid gap-1.5 relative z-10"
            style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
          >
            {displayedC.map((rowVals, r) =>
              rowVals.map((cellVal, c) => {
                const qId = getCellQuadrant(r, c, size);
                const isActiveQ = activeQ === qId;
                const isCompletedQ = completedQs.includes(qId);
                const isCornerOfQuadrant =
                  (r === 0 || r === half) && (c === 0 || c === half);
                const marginR = c === half - 1 ? "mr-1" : "";
                const marginB = r === half - 1 ? "mb-1" : "";

                const cellStyle = isActiveQ
                  ? "border-emerald-300 bg-emerald-500/30 text-emerald-50 ring-2 ring-emerald-400/70 shadow-md shadow-emerald-500/25 scale-[1.03]"
                  : isCompletedQ
                    ? "border-emerald-500/45 bg-emerald-950/55 text-emerald-200"
                    : "border-slate-800 bg-slate-900/70 text-slate-600";

                return (
                  <div
                    key={`C-${r}-${c}`}
                    className={`relative ${marginR} ${marginB}`}
                  >
                    {isCornerOfQuadrant && (
                      <span
                        className={`pointer-events-none absolute -top-1.5 -left-1 z-20 px-1 rounded text-[9px] font-mono font-bold leading-tight ${
                          isActiveQ
                            ? "bg-emerald-400 text-slate-950"
                            : isCompletedQ
                              ? "bg-emerald-900 text-emerald-200 border border-emerald-500/40"
                              : "bg-slate-800 text-slate-500 border border-slate-700"
                        }`}
                      >
                        C{qId}
                      </span>
                    )}
                    <div
                      className={`${
                        size === 2 ? "w-14 h-14 text-base" : "w-11 h-11 text-xs"
                      } rounded-lg border flex items-center justify-center font-mono font-bold transition-all duration-200 ${cellStyle}`}
                    >
                      {cellVal !== null ? cellVal : "·"}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    );
  };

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
                  <HankoSeal kanji="行" title="Strassen" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0]">
                    Lý thuyết Nhân ma trận Strassen (Chia để trị)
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
              <StrassenTheory />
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
          aria-label="Mở lý thuyết Strassen"
        >
          <BookOpen size={18} />
          <span>Lý thuyết</span>
        </button>
      </div>

      {/* HEADER */}
      <div className="flex items-center gap-3 mb-1.5">
        <HankoSeal kanji="行" title="行列乗算 · Strassen" size="md" />
        <h1 className="text-3xl md:text-4xl font-extrabold text-center bg-linear-to-r from-[#faf5ec] via-[#e9c987] to-[#77b6a8] bg-clip-text text-transparent">
          Strassen&apos;s Matrix Multiplication
        </h1>
      </div>
      <p className="text-slate-400 text-sm mb-3 text-center">
        Nhân ma trận nhanh Chia để trị (シュトラッセン法) — 7 tích{" "}
        <span className="font-mono text-[#e9c987]">M1..M7</span> thay vì 8 ·{" "}
        <span className="font-mono text-[#77b6a8]">O(n^2.807)</span>
      </p>
      <KintsugiDivider className="w-56 mb-5" />

      {/* PRESET BAR */}
      <div className="jp-shoji-panel flex flex-wrap items-center justify-center gap-2 p-1.5 rounded-xl">
        {(Object.keys(STRASSEN_PRESETS) as StrassenPresetKey[]).map((key) => {
          const preset = STRASSEN_PRESETS[key];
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

        <div className="h-6 w-px bg-slate-700 mx-0.5 hidden sm:block" />

        <button
          type="button"
          onClick={handleRandomize}
          disabled={isAnimating}
          className="px-3.5 py-2 rounded-lg text-xs md:text-sm font-semibold text-slate-300 hover:text-[#e9c987] hover:bg-slate-800/80 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Shuffle size={15} />
          <span>Ngẫu nhiên ({size}×{size})</span>
        </button>
      </div>

      {/* MAIN GRID */}
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        {/* LEFT 2 COLUMNS */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          <div className="jp-shoji-panel rounded-2xl p-4 md:p-5 flex flex-col gap-5">
            {/* METRICS COMPARISON BAR */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="bg-slate-950/85 border border-slate-800 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  Chế độ chia khối
                </span>
                <span className="font-mono text-sm font-bold text-[#e9c987]">
                  {size}×{size} ({size / 2}×{size / 2} khối)
                </span>
              </div>

              <div className="bg-slate-950/85 border border-emerald-500/30 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  Phép nhân Strassen
                </span>
                <span className="font-mono text-base font-bold text-emerald-400">
                  {currentStrassenMults}{" "}
                  <span className="text-xs text-slate-500">/ {targetStrassenMults}</span>
                </span>
              </div>

              <div className="bg-slate-950/85 border border-slate-800 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  Nhân chuẩn O(n³)
                </span>
                <span className="font-mono text-base font-bold text-[#e05246]">
                  {targetStandardMults}{" "}
                  <span className="text-[11px] text-emerald-400 font-normal">
                    (−{savedPct}%)
                  </span>
                </span>
              </div>

              <div className="bg-slate-950/85 border border-slate-800 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  Cộng / Trừ vô hướng
                </span>
                <span className="font-mono text-base font-bold text-sky-300">
                  {currentAdditions}
                </span>
              </div>
            </div>

            {/* VALIDATION / COMPLETION BANNERS */}
            {inputError && (
              <div className="px-3.5 py-2.5 rounded-xl bg-red-950/60 border border-red-500/50 flex items-center gap-2.5 text-red-200 text-xs md:text-sm font-semibold">
                <AlertTriangle size={18} className="text-red-400 shrink-0" />
                <span>{inputError}</span>
              </div>
            )}

            {isDone && activeStep?.verifiedEqual && (
              <div className="px-3.5 py-2.5 rounded-xl bg-emerald-950/60 border border-emerald-400/50 flex flex-wrap items-center justify-between gap-2 text-emerald-200 text-xs md:text-sm font-semibold">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                  <span>
                    Đã kiểm chứng: kết quả Strassen khớp 100% với phép nhân chuẩn A × B!
                  </span>
                </div>
                <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-200">
                  {targetStrassenMults} vs {targetStandardMults} phép nhân (tiết kiệm {savedMults})
                </span>
              </div>
            )}

            {/* MATRICES STAGE: A × B = C */}
            <div className="w-full overflow-x-auto pb-1">
              <div className="flex flex-wrap xl:flex-nowrap items-center justify-center gap-4 py-2">
                {renderEditableMatrix(
                  "A",
                  rawA,
                  activeStep?.activeAQuadrants ?? [],
                  "gold"
                )}

                <span className="font-serif text-2xl font-bold text-[#d4a359] select-none px-1">
                  ×
                </span>

                {renderEditableMatrix(
                  "B",
                  rawB,
                  activeStep?.activeBQuadrants ?? [],
                  "sky"
                )}

                <span className="font-serif text-2xl font-bold text-[#d4a359] select-none px-1">
                  =
                </span>

                {renderResultMatrix()}
              </div>
            </div>

            {/* ACTIVE OPERATION SPOTLIGHT */}
            {activeProductState &&
              (activeStep?.phase === "PREPARE_PRODUCT" ||
                activeStep?.phase === "COMPUTE_PRODUCT") && (
                <div className="bg-slate-950/90 border border-[#d4a359]/40 rounded-xl p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#e9c987]">
                      <Sparkles size={14} className="text-amber-400" />
                      <span>
                        Đang {activeStep.phase === "PREPARE_PRODUCT" ? "chuẩn bị toán hạng cho" : "nhân đệ quy"}{" "}
                        {activeProductState.id}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-slate-300 bg-slate-900 border border-slate-700 px-2.5 py-0.5 rounded">
                      {activeProductState.id} = {activeProductState.formula}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3 py-1">
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-[11px] font-mono text-amber-300">
                        {activeProductState.leftLabel}
                      </span>
                      {activeProductState.leftValue && (
                        <MiniMatrixDisplay
                          matrix={activeProductState.leftValue}
                          accentClass="border-amber-400/50 bg-amber-500/10 text-amber-100"
                        />
                      )}
                    </div>

                    <span className="font-mono text-lg font-bold text-[#d4a359]">×</span>

                    <div className="flex flex-col items-center gap-1">
                      <span className="text-[11px] font-mono text-sky-300">
                        {activeProductState.rightLabel}
                      </span>
                      {activeProductState.rightValue && (
                        <MiniMatrixDisplay
                          matrix={activeProductState.rightValue}
                          accentClass="border-sky-400/50 bg-sky-500/10 text-sky-100"
                        />
                      )}
                    </div>

                    <span className="font-mono text-lg font-bold text-[#d4a359]">=</span>

                    <div className="flex flex-col items-center gap-1">
                      <span className="text-[11px] font-mono text-emerald-300">
                        {activeProductState.id}
                      </span>
                      {activeProductState.result ? (
                        <MiniMatrixDisplay
                          matrix={activeProductState.result}
                          accentClass="border-emerald-400/60 bg-emerald-500/15 text-emerald-100"
                        />
                      ) : (
                        <span className="inline-flex items-center justify-center min-w-[3rem] px-3 py-2 rounded-lg border border-dashed border-slate-700 font-mono text-xs text-slate-500">
                          ?
                        </span>
                      )}
                    </div>
                  </div>

                  {/* In 4x4 mode, show the 7 recursive 2x2 scalar sub-products */}
                  {activeStep.phase === "COMPUTE_PRODUCT" &&
                    activeProductState.subProducts && (
                      <div className="pt-2.5 border-t border-slate-800/90">
                        <p className="text-[11px] font-mono text-slate-400 mb-2">
                          ↳ Đệ quy Strassen 2×2 bên trong {activeProductState.id} (7 phép nhân vô
                          hướng thay vì 8):
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {activeProductState.subProducts.map((sp) => (
                            <span
                              key={sp.id}
                              className="px-2 py-0.5 rounded bg-slate-900 border border-[#d4a359]/25 font-mono text-[11px] text-slate-300"
                            >
                              <strong className="text-[#e9c987]">{sp.id.toLowerCase()}</strong>=
                              {sp.value}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
              )}

            {activeStep?.phase === "COMBINE_QUADRANT" &&
              activeStep.activeCombineFormula && (
                <div className="bg-emerald-950/40 border border-emerald-400/45 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                    <Grid2x2 size={14} />
                    <span>Tổng hợp góc phần tư C{activeStep.activeCQuadrant}</span>
                  </div>
                  <span className="font-mono text-sm font-bold text-emerald-100">
                    {activeStep.activeCombineFormula}
                  </span>
                </div>
              )}

            {/* 7-PRODUCT INSPECTOR GRID (M1..M7) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#e9c987]">
                  <Grid2x2 size={14} className="text-[#d4a359]" />
                  <span>Bảng 7 tích trung gian Strassen (M1..M7)</span>
                </div>
                <span className="text-[11px] font-mono text-slate-500">
                  {displayedProducts.filter((p) => p.result !== null).length} / 7 đã tính
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
                {displayedProducts.map((prod) => {
                  const isActiveProd = activeStep?.activeProduct === prod.id;
                  const isCombining = prod.status === "COMBINING";
                  const isComputed = prod.result !== null;

                  const cardStyle = isActiveProd
                    ? "border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/60 shadow-lg shadow-amber-500/10"
                    : isCombining
                      ? prod.combineSign === -1
                        ? "border-[#e05246] bg-[#c93b32]/15 ring-1 ring-[#e05246]/50"
                        : "border-emerald-400 bg-emerald-500/15 ring-1 ring-emerald-400/50"
                      : isComputed
                        ? "border-[#d4a359]/35 bg-slate-950/85"
                        : "border-slate-800/90 bg-slate-950/55 opacity-75";

                  return (
                    <div
                      key={prod.id}
                      className={`rounded-xl border p-3 flex flex-col justify-between gap-2 transition-all duration-200 ${cardStyle}`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className={`font-mono text-xs font-extrabold px-2 py-0.5 rounded ${
                            isActiveProd
                              ? "bg-amber-400 text-slate-950"
                              : isCombining
                                ? prod.combineSign === -1
                                  ? "bg-[#c93b32] text-white"
                                  : "bg-emerald-500 text-slate-950"
                                : isComputed
                                  ? "bg-[#d4a359]/20 text-[#e9c987] border border-[#d4a359]/40"
                                  : "bg-slate-800 text-slate-400"
                          }`}
                        >
                          {isCombining && prod.combineSign
                            ? `${prod.combineSign === 1 ? "+" : "−"}${prod.id}`
                            : prod.id}
                        </span>

                        {prod.scalarMultsUsed > 0 && (
                          <span className="text-[10px] font-mono text-slate-400">
                            {prod.scalarMultsUsed}× nhân
                          </span>
                        )}
                      </div>

                      <div className="font-mono text-[11px] text-slate-300 leading-snug">
                        {prod.formula}
                      </div>

                      <div className="pt-1.5 border-t border-slate-800/80 flex items-center justify-center min-h-[2.4rem]">
                        {prod.result ? (
                          <MiniMatrixDisplay
                            matrix={prod.result}
                            accentClass={
                              isCombining
                                ? prod.combineSign === -1
                                  ? "border-[#e05246]/60 bg-[#c93b32]/15 text-red-100"
                                  : "border-emerald-400/60 bg-emerald-500/15 text-emerald-100"
                                : "border-[#d4a359]/40 bg-slate-900 text-[#f4ece0]"
                            }
                          />
                        ) : prod.status === "PREPARING" ? (
                          <span className="text-[11px] font-mono text-amber-300 italic">
                            Đang tính toán hạng...
                          </span>
                        ) : (
                          <span className="text-xs font-mono text-slate-600">—</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* LEGEND */}
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-2 border-t border-slate-800 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-amber-500/40 border border-amber-400 inline-block" />
                Khối A tham gia
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-sky-500/40 border border-sky-400 inline-block" />
                Khối B tham gia
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-500/40 border border-emerald-400 inline-block" />
                Cộng (+M_k) / Ghép C_ij
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#c93b32]/40 border border-[#e05246] inline-block" />
                Trừ (−M_k)
              </span>
            </div>
          </div>

          {/* STATUS BAR */}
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
                min={200}
                max={1600}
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
                7 mults · O(n^2.807)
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
