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
  AlertTriangle,
  CheckCircle2,
  BoxSelect,
  Copy,
  Sparkles,
} from "lucide-react";
import { HankoSeal, KintsugiDivider } from "@/components/JapaneseDecor";
import {
  Z_ALGO_MAX_STEPS,
  Z_ALGO_PATTERN_MAX_LEN,
  Z_ALGO_PRESETS,
  Z_ALGO_TEXT_MAX_LEN,
  ZAlgoPresetKey,
  ZAlgoStep,
  countZAlgoNaiveComparisons,
  generateZAlgoSteps,
  pickUnusedSentinel,
  validateZAlgoInput,
} from "@/lib/string/zAlgoLogic";
import { zAlgoSnippets } from "@/lib/string/zAlgoCode";

const CODE_LINES = zAlgoSnippets.javascript.split("\n");
const CELL_WIDTH = 34;
const CELL_GAP = 4;
const CELL_STRIDE = CELL_WIDTH + CELL_GAP;

const ZAlgoTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong>Thuật toán Z (Z-Algorithm)</strong> tính mảng <code>Z[0..|S|−1]</code> trong thời
      gian tuyến tính <code>O(n + m)</code>, trong đó <code>Z[i]</code> là{" "}
      <strong>độ dài tiền tố chung dài nhất</strong> giữa toàn bộ chuỗi <code>S</code> và hậu tố
      bắt đầu tại vị trí <code>i</code> (<code>S[i..]</code>).
    </p>

    <div className="bg-slate-950/90 border border-[#d4a359]/30 rounded-xl p-3.5 font-mono text-xs md:text-sm text-[#e9c987] space-y-1.5">
      <div>S = P + &quot;$&quot; + T &nbsp;&nbsp;(ký tự phân cách &apos;$&apos; không xuất hiện trong P, T)</div>
      <div className="text-slate-300">
        Z-Box [L, R]: đoạn khớp tiền tố xa nhất về bên phải sao cho S[L..R] === S[0..R−L]
      </div>
      <div className="text-emerald-300">
        Với mọi i &gt; m: nếu Z[i] === m ⇒ P khớp trọn vẹn trong T tại chỉ số (i − m − 1)!
      </div>
    </div>

    <div className="space-y-2">
      <h3 className="text-base font-bold text-[#f4ece0]">
        3 trường hợp xử lý Z-Box [L, R] đạt O(n + m)
      </h3>
      <ul className="list-disc pl-5 space-y-1.5">
        <li>
          <strong>Trường hợp 1 (i &gt; R — Ngoài Z-Box):</strong> Không có thông tin sẵn, so sánh
          trực tiếp <code>S[0..]</code> với <code>S[i..]</code> rồi cập nhật Z-Box mới nếu{" "}
          <code>Z[i] &gt; 0</code>.
        </li>
        <li>
          <strong>
            Trường hợp 2 (i ≤ R và Z[i − L] &lt; R − i + 1 — Nằm gọn trong Z-Box):
          </strong>{" "}
          Do <code>S[L..R] === S[0..R−L]</code>, đoạn tại <code>i</code> là bản sao y hệt của vị
          trí gương <code>k = i − L</code>! Ta sao chép ngay <code>Z[i] = Z[i − L]</code> trong{" "}
          <strong>O(1) với 0 phép so sánh ký tự</strong>.
        </li>
        <li>
          <strong>
            Trường hợp 3 (i ≤ R và Z[i − L] ≥ R − i + 1 — Chạm biên phải R):
          </strong>{" "}
          Ta chắc chắn khớp sẵn ít nhất <code>R − i + 1</code> ký tự bên trong Z-Box, nên khởi tạo{" "}
          <code>Z[i] = R − i + 1</code> và chỉ so sánh mở rộng từ vị trí <code>R + 1</code> trở
          đi!
        </li>
      </ul>
    </div>

    <p>
      <strong>Chứng minh độ phức tạp O(n + m):</strong> Biên phải <code>R</code> của Z-Box chỉ
      tăng chứ không bao giờ giảm, và mỗi lần vòng lặp <code>while</code> so sánh khớp đều làm{" "}
      <code>R</code> tăng thêm 1 (tối đa <code>|S|</code> lần). Mỗi vị trí <code>i</code> có tối đa
      1 phép so sánh dừng vòng lặp ⇒ tổng số phép so sánh ký tự luôn ≤ <code>2(|P| + |T|)</code>!
    </p>
  </div>
);

