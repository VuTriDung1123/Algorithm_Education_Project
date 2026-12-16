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
  Layers,
  Search,
  Sparkles,
  ArrowDownAZ,
} from "lucide-react";
import { HankoSeal, KintsugiDivider } from "@/components/JapaneseDecor";
import {
  SUFFIX_ARRAY_MAX_LENGTH,
  SUFFIX_ARRAY_MAX_PATTERN,
  SUFFIX_ARRAY_MAX_STEPS,
  SUFFIX_PRESETS,
  SuffixArrayMode,
  SuffixBuildPhase,
  SuffixBuildStep,
  SuffixPresetKey,
  SuffixSearchStep,
  formatSuffixChar,
  generateSuffixBuildSteps,
  generateSuffixSearchSteps,
  validateSuffixPattern,
  validateSuffixString,
} from "@/lib/string/suffixArrayLogic";
import {
  SUFFIX_BUILD_CODE_LINES,
  SUFFIX_SEARCH_CODE_LINES,
} from "@/lib/string/suffixArrayCode";

function buildPhaseMeta(phase: SuffixBuildPhase): {
  tag: string;
  label: string;
  className: string;
} {
  switch (phase) {
    case "EXTRACT":
      return {
        tag: "Pha 1/3",
        label: "Trích xuất hậu tố",
        className: "bg-sky-500/15 text-sky-300 border-sky-400/40",
      };
    case "SORT_PICK":
    case "SORT_PLACE":
      return {
        tag: "Pha 2/3",
        label: "Sắp xếp từ điển SA",
        className: "bg-amber-500/15 text-amber-300 border-amber-400/45",
      };
    case "BUILD_RANK":
    case "KASAI_FIRST":
    case "KASAI_COMPUTE":
    case "KASAI_RECORD":
      return {
        tag: "Pha 3/3",
        label: "Kasai LCP O(n)",
        className: "bg-[#d4a359]/20 text-[#e9c987] border-[#d4a359]/50",
      };
    case "BUILD_DONE":
      return {
        tag: "Hoàn tất",
        label: "SA & LCP hoàn chỉnh",
        className: "bg-emerald-500/20 text-emerald-300 border-emerald-400/50",
      };
  }
}

const SuffixArrayTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong>Suffix Array (Mảng Hậu Tố — Manber &amp; Myers, 1990)</strong> là cấu trúc dữ liệu
      chỉ mục chuỗi gọn nhẹ, lưu danh sách chỉ số bắt đầu của <strong>tất cả các hậu tố</strong>{" "}
      của chuỗi <code>S[0..n−1]</code> sau khi đã sắp xếp theo thứ tự từ điển tăng dần. Kết hợp với{" "}
      <strong>mảng LCP (Longest Common Prefix)</strong> do <strong>Kasai (2001)</strong> tính trong{" "}
      <code>O(n)</code>, Suffix Array thay thế hiệu quả Suffix Tree với bộ nhớ nhỏ hơn gấp nhiều lần.
    </p>

    <div className="bg-slate-950/90 border border-[#d4a359]/30 rounded-xl p-3.5 font-mono text-xs md:text-sm text-[#e9c987] space-y-1.5">
      <div>SA[k] = vị trí bắt đầu i của hậu tố nhỏ thứ k (0 ≤ k &lt; n)</div>
      <div className="text-amber-300">
        LCP[k] = độ dài tiền tố chung dài nhất giữa S[SA[k]..] và S[SA[k−1]..]
      </div>
      <div className="text-emerald-300">
        Số chuỗi con phân biệt của S = n(n + 1)/2 − Σ LCP[k]
      </div>
    </div>

    <ul className="list-disc pl-5 space-y-2">
      <li>
        <strong>Tại sao Kasai tính LCP chỉ tốn O(n)?</strong> Ta duyệt các hậu tố theo thứ tự gốc{" "}
        <code>i = 0..n−1</code> thông qua mảng nghịch đảo <code>rank[SA[k]] = k</code>. Nếu hậu tố{" "}
        <code>S[i..]</code> trùng <code>h</code> ký tự với hàng liền trước trong <code>SA</code>,
        thì khi bỏ ký tự đầu tiên sang <code>S[i+1..]</code>, tiền tố chung mới đảm bảo{" "}
        <strong>tối thiểu bằng h − 1</strong>! Do <code>h</code> chỉ giảm tối đa 1 ở mỗi bước và
        không vượt quá <code>n</code>, tổng số phép so sánh ký tự luôn <code>≤ 2n</code>.
      </li>
      <li>
        <strong>Tìm kiếm nhị phân mẫu P trong O(m log n):</strong> Vì mọi hậu tố bắt đầu bằng mẫu{" "}
        <code>P</code> nằm thành một <strong>đoạn liên tiếp [left..right]</strong> trên mảng{" "}
        <code>SA</code> đã sắp xếp, chỉ cần 2 lần tìm kiếm nhị phân (Lower Bound và Upper Bound)
        để tìm <em>toàn bộ</em> vị trí xuất hiện của <code>P</code> — không phụ thuộc độ lớn văn
        bản <code>n</code> sau khi xây chỉ mục!
      </li>
      <li>
        <strong>Độ phức tạp xây dựng thực tế:</strong> Minh họa trực quan dùng sắp xếp chèn từ điển
        để quan sát từng hậu tố trượt về đúng hạng; trong thực tế với chuỗi hàng triệu ký tự, ta
        dùng <em>Prefix Doubling</em> <code>O(n log n)</code> hoặc <em>SA-IS</em>{" "}
        <span className="text-emerald-400 font-semibold">O(n)</span>, kết hợp Kasai LCP{" "}
        <span className="text-emerald-400 font-semibold">O(n)</span>.
      </li>
      <li>
        <strong>Ứng dụng:</strong> Tin sinh học (căn chỉnh hệ gen DNA/RNA, chỉ mục FM-Index/BWT),
        tìm kiếm toàn văn (full-text search), tìm chuỗi con lặp dài nhất, nén dữ liệu Bzip2.
      </li>
    </ul>
  </div>
);

