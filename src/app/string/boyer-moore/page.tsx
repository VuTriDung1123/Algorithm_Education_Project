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
  Zap,
  Table2,
  ArrowRight,
  Search,
} from "lucide-react";
import { HankoSeal, KintsugiDivider } from "@/components/JapaneseDecor";
import {
  BOYER_MOORE_MAX_PATTERN,
  BOYER_MOORE_MAX_STEPS,
  BOYER_MOORE_MAX_TEXT,
  BOYER_MOORE_PRESETS,
  BoyerMoorePhase,
  BoyerMoorePresetKey,
  BoyerMooreStep,
  formatVisibleChar,
  generateBoyerMooreSteps,
  naiveSubstringSearch,
  validateBoyerMooreInput,
} from "@/lib/string/boyerMooreLogic";
import { BOYER_MOORE_CODE_LINES } from "@/lib/string/boyerMooreCode";

const CELL_W = 34;
const CELL_GAP = 4;
const STRIDE = CELL_W + CELL_GAP;

function phaseBadge(phase: BoyerMoorePhase): {
  label: string;
  tag: string;
  className: string;
} {
  switch (phase) {
    case "INIT_TABLE":
    case "BUILD_TABLE":
      return {
        label: "Xây bảng Bad Character",
        tag: "Pha 1/2",
        className: "bg-sky-500/15 text-sky-300 border-sky-400/40",
      };
    case "ALIGN":
      return {
        label: "Căn chỉnh Pattern",
        tag: "Pha 2/2",
        className: "bg-[#d4a359]/15 text-[#e9c987] border-[#d4a359]/40",
      };
    case "COMPARE_MATCH":
      return {
        label: "Khớp ngược (R → L)",
        tag: "Pha 2/2",
        className: "bg-emerald-500/15 text-emerald-300 border-emerald-400/40",
      };
    case "COMPARE_MISMATCH":
      return {
        label: "Bất khớp · Tra Bad Char",
        tag: "Pha 2/2",
        className: "bg-red-500/15 text-red-300 border-red-400/45",
      };
    case "SHIFT":
    case "MATCH_SHIFT":
      return {
        label: "Nhảy cóc Pattern",
        tag: "Pha 2/2",
        className: "bg-amber-500/20 text-amber-200 border-amber-400/50",
      };
    case "MATCH_FOUND":
      return {
        label: "Khớp toàn phần!",
        tag: "Tìm thấy",
        className: "bg-emerald-500/25 text-emerald-200 border-emerald-400/60",
      };
    case "DONE":
      return {
        label: "Hoàn tất tìm kiếm",
        tag: "Hoàn tất",
        className: "bg-emerald-500/20 text-emerald-300 border-emerald-400/50",
      };
  }
}

const BoyerMooreTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong>Thuật toán Boyer–Moore (Robert S. Boyer &amp; J Strother Moore, 1977)</strong> là một
      trong những thuật toán tìm kiếm chuỗi con nhanh nhất trong thực tế. Điểm đột phá nằm ở hai ý
      tưởng kết hợp: <strong>so sánh ngược từ phải sang trái</strong> (từ cuối mẫu{" "}
      <code>j = m − 1</code> lùi về <code>0</code>) và{" "}
      <strong>Quy tắc Ký tự Xấu (Bad Character Heuristic)</strong> cho phép nhảy qua nhiều ký tự
      cùng lúc mà không cần đọc chúng.
    </p>

    <div className="bg-slate-950/90 border border-[#d4a359]/30 rounded-xl p-3.5 font-mono text-xs md:text-sm text-[#e9c987] space-y-1.5">
      <div>Pha 1: lastOcc[pattern[i]] = i &nbsp;(với mọi i = 0..m−1; ký tự khác → −1)</div>
      <div className="text-red-300">
        Khi bất khớp tại j: shift = max(1, j − lastOcc[text[s + j]])
      </div>
      <div className="text-emerald-300">
        Khi khớp toàn phần (j &lt; 0): shift = (s + m &lt; n) ? m − lastOcc[text[s + m]] : 1
      </div>
    </div>

    <ul className="list-disc pl-5 space-y-2">
      <li>
        <strong>Tại sao so sánh từ phải sang trái lại cực nhanh?</strong> Nếu ký tự{" "}
        <code>text[s + m − 1]</code> ở cuối cửa sổ không xuất hiện trong <code>pattern</code>{" "}
        (<code>lastOcc = −1</code>), ta lập tức nhảy hẳn <strong>+m bước</strong> — bỏ qua toàn bộ{" "}
        <code>m − 1</code> ký tự ở giữa mà không cần chạm tới!
      </li>
      <li>
        <strong>Đảm bảo không bỏ sót khớp trùng lắp (Overlapping Matches):</strong> Khi tìm thấy một
        lần khớp tại <code>s</code>, ký tự ngay sau cửa sổ là <code>text[s + m]</code>. Vì{" "}
        <code>lastOcc[c] ≤ m − 1</code> nên bước dịch <code>m − lastOcc[text[s + m]] ≥ 1</code> và
        không bao giờ vượt quá vị trí khớp kế tiếp (kể cả trong các chuỗi lặp như{" "}
        <code>&ldquo;AAA&rdquo;</code> trong <code>&ldquo;AAAAA&rdquo;</code> cho đủ 3 vị trí{" "}
        <code>0, 1, 2</code>).
      </li>
      <li>
        <strong>Độ phức tạp thời gian:</strong>
        <ul className="list-disc pl-5 mt-1 space-y-1">
          <li>
            <strong>Tốt nhất / Trung bình (bảng chữ cái lớn):</strong>{" "}
            <span className="text-emerald-400 font-semibold">O(n / m)</span> (dưới tuyến tính — mẫu
            càng dài, nhảy càng xa!).
          </li>
          <li>
            <strong>Xấu nhất (chỉ dùng Bad Character):</strong>{" "}
            <span className="text-amber-300 font-semibold">O(n · m)</span> (khi văn bản và mẫu toàn
            ký tự giống nhau như <code>AAAAA / AAA</code>). Phiên bản đầy đủ kết hợp thêm quy tắc{" "}
            <em>Good Suffix</em> để đạt <code>O(n + m)</code>.
          </li>
          <li>
            <strong>Tiền xử lý &amp; Bộ nhớ:</strong>{" "}
            <span className="text-[#82b8c9] font-semibold">O(m + |Σ|)</span> để xây bảng{" "}
            <code>Map</code> lưu vị trí xuất hiện cuối cùng.
          </li>
        </ul>
      </li>
      <li>
        <strong>Ứng dụng thực tế:</strong> Công cụ <code>GNU grep</code>, tính năng tìm kiếm trong
        trình soạn thảo (Ctrl+F), quét chữ ký gói tin IDS/antivirus.
      </li>
    </ul>
  </div>
);