export default function ZAlgoPage() {
  const [activePreset, setActivePreset] = useState<ZAlgoPresetKey | "custom">("zboxPower");
  const [rawText, setRawText] = useState(Z_ALGO_PRESETS.zboxPower.text);
  const [rawPattern, setRawPattern] = useState(Z_ALGO_PRESETS.zboxPower.pattern);
  const [inputError, setInputError] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<ZAlgoStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speed, setSpeed] = useState(550);
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);

  const clearPlayback = useCallback(() => {
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
  }, []);

  const handleSelectPreset = (key: ZAlgoPresetKey) => {
    if (isAnimating) return;
    const preset = Z_ALGO_PRESETS[key];
    setActivePreset(key);
    setRawText(preset.text);
    setRawPattern(preset.pattern);
    setInputError(null);
    clearPlayback();
  };

  const handleInputChange = (field: "text" | "pattern", value: string) => {
    if (isAnimating) return;
    if (field === "text") setRawText(value);
    else setRawPattern(value);
    setActivePreset("custom");
    setInputError(null);
    if (timeline.length > 0) {
      clearPlayback();
    }
  };

  const buildTimeline = useCallback((): ZAlgoStep[] | null => {
    const validation = validateZAlgoInput(rawText, rawPattern);
    if (!validation.valid) {
      setInputError(validation.error ?? "Dữ liệu đầu vào không hợp lệ.");
      return null;
    }
    setInputError(null);
    const steps: ZAlgoStep[] = [];
    for (const step of generateZAlgoSteps(rawText, rawPattern)) {
      steps.push(step);
      if (steps.length >= Z_ALGO_MAX_STEPS) break;
    }
    return steps;
  }, [rawText, rawPattern]);

  useEffect(() => {
    if (!isAnimating || timeline.length === 0) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (currentStep < timeline.length - 1) {
      timer = setTimeout(() => setCurrentStep((prev) => prev + 1), speed);
    } else {
      timer = setTimeout(() => setIsAnimating(false), Math.min(speed, 350));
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

  const previewValidation = useMemo(
    () => validateZAlgoInput(rawText, rawPattern),
    [rawText, rawPattern]
  );

  const previewMeta = useMemo(() => {
    const tChars = previewValidation.textChars ?? Array.from(rawText.trim());
    const pChars = previewValidation.patternChars ?? Array.from(rawPattern.trim());
    const sep = previewValidation.sentinel ?? pickUnusedSentinel(pChars, tChars);
    const combined = [...pChars, sep, ...tChars];
    const naive =
      previewValidation.valid && previewValidation.textChars && previewValidation.patternChars
        ? countZAlgoNaiveComparisons(previewValidation.textChars, previewValidation.patternChars)
        : 0;
    return {
      textChars: tChars,
      patternChars: pChars,
      sentinel: sep,
      combinedChars: combined,
      naive,
    };
  }, [previewValidation, rawText, rawPattern]);

  const activeStep = timeline.length > 0 ? timeline[currentStep] : undefined;
  const isCompleted = timeline.length > 0 && currentStep >= timeline.length - 1;
  const isDone = activeStep?.phase === "DONE";

  const combinedChars = activeStep ? activeStep.combinedChars : previewMeta.combinedChars;
  const textChars = activeStep ? activeStep.textChars : previewMeta.textChars;
  const patternLen = activeStep ? activeStep.patternLen : previewMeta.patternChars.length;
  const sentinelIndex = activeStep ? activeStep.sentinelIndex : previewMeta.patternChars.length;
  const sentinel = activeStep ? activeStep.sentinel : previewMeta.sentinel;
  const zArray: (number | null)[] = activeStep
    ? activeStep.zArray
    : combinedChars.map((_, idx) => (idx === 0 ? 0 : null));

  const boxL = activeStep?.boxL ?? 0;
  const boxR = activeStep?.boxR ?? 0;
  const hasActiveBox = boxL > 0 && boxR >= boxL;
  const currentI = activeStep?.currentI ?? null;
  const mirrorIndex = activeStep?.mirrorIndex ?? null;
  const matches = useMemo(() => activeStep?.matches ?? [], [activeStep]);
  const zBoxExactCopies = activeStep?.zBoxExactCopies ?? 0;
  const zBoxClampedReuses = activeStep?.zBoxClampedReuses ?? 0;
  const explicitComparisons = activeStep?.explicitComparisons ?? 0;
  const naiveComparisons = activeStep?.naiveComparisons ?? previewMeta.naive;

  const matchedTextCellSet = useMemo(() => {
    const set = new Set<number>();
    for (const startIdx of matches) {
      for (let k = 0; k < patternLen; k++) {
        set.add(startIdx + k);
      }
    }
    return set;
  }, [matches, patternLen]);

  const matchStartSet = useMemo(() => new Set<number>(matches), [matches]);

  const currentMessage =
    activeStep?.message ??
    `Sẵn sàng. Nhập văn bản T và mẫu P rồi nhấn Bắt đầu để xem chuỗi ghép S = P + '${sentinel}' + T và Z-Box [L, R] hoạt động.`;

  const playLabel = isAnimating
    ? "Tạm dừng"
    : timeline.length === 0
      ? "Bắt đầu"
      : isCompleted
        ? "Chạy lại"
        : "Tiếp tục";

  const stripTrackWidth = Math.max(combinedChars.length, 1) * CELL_STRIDE;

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
                  <HankoSeal kanji="鏡" title="Z-Algorithm" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0]">
                    Lý thuyết Z-Algorithm (Z-Array &amp; Z-Box [L, R])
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
              <ZAlgoTheory />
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
          aria-label="Mở lý thuyết Z-Algorithm"
        >
          <BookOpen size={18} />
          <span>Lý thuyết</span>
        </button>
      </div>

      {/* HEADER */}
      <div className="flex items-center gap-3 mb-1.5">
        <HankoSeal kanji="鏡" title="Z関数 · Z-Algorithm" size="md" />
        <h1 className="text-3xl md:text-4xl font-extrabold text-center bg-linear-to-r from-[#faf5ec] via-[#e9c987] to-[#82b8c9] bg-clip-text text-transparent">
          Z-Algorithm (Z-Array &amp; Z-Box)
        </h1>
      </div>
      <p className="text-slate-400 text-sm mb-3 text-center">
        Ghép chuỗi <span className="font-mono text-[#e9c987]">S = P + &apos;{sentinel}&apos; + T</span>{" "}
        — Tái sử dụng gương <span className="font-mono text-fuchsia-300">Z[i − L]</span> trong{" "}
        <span className="font-mono text-[#82b8c9]">Z-Box [L, R]</span> · Độ phức tạp{" "}
        <span className="font-mono text-emerald-300">O(n + m)</span>
      </p>
      <KintsugiDivider className="w-56 mb-5" />

      {/* PRESET BAR */}
      <div className="jp-shoji-panel flex flex-wrap items-center justify-center gap-2 p-1.5 rounded-xl">
        {(Object.keys(Z_ALGO_PRESETS) as ZAlgoPresetKey[]).map((key) => {
          const preset = Z_ALGO_PRESETS[key];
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
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3 bg-slate-950/75 border border-slate-800 rounded-xl p-3.5">
              <label className="md:col-span-3 flex flex-col gap-1 text-xs text-slate-400">
                <span className="flex items-center justify-between">
                  <span>Văn bản T (tối đa {Z_ALGO_TEXT_MAX_LEN} ký tự)</span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {Array.from(rawText.trim()).length}/{Z_ALGO_TEXT_MAX_LEN}
                  </span>
                </span>
                <input
                  type="text"
                  maxLength={Z_ALGO_TEXT_MAX_LEN + 4}
                  value={rawText}
                  onChange={(e) => handleInputChange("text", e.target.value)}
                  disabled={isAnimating}
                  placeholder="AABXAABXCAABXAABXAY"
                  className="px-3.5 py-2 bg-slate-900 border border-[#d4a359]/35 rounded-lg text-sm md:text-base text-[#f4ece0] font-mono font-bold tracking-wider focus:outline-none focus:border-[#e9c987] disabled:opacity-60"
                />
              </label>

              <label className="md:col-span-2 flex flex-col gap-1 text-xs text-slate-400">
                <span className="flex items-center justify-between">
                  <span>Mẫu P (tối đa {Z_ALGO_PATTERN_MAX_LEN} ký tự)</span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {Array.from(rawPattern.trim()).length}/{Z_ALGO_PATTERN_MAX_LEN}
                  </span>
                </span>
                <input
                  type="text"
                  maxLength={Z_ALGO_PATTERN_MAX_LEN + 4}
                  value={rawPattern}
                  onChange={(e) => handleInputChange("pattern", e.target.value)}
                  disabled={isAnimating}
                  placeholder="AABXA"
                  className="px-3.5 py-2 bg-slate-900 border border-[#82b8c9]/40 rounded-lg text-sm md:text-base text-[#f4ece0] font-mono font-bold tracking-wider focus:outline-none focus:border-[#82b8c9] disabled:opacity-60"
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
              <div className="bg-slate-950/85 border border-[#d4a359]/35 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  Z-Box hiện tại [L, R]
                </span>
                <span className="font-mono text-base font-bold text-[#e9c987]">
                  {hasActiveBox ? `[${boxL}, ${boxR}]` : "[0, 0]"}
                </span>
              </div>

              <div className="bg-slate-950/85 border border-fuchsia-500/35 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  Tái sử dụng Z-Box O(1)
                </span>
                <span className="font-mono text-base font-bold text-fuchsia-300">
                  {zBoxExactCopies + zBoxClampedReuses}
                  <span className="text-[11px] text-slate-500 font-normal ml-1">
                    ({zBoxExactCopies} bản sao)
                  </span>
                </span>
              </div>

              <div className="bg-slate-950/85 border border-slate-800 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  So sánh Z-Algo vs Naive
                </span>
                <span className="font-mono text-base font-bold text-[#82b8c9]">
                  {explicitComparisons}
                  <span className="text-[11px] text-slate-500 font-normal ml-1">
                    / {naiveComparisons}
                  </span>
                </span>
              </div>

              <div className="bg-slate-950/85 border border-emerald-500/35 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  Khớp (Z[i] === {patternLen})
                </span>
                <span className="font-mono text-base font-bold text-emerald-400">
                  {matches.length}
                  <span className="text-[11px] text-slate-500 font-normal ml-1">vị trí</span>
                </span>
              </div>
            </div>

            {/* 1. UNIFIED S = P + $ + T STRIP WITH GLOWING [L, R] Z-BOX & ALIGNED Z[i] ROW */}
            <div className="bg-slate-950/90 border border-[#d4a359]/40 rounded-xl p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#e9c987]">
                  <BoxSelect size={14} className="text-[#d4a359]" />
                  <span>
                    Chuỗi ghép S = P + &apos;{sentinel}&apos; + T &amp; Mảng Z[i] trực tiếp bên dưới
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                  <span className="px-2 py-0.5 rounded bg-[#82b8c9]/15 border border-[#82b8c9]/40 text-[#82b8c9]">
                    P: 0..{Math.max(0, patternLen - 1)}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#c93b32]/15 border border-[#e05246]/40 text-[#e05246]">
                    {sentinel}: {sentinelIndex}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                    T: {sentinelIndex + 1}..{Math.max(sentinelIndex + 1, combinedChars.length - 1)}
                  </span>
                </div>
              </div>

              {/* Mirror Reuse Live Callout */}
              {(activeStep?.phase === "BOX_COPY_EXACT" ||
                activeStep?.phase === "BOX_CLAMP_START") &&
                currentI !== null &&
                mirrorIndex !== null && (
                  <div className="px-3 py-2 rounded-lg bg-fuchsia-500/15 border border-fuchsia-400/50 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-fuchsia-100">
                    <div className="flex items-center gap-2">
                      <Copy size={14} className="text-fuchsia-300 shrink-0" />
                      <span>
                        {activeStep.phase === "BOX_COPY_EXACT"
                          ? `Sao chép gương O(1): Z[${currentI}] ← Z[i − L] = Z[${mirrorIndex}] = ${zArray[currentI]}`
                          : `Chạm biên R: Z[${mirrorIndex}] ≥ R − i + 1 = ${boxR - currentI + 1} ⇒ gán sẵn Z[${currentI}] = ${boxR - currentI + 1} rồi mở rộng`}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-slate-950/70 text-fuchsia-200 text-[11px]">
                      i − L = {currentI} − {boxL} = {mirrorIndex}
                    </span>
                  </div>
                )}

              {/* Scrollable Unified Strip */}
              <div className="overflow-x-auto pb-2 custom-scrollbar">
                <div
                  className="inline-flex flex-col gap-1.5"
                  style={{ minWidth: `${stripTrackWidth + 72}px` }}
                >
                  {/* GLOWING [L, R] Z-BOX BRACKET TRACK */}
                  <div className="flex items-end">
                    <div className="w-16 shrink-0 text-[10px] font-mono uppercase text-[#d4a359] pr-2 text-right font-semibold">
                      Z-Box
                    </div>
                    <div className="relative h-8" style={{ width: `${stripTrackWidth}px` }}>
                      {hasActiveBox ? (
                        <motion.div
                          initial={false}
                          animate={{
                            x: boxL * CELL_STRIDE,
                            width: (boxR - boxL + 1) * CELL_STRIDE - CELL_GAP,
                          }}
                          transition={{ type: "spring", stiffness: 360, damping: 30 }}
                          className="absolute bottom-0 h-7 rounded-t-lg border-t-2 border-x-2 border-[#e9c987] bg-linear-to-b from-[#d4a359]/30 to-[#d4a359]/5 shadow-[0_0_16px_rgba(212,163,89,0.35)] flex items-center justify-center overflow-hidden"
                        >
                          <span className="font-mono text-[10px] font-extrabold text-[#faf5ec] whitespace-nowrap px-1.5">
                            {boxR - boxL >= 2 ? `Z-Box [${boxL}, ${boxR}]` : `[${boxL},${boxR}]`}
                          </span>
                        </motion.div>
                      ) : (
                        <div className="h-full flex items-center text-[11px] font-mono text-slate-600 italic pl-1">
                          Z-Box [0, 0] (chưa mở rộng)
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Pointer / Mirror Badge Row */}
                  <div className="flex items-end">
                    <div className="w-16 shrink-0 text-[10px] font-mono uppercase text-slate-500 pr-2 text-right">
                      Con trỏ
                    </div>
                    <div className="flex items-center" style={{ gap: `${CELL_GAP}px` }}>
                      {combinedChars.map((_, idx) => {
                        const isI = currentI === idx;
                        const isMirror = mirrorIndex === idx;
                        const isPrefixCmp = activeStep?.prefixCompareIdx === idx;
                        const isTargetCmp = activeStep?.targetCompareIdx === idx;

                        return (
                          <div
                            key={`z-ptr-${idx}`}
                            style={{ width: `${CELL_WIDTH}px` }}
                            className="h-5 flex items-center justify-center font-mono text-[10px] font-bold"
                          >
                            {isI ? (
                              <span className="px-1.5 rounded bg-amber-400 text-slate-950 shadow">
                                i
                              </span>
                            ) : isMirror ? (
                              <span className="px-1 rounded bg-fuchsia-500/30 text-fuchsia-200 border border-fuchsia-400/70">
                                i−L
                              </span>
                            ) : isPrefixCmp ? (
                              <span className="px-1 rounded bg-sky-500/25 text-sky-200 border border-sky-400/60">
                                k
                              </span>
                            ) : isTargetCmp ? (
                              <span className="px-1 rounded bg-[#d4a359]/25 text-[#e9c987] border border-[#d4a359]/60">
                                i+k
                              </span>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Index of S Row */}
                  <div className="flex items-center">
                    <div className="w-16 shrink-0 text-[10px] font-mono uppercase text-slate-500 pr-2 text-right">
                      idx S
                    </div>
                    <div className="flex items-center" style={{ gap: `${CELL_GAP}px` }}>
                      {combinedChars.map((_, idx) => {
                        const isMatchCell =
                          idx > sentinelIndex && zArray[idx] === patternLen && patternLen > 0;
                        return (
                          <div
                            key={`z-sidx-${idx}`}
                            style={{ width: `${CELL_WIDTH}px` }}
                            className={`text-center font-mono text-[10px] ${
                              isMatchCell
                                ? "text-emerald-400 font-bold"
                                : idx === sentinelIndex
                                  ? "text-[#e05246] font-bold"
                                  : idx < sentinelIndex
                                    ? "text-[#82b8c9]/80"
                                    : "text-slate-500"
                            }`}
                          >
                            {idx}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Character Row S[0..len-1] */}
                  <div className="flex items-center">
                    <div className="w-16 shrink-0 text-xs font-mono font-bold text-[#e9c987] pr-2 text-right">
                      S[idx]
                    </div>
                    <div className="flex items-center" style={{ gap: `${CELL_GAP}px` }}>
                      {combinedChars.map((ch, idx) => {
                        const isSentinel = idx === sentinelIndex;
                        const isPatternPart = idx < sentinelIndex;
                        const inBox = hasActiveBox && idx >= boxL && idx <= boxR;
                        const isI = currentI === idx;
                        const isMirror = mirrorIndex === idx;
                        const isCmpCell =
                          activeStep?.prefixCompareIdx === idx ||
                          activeStep?.targetCompareIdx === idx;
                        const isMatchCmp = isCmpCell && activeStep?.compareResult === "MATCH";
                        const isMismatchCmp =
                          isCmpCell && activeStep?.compareResult === "MISMATCH";
                        const isFullMatchStart =
                          idx > sentinelIndex && zArray[idx] === patternLen && patternLen > 0;

                        let cellCls = isPatternPart
                          ? "bg-slate-900 border-[#82b8c9]/40 text-[#cde4ec]"
                          : "bg-slate-900 border-slate-700 text-[#f4ece0]";

                        if (isSentinel) {
                          cellCls =
                            "bg-[#c93b32]/20 border-[#e05246]/70 text-[#ff9b93] font-extrabold";
                        }
                        if (inBox && !isSentinel) {
                          cellCls = "bg-[#d4a359]/15 border-[#d4a359]/65 text-[#faf5ec]";
                        }
                        if (isFullMatchStart) {
                          cellCls = "bg-emerald-500/20 border-emerald-400/70 text-emerald-100";
                        }
                        if (isMirror) {
                          cellCls =
                            "bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-100 ring-2 ring-fuchsia-400/70";
                        }
                        if (isMatchCmp) {
                          cellCls =
                            "bg-emerald-500/30 border-emerald-400 text-emerald-50 ring-2 ring-emerald-400/75";
                        } else if (isMismatchCmp) {
                          cellCls =
                            "bg-[#c93b32]/35 border-[#e05246] text-red-100 ring-2 ring-[#e05246]/75";
                        } else if (isI && activeStep?.phase === "MATCH_FOUND") {
                          cellCls =
                            "bg-emerald-500/35 border-emerald-400 text-emerald-50 ring-2 ring-emerald-400";
                        } else if (isI) {
                          cellCls =
                            "bg-amber-500/25 border-amber-400 text-amber-100 ring-2 ring-amber-400/70";
                        }

                        return (
                          <div
                            key={`z-ch-${idx}`}
                            style={{ width: `${CELL_WIDTH}px` }}
                            className={`h-9 rounded-md border flex items-center justify-center font-mono font-bold text-sm transition-colors ${cellCls}`}
                          >
                            {ch === " " ? "␣" : ch}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* ALIGNED Z[i] ARRAY ROW DIRECTLY UNDERNEATH */}
                  <div className="flex items-center">
                    <div className="w-16 shrink-0 text-xs font-mono font-bold text-emerald-300 pr-2 text-right">
                      Z[idx]
                    </div>
                    <div className="flex items-center" style={{ gap: `${CELL_GAP}px` }}>
                      {zArray.map((val, idx) => {
                        const isI = currentI === idx;
                        const isMirror = mirrorIndex === idx;
                        const isExactMatch =
                          idx > sentinelIndex && val !== null && val === patternLen && patternLen > 0;

                        let zCls =
                          val === null
                            ? "bg-slate-900/50 border-slate-800 text-slate-600"
                            : "bg-slate-900 border-slate-700 text-slate-200";

                        if (idx === 0) {
                          zCls = "bg-slate-900/60 border-slate-800 text-slate-500";
                        } else if (isExactMatch) {
                          zCls =
                            "bg-emerald-500/30 border-emerald-400 text-emerald-100 ring-2 ring-emerald-400/75 font-extrabold";
                        } else if (isMirror) {
                          zCls =
                            "bg-fuchsia-500/30 border-fuchsia-400 text-fuchsia-100 ring-2 ring-fuchsia-400/80 font-extrabold";
                        } else if (isI && activeStep?.phase === "BOX_COPY_EXACT") {
                          zCls =
                            "bg-fuchsia-500/20 border-fuchsia-300 text-fuchsia-100 ring-2 ring-fuchsia-400/70";
                        } else if (isI) {
                          zCls =
                            "bg-amber-500/20 border-amber-400 text-amber-100 ring-1 ring-amber-400/70";
                        } else if (val !== null && val > 0) {
                          zCls = "bg-slate-900 border-[#d4a359]/35 text-[#e9c987]";
                        }

                        return (
                          <div
                            key={`z-val-${idx}`}
                            style={{ width: `${CELL_WIDTH}px` }}
                            className={`h-9 rounded-md border flex items-center justify-center font-mono font-bold text-sm transition-all ${zCls}`}
                          >
                            {idx === 0 ? "0" : val === null ? "·" : val}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Mapped Text Index Row (under T portion only) */}
                  <div className="flex items-center">
                    <div className="w-16 shrink-0 text-[10px] font-mono uppercase text-slate-500 pr-2 text-right">
                      idx T
                    </div>
                    <div className="flex items-center" style={{ gap: `${CELL_GAP}px` }}>
                      {combinedChars.map((_, idx) => {
                        const tIdx = idx > sentinelIndex ? idx - sentinelIndex - 1 : null;
                        const isMatch = tIdx !== null && matchStartSet.has(tIdx);
                        return (
                          <div
                            key={`z-tidx-${idx}`}
                            style={{ width: `${CELL_WIDTH}px` }}
                            className={`text-center font-mono text-[10px] ${
                              isMatch
                                ? "text-emerald-400 font-extrabold"
                                : tIdx !== null
                                  ? "text-slate-500"
                                  : "text-slate-700"
                            }`}
                          >
                            {tIdx !== null ? tIdx : "—"}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. MATCH POSITIONS MAPPED BACK TO ORIGINAL TEXT T */}
            <div className="bg-slate-950/85 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  <Sparkles size={14} />
                  <span>Ánh xạ kết quả về văn bản gốc T (textIndex = i − m − 1)</span>
                </div>
                {isDone && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-300">
                    <CheckCircle2 size={14} />
                    <span>Hoàn tất tuyến tính O(n + m)</span>
                  </span>
                )}
              </div>

              {/* Compact Original Text T Highlight Strip */}
              <div className="overflow-x-auto pb-1 custom-scrollbar">
                <div className="inline-flex items-center gap-1">
                  {textChars.map((ch, tIdx) => {
                    const isMatchStart = matchStartSet.has(tIdx);
                    const inMatchedSpan = matchedTextCellSet.has(tIdx);
                    const isLatestStart = activeStep?.latestMatchTextIndex === tIdx;

                    return (
                      <div key={`orig-t-${tIdx}`} className="flex flex-col items-center gap-0.5">
                        <span
                          className={`text-[9px] font-mono ${
                            isMatchStart ? "text-emerald-400 font-bold" : "text-slate-600"
                          }`}
                        >
                          {tIdx}
                        </span>
                        <div
                          className={`w-7 h-7 rounded border flex items-center justify-center font-mono text-xs font-bold transition-colors ${
                            isLatestStart
                              ? "bg-emerald-500/35 border-emerald-300 text-emerald-50 ring-2 ring-emerald-400"
                              : isMatchStart
                                ? "bg-emerald-500/25 border-emerald-400 text-emerald-100"
                                : inMatchedSpan
                                  ? "bg-emerald-950/60 border-emerald-500/45 text-emerald-200"
                                  : "bg-slate-900 border-slate-800 text-slate-400"
                          }`}
                        >
                          {ch === " " ? "␣" : ch}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Mapped Match Badges */}
              <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
                <span className="text-slate-400 font-semibold">Vị trí khớp trong T:</span>
                {matches.length === 0 ? (
                  <span className="font-mono text-slate-500 italic">
                    {isDone ? "Không tìm thấy (0 khớp)" : "Chưa có vị trí khớp"}
                  </span>
                ) : (
                  matches.map((tIdx) => {
                    const sIdx = tIdx + patternLen + 1;
                    return (
                      <span
                        key={`z-m-${tIdx}`}
                        className={`px-2.5 py-0.5 rounded-full font-mono font-bold border ${
                          activeStep?.latestMatchTextIndex === tIdx
                            ? "bg-emerald-500/30 border-emerald-400 text-emerald-100 ring-1 ring-emerald-400/70"
                            : "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                        }`}
                      >
                        T[{tIdx}] <span className="text-emerald-400/70 font-normal">(Z[{sIdx}]={patternLen})</span>
                      </span>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* STATUS MESSAGE BAR */}
          <div
            className={`bg-slate-900 border-l-4 ${
              inputError
                ? "border-red-500"
                : activeStep?.phase === "MATCH_FOUND" || isDone
                  ? "border-emerald-400"
                  : activeStep?.phase === "BOX_COPY_EXACT" ||
                      activeStep?.phase === "BOX_CLAMP_START"
                    ? "border-fuchsia-400"
                    : activeStep?.compareResult === "MISMATCH"
                      ? "border-[#e05246]"
                      : "border-[#d4a359]"
            } p-4 rounded-r-xl shadow-lg flex items-center justify-between gap-3`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <Activity
                size={18}
                className={
                  inputError
                    ? "text-red-400 shrink-0"
                    : activeStep?.phase === "MATCH_FOUND" || isDone
                      ? "text-emerald-400 shrink-0"
                      : activeStep?.phase === "BOX_COPY_EXACT" ||
                          activeStep?.phase === "BOX_CLAMP_START"
                        ? "text-fuchsia-300 shrink-0"
                        : activeStep?.compareResult === "MISMATCH"
                          ? "text-[#e05246] shrink-0"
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
                Z-Box · O(n+m)
              </span>
            </div>
            <div className="p-4 bg-[#161214] overflow-x-auto max-h-[75vh] overflow-y-auto custom-scrollbar">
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
                        <td className="w-6 text-right pr-3 py-0.5 text-slate-600 border-r border-slate-700/50 select-none">
                          {i + 1}
                        </td>
                        <td
                          className={`pl-3 py-0.5 whitespace-pre ${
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
