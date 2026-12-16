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
  CornerDownRight,
  Layers,
  Search,
  Sparkles,
} from "lucide-react";
import { HankoSeal, KintsugiDivider } from "@/components/JapaneseDecor";
import {
  KMP_MAX_STEPS,
  KMP_PATTERN_MAX_LEN,
  KMP_PRESETS,
  KMP_TEXT_MAX_LEN,
  KmpPresetKey,
  KmpStep,
  countNaiveComparisons,
  generateKmpSteps,
  validateKmpInput,
} from "@/lib/string/kmpLogic";
import { kmpSnippets } from "@/lib/string/kmpCode";

const CODE_LINES = kmpSnippets.javascript.split("\n");
const CELL_WIDTH = 36;
const CELL_GAP = 4;
const CELL_STRIDE = CELL_WIDTH + CELL_GAP;

const KmpTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong>Thuật toán KMP (Knuth–Morris–Pratt, 1977)</strong> là thuật toán tìm kiếm chuỗi mẫu
      kinh điển đạt độ phức tạp tuyến tính tuyệt đối <code>O(n + m)</code> ngay cả trong trường hợp
      xấu nhất. Điểm đột phá của KMP là con trỏ <code>i</code> duyệt trên văn bản <code>T</code>{" "}
      <strong>không bao giờ lùi lại</strong>.
    </p>

    <div className="bg-slate-950/90 border border-[#d4a359]/30 rounded-xl p-3.5 font-mono text-xs md:text-sm text-[#e9c987] space-y-1.5">
      <div>Giai đoạn 1: Xây mảng LPS (π) của mẫu P — O(m)</div>
      <div className="text-slate-300">
        lps[k] = độ dài tiền tố thực sự dài nhất của P[0..k] đồng thời là hậu tố của P[0..k]
      </div>
      <div className="text-emerald-300">
        Giai đoạn 2: Khi lệch T[i] ≠ P[j] (j &gt; 0) ⇒ nhảy j = lps[j − 1], giữ nguyên i!
      </div>
    </div>

    <div className="space-y-2">
      <h3 className="text-base font-bold text-[#f4ece0]">
        Tại sao KMP không cần so sánh lại các ký tự đã khớp?
      </h3>
      <p>
        Nếu <code>P[0..j−1]</code> vừa khớp với <code>T[i−j..i−1]</code> rồi bị lệch tại{" "}
        <code>T[i] ≠ P[j]</code>, ta biết chắc hậu tố dài <code>k = lps[j−1]</code> của đoạn vừa
        khớp cũng chính là tiền tố <code>P[0..k−1]</code>. Do đó ta có thể trượt thẳng mẫu{" "}
        <code>P</code> sang phải <code>j − k</code> ô và so sánh tiếp ngay tại <code>P[k]</code> với{" "}
        <code>T[i]</code> mà không bỏ sót bất kỳ vị trí khớp hợp lệ nào.
      </p>
    </div>

    <ul className="list-disc pl-5 space-y-1.5">
      <li>
        <strong>Tìm đủ khớp chồng lấp (Overlapping Matches):</strong> Khi <code>j === m</code> (khớp
        trọn mẫu tại <code>i − m</code>), KMP không đặt <code>j = 0</code> mà gán{" "}
        <code>j = lps[m − 1]</code>. Ví dụ với <code>T = &quot;AAAAAA&quot;</code>,{" "}
        <code>P = &quot;AAA&quot;</code>, <code>lps = [0, 1, 2]</code> nên tìm trọn 4 vị trí{" "}
        <code>[0, 1, 2, 3]</code>.
      </li>
      <li>
        <strong>Phân tích độ phức tạp (Amortized Analysis):</strong> Mỗi bước tăng <code>j</code>{" "}
        diễn ra cùng lúc với việc tăng <code>i</code> (tối đa <code>n</code> lần). Mỗi lần lùi{" "}
        <code>j = lps[j−1]</code> đều giảm nghiêm ngặt <code>j</code> (tối đa tổng cộng{" "}
        <code>n</code> lần). Vậy tổng số bước tìm kiếm ≤ <code>2n</code> ⇒ <code>O(n + m)</code> thời
        gian và <code>O(m)</code> bộ nhớ.
      </li>
      <li>
        <strong>So sánh với Brute-Force:</strong> Brute-Force tốn tới <code>O(n · m)</code> trên các
        chuỗi lặp như <code>T = &quot;ABABAB...&quot;</code>, <code>P = &quot;ABABAC&quot;</code>, còn
        KMP luôn giữ số phép so sánh ở mức tuyến tính.
      </li>
    </ul>
  </div>
);