export default function BoyerMoorePage() {
  const [activePreset, setActivePreset] = useState<BoyerMoorePresetKey | "custom">("classic");
  const [textInput, setTextInput] = useState(BOYER_MOORE_PRESETS.classic.text);
  const [patternInput, setPatternInput] = useState(BOYER_MOORE_PRESETS.classic.pattern);
  const [inputError, setInputError] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<BoyerMooreStep[]>(() =>
    Array.from(
      generateBoyerMooreSteps(
        BOYER_MOORE_PRESETS.classic.text,
        BOYER_MOORE_PRESETS.classic.pattern
      )
    )
  );
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speed, setSpeed] = useState(640);
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);

  const buildTimeline = useCallback(
    (txt: string, pat: string): BoyerMooreStep[] | null => {
      const validation = validateBoyerMooreInput(txt, pat);
      if (!validation.valid) {
        setInputError(validation.error ?? "Dữ liệu đầu vào không hợp lệ.");
        return null;
      }
      setInputError(null);
      const steps: BoyerMooreStep[] = [];
      for (const step of generateBoyerMooreSteps(txt, pat)) {
        steps.push(step);
        if (steps.length >= BOYER_MOORE_MAX_STEPS) break;
      }
      return steps;
    },
    []
  );

  const handleSelectPreset = (key: BoyerMoorePresetKey) => {
    if (isAnimating) return;
    const preset = BOYER_MOORE_PRESETS[key];
    setActivePreset(key);
    setTextInput(preset.text);
    setPatternInput(preset.pattern);
    setInputError(null);
    const steps = buildTimeline(preset.text, preset.pattern);
    setTimeline(steps ?? []);
    setCurrentStep(0);
    setIsAnimating(false);
  };

  const handleTextChange = (value: string) => {
    if (isAnimating) return;
    const sanitized = value.replace(/[\x00-\x1F\x7F]/g, "").slice(0, BOYER_MOORE_MAX_TEXT);
    setTextInput(sanitized);
    setActivePreset("custom");
    setInputError(null);
    setTimeline([]);
    setCurrentStep(0);
  };

  const handlePatternChange = (value: string) => {
    if (isAnimating) return;
    const sanitized = value.replace(/[\x00-\x1F\x7F]/g, "").slice(0, BOYER_MOORE_MAX_PATTERN);
    setPatternInput(sanitized);
    setActivePreset("custom");
    setInputError(null);
    setTimeline([]);
    setCurrentStep(0);
  };

  const handleReset = useCallback(() => {
    setIsAnimating(false);
    const steps = buildTimeline(textInput, patternInput);
    if (steps && steps.length > 0) {
      setTimeline(steps);
      setCurrentStep(0);
    } else {
      setTimeline([]);
      setCurrentStep(0);
    }
  }, [buildTimeline, textInput, patternInput]);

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
      const steps = buildTimeline(textInput, patternInput);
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
      const steps = buildTimeline(textInput, patternInput);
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

  const displayText = activeStep?.text ?? textInput;
  const displayPattern = activeStep?.pattern ?? patternInput;

  const previewNaiveComparisons = useMemo(() => {
    const validation = validateBoyerMooreInput(textInput, patternInput);
    if (!validation.valid) return 0;
    return naiveSubstringSearch(textInput, patternInput).comparisons;
  }, [textInput, patternInput]);

  const comparisons = activeStep?.comparisons ?? 0;
  const naiveComparisons = activeStep?.naiveComparisons ?? previewNaiveComparisons;
  const maxJump = activeStep?.maxJump ?? 0;
  const shiftCount = activeStep?.shiftCount ?? 0;
  const matches = useMemo(() => activeStep?.matches ?? [], [activeStep]);

  const matchedPatternSet = useMemo(
    () => new Set<number>(activeStep?.matchedPatternIndices ?? []),
    [activeStep]
  );

  // Set of text character positions covered by any discovered full match
  const coveredMatchTextIndices = useMemo(() => {
    const set = new Set<number>();
    const m = displayPattern.length;
    for (const start of matches) {
      for (let k = 0; k < m; k++) {
        set.add(start + k);
      }
    }
    return set;
  }, [matches, displayPattern.length]);

  const isBuildPhase =
    activeStep?.phase === "INIT_TABLE" || activeStep?.phase === "BUILD_TABLE";
  const showSlidingPattern =
    activeStep !== undefined && !isBuildPhase && activeStep.shift >= 0;

  const displayShift = showSlidingPattern ? activeStep.shift : 0;

  const trackWidthPx = Math.max(displayText.length, displayPattern.length, 1) * STRIDE;

  const savedPercent =
    isDone && naiveComparisons > 0 && comparisons < naiveComparisons
      ? Math.round(((naiveComparisons - comparisons) / naiveComparisons) * 100)
      : null;

  const currentMessage =
    activeStep?.message ??
    "Sẵn sàng. Nhập văn bản (Text) và chuỗi mẫu (Pattern) hoặc chọn ví dụ rồi nhấn Bắt đầu.";

  const playLabel = isAnimating
    ? "Tạm dừng"
    : timeline.length === 0
      ? "Bắt đầu"
      : isCompleted
        ? "Chạy lại"
        : "Tiếp tục";

  const badge = activeStep ? phaseBadge(activeStep.phase) : null;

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
                  <HankoSeal kanji="跳" title="Boyer-Moore" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0]">
                    Lý thuyết Boyer–Moore (Bad Character Heuristic)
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
              <BoyerMooreTheory />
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
          aria-label="Mở lý thuyết Boyer-Moore"
        >
          <BookOpen size={18} />
          <span>Lý thuyết</span>
        </button>
      </div>

      {/* HEADER */}
      <div className="flex items-center gap-3 mb-1.5">
        <HankoSeal kanji="跳" title="ボイヤー–ムーア法 · Boyer-Moore" size="md" />
        <h1 className="text-3xl md:text-4xl font-extrabold text-center bg-linear-to-r from-[#faf5ec] via-[#e9c987] to-[#82b8c9] bg-clip-text text-transparent">
          Boyer–Moore String Search
        </h1>
      </div>
      <p className="text-slate-400 text-sm mb-3 text-center">
        Tìm kiếm chuỗi nhảy cóc bằng{" "}
        <span className="text-[#e9c987] font-semibold">Bad Character Heuristic</span> (ボイヤー–ムーア法)
        — So sánh ngược <span className="font-mono text-emerald-300">R → L</span> · Trung bình{" "}
        <span className="font-mono text-[#82b8c9]">O(n / m)</span>
      </p>
      <KintsugiDivider className="w-56 mb-5" />

      {/* PRESET BAR */}
      <div className="jp-shoji-panel flex flex-wrap items-center justify-center gap-2 p-1.5 rounded-xl">
        {(Object.keys(BOYER_MOORE_PRESETS) as BoyerMoorePresetKey[]).map((key) => {
          const preset = BOYER_MOORE_PRESETS[key];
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
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-950/75 border border-slate-800 rounded-xl p-3.5">
              <label className="sm:col-span-2 flex flex-col gap-1 text-xs text-slate-400">
                <div className="flex items-center justify-between">
                  <span>Văn bản (Text)</span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {textInput.length} / {BOYER_MOORE_MAX_TEXT}
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={BOYER_MOORE_MAX_TEXT}
                  value={textInput}
                  onChange={(e) => handleTextChange(e.target.value)}
                  disabled={isAnimating}
                  placeholder="HERE IS A SIMPLE EXAMPLE"
                  className="px-3.5 py-2 bg-slate-900 border border-[#d4a359]/35 rounded-lg text-sm md:text-base text-[#f4ece0] font-mono font-bold tracking-wider focus:outline-none focus:border-[#e9c987] disabled:opacity-60"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs text-slate-400">
                <div className="flex items-center justify-between">
                  <span>Chuỗi mẫu (Pattern)</span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {patternInput.length} / {BOYER_MOORE_MAX_PATTERN}
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={BOYER_MOORE_MAX_PATTERN}
                  value={patternInput}
                  onChange={(e) => handlePatternChange(e.target.value)}
                  disabled={isAnimating}
                  placeholder="EXAMPLE"
                  className="px-3.5 py-2 bg-slate-900 border border-[#82b8c9]/45 rounded-lg text-sm md:text-base text-[#f4ece0] font-mono font-bold tracking-wider focus:outline-none focus:border-[#82b8c9] disabled:opacity-60"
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
                  So sánh (BM vs Naive)
                </span>
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="font-mono text-base font-bold text-emerald-400">
                    {comparisons}
                  </span>
                  <span className="font-mono text-xs text-slate-500">
                    / {naiveComparisons}
                  </span>
                  {savedPercent !== null && savedPercent > 0 && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                      −{savedPercent}%
                    </span>
                  )}
                </div>
              </div>

              <div className="bg-slate-950/85 border border-amber-500/30 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  Nhảy xa nhất · Số lần dịch
                </span>
                <span className="font-mono text-base font-bold text-amber-300">
                  {maxJump > 0 ? `+${maxJump}` : "—"}
                  <span className="text-xs text-slate-500 font-normal ml-1.5">
                    ({shiftCount} lần)
                  </span>
                </span>
              </div>

              <div className="bg-slate-950/85 border border-[#82b8c9]/30 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  Vị trí khớp ({matches.length})
                </span>
                <span className="font-mono text-sm font-bold text-[#82b8c9] break-all">
                  {matches.length > 0 ? `[${matches.join(", ")}]` : "Chưa có"}
                </span>
              </div>

              <div className="bg-slate-950/85 border border-slate-800 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  Trạng thái hiện tại
                </span>
                {badge ? (
                  <span
                    className={`inline-block mt-0.5 text-[11px] font-mono font-bold px-2 py-0.5 rounded border ${badge.className}`}
                  >
                    {badge.tag}
                  </span>
                ) : (
                  <span className="font-mono text-xs text-slate-400">Chờ chạy</span>
                )}
              </div>
            </div>

            {/* COMPLETION SUMMARY BANNER */}
            {isDone && (
              <div
                className={`px-3.5 py-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs md:text-sm font-semibold ${
                  matches.length > 0
                    ? "bg-emerald-950/55 border-emerald-400/50 text-emerald-200"
                    : "bg-slate-900/90 border-[#d4a359]/45 text-[#e9c987]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2
                    size={18}
                    className={
                      matches.length > 0
                        ? "text-emerald-400 shrink-0"
                        : "text-[#e9c987] shrink-0"
                    }
                  />
                  <span>
                    {matches.length > 0 ? (
                      <>
                        Tìm thấy <strong>{matches.length}</strong> vị trí khớp:{" "}
                        <strong className="font-mono text-emerald-100">
                          [{matches.join(", ")}]
                        </strong>
                      </>
                    ) : (
                      <>Không tìm thấy mẫu &ldquo;{displayPattern}&rdquo; trong văn bản.</>
                    )}
                  </span>
                </div>
                <span className="font-mono text-xs px-2.5 py-0.5 rounded bg-slate-950/80 border border-emerald-400/35 text-emerald-300">
                  BM: {comparisons} vs Naive: {naiveComparisons} so sánh
                </span>
              </div>
            )}

            {/* 1. ALIGNED TEXT & SLIDING PATTERN STAGE */}
            <div className="bg-slate-950/85 border border-[#d4a359]/35 rounded-xl p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#e9c987]">
                  <Search size={14} className="text-[#82b8c9]" />
                  <span>Cửa sổ trượt Văn bản &amp; Mẫu (Quét ngược R → L)</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
                  {showSlidingPattern && activeStep && (
                    <span className="px-2 py-0.5 rounded bg-slate-900 border border-[#d4a359]/35 text-[#e9c987]">
                      s = {activeStep.shift}
                    </span>
                  )}
                  {showSlidingPattern && activeStep && activeStep.patternIndex >= 0 && (
                    <span className="px-2 py-0.5 rounded bg-slate-900 border border-[#82b8c9]/40 text-[#82b8c9]">
                      j = {activeStep.patternIndex}
                    </span>
                  )}
                  {activeStep?.jumpDelta !== null &&
                    activeStep?.jumpDelta !== undefined && (
                      <motion.span
                        key={`jump-badge-${activeStep.stepIndex}`}
                        initial={{ scale: 0.75, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-amber-500/25 border border-amber-400 text-amber-200 font-extrabold"
                      >
                        <Zap size={11} className="text-amber-300" />
                        +{activeStep.jumpDelta} bước
                      </motion.span>
                    )}
                </div>
              </div>

              {/* SCROLLABLE PIXEL-ALIGNED TRACK */}
              <div className="overflow-x-auto pb-2 custom-scrollbar">
                <div
                  className="mx-auto py-2 px-1"
                  style={{ width: `${trackWidthPx + 8}px` }}
                >
                  {/* TEXT INDEX RULER */}
                  <div className="flex items-center mb-1" style={{ gap: `${CELL_GAP}px` }}>
                    {Array.from(displayText).map((_, idx) => {
                      const isMatchStart = matches.includes(idx);
                      const isActiveTextCompare =
                        showSlidingPattern &&
                        activeStep &&
                        activeStep.patternIndex >= 0 &&
                        activeStep.shift + activeStep.patternIndex === idx;
                      return (
                        <div
                          key={`idx-${idx}`}
                          style={{ width: `${CELL_W}px` }}
                          className={`text-center font-mono text-[10px] select-none shrink-0 ${
                            isActiveTextCompare
                              ? "text-[#e9c987] font-bold"
                              : isMatchStart
                                ? "text-emerald-400 font-bold"
                                : "text-slate-600"
                          }`}
                        >
                          {idx}
                        </div>
                      );
                    })}
                  </div>

                  {/* TEXT ROW */}
                  <div className="flex items-center" style={{ gap: `${CELL_GAP}px` }}>
                    {Array.from(displayText).map((ch, idx) => {
                      const inWindow =
                        showSlidingPattern &&
                        activeStep !== undefined &&
                        idx >= activeStep.shift &&
                        idx < activeStep.shift + displayPattern.length;
                      const relJ = inWindow && activeStep ? idx - activeStep.shift : -1;
                      const isActiveCompare =
                        showSlidingPattern &&
                        activeStep !== undefined &&
                        activeStep.patternIndex >= 0 &&
                        idx === activeStep.shift + activeStep.patternIndex;
                      const isMismatchCell =
                        isActiveCompare && activeStep?.phase === "COMPARE_MISMATCH";
                      const isMatchCell =
                        inWindow &&
                        (matchedPatternSet.has(relJ) ||
                          activeStep?.phase === "MATCH_FOUND");
                      const isLookupNextCell =
                        activeStep?.lookupTextIndex === idx && !isMismatchCell;
                      const isDiscoveredMatch = coveredMatchTextIndices.has(idx);

                      let cellStyle =
                        "bg-slate-900/90 border-slate-800 text-slate-300";
                      if (isMismatchCell) {
                        cellStyle =
                          "bg-red-500/25 border-red-400 text-red-100 ring-2 ring-red-400/60 shadow-md shadow-red-950/60";
                      } else if (isActiveCompare && activeStep?.phase === "COMPARE_MATCH") {
                        cellStyle =
                          "bg-emerald-500/25 border-emerald-400 text-emerald-100 ring-2 ring-emerald-400/60";
                      } else if (isMatchCell) {
                        cellStyle =
                          "bg-emerald-500/18 border-emerald-500/60 text-emerald-200";
                      } else if (isLookupNextCell) {
                        cellStyle =
                          "bg-amber-500/25 border-amber-400 text-amber-100 ring-2 ring-amber-400/50";
                      } else if (inWindow) {
                        cellStyle =
                          "bg-slate-900 border-[#d4a359]/45 text-[#faf5ec]";
                      } else if (isDiscoveredMatch) {
                        cellStyle =
                          "bg-emerald-950/55 border-emerald-500/45 text-emerald-200";
                      }

                      return (
                        <div
                          key={`text-${idx}`}
                          style={{ width: `${CELL_W}px`, height: "38px" }}
                          className={`shrink-0 rounded-md border font-mono text-sm font-bold flex items-center justify-center transition-colors duration-150 ${cellStyle}`}
                          title={`text[${idx}] = '${ch}'`}
                        >
                          <span className={ch === " " ? "text-slate-500 text-xs" : ""}>
                            {formatVisibleChar(ch)}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* JUMP TRAIL INDICATOR ROW */}
                  <div className="relative h-6 my-1">
                    {showSlidingPattern &&
                      activeStep &&
                      activeStep.prevShift !== null &&
                      activeStep.jumpDelta !== null &&
                      activeStep.shift > activeStep.prevShift && (
                        <motion.div
                          key={`trail-${activeStep.stepIndex}`}
                          initial={{ opacity: 0, scaleX: 0.3 }}
                          animate={{ opacity: 1, scaleX: 1 }}
                          style={{
                            left: `${activeStep.prevShift * STRIDE}px`,
                            width: `${(activeStep.shift - activeStep.prevShift) * STRIDE}px`,
                            transformOrigin: "left center",
                          }}
                          className="absolute top-1/2 -translate-y-1/2 h-4 flex items-center"
                        >
                          <div className="w-full border-t-2 border-dashed border-amber-400/80 relative flex items-center justify-center">
                            <span className="px-1.5 py-0.2 rounded bg-amber-500 text-slate-950 font-mono text-[10px] font-extrabold shadow -mt-0.5 flex items-center gap-0.5">
                              +{activeStep.jumpDelta}
                              <ArrowRight size={10} />
                            </span>
                          </div>
                        </motion.div>
                      )}
                  </div>

                  {/* SLIDING PATTERN ROW */}
                  {isBuildPhase ? (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-mono text-sky-300/90">
                        Pha 1 — Duyệt Pattern để xây bảng Bad Character (lastOcc):
                      </div>
                      <div className="flex items-center" style={{ gap: `${CELL_GAP}px` }}>
                        {Array.from(displayPattern).map((ch, j) => {
                          const isCurrentBuild = activeStep?.buildIndex === j;
                          const isAlreadyProcessed =
                            activeStep?.buildIndex !== null &&
                            activeStep?.buildIndex !== undefined &&
                            j < activeStep.buildIndex;
                          return (
                            <div
                              key={`build-pat-${j}`}
                              style={{ width: `${CELL_W}px` }}
                              className="shrink-0 flex flex-col items-center gap-1"
                            >
                              <div
                                style={{ width: `${CELL_W}px`, height: "38px" }}
                                className={`rounded-md border font-mono text-sm font-bold flex items-center justify-center transition-all ${
                                  isCurrentBuild
                                    ? "bg-sky-500/25 border-sky-400 text-sky-100 ring-2 ring-sky-400/60 scale-105"
                                    : isAlreadyProcessed
                                      ? "bg-slate-900 border-[#d4a359]/45 text-[#e9c987]"
                                      : "bg-slate-900/70 border-slate-800 text-slate-400"
                                }`}
                              >
                                <span className={ch === " " ? "text-slate-500 text-xs" : ""}>
                                  {formatVisibleChar(ch)}
                                </span>
                              </div>
                              <span
                                className={`font-mono text-[10px] ${
                                  isCurrentBuild ? "text-sky-300 font-bold" : "text-slate-500"
                                }`}
                              >
                                i={j}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : showSlidingPattern ? (
                    <div className="relative" style={{ minHeight: "64px" }}>
                      <motion.div
                        animate={{ x: displayShift * STRIDE }}
                        transition={{ type: "spring", stiffness: 320, damping: 28 }}
                        className="inline-flex items-start"
                        style={{ gap: `${CELL_GAP}px` }}
                      >
                        {Array.from(displayPattern).map((ch, j) => {
                          const isPointer = activeStep?.patternIndex === j;
                          const isMismatch =
                            activeStep?.mismatchPatternIndex === j;
                          const isMatched =
                            matchedPatternSet.has(j) ||
                            activeStep?.phase === "MATCH_FOUND";

                          let patStyle =
                            "bg-slate-900 border-[#82b8c9]/45 text-[#faf5ec]";
                          if (isMismatch) {
                            patStyle =
                              "bg-red-500/25 border-red-400 text-red-100 ring-2 ring-red-400/65";
                          } else if (isPointer && activeStep?.phase === "COMPARE_MATCH") {
                            patStyle =
                              "bg-emerald-500/30 border-emerald-400 text-emerald-100 ring-2 ring-emerald-400/70";
                          } else if (isMatched) {
                            patStyle =
                              "bg-emerald-500/20 border-emerald-400/70 text-emerald-200";
                          } else if (isPointer) {
                            patStyle =
                              "bg-amber-500/20 border-amber-400 text-amber-100 ring-2 ring-amber-400/60";
                          }

                          return (
                            <div
                              key={`pat-${j}`}
                              style={{ width: `${CELL_W}px` }}
                              className="shrink-0 flex flex-col items-center gap-1"
                            >
                              <div
                                style={{ width: `${CELL_W}px`, height: "38px" }}
                                className={`rounded-md border font-mono text-sm font-bold flex items-center justify-center transition-colors duration-150 ${patStyle}`}
                                title={`pattern[${j}] = '${ch}'`}
                              >
                                <span className={ch === " " ? "text-slate-500 text-xs" : ""}>
                                  {formatVisibleChar(ch)}
                                </span>
                              </div>
                              <span
                                className={`font-mono text-[10px] leading-none ${
                                  isMismatch
                                    ? "text-red-400 font-extrabold"
                                    : isPointer
                                      ? "text-amber-300 font-extrabold"
                                      : isMatched
                                        ? "text-emerald-400"
                                        : "text-slate-500"
                                }`}
                              >
                                {isPointer ? `←j=${j}` : j}
                              </span>
                            </div>
                          );
                        })}
                      </motion.div>
                    </div>
                  ) : (
                    <div className="py-3 text-center text-xs font-mono text-slate-500">
                      {isDone
                        ? "Đã hoàn tất toàn bộ quá trình trượt cửa sổ."
                        : "Nhấn Bắt đầu hoặc Tiến để quan sát cửa sổ mẫu trượt trên văn bản."}
                    </div>
                  )}
                </div>
              </div>

              {/* LIVE SHIFT FORMULA CALLOUT */}
              {activeStep?.shiftFormula && (
                <div
                  className={`px-3.5 py-2.5 rounded-xl border font-mono text-xs md:text-sm flex flex-wrap items-center justify-between gap-2 ${
                    activeStep.phase === "COMPARE_MISMATCH"
                      ? "bg-red-950/40 border-red-500/45 text-red-100"
                      : "bg-amber-950/40 border-amber-400/50 text-amber-100"
                  }`}
                >
                  <span className="break-all">{activeStep.shiftFormula}</span>
                  {activeStep.jumpDelta !== null && (
                    <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-extrabold text-xs shrink-0">
                      Nhảy +{activeStep.jumpDelta}
                    </span>
                  )}
                </div>
              )}

              {/* LEGEND */}
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-400 pt-1 border-t border-slate-800/80">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/40 border border-emerald-400" />
                  Hậu tố khớp (R → L)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-red-500/40 border border-red-400" />
                  Ký tự bất khớp (Bad Char)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-500/40 border border-amber-400" />
                  Con trỏ / Nhảy cóc (+shift)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="text-slate-500 font-bold">␣</span> = khoảng trắng
                </span>
              </div>
            </div>

            {/* 2. LIVE BAD CHARACTER TABLE */}
            <div className="bg-slate-950/85 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#e9c987]">
                  <Table2 size={14} className="text-[#d4a359]" />
                  <span>Bảng Bad Character (lastOcc: Map&lt;char, lastIndex&gt;)</span>
                </div>
                {activeStep?.lookupChar !== null && activeStep?.lookupChar !== undefined && (
                  <span
                    className={`font-mono text-[11px] px-2.5 py-0.5 rounded border ${
                      activeStep.lookupUsedDefault
                        ? "bg-red-500/20 border-red-400/50 text-red-200"
                        : "bg-amber-500/20 border-amber-400/50 text-amber-200"
                    }`}
                  >
                    Tra cứu: &apos;{formatVisibleChar(activeStep.lookupChar)}&apos; →{" "}
                    <strong>{activeStep.lookupBadCharIndex}</strong>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {(activeStep?.badCharTable ?? []).map((entry) => {
                  const isLookedUp =
                    activeStep?.lookupChar === entry.char && !activeStep.lookupUsedDefault;
                  const isBeingBuilt =
                    activeStep?.phase === "BUILD_TABLE" &&
                    activeStep.lookupChar === entry.char;

                  return (
                    <div
                      key={`bc-${entry.char}`}
                      className={`min-w-[68px] rounded-lg border px-3 py-2 text-center font-mono transition-all duration-150 ${
                        isBeingBuilt
                          ? "bg-sky-500/20 border-sky-400 ring-2 ring-sky-400/60 scale-105"
                          : isLookedUp
                            ? "bg-amber-500/25 border-amber-400 ring-2 ring-amber-400/70 scale-105"
                            : "bg-slate-900/90 border-slate-800"
                      }`}
                    >
                      <div className="text-[10px] uppercase text-slate-500">ký tự</div>
                      <div className="text-base font-extrabold text-[#faf5ec]">
                        &apos;{formatVisibleChar(entry.char)}&apos;
                      </div>
                      <div className="mt-1 pt-1 border-t border-slate-800 text-xs font-bold text-[#e9c987]">
                        → {entry.lastIndex}
                      </div>
                    </div>
                  );
                })}

                {/* Always render default other -> -1 tile */}
                <div
                  className={`min-w-[88px] rounded-lg border px-3 py-2 text-center font-mono transition-all duration-150 ${
                    activeStep?.lookupUsedDefault
                      ? "bg-red-500/25 border-red-400 ring-2 ring-red-400/70 scale-105"
                      : "bg-slate-900/60 border-dashed border-slate-700"
                  }`}
                >
                  <div className="text-[10px] uppercase text-slate-500">mặc định</div>
                  <div className="text-sm font-bold text-slate-300 py-0.5">other</div>
                  <div
                    className={`mt-1 pt-1 border-t border-slate-800 text-xs font-bold ${
                      activeStep?.lookupUsedDefault ? "text-red-200" : "text-slate-400"
                    }`}
                  >
                    → −1
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* STATUS MESSAGE BAR */}
          <div
            className={`bg-slate-900 border-l-4 ${
              inputError
                ? "border-red-500"
                : activeStep?.phase === "COMPARE_MISMATCH"
                  ? "border-red-400"
                  : isDone || activeStep?.phase === "MATCH_FOUND"
                    ? "border-emerald-400"
                    : "border-[#d4a359]"
            } p-4 rounded-r-xl shadow-lg flex items-center justify-between gap-3`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <Activity
                size={18}
                className={
                  inputError || activeStep?.phase === "COMPARE_MISMATCH"
                    ? "text-red-400 shrink-0"
                    : isDone || activeStep?.phase === "MATCH_FOUND"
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
                onClick={handleReset}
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
                Bad Char · O(n/m)
              </span>
            </div>
            <div className="p-4 bg-[#161214] overflow-x-auto min-h-[420px]">
              <table className="w-full border-collapse font-mono text-xs md:text-sm">
                <tbody>
                  {BOYER_MOORE_CODE_LINES.map((line, i) => {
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