export default function SuffixArrayPage() {
  const [mode, setMode] = useState<SuffixArrayMode>("build");
  const [activePreset, setActivePreset] = useState<SuffixPresetKey | "custom">("banana");
  const [textInput, setTextInput] = useState(SUFFIX_PRESETS.banana.text);
  const [patternInput, setPatternInput] = useState(SUFFIX_PRESETS.banana.defaultPattern);
  const [inputError, setInputError] = useState<string | null>(null);
  const [hoveredSaIndex, setHoveredSaIndex] = useState<number | null>(null);

  const [buildTimeline, setBuildTimeline] = useState<SuffixBuildStep[]>(() =>
    Array.from(generateSuffixBuildSteps(SUFFIX_PRESETS.banana.text))
  );
  const [searchTimeline, setSearchTimeline] = useState<SuffixSearchStep[]>(() =>
    Array.from(
      generateSuffixSearchSteps(
        SUFFIX_PRESETS.banana.text,
        SUFFIX_PRESETS.banana.defaultPattern
      )
    )
  );

  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speed, setSpeed] = useState(640);
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);

  const activeTimelineLength =
    mode === "build" ? buildTimeline.length : searchTimeline.length;

  const rebuildForMode = useCallback(
    (targetMode: SuffixArrayMode, txt: string, pat: string): number => {
      const sVal = validateSuffixString(txt);
      if (!sVal.valid) {
        setInputError(sVal.error ?? "Chuỗi S không hợp lệ.");
        return 0;
      }
      if (targetMode === "search") {
        const pVal = validateSuffixPattern(pat);
        if (!pVal.valid) {
          setInputError(pVal.error ?? "Chuỗi truy vấn P không hợp lệ.");
          return 0;
        }
        setInputError(null);
        const steps: SuffixSearchStep[] = [];
        for (const step of generateSuffixSearchSteps(txt, pat)) {
          steps.push(step);
          if (steps.length >= SUFFIX_ARRAY_MAX_STEPS) break;
        }
        setSearchTimeline(steps);
        return steps.length;
      }
      setInputError(null);
      const steps: SuffixBuildStep[] = [];
      for (const step of generateSuffixBuildSteps(txt)) {
        steps.push(step);
        if (steps.length >= SUFFIX_ARRAY_MAX_STEPS) break;
      }
      setBuildTimeline(steps);
      return steps.length;
    },
    []
  );

  const handleModeSwitch = (nextMode: SuffixArrayMode) => {
    if (isAnimating || nextMode === mode) return;
    setMode(nextMode);
    setHoveredSaIndex(null);
    setCurrentStep(0);
    setIsAnimating(false);
    rebuildForMode(nextMode, textInput, patternInput);
  };

  const handleSelectPreset = (key: SuffixPresetKey) => {
    if (isAnimating) return;
    const preset = SUFFIX_PRESETS[key];
    setActivePreset(key);
    setTextInput(preset.text);
    setPatternInput(preset.defaultPattern);
    setHoveredSaIndex(null);
    setInputError(null);
    setCurrentStep(0);
    setIsAnimating(false);

    const bSteps = Array.from(generateSuffixBuildSteps(preset.text));
    const sSteps = Array.from(
      generateSuffixSearchSteps(preset.text, preset.defaultPattern)
    );
    setBuildTimeline(bSteps);
    setSearchTimeline(sSteps);
  };

  const handleTextChange = (value: string) => {
    if (isAnimating) return;
    const sanitized = value
      .replace(/[\x00-\x1F\x7F]/g, "")
      .slice(0, SUFFIX_ARRAY_MAX_LENGTH);
    setTextInput(sanitized);
    setActivePreset("custom");
    setInputError(null);
    setHoveredSaIndex(null);
    setBuildTimeline([]);
    setSearchTimeline([]);
    setCurrentStep(0);
  };

  const handlePatternChange = (value: string) => {
    if (isAnimating) return;
    const sanitized = value
      .replace(/[\x00-\x1F\x7F]/g, "")
      .slice(0, SUFFIX_ARRAY_MAX_PATTERN);
    setPatternInput(sanitized);
    setInputError(null);
    setSearchTimeline([]);
    if (mode === "search") {
      setCurrentStep(0);
    }
  };

  const handleReset = useCallback(() => {
    setIsAnimating(false);
    setHoveredSaIndex(null);
    const len = rebuildForMode(mode, textInput, patternInput);
    if (len === 0) {
      if (mode === "build") setBuildTimeline([]);
      else setSearchTimeline([]);
    }
    setCurrentStep(0);
  }, [mode, textInput, patternInput, rebuildForMode]);

  useEffect(() => {
    if (!isAnimating || activeTimelineLength === 0) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (currentStep < activeTimelineLength - 1) {
      timer = setTimeout(() => setCurrentStep((prev) => prev + 1), speed);
    } else {
      timer = setTimeout(() => setIsAnimating(false), Math.min(speed, 380));
    }
    return () => {
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [isAnimating, currentStep, activeTimelineLength, speed]);

  const handlePlayPause = () => {
    if (isAnimating) {
      setIsAnimating(false);
      return;
    }
    if (activeTimelineLength === 0) {
      const len = rebuildForMode(mode, textInput, patternInput);
      if (len === 0) return;
      setCurrentStep(0);
      setIsAnimating(true);
      return;
    }
    if (currentStep >= activeTimelineLength - 1) {
      setCurrentStep(0);
    }
    setIsAnimating(true);
  };

  const handleStepBack = () => {
    if (isAnimating || activeTimelineLength === 0 || currentStep <= 0) return;
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  const handleStepForward = () => {
    if (isAnimating) return;
    if (activeTimelineLength === 0) {
      const len = rebuildForMode(mode, textInput, patternInput);
      if (len === 0) return;
      setCurrentStep(0);
      return;
    }
    if (currentStep < activeTimelineLength - 1) {
      setCurrentStep((prev) => Math.min(activeTimelineLength - 1, prev + 1));
    }
  };

  const buildStep: SuffixBuildStep | undefined =
    mode === "build" && buildTimeline.length > 0
      ? buildTimeline[Math.min(currentStep, buildTimeline.length - 1)]
      : undefined;

  const searchStep: SuffixSearchStep | undefined =
    mode === "search" && searchTimeline.length > 0
      ? searchTimeline[Math.min(currentStep, searchTimeline.length - 1)]
      : undefined;

  const activeRows = useMemo(
    () => (mode === "build" ? (buildStep?.rows ?? []) : (searchStep?.rows ?? [])),
    [mode, buildStep, searchStep]
  );
  const displayText =
    mode === "build"
      ? (buildStep?.text ?? textInput)
      : (searchStep?.text ?? textInput);
  const displayPattern = searchStep?.pattern ?? patternInput;

  const isCompleted =
    activeTimelineLength > 0 && currentStep >= activeTimelineLength - 1;
  const isBuildDone = mode === "build" && buildStep?.phase === "BUILD_DONE";
  const isSearchDone =
    mode === "search" &&
    (searchStep?.phase === "SEARCH_DONE" ||
      searchStep?.phase === "SEARCH_NOT_FOUND");
  const isDone = isBuildDone || isSearchDone;

  // Compute distinct substrings count once LCP is complete
  const lcpStats = useMemo(() => {
    const n = displayText.length;
    if (activeRows.length !== n || n === 0) {
      return { maxLcp: 0, sumLcp: 0, distinctSubstrings: null as number | null };
    }
    let allFilled = true;
    let maxLcp = 0;
    let sumLcp = 0;
    for (const r of activeRows) {
      if (r.lcp === null) {
        allFilled = false;
      } else {
        sumLcp += r.lcp;
        if (r.lcp > maxLcp) maxLcp = r.lcp;
      }
    }
    const distinctSubstrings = allFilled ? (n * (n + 1)) / 2 - sumLcp : null;
    return { maxLcp, sumLcp, distinctSubstrings };
  }, [activeRows, displayText.length]);

  const matchedRanksSet = useMemo(
    () => new Set<number>(searchStep?.matchedRanks ?? []),
    [searchStep]
  );

  // Set of indices in original string S covered by final search occurrences
  const searchOccurrenceCharSet = useMemo(() => {
    const set = new Set<number>();
    if (!searchStep || searchStep.occurrences.length === 0) return set;
    const m = searchStep.pattern.length;
    for (const start of searchStep.occurrences) {
      for (let d = 0; d < m; d++) {
        set.add(start + d);
      }
    }
    return set;
  }, [searchStep]);

  const activeCodeLines =
    mode === "build" ? SUFFIX_BUILD_CODE_LINES : SUFFIX_SEARCH_CODE_LINES;
  const activeCodeLine =
    mode === "build" ? buildStep?.codeLine : searchStep?.codeLine;

  const currentMessage =
    mode === "build"
      ? (buildStep?.message ??
        `Sẵn sàng xây dựng Suffix Array & mảng LCP (Kasai) cho chuỗi S (tối đa ${SUFFIX_ARRAY_MAX_LENGTH} ký tự).`)
      : (searchStep?.message ??
        `Sẵn sàng tìm kiếm nhị phân mẫu P (tối đa ${SUFFIX_ARRAY_MAX_PATTERN} ký tự) trên Suffix Array.`);

  const playLabel = isAnimating
    ? "Tạm dừng"
    : activeTimelineLength === 0
      ? "Bắt đầu"
      : isCompleted
        ? "Chạy lại"
        : "Tiếp tục";

  const buildMeta = buildStep ? buildPhaseMeta(buildStep.phase) : null;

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
                  <HankoSeal kanji="尾" title="Suffix Array" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0]">
                    Lý thuyết Suffix Array, Kasai LCP &amp; Binary Search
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
              <SuffixArrayTheory />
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
          aria-label="Mở lý thuyết Suffix Array"
        >
          <BookOpen size={18} />
          <span>Lý thuyết</span>
        </button>
      </div>

      {/* HEADER */}
      <div className="flex items-center gap-3 mb-1.5">
        <HankoSeal kanji="尾" title="接尾辞配列 · Suffix Array" size="md" />
        <h1 className="text-3xl md:text-4xl font-extrabold text-center bg-linear-to-r from-[#faf5ec] via-[#e9c987] to-[#82b8c9] bg-clip-text text-transparent">
          Suffix Array &amp; Kasai LCP
        </h1>
      </div>
      <p className="text-slate-400 text-sm mb-3 text-center">
        Mảng Hậu Tố (接尾辞配列) ·{" "}
        <span className="font-mono text-[#e9c987]">Kasai LCP O(n)</span> · Tìm kiếm nhị phân mẫu{" "}
        <span className="font-mono text-[#82b8c9]">O(m log n)</span>
      </p>
      <KintsugiDivider className="w-56 mb-5" />

      {/* MODE TABS + PRESET BAR */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        {/* TWO INTERACTIVE MODE TABS */}
        <div
          role="tablist"
          aria-label="Chế độ Suffix Array"
          className="jp-shoji-panel inline-flex items-center gap-1.5 p-1.5 rounded-xl"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "build"}
            onClick={() => handleModeSwitch("build")}
            disabled={isAnimating}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs md:text-sm font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              mode === "build"
                ? "bg-[#d4a359] text-slate-950 shadow"
                : "text-slate-300 hover:text-[#f4ece0] hover:bg-slate-800/70"
            }`}
          >
            <Layers size={15} />
            <span>Build SA &amp; LCP</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "search"}
            onClick={() => handleModeSwitch("search")}
            disabled={isAnimating}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs md:text-sm font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              mode === "search"
                ? "bg-[#82b8c9] text-slate-950 shadow"
                : "text-slate-300 hover:text-[#f4ece0] hover:bg-slate-800/70"
            }`}
          >
            <Search size={15} />
            <span>Binary Search Pattern</span>
          </button>
        </div>

        {/* PRESETS */}
        <div className="jp-shoji-panel flex flex-wrap items-center justify-center gap-1.5 p-1.5 rounded-xl">
          {(Object.keys(SUFFIX_PRESETS) as SuffixPresetKey[]).map((key) => {
            const preset = SUFFIX_PRESETS[key];
            const isSelected = activePreset === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleSelectPreset(key)}
                disabled={isAnimating}
                className={`px-3 py-2 rounded-lg text-xs md:text-sm font-mono font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                  isSelected
                    ? "bg-[#d4a359]/25 text-[#e9c987] border border-[#d4a359]/60"
                    : "text-slate-300 hover:text-[#f4ece0] hover:bg-slate-800/70 border border-transparent"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* MAIN GRID */}
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        {/* LEFT 2 COLUMNS */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          <div className="jp-shoji-panel rounded-2xl p-4 md:p-5 flex flex-col gap-5">
            {/* INPUT CONTROLS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-950/75 border border-slate-800 rounded-xl p-3.5">
              <label className="flex flex-col gap-1 text-xs text-slate-400">
                <div className="flex items-center justify-between">
                  <span>Chuỗi gốc S (tối đa {SUFFIX_ARRAY_MAX_LENGTH} ký tự)</span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {textInput.length} / {SUFFIX_ARRAY_MAX_LENGTH}
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={SUFFIX_ARRAY_MAX_LENGTH}
                  value={textInput}
                  onChange={(e) => handleTextChange(e.target.value)}
                  disabled={isAnimating}
                  placeholder="BANANA"
                  className="px-3.5 py-2 bg-slate-900 border border-[#d4a359]/35 rounded-lg text-sm md:text-base text-[#f4ece0] font-mono font-bold tracking-widest focus:outline-none focus:border-[#e9c987] disabled:opacity-60"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs text-slate-400">
                <div className="flex items-center justify-between">
                  <span>
                    Mẫu truy vấn P{" "}
                    {mode === "build" && (
                      <span className="text-slate-500">(dùng cho tab Binary Search)</span>
                    )}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {patternInput.length} / {SUFFIX_ARRAY_MAX_PATTERN}
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={SUFFIX_ARRAY_MAX_PATTERN}
                  value={patternInput}
                  onChange={(e) => handlePatternChange(e.target.value)}
                  disabled={isAnimating}
                  placeholder="ANA"
                  className={`px-3.5 py-2 bg-slate-900 rounded-lg text-sm md:text-base text-[#f4ece0] font-mono font-bold tracking-widest focus:outline-none disabled:opacity-60 border ${
                    mode === "search"
                      ? "border-[#82b8c9]/65 focus:border-[#82b8c9]"
                      : "border-slate-700 focus:border-[#82b8c9]/60"
                  }`}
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
            {mode === "build" ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-slate-950/85 border border-slate-800 rounded-xl px-3 py-2.5">
                  <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                    Giai đoạn xây dựng
                  </span>
                  {buildMeta ? (
                    <span
                      className={`inline-block mt-0.5 text-[11px] font-mono font-bold px-2 py-0.5 rounded border ${buildMeta.className}`}
                    >
                      {buildMeta.tag} · {buildMeta.label}
                    </span>
                  ) : (
                    <span className="font-mono text-xs text-slate-400">Chờ chạy</span>
                  )}
                </div>

                <div className="bg-slate-950/85 border border-[#d4a359]/30 rounded-xl px-3 py-2.5">
                  <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                    Kasai h · So sánh
                  </span>
                  <span className="font-mono text-base font-bold text-[#e9c987]">
                    {buildStep?.kasaiCurrentH !== null &&
                    buildStep?.kasaiCurrentH !== undefined
                      ? `h = ${buildStep.kasaiCurrentH}`
                      : "—"}
                    <span className="text-xs text-slate-500 font-normal ml-1.5">
                      ({buildStep?.kasaiComparisons ?? 0} cmp)
                    </span>
                  </span>
                </div>

                <div className="bg-slate-950/85 border border-amber-500/30 rounded-xl px-3 py-2.5">
                  <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                    LCP lớn nhất
                  </span>
                  <span className="font-mono text-base font-bold text-amber-300">
                    {lcpStats.maxLcp}
                    <span className="text-xs text-slate-500 font-normal ml-1.5">
                      (Σ = {lcpStats.sumLcp})
                    </span>
                  </span>
                </div>

                <div className="bg-slate-950/85 border border-emerald-500/30 rounded-xl px-3 py-2.5">
                  <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                    Chuỗi con phân biệt
                  </span>
                  <span className="font-mono text-base font-bold text-emerald-400">
                    {lcpStats.distinctSubstrings !== null
                      ? lcpStats.distinctSubstrings
                      : "—"}
                  </span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-slate-950/85 border border-[#82b8c9]/35 rounded-xl px-3 py-2.5">
                  <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                    Giai đoạn nhị phân
                  </span>
                  <span className="font-mono text-xs font-bold text-[#82b8c9]">
                    {searchStep?.stage === "LOWER_BOUND"
                      ? "1/2 · Lower Bound"
                      : searchStep?.stage === "UPPER_BOUND"
                        ? "2/2 · Upper Bound"
                        : searchStep?.stage === "DONE"
                          ? "Hoàn tất"
                          : "Chờ chạy"}
                  </span>
                </div>

                <div className="bg-slate-950/85 border border-amber-500/30 rounded-xl px-3 py-2.5">
                  <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                    Đoạn tìm [lo, hi]
                  </span>
                  <span className="font-mono text-base font-bold text-amber-300">
                    {searchStep ? `[${searchStep.lo}, ${searchStep.hi}]` : "—"}
                    {searchStep?.mid !== null && searchStep?.mid !== undefined && (
                      <span className="text-xs text-sky-300 ml-1.5">
                        mid={searchStep.mid}
                      </span>
                    )}
                  </span>
                </div>

                <div className="bg-slate-950/85 border border-slate-800 rounded-xl px-3 py-2.5">
                  <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                    Số phép thử O(log n)
                  </span>
                  <span className="font-mono text-base font-bold text-[#e9c987]">
                    {searchStep?.probes ?? 0}
                  </span>
                </div>

                <div className="bg-slate-950/85 border border-emerald-500/35 rounded-xl px-3 py-2.5">
                  <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                    Vị trí khớp trong S
                  </span>
                  <span className="font-mono text-sm font-bold text-emerald-400 break-all">
                    {searchStep && searchStep.occurrences.length > 0
                      ? `[${searchStep.occurrences.join(", ")}]`
                      : searchStep?.phase === "SEARCH_NOT_FOUND"
                        ? "Không có"
                        : "—"}
                  </span>
                </div>
              </div>
            )}

            {/* 1. ORIGINAL INDEXED STRING S[0..n-1] STRIP */}
            <div className="bg-slate-950/85 border border-[#d4a359]/35 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#e9c987]">
                  <Sparkles size={14} className="text-[#82b8c9]" />
                  <span>Chuỗi gốc S[0..{Math.max(0, displayText.length - 1)}]</span>
                </div>
                <span className="font-mono text-[11px] text-slate-400">
                  n = {displayText.length}
                  {mode === "build" && buildStep?.rankArray && (
                    <span className="ml-2 text-[#e9c987]">
                      · hiển thị rank[i] bên dưới
                    </span>
                  )}
                </span>
              </div>

              <div className="overflow-x-auto pb-1 custom-scrollbar">
                <div className="flex items-start justify-center gap-1.5 min-w-max mx-auto py-1">
                  {Array.from(displayText).map((ch, idx) => {
                    // Highlighting logic on S[0..n-1]
                    const isHoverSlice =
                      hoveredSaIndex !== null && idx >= hoveredSaIndex;
                    const isExtractSlice =
                      mode === "build" &&
                      buildStep?.phase === "EXTRACT" &&
                      buildStep.extractIndex !== null &&
                      idx >= buildStep.extractIndex;

                    const isKasaiCurrentPrefix =
                      mode === "build" &&
                      buildStep?.kasaiTextIndex !== null &&
                      buildStep?.kasaiTextIndex !== undefined &&
                      buildStep.activeLcpLen > 0 &&
                      idx >= buildStep.kasaiTextIndex &&
                      idx < buildStep.kasaiTextIndex + buildStep.activeLcpLen;

                    const isKasaiPrevPrefix =
                      mode === "build" &&
                      buildStep?.kasaiPrevTextIndex !== null &&
                      buildStep?.kasaiPrevTextIndex !== undefined &&
                      buildStep.activeLcpLen > 0 &&
                      idx >= buildStep.kasaiPrevTextIndex &&
                      idx < buildStep.kasaiPrevTextIndex + buildStep.activeLcpLen;

                    const isKasaiStart =
                      mode === "build" &&
                      (buildStep?.kasaiTextIndex === idx ||
                        buildStep?.kasaiPrevTextIndex === idx);

                    const midRow =
                      mode === "search" &&
                      searchStep &&
                      searchStep.mid !== null &&
                      searchStep.mid >= 0 &&
                      searchStep.mid < searchStep.rows.length
                        ? searchStep.rows[searchStep.mid]
                        : null;

                    const isSearchMidPrefix =
                      midRow !== null &&
                      idx >= midRow.saIndex &&
                      idx < midRow.saIndex + displayPattern.length;

                    const isSearchOccurrence =
                      mode === "search" && searchOccurrenceCharSet.has(idx);
                    const isSearchOccurrenceStart =
                      mode === "search" &&
                      (searchStep?.occurrences.includes(idx) ?? false);

                    let cellClass =
                      "bg-slate-900/90 border-slate-800 text-[#faf5ec]";
                    if (isSearchOccurrence) {
                      cellClass =
                        "bg-emerald-500/25 border-emerald-400 text-emerald-100 ring-1 ring-emerald-400/60";
                    } else if (isSearchMidPrefix) {
                      cellClass =
                        searchStep?.midComparison === 0
                          ? "bg-emerald-500/20 border-emerald-400 text-emerald-100"
                          : "bg-sky-500/20 border-sky-400 text-sky-100";
                    } else if (isKasaiCurrentPrefix || isKasaiPrevPrefix) {
                      cellClass =
                        "bg-[#d4a359]/30 border-[#e9c987] text-[#fef08a] ring-1 ring-[#e9c987]/60";
                    } else if (isKasaiStart) {
                      cellClass =
                        "bg-amber-500/20 border-amber-400 text-amber-100";
                    } else if (isExtractSlice) {
                      cellClass =
                        idx === buildStep?.extractIndex
                          ? "bg-sky-500/30 border-sky-400 text-sky-100 ring-1 ring-sky-400/60"
                          : "bg-sky-500/15 border-sky-500/45 text-sky-200";
                    } else if (isHoverSlice) {
                      cellClass =
                        "bg-[#82b8c9]/20 border-[#82b8c9]/70 text-[#faf5ec]";
                    }

                    const rankVal =
                      mode === "build" && buildStep?.rankArray
                        ? buildStep.rankArray[idx]
                        : null;

                    return (
                      <div key={`s-char-${idx}`} className="flex flex-col items-center gap-1">
                        <span
                          className={`font-mono text-[10px] ${
                            isSearchOccurrenceStart
                              ? "text-emerald-400 font-extrabold"
                              : buildStep?.extractIndex === idx ||
                                  buildStep?.kasaiTextIndex === idx
                                ? "text-[#e9c987] font-bold"
                                : "text-slate-500"
                          }`}
                        >
                          {idx}
                        </span>
                        <div
                          className={`w-9 h-10 sm:w-10 sm:h-11 rounded-lg border font-mono text-base font-extrabold flex items-center justify-center transition-all duration-150 ${cellClass}`}
                        >
                          {formatSuffixChar(ch)}
                        </div>
                        {rankVal !== null && (
                          <span
                            className={`font-mono text-[10px] px-1.5 py-0.2 rounded ${
                              buildStep?.kasaiTextIndex === idx
                                ? "bg-[#d4a359]/25 text-[#e9c987] font-bold"
                                : "text-slate-500"
                            }`}
                            title={`rank[${idx}] = ${rankVal}`}
                          >
                            r={rankVal}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* KASAI LIVE INSPECTOR CALLOUT (Phase 3) */}
              {mode === "build" &&
                buildStep &&
                (buildStep.phase === "KASAI_COMPUTE" ||
                  buildStep.phase === "KASAI_RECORD" ||
                  buildStep.phase === "KASAI_FIRST") && (
                  <div className="px-3.5 py-2.5 rounded-xl bg-[#d4a359]/10 border border-[#d4a359]/45 flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-[#f4ece0]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#d4a359]/25 text-[#e9c987] font-bold">
                        Kasai i = {buildStep.kasaiTextIndex}
                      </span>
                      <span>
                        k = rank[{buildStep.kasaiTextIndex}] ={" "}
                        <strong className="text-amber-300">{buildStep.activeRank}</strong>
                      </span>
                      {buildStep.kasaiPrevTextIndex !== null && (
                        <span>
                          · prev = SA[{(buildStep.activeRank ?? 1) - 1}] ={" "}
                          <strong className="text-sky-300">
                            {buildStep.kasaiPrevTextIndex}
                          </strong>
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {buildStep.kasaiStartH !== null && (
                        <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                          h_start = {buildStep.kasaiStartH}
                        </span>
                      )}
                      {buildStep.kasaiCurrentH !== null && (
                        <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-extrabold">
                          LCP[{buildStep.activeRank}] = {buildStep.kasaiCurrentH}
                        </span>
                      )}
                    </div>
                  </div>
                )}

              {/* SEARCH LIVE INSPECTOR CALLOUT */}
              {mode === "search" && searchStep && (
                <div
                  className={`px-3.5 py-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 font-mono text-xs ${
                    searchStep.phase === "SEARCH_DONE"
                      ? "bg-emerald-950/50 border-emerald-400/50 text-emerald-100"
                      : searchStep.phase === "SEARCH_NOT_FOUND"
                        ? "bg-red-950/45 border-red-400/50 text-red-100"
                        : "bg-slate-900/90 border-[#82b8c9]/40 text-slate-200"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#82b8c9]">
                      P = &ldquo;{searchStep.pattern}&rdquo;
                    </span>
                    {searchStep.mid !== null && searchStep.midPrefix !== null && (
                      <span>
                        · S[SA[{searchStep.mid}]..+{searchStep.pattern.length}] ={" "}
                        <strong className="text-[#e9c987]">
                          &ldquo;{searchStep.midPrefix}&rdquo;
                        </strong>{" "}
                        {searchStep.midComparison === 0
                          ? "=== P"
                          : searchStep.midComparison === -1
                            ? "< P"
                            : "> P"}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {searchStep.leftBound !== null && (
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200">
                        left = {searchStep.leftBound}
                      </span>
                    )}
                    {searchStep.rightBound !== null && (
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200">
                        right = {searchStep.rightBound}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* COMPLETION BANNER */}
            {isBuildDone && buildStep && (
              <div className="px-3.5 py-2.5 rounded-xl bg-emerald-950/55 border border-emerald-400/50 flex flex-wrap items-center justify-between gap-2 text-emerald-200 text-xs md:text-sm font-semibold">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                  <span>
                    SA ={" "}
                    <strong className="font-mono text-emerald-100">
                      [{buildStep.rows.map((r) => r.saIndex).join(", ")}]
                    </strong>{" "}
                    · LCP ={" "}
                    <strong className="font-mono text-[#e9c987]">
                      [{buildStep.rows.map((r) => r.lcp ?? 0).join(", ")}]
                    </strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleModeSwitch("search")}
                  className="px-3 py-1 rounded-lg bg-[#82b8c9] hover:bg-[#9ed0e0] text-slate-950 font-bold text-xs transition-colors"
                >
                  Thử Binary Search P →
                </button>
              </div>
            )}

            {/* 2. INTERACTIVE SUFFIX TABLE */}
            <div className="bg-slate-950/85 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#e9c987]">
                  <ArrowDownAZ size={15} className="text-[#d4a359]" />
                  <span>Bảng Hậu Tố (Rank k | SA[k] | LCP[k] | Suffix)</span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  {mode === "build"
                    ? "Di chuột lên hàng để chiếu lên chuỗi S"
                    : "Các con trỏ [lo] [mid] [hi] thu hẹp khoảng khớp"}
                </span>
              </div>

              {activeRows.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-500 italic">
                  Nhấn &ldquo;Bắt đầu&rdquo; để trích xuất hậu tố và xây dựng Suffix Array.
                </div>
              ) : (
                <div className="overflow-x-auto custom-scrollbar">
                  <div className="min-w-[500px] space-y-1.5">
                    {/* TABLE HEADER */}
                    <div className="grid grid-cols-[96px_64px_92px_1fr] gap-2 px-3 py-2 rounded-lg bg-slate-900/90 border border-slate-800 text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold">
                      <div>Rank k</div>
                      <div className="text-center">SA[k]</div>
                      <div className="text-center">LCP[k]</div>
                      <div>Suffix S[SA[k]..]</div>
                    </div>

                    {/* ANIMATED ROWS */}
                    {activeRows.map((row, k) => {
                      // Build mode highlights
                      const isBuildActive =
                        mode === "build" && buildStep?.activeRank === k;
                      const isBuildCompare =
                        mode === "build" && buildStep?.compareRank === k;
                      const isBuildSorted =
                        mode === "build" &&
                        buildStep !== undefined &&
                        buildStep.sortedPrefixCount > 0 &&
                        k < buildStep.sortedPrefixCount;
                      const isKasaiPair =
                        mode === "build" &&
                        buildStep !== undefined &&
                        (buildStep.phase === "KASAI_COMPUTE" ||
                          buildStep.phase === "KASAI_RECORD") &&
                        (isBuildActive || isBuildCompare);

                      // Search mode highlights
                      const isSearchInBand =
                        mode === "search" &&
                        searchStep !== undefined &&
                        searchStep.stage !== "DONE" &&
                        k >= searchStep.lo &&
                        k <= searchStep.hi;
                      const isSearchMid =
                        mode === "search" && searchStep?.mid === k;
                      const isSearchLo =
                        mode === "search" &&
                        searchStep !== undefined &&
                        searchStep.stage !== "DONE" &&
                        searchStep.lo === k;
                      const isSearchHi =
                        mode === "search" &&
                        searchStep !== undefined &&
                        searchStep.stage !== "DONE" &&
                        searchStep.hi === k;
                      const isSearchMatchedRow =
                        mode === "search" && matchedRanksSet.has(k);

                      // Row background/border styling
                      let rowStyle =
                        "bg-slate-900/65 border-slate-800/90 hover:border-slate-700";
                      if (mode === "build") {
                        if (isKasaiPair) {
                          rowStyle =
                            "bg-[#d4a359]/15 border-[#e9c987]/80 ring-1 ring-[#d4a359]/50";
                        } else if (isBuildActive) {
                          rowStyle =
                            buildStep?.phase === "EXTRACT"
                              ? "bg-sky-500/15 border-sky-400 ring-1 ring-sky-400/50"
                              : buildStep?.phase === "SORT_PLACE"
                                ? "bg-emerald-500/15 border-emerald-400 ring-1 ring-emerald-400/50"
                                : "bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/50";
                        } else if (isBuildCompare) {
                          rowStyle =
                            "bg-sky-500/10 border-sky-400/60";
                        } else if (isBuildSorted && buildStep?.phase !== "BUILD_DONE") {
                          rowStyle =
                            "bg-emerald-950/20 border-emerald-500/25";
                        }
                      } else {
                        if (isSearchMid) {
                          rowStyle =
                            searchStep?.midComparison === 0
                              ? "bg-emerald-500/20 border-emerald-400 ring-2 ring-emerald-400/60"
                              : "bg-amber-500/20 border-amber-400 ring-2 ring-amber-400/60";
                        } else if (isSearchMatchedRow) {
                          rowStyle =
                            "bg-emerald-950/45 border-emerald-500/60";
                        } else if (isSearchInBand) {
                          rowStyle =
                            "bg-slate-900/95 border-[#82b8c9]/45";
                        } else {
                          rowStyle =
                            "bg-slate-950/50 border-slate-800/60 opacity-45";
                        }
                      }

                      // Gold prefix length for LCP highlighting in Build mode
                      const goldPrefixLen =
                        mode === "build"
                          ? isKasaiPair
                            ? (buildStep?.activeLcpLen ?? 0)
                            : row.lcp !== null && row.lcp > 0
                              ? row.lcp
                              : 0
                          : 0;

                      // Pattern prefix length in Search mode
                      const searchPrefixLen =
                        mode === "search" && (isSearchMid || isSearchMatchedRow)
                          ? Math.min(displayPattern.length, row.suffix.length)
                          : 0;

                      const lcpBarWidth =
                        row.lcp !== null && displayText.length > 0
                          ? Math.min(
                              100,
                              Math.round((row.lcp / displayText.length) * 100)
                            )
                          : 0;

                      return (
                        <motion.div
                          key={`suffix-row-${row.saIndex}`}
                          layout
                          transition={{ type: "spring", stiffness: 360, damping: 32 }}
                          onMouseEnter={() => setHoveredSaIndex(row.saIndex)}
                          onMouseLeave={() => setHoveredSaIndex(null)}
                          className={`grid grid-cols-[96px_64px_92px_1fr] gap-2 items-center px-3 py-2 rounded-lg border font-mono text-xs md:text-sm transition-colors ${rowStyle}`}
                        >
                          {/* RANK k + POINTER PILLS */}
                          <div className="flex items-center gap-1 flex-wrap">
                            <span className="font-bold text-slate-300 w-5">{k}</span>
                            {isSearchLo && (
                              <span className="px-1.5 py-0.2 rounded bg-sky-500/25 border border-sky-400/60 text-sky-200 text-[10px] font-bold">
                                lo
                              </span>
                            )}
                            {isSearchMid && (
                              <span className="px-1.5 py-0.2 rounded bg-amber-400 text-slate-950 text-[10px] font-extrabold">
                                mid
                              </span>
                            )}
                            {isSearchHi && (
                              <span className="px-1.5 py-0.2 rounded bg-fuchsia-500/25 border border-fuchsia-400/60 text-fuchsia-200 text-[10px] font-bold">
                                hi
                              </span>
                            )}
                            {mode === "search" &&
                              searchStep?.stage === "DONE" &&
                              isSearchMatchedRow && (
                                <span className="px-1.5 py-0.2 rounded bg-emerald-500/25 border border-emerald-400/60 text-emerald-200 text-[10px] font-bold">
                                  khớp
                                </span>
                              )}
                          </div>

                          {/* SA[k] */}
                          <div className="text-center">
                            <span className="inline-block min-w-[28px] px-2 py-0.5 rounded bg-slate-950/90 border border-[#82b8c9]/35 text-[#82b8c9] font-bold">
                              {row.saIndex}
                            </span>
                          </div>

                          {/* LCP[k] */}
                          <div className="flex flex-col items-center gap-1">
                            {row.lcp === null ? (
                              <span className="text-slate-600">—</span>
                            ) : (
                              <>
                                <span
                                  className={`font-bold ${
                                    isKasaiPair && isBuildActive
                                      ? "text-[#fef08a]"
                                      : row.lcp > 0
                                        ? "text-[#e9c987]"
                                        : "text-slate-500"
                                  }`}
                                >
                                  {row.lcp}
                                </span>
                                <div className="w-12 h-1 rounded-full bg-slate-800 overflow-hidden">
                                  <div
                                    className="h-full bg-linear-to-r from-[#d4a359] to-[#fef08a] transition-all duration-200"
                                    style={{ width: `${lcpBarWidth}%` }}
                                  />
                                </div>
                              </>
                            )}
                          </div>

                          {/* SUFFIX STRING WITH PREFIX HIGHLIGHTING */}
                          <div className="flex items-center gap-0.5 overflow-x-auto">
                            {Array.from(row.suffix).map((ch, cIdx) => {
                              const isGoldLcpChar =
                                mode === "build" && cIdx < goldPrefixLen;
                              const isSearchPrefixChar =
                                mode === "search" && cIdx < searchPrefixLen;

                              let chClass = "text-slate-200";
                              if (isGoldLcpChar) {
                                chClass = isKasaiPair
                                  ? "bg-[#d4a359]/35 text-[#fef08a] border-b-2 border-[#e9c987] rounded-xs px-0.5 font-extrabold"
                                  : "bg-[#d4a359]/18 text-[#e9c987] rounded-xs px-0.5 font-bold";
                              } else if (isSearchPrefixChar) {
                                if (
                                  isSearchMatchedRow ||
                                  (isSearchMid && searchStep?.midComparison === 0)
                                ) {
                                  chClass =
                                    "bg-emerald-500/30 text-emerald-200 border-b-2 border-emerald-400 rounded-xs px-0.5 font-extrabold";
                                } else if (
                                  isSearchMid &&
                                  searchStep?.midComparison === -1
                                ) {
                                  chClass =
                                    "bg-sky-500/25 text-sky-200 border-b-2 border-sky-400 rounded-xs px-0.5 font-bold";
                                } else {
                                  chClass =
                                    "bg-red-500/25 text-red-200 border-b-2 border-red-400 rounded-xs px-0.5 font-bold";
                                }
                              }

                              return (
                                <span
                                  key={`r-${row.saIndex}-c-${cIdx}`}
                                  className={`tracking-wider ${chClass}`}
                                >
                                  {formatSuffixChar(ch)}
                                </span>
                              );
                            })}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* LEGEND */}
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-400 pt-2 border-t border-slate-800/80">
                {mode === "build" ? (
                  <>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#d4a359]/45 border border-[#e9c987]" />
                      Tiền tố chung LCP[k] (vàng Kintsugi)
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-sky-500/35 border border-sky-400" />
                      Hậu tố trích xuất / so sánh
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/35 border border-emerald-400" />
                      Đã sắp xếp đúng hạng
                    </span>
                  </>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-amber-400/50 border border-amber-400" />
                      mid đang kiểm tra
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/40 border border-emerald-400" />
                      Tiền tố khớp mẫu P
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#82b8c9]/30 border border-[#82b8c9]" />
                      Khoảng tìm [lo..hi]
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* STATUS MESSAGE BAR */}
          <div
            className={`bg-slate-900 border-l-4 ${
              inputError || searchStep?.phase === "SEARCH_NOT_FOUND"
                ? "border-red-500"
                : isDone
                  ? "border-emerald-400"
                  : mode === "search"
                    ? "border-[#82b8c9]"
                    : "border-[#d4a359]"
            } p-4 rounded-r-xl shadow-lg flex items-center justify-between gap-3`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <Activity
                size={18}
                className={
                  inputError || searchStep?.phase === "SEARCH_NOT_FOUND"
                    ? "text-red-400 shrink-0"
                    : isDone
                      ? "text-emerald-400 shrink-0"
                      : mode === "search"
                        ? "text-[#82b8c9] shrink-0"
                        : "text-[#e9c987] shrink-0"
                }
              />
              <p className="font-mono text-slate-200 text-sm break-words">
                {currentMessage}
              </p>
            </div>
            {activeTimelineLength > 0 && (
              <span className="text-xs font-mono text-slate-400 shrink-0">
                Bước {currentStep + 1} / {activeTimelineLength}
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
                disabled={
                  isAnimating || activeTimelineLength === 0 || currentStep <= 0
                }
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <SkipBack size={16} /> Lùi
              </button>

              <button
                type="button"
                onClick={handleStepForward}
                disabled={
                  isAnimating ||
                  (activeTimelineLength > 0 &&
                    currentStep >= activeTimelineLength - 1)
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
                <span className="font-bold text-slate-200">
                  {mode === "build" ? "Pseudocode · Build & LCP" : "Pseudocode · Binary Search"}
                </span>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#d4a359]/15 border border-[#d4a359]/40 text-[#e9c987]">
                {mode === "build" ? "Kasai O(n)" : "O(m log n)"}
              </span>
            </div>
            <div className="p-4 bg-[#161214] overflow-x-auto min-h-[420px]">
              <table className="w-full border-collapse font-mono text-xs">
                <tbody>
                  {activeCodeLines.map((line, i) => {
                    const isActive =
                      activeTimelineLength > 0 && activeCodeLine === i + 1;
                    return (
                      <tr
                        key={`${mode}-line-${i}`}
                        className={`${
                          isActive ? "bg-amber-500/20" : ""
                        } transition-colors`}
                      >
                        <td className="w-6 text-right pr-2.5 py-0.5 text-slate-600 border-r border-slate-700/50 select-none">
                          {i + 1}
                        </td>
                        <td
                          className={`pl-2.5 py-0.5 whitespace-pre-wrap ${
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