export default function KmpPage() {
  const [activePreset, setActivePreset] = useState<KmpPresetKey | "custom">("classic");
  const [rawText, setRawText] = useState(KMP_PRESETS.classic.text);
  const [rawPattern, setRawPattern] = useState(KMP_PRESETS.classic.pattern);
  const [inputError, setInputError] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<KmpStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speed, setSpeed] = useState(550);
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);

  const clearPlayback = useCallback(() => {
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
  }, []);

  const handleSelectPreset = (key: KmpPresetKey) => {
    if (isAnimating) return;
    const preset = KMP_PRESETS[key];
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

  const buildTimeline = useCallback((): KmpStep[] | null => {
    const validation = validateKmpInput(rawText, rawPattern);
    if (!validation.valid) {
      setInputError(validation.error ?? "Dữ liệu đầu vào không hợp lệ.");
      return null;
    }
    setInputError(null);
    const steps: KmpStep[] = [];
    for (const step of generateKmpSteps(rawText, rawPattern)) {
      steps.push(step);
      if (steps.length >= KMP_MAX_STEPS) break;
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
    () => validateKmpInput(rawText, rawPattern),
    [rawText, rawPattern]
  );

  const previewTextChars = useMemo(
    () => previewValidation.textChars ?? Array.from(rawText.trim()),
    [previewValidation.textChars, rawText]
  );

  const previewPatternChars = useMemo(
    () => previewValidation.patternChars ?? Array.from(rawPattern.trim()),
    [previewValidation.patternChars, rawPattern]
  );

  const previewNaiveComparisons = useMemo(
    () =>
      previewValidation.valid && previewValidation.textChars && previewValidation.patternChars
        ? countNaiveComparisons(previewValidation.textChars, previewValidation.patternChars)
        : 0,
    [previewValidation]
  );

  const activeStep = timeline.length > 0 ? timeline[currentStep] : undefined;
  const isCompleted = timeline.length > 0 && currentStep >= timeline.length - 1;
  const isDone = activeStep?.phase === "DONE";
  const isLpsStage = activeStep?.stage === "LPS";

  const displayTextChars = activeStep ? activeStep.textChars : previewTextChars;
  const displayPatternChars = activeStep ? activeStep.patternChars : previewPatternChars;
  const displayLps: (number | null)[] = activeStep
    ? activeStep.lps
    : new Array<number | null>(displayPatternChars.length).fill(null);

  const matches = useMemo(() => activeStep?.matches ?? [], [activeStep]);
  const naiveComparisons = activeStep?.naiveComparisons ?? previewNaiveComparisons;
  const searchComparisons = activeStep?.searchComparisons ?? 0;
  const lpsComparisons = activeStep?.lpsComparisons ?? 0;
  const totalComparisons = activeStep?.totalComparisons ?? 0;
  const shift = activeStep?.shift ?? 0;

  const matchedTextCellSet = useMemo(() => {
    const set = new Set<number>();
    const m = displayPatternChars.length;
    for (const startIdx of matches) {
      for (let offset = 0; offset < m; offset++) {
        set.add(startIdx + offset);
      }
    }
    return set;
  }, [matches, displayPatternChars.length]);

  const matchStartSet = useMemo(() => new Set<number>(matches), [matches]);

  const currentMessage =
    activeStep?.message ??
    `Sẵn sàng. Nhập văn bản T (tối đa ${KMP_TEXT_MAX_LEN} ký tự) và mẫu P (tối đa ${KMP_PATTERN_MAX_LEN} ký tự) rồi nhấn Bắt đầu để xem 2 giai đoạn KMP.`;

  const playLabel = isAnimating
    ? "Tạm dừng"
    : timeline.length === 0
      ? "Bắt đầu"
      : isCompleted
        ? "Chạy lại"
        : "Tiếp tục";

  const stageLabel = !activeStep
    ? "Chờ chạy"
    : activeStep.stage === "LPS"
      ? "Pha 1 · Xây LPS"
      : activeStep.stage === "SEARCH"
        ? "Pha 2 · Tìm kiếm"
        : activeStep.stage === "DONE"
          ? "Hoàn tất"
          : "Lỗi";

  const totalCols = Math.max(displayTextChars.length, shift + displayPatternChars.length, 1);
  const trackMinWidth = totalCols * CELL_STRIDE;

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
                  <HankoSeal kanji="文" title="KMP Algorithm" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0]">
                    Lý thuyết Thuật toán KMP (Knuth–Morris–Pratt)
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
              <KmpTheory />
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
          aria-label="Mở lý thuyết KMP"
        >
          <BookOpen size={18} />
          <span>Lý thuyết</span>
        </button>
      </div>

      {/* HEADER */}
      <div className="flex items-center gap-3 mb-1.5">
        <HankoSeal kanji="文" title="文字列探索 · KMP" size="md" />
        <h1 className="text-3xl md:text-4xl font-extrabold text-center bg-linear-to-r from-[#faf5ec] via-[#e9c987] to-[#82b8c9] bg-clip-text text-transparent">
          KMP Algorithm (Knuth–Morris–Pratt)
        </h1>
      </div>
      <p className="text-slate-400 text-sm mb-3 text-center">
        Tìm chuỗi mẫu bằng Hàm Tiền Tố{" "}
        <span className="font-mono text-[#e9c987]">LPS (π)</span> — Không bao giờ lùi con trỏ{" "}
        <span className="font-mono text-[#82b8c9]">i</span> · Độ phức tạp tuyến tính{" "}
        <span className="font-mono text-emerald-300">O(n + m)</span>
      </p>
      <KintsugiDivider className="w-56 mb-5" />

      {/* PRESET BAR */}
      <div className="jp-shoji-panel flex flex-wrap items-center justify-center gap-2 p-1.5 rounded-xl">
        {(Object.keys(KMP_PRESETS) as KmpPresetKey[]).map((key) => {
          const preset = KMP_PRESETS[key];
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
                  <span>Văn bản T (tối đa {KMP_TEXT_MAX_LEN} ký tự)</span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {Array.from(rawText.trim()).length}/{KMP_TEXT_MAX_LEN}
                  </span>
                </span>
                <input
                  type="text"
                  maxLength={KMP_TEXT_MAX_LEN + 4}
                  value={rawText}
                  onChange={(e) => handleInputChange("text", e.target.value)}
                  disabled={isAnimating}
                  placeholder="ABABDABACDABABCABAB"
                  className="px-3.5 py-2 bg-slate-900 border border-[#d4a359]/35 rounded-lg text-sm md:text-base text-[#f4ece0] font-mono font-bold tracking-wider focus:outline-none focus:border-[#e9c987] disabled:opacity-60"
                />
              </label>

              <label className="md:col-span-2 flex flex-col gap-1 text-xs text-slate-400">
                <span className="flex items-center justify-between">
                  <span>Mẫu cần tìm P (tối đa {KMP_PATTERN_MAX_LEN} ký tự)</span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {Array.from(rawPattern.trim()).length}/{KMP_PATTERN_MAX_LEN}
                  </span>
                </span>
                <input
                  type="text"
                  maxLength={KMP_PATTERN_MAX_LEN + 4}
                  value={rawPattern}
                  onChange={(e) => handleInputChange("pattern", e.target.value)}
                  disabled={isAnimating}
                  placeholder="ABABCABAB"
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
              <div className="bg-slate-950/85 border border-[#d4a359]/30 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  Giai đoạn hiện tại
                </span>
                <span className="font-mono text-sm font-bold text-[#e9c987]">
                  {stageLabel}
                </span>
              </div>

              <div className="bg-slate-950/85 border border-emerald-500/30 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  Vị trí khớp tìm thấy
                </span>
                <span className="font-mono text-base font-bold text-emerald-400">
                  {matches.length}
                  <span className="text-[11px] text-slate-500 font-normal ml-1.5">
                    vị trí
                  </span>
                </span>
              </div>

              <div className="bg-slate-950/85 border border-slate-800 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  So sánh KMP (LPS + Tìm)
                </span>
                <span className="font-mono text-base font-bold text-[#82b8c9]">
                  {totalComparisons}
                  <span className="text-[11px] text-slate-500 font-normal ml-1">
                    ({lpsComparisons}+{searchComparisons})
                  </span>
                </span>
              </div>

              <div className="bg-slate-950/85 border border-slate-800 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  So sánh Brute-Force
                </span>
                <span className="font-mono text-base font-bold text-[#e05246]">
                  {naiveComparisons}
                  {isDone && naiveComparisons > 0 && searchComparisons < naiveComparisons && (
                    <span className="text-[11px] text-emerald-400 font-normal ml-1">
                      (−{Math.round(((naiveComparisons - searchComparisons) / naiveComparisons) * 100)}%)
                    </span>
                  )}
                </span>
              </div>
            </div>

            {/* PHASE 1: LPS BUILDER SPOTLIGHT */}
            <div
              className={`rounded-xl border p-4 space-y-3 transition-all ${
                isLpsStage
                  ? "bg-slate-950/95 border-[#d4a359]/60 ring-1 ring-[#d4a359]/30"
                  : "bg-slate-950/75 border-slate-800"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#e9c987]">
                  <Layers size={14} className="text-[#d4a359]" />
                  <span>Giai đoạn 1 · Xây dựng bảng LPS (Prefix Function π)</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-mono">
                  {activeStep?.stage === "LPS" && activeStep.lpsLen !== null && (
                    <span className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-400/40 text-sky-300">
                      len = {activeStep.lpsLen}
                    </span>
                  )}
                  {activeStep?.stage === "LPS" && activeStep.lpsI !== null && (
                    <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-300">
                      i = {activeStep.lpsI}
                    </span>
                  )}
                  {activeStep && activeStep.stage !== "LPS" && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-300">
                      ✓ Đã xây xong
                    </span>
                  )}
                </div>
              </div>

              {/* Pattern + LPS aligned grid */}
              <div className="overflow-x-auto pb-1 custom-scrollbar">
                <div className="inline-flex flex-col gap-1.5 min-w-max">
                  {/* Phase 1 Pointer Row */}
                  <div className="flex items-end" style={{ gap: `${CELL_GAP}px` }}>
                    <div className="w-16 shrink-0 text-[10px] font-mono uppercase text-slate-500 pr-2 text-right">
                      Con trỏ
                    </div>
                    {displayPatternChars.map((_, idx) => {
                      const isCompareI = isLpsStage && activeStep?.lpsCompareI === idx;
                      const isCompareLen = isLpsStage && activeStep?.lpsCompareLen === idx;
                      const isNextI =
                        isLpsStage &&
                        activeStep?.lpsCompareI === null &&
                        activeStep?.lpsI === idx;
                      const isNextLen =
                        isLpsStage &&
                        activeStep?.lpsCompareLen === null &&
                        activeStep?.lpsLen === idx;

                      return (
                        <div
                          key={`lps-ptr-${idx}`}
                          style={{ width: `${CELL_WIDTH}px` }}
                          className="h-5 flex items-center justify-center gap-0.5 font-mono text-[10px] font-bold"
                        >
                          {(isCompareLen || isNextLen) && (
                            <span className="px-1 rounded bg-sky-500/25 text-sky-300 border border-sky-400/50">
                              len
                            </span>
                          )}
                          {(isCompareI || isNextI) && (
                            <span className="px-1 rounded bg-amber-500/25 text-amber-200 border border-amber-400/50">
                              i
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Index Row */}
                  <div className="flex items-center" style={{ gap: `${CELL_GAP}px` }}>
                    <div className="w-16 shrink-0 text-[10px] font-mono uppercase text-slate-500 pr-2 text-right">
                      Chỉ số k
                    </div>
                    {displayPatternChars.map((_, idx) => (
                      <div
                        key={`lps-idx-${idx}`}
                        style={{ width: `${CELL_WIDTH}px` }}
                        className="text-center font-mono text-[10px] text-slate-500"
                      >
                        {idx}
                      </div>
                    ))}
                  </div>

                  {/* Pattern Row */}
                  <div className="flex items-center" style={{ gap: `${CELL_GAP}px` }}>
                    <div className="w-16 shrink-0 text-xs font-mono font-bold text-[#82b8c9] pr-2 text-right">
                      P[k]
                    </div>
                    {displayPatternChars.map((ch, idx) => {
                      const isCompareI = isLpsStage && activeStep?.lpsCompareI === idx;
                      const isCompareLen = isLpsStage && activeStep?.lpsCompareLen === idx;
                      const isMatchComp =
                        (isCompareI || isCompareLen) && activeStep?.compareResult === "MATCH";
                      const isMismatchComp =
                        (isCompareI || isCompareLen) && activeStep?.compareResult === "MISMATCH";
                      const inPrefix =
                        isLpsStage &&
                        activeStep?.phase === "LPS_MATCH" &&
                        idx < activeStep.matchedPrefixLen;

                      let cellCls = "bg-slate-900 border-slate-700 text-[#f4ece0]";
                      if (isMatchComp) {
                        cellCls =
                          "bg-emerald-500/25 border-emerald-400 text-emerald-100 ring-1 ring-emerald-400/60";
                      } else if (isMismatchComp) {
                        cellCls =
                          "bg-[#c93b32]/25 border-[#e05246] text-red-100 ring-1 ring-[#e05246]/60";
                      } else if (inPrefix) {
                        cellCls = "bg-sky-500/15 border-sky-400/50 text-sky-100";
                      }

                      return (
                        <div
                          key={`lps-p-${idx}`}
                          style={{ width: `${CELL_WIDTH}px` }}
                          className={`h-9 rounded-md border flex items-center justify-center font-mono font-bold text-sm transition-colors ${cellCls}`}
                        >
                          {ch === " " ? "␣" : ch}
                        </div>
                      );
                    })}
                  </div>

                  {/* LPS Value Row */}
                  <div className="flex items-center" style={{ gap: `${CELL_GAP}px` }}>
                    <div className="w-16 shrink-0 text-xs font-mono font-bold text-[#e9c987] pr-2 text-right">
                      lps[k]
                    </div>
                    {displayLps.map((val, idx) => {
                      const isLookup = activeStep?.lpsHighlightIndex === idx;
                      const isJumpSource =
                        activeStep?.jumpInfo?.lpsLookupIndex === idx;

                      let valCls =
                        val === null
                          ? "bg-slate-900/50 border-slate-800 text-slate-600"
                          : "bg-slate-900 border-[#d4a359]/30 text-[#e9c987]";
                      if (isJumpSource) {
                        valCls =
                          "bg-[#d4a359]/30 border-[#e9c987] text-[#faf5ec] ring-2 ring-[#e9c987]/70 scale-105";
                      } else if (isLookup && isLpsStage) {
                        valCls =
                          "bg-emerald-500/25 border-emerald-400 text-emerald-100 ring-1 ring-emerald-400/60";
                      }

                      return (
                        <div
                          key={`lps-val-${idx}`}
                          style={{ width: `${CELL_WIDTH}px` }}
                          className={`h-9 rounded-md border flex items-center justify-center font-mono font-extrabold text-sm transition-all ${valCls}`}
                        >
                          {val === null ? "·" : val}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* PHASE 2: TEXT & SLIDING PATTERN ALIGNMENT */}
            <div
              className={`rounded-xl border p-4 space-y-3.5 transition-all ${
                activeStep?.stage === "SEARCH" || isDone
                  ? "bg-slate-950/95 border-[#82b8c9]/55 ring-1 ring-[#82b8c9]/25"
                  : "bg-slate-950/75 border-slate-800"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#82b8c9]">
                  <Search size={14} className="text-[#82b8c9]" />
                  <span>Giai đoạn 2 · So khớp văn bản T &amp; Mẫu trượt P (Shift = i − j)</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-mono">
                  {activeStep?.stage === "SEARCH" && activeStep.textIndex !== null && (
                    <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-200">
                      i = {activeStep.textIndex}
                    </span>
                  )}
                  {activeStep?.stage === "SEARCH" && activeStep.patternIndex !== null && (
                    <span className="px-2 py-0.5 rounded bg-[#82b8c9]/15 border border-[#82b8c9]/40 text-[#82b8c9]">
                      j = {activeStep.patternIndex}
                    </span>
                  )}
                  {activeStep?.stage === "SEARCH" && (
                    <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                      shift = {shift}
                    </span>
                  )}
                </div>
              </div>

              {/* Live Jump Banner */}
              {activeStep?.jumpInfo && (
                <div
                  className={`px-3 py-2 rounded-lg border flex flex-wrap items-center justify-between gap-2 text-xs font-mono ${
                    activeStep.jumpInfo.reason === "MATCH_CONTINUE"
                      ? "bg-emerald-500/15 border-emerald-400/50 text-emerald-100"
                      : "bg-[#d4a359]/15 border-[#d4a359]/55 text-[#f4ece0]"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <CornerDownRight size={15} className="text-[#e9c987] shrink-0" />
                    <span>
                      {activeStep.jumpInfo.reason === "LPS_FALLBACK"
                        ? `Nhảy LPS: len ${activeStep.jumpInfo.fromValue} → lps[${activeStep.jumpInfo.lpsLookupIndex}] = ${activeStep.jumpInfo.toValue}`
                        : activeStep.jumpInfo.reason === "MATCH_CONTINUE"
                          ? `Tiếp tục tìm chồng lấp: j ${activeStep.jumpInfo.fromValue} → lps[${activeStep.jumpInfo.lpsLookupIndex}] = ${activeStep.jumpInfo.toValue}`
                          : `Nhảy KMP (không lùi i): j ${activeStep.jumpInfo.fromValue} → lps[${activeStep.jumpInfo.lpsLookupIndex}] = ${activeStep.jumpInfo.toValue}`}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-slate-950/70 text-[#e9c987] text-[11px]">
                    trượt +{activeStep.jumpInfo.fromValue - activeStep.jumpInfo.toValue} ô
                  </span>
                </div>
              )}

              {/* Aligned Character Strip */}
              <div className="overflow-x-auto pb-2 custom-scrollbar">
                <div
                  className="inline-flex flex-col gap-1.5"
                  style={{ minWidth: `${trackMinWidth + 72}px` }}
                >
                  {/* Pointer i Row */}
                  <div className="flex items-end">
                    <div className="w-16 shrink-0 text-[10px] font-mono uppercase text-slate-500 pr-2 text-right">
                      Trỏ i
                    </div>
                    <div className="flex items-center" style={{ gap: `${CELL_GAP}px` }}>
                      {displayTextChars.map((_, idx) => {
                        const isPointerI =
                          activeStep?.stage === "SEARCH" && activeStep.textIndex === idx;
                        const isMatchStart = matchStartSet.has(idx);
                        return (
                          <div
                            key={`t-ptr-${idx}`}
                            style={{ width: `${CELL_WIDTH}px` }}
                            className="h-5 flex items-center justify-center font-mono text-[10px] font-bold"
                          >
                            {isPointerI ? (
                              <span className="px-1.5 rounded bg-amber-400 text-slate-950 shadow">
                                i={idx}
                              </span>
                            ) : isMatchStart ? (
                              <span className="text-emerald-400" title={`Khớp tại ${idx}`}>
                                ★
                              </span>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Text Index Row */}
                  <div className="flex items-center">
                    <div className="w-16 shrink-0 text-[10px] font-mono uppercase text-slate-500 pr-2 text-right">
                      Index
                    </div>
                    <div className="flex items-center" style={{ gap: `${CELL_GAP}px` }}>
                      {displayTextChars.map((_, idx) => (
                        <div
                          key={`t-idx-${idx}`}
                          style={{ width: `${CELL_WIDTH}px` }}
                          className={`text-center font-mono text-[10px] ${
                            matchStartSet.has(idx)
                              ? "text-emerald-400 font-bold"
                              : "text-slate-500"
                          }`}
                        >
                          {idx}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Text T Row */}
                  <div className="flex items-center">
                    <div className="w-16 shrink-0 text-xs font-mono font-bold text-[#e9c987] pr-2 text-right">
                      Text T
                    </div>
                    <div className="flex items-center" style={{ gap: `${CELL_GAP}px` }}>
                      {displayTextChars.map((ch, idx) => {
                        const inSearch = activeStep?.stage === "SEARCH";
                        const isActiveI = inSearch && activeStep.textIndex === idx;
                        const isInCurrentMatched =
                          inSearch &&
                          idx >= shift &&
                          idx < shift + activeStep.matchedPrefixLen &&
                          activeStep.phase !== "SEARCH_FALLBACK";
                        const isInFallbackPrefix =
                          inSearch &&
                          activeStep.phase === "SEARCH_FALLBACK" &&
                          idx >= shift &&
                          idx < shift + activeStep.matchedPrefixLen;
                        const isLatestFoundSpan =
                          activeStep?.phase === "SEARCH_FOUND" &&
                          activeStep.latestMatchIndex !== null &&
                          idx >= activeStep.latestMatchIndex &&
                          idx < activeStep.latestMatchIndex + displayPatternChars.length;
                        const isPreviouslyMatched = matchedTextCellSet.has(idx);

                        let cellCls = "bg-slate-900 border-slate-700 text-[#f4ece0]";
                        if (isLatestFoundSpan) {
                          cellCls =
                            "bg-emerald-500/30 border-emerald-400 text-emerald-50 ring-1 ring-emerald-400/70";
                        } else if (isActiveI && activeStep.compareResult === "MATCH") {
                          cellCls =
                            "bg-emerald-500/25 border-emerald-400 text-emerald-100 ring-2 ring-emerald-400/70";
                        } else if (isActiveI && activeStep.compareResult === "MISMATCH") {
                          cellCls =
                            "bg-[#c93b32]/30 border-[#e05246] text-red-100 ring-2 ring-[#e05246]/70";
                        } else if (isActiveI) {
                          cellCls =
                            "bg-amber-500/20 border-amber-400 text-amber-100 ring-1 ring-amber-400/60";
                        } else if (isInCurrentMatched) {
                          cellCls = "bg-emerald-500/15 border-emerald-500/50 text-emerald-200";
                        } else if (isInFallbackPrefix) {
                          cellCls = "bg-[#d4a359]/15 border-[#d4a359]/50 text-[#f4ece0]";
                        } else if (isPreviouslyMatched) {
                          cellCls = "bg-emerald-950/50 border-emerald-500/35 text-emerald-200";
                        }

                        return (
                          <div
                            key={`t-ch-${idx}`}
                            style={{ width: `${CELL_WIDTH}px` }}
                            className={`h-10 rounded-md border flex items-center justify-center font-mono font-bold text-sm transition-colors ${cellCls}`}
                          >
                            {ch === " " ? "␣" : ch}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Sliding Pattern P Row (directly aligned by shift * CELL_STRIDE!) */}
                  <div className="flex items-center">
                    <div className="w-16 shrink-0 text-xs font-mono font-bold text-[#82b8c9] pr-2 text-right">
                      Mẫu P
                    </div>
                    <div className="relative" style={{ minWidth: `${trackMinWidth}px` }}>
                      <motion.div
                        animate={{ x: shift * CELL_STRIDE }}
                        transition={{ type: "spring", stiffness: 360, damping: 32 }}
                        className="flex items-center"
                        style={{ gap: `${CELL_GAP}px` }}
                      >
                        {displayPatternChars.map((ch, idx) => {
                          const inSearch = activeStep?.stage === "SEARCH";
                          const isActiveJ = inSearch && activeStep.patternIndex === idx;
                          const isMatchedCell =
                            inSearch &&
                            idx < activeStep.matchedPrefixLen &&
                            activeStep.phase !== "SEARCH_FALLBACK";
                          const isReuseSuffix =
                            inSearch &&
                            activeStep.jumpInfo !== null &&
                            idx < activeStep.jumpInfo.toValue;

                          let cellCls = "bg-slate-900/90 border-[#82b8c9]/35 text-[#e9decb]";
                          if (activeStep?.phase === "SEARCH_FOUND") {
                            cellCls =
                              "bg-emerald-500/30 border-emerald-400 text-emerald-50 ring-1 ring-emerald-400/70";
                          } else if (isActiveJ && activeStep.compareResult === "MATCH") {
                            cellCls =
                              "bg-emerald-500/25 border-emerald-400 text-emerald-100 ring-2 ring-emerald-400/70";
                          } else if (isActiveJ && activeStep.compareResult === "MISMATCH") {
                            cellCls =
                              "bg-[#c93b32]/30 border-[#e05246] text-red-100 ring-2 ring-[#e05246]/70";
                          } else if (isActiveJ) {
                            cellCls =
                              "bg-[#82b8c9]/25 border-[#82b8c9] text-white ring-1 ring-[#82b8c9]/60";
                          } else if (isMatchedCell) {
                            cellCls = "bg-emerald-500/15 border-emerald-500/50 text-emerald-200";
                          } else if (isReuseSuffix) {
                            cellCls = "bg-[#d4a359]/20 border-[#e9c987]/60 text-[#faf5ec]";
                          }

                          return (
                            <div
                              key={`p-ch-${idx}`}
                              style={{ width: `${CELL_WIDTH}px` }}
                              className={`h-10 rounded-md border flex items-center justify-center font-mono font-bold text-sm transition-colors ${cellCls}`}
                            >
                              {ch === " " ? "␣" : ch}
                            </div>
                          );
                        })}
                      </motion.div>
                    </div>
                  </div>

                  {/* Pointer j Row (slides along with Pattern P!) */}
                  <div className="flex items-start">
                    <div className="w-16 shrink-0 text-[10px] font-mono uppercase text-slate-500 pr-2 text-right">
                      Trỏ j
                    </div>
                    <div className="relative" style={{ minWidth: `${trackMinWidth}px` }}>
                      <motion.div
                        animate={{ x: shift * CELL_STRIDE }}
                        transition={{ type: "spring", stiffness: 360, damping: 32 }}
                        className="flex items-center"
                        style={{ gap: `${CELL_GAP}px` }}
                      >
                        {displayPatternChars.map((_, idx) => {
                          const isPointerJ =
                            activeStep?.stage === "SEARCH" && activeStep.patternIndex === idx;
                          return (
                            <div
                              key={`p-ptr-${idx}`}
                              style={{ width: `${CELL_WIDTH}px` }}
                              className="h-5 flex items-center justify-center font-mono text-[10px] font-bold"
                            >
                              {isPointerJ && (
                                <span className="px-1.5 rounded bg-[#82b8c9] text-slate-950 shadow">
                                  j={idx}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </motion.div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Match Badges Summary */}
              <div className="pt-2.5 border-t border-slate-800/90 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-slate-400 font-semibold flex items-center gap-1.5">
                    <Sparkles size={13} className="text-emerald-400" />
                    Các vị trí khớp (Index trong T):
                  </span>
                  {matches.length === 0 ? (
                    <span className="font-mono text-slate-500 italic">
                      {isDone ? "Không tìm thấy (0 khớp)" : "Chưa có vị trí khớp"}
                    </span>
                  ) : (
                    matches.map((idx) => (
                      <span
                        key={`match-${idx}`}
                        className={`px-2.5 py-0.5 rounded-full font-mono font-bold text-xs border ${
                          activeStep?.latestMatchIndex === idx
                            ? "bg-emerald-500/30 border-emerald-400 text-emerald-100 ring-1 ring-emerald-400/60"
                            : "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                        }`}
                      >
                        T[{idx}..{idx + displayPatternChars.length - 1}]
                      </span>
                    ))
                  )}
                </div>

                {isDone && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-300">
                    <CheckCircle2 size={14} />
                    <span>Khớp hoàn toàn 100%</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* STATUS MESSAGE BAR */}
          <div
            className={`bg-slate-900 border-l-4 ${
              inputError
                ? "border-red-500"
                : activeStep?.phase === "SEARCH_FOUND" || isDone
                  ? "border-emerald-400"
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
                    : activeStep?.phase === "SEARCH_FOUND" || isDone
                      ? "text-emerald-400 shrink-0"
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
                LPS + Search · O(n+m)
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
