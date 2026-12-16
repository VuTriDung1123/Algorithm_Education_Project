"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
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
  SkipBack,
  SkipForward,
  RotateCcw,
  Search,
  GitBranch,
  Scissors,
  Sparkles,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import TreeView from "@/components/Visualization/Tree/TreeView";
import { HankoSeal, KintsugiDivider } from "@/components/JapaneseDecor";
import {
  SUFFIX_SENTINEL,
  SUFFIX_TREE_MAX_LENGTH,
  SUFFIX_TREE_PRESETS,
  SuffixTreePhase,
  SuffixTreeStep,
  generateSuffixTreeBuildSteps,
  generateSuffixTreeSearchSteps,
  validateSuffixBaseString,
  validateSuffixQuery,
} from "@/lib/string/suffixTreeLogic";
import {
  SuffixTreeCodeContext,
  suffixTreeSnippets,
} from "@/lib/string/suffixTreeCode";

const DEFAULT_PRESET = SUFFIX_TREE_PRESETS[0];

function getPhaseBadge(phase: SuffixTreePhase): {
  label: string;
  className: string;
} {
  switch (phase) {
    case "INIT":
      return {
        label: "Khởi tạo ROOT",
        className: "bg-slate-800 border-slate-700 text-slate-300",
      };
    case "START_SUFFIX":
      return {
        label: "Chèn hậu tố S[i..]",
        className: "bg-amber-500/20 border-amber-400/50 text-amber-200",
      };
    case "TRAVERSE_EDGE":
      return {
        label: "Khớp cạnh nén",
        className: "bg-sky-500/20 border-sky-400/50 text-sky-200",
      };
    case "ADD_LEAF":
      return {
        label: "Gắn nút lá mới",
        className: "bg-blue-500/20 border-blue-400/50 text-blue-200",
      };
    case "SPLIT_EDGE":
      return {
        label: "Tách cạnh (Edge Split)",
        className: "bg-purple-500/25 border-purple-400/60 text-purple-200",
      };
    case "BUILD_DONE":
      return {
        label: "Hoàn tất Suffix Tree",
        className: "bg-emerald-500/20 border-emerald-400/50 text-emerald-200",
      };
    case "SEARCH_START":
      return {
        label: "Bắt đầu tìm O(m + k)",
        className: "bg-amber-500/20 border-amber-400/50 text-amber-200",
      };
    case "SEARCH_EDGE":
      return {
        label: "Đối chiếu cạnh nén",
        className: "bg-sky-500/20 border-sky-400/50 text-sky-200",
      };
    case "SEARCH_MISMATCH":
      return {
        label: "Không khớp chuỗi con",
        className: "bg-rose-500/25 border-rose-400/60 text-rose-200",
      };
    case "SEARCH_COLLECT":
      return {
        label: "DFS thu thập nút lá",
        className: "bg-purple-500/25 border-purple-400/60 text-purple-200",
      };
    case "SEARCH_DONE":
      return {
        label: "Tìm thấy toàn bộ vị trí",
        className: "bg-emerald-500/20 border-emerald-400/50 text-emerald-200",
      };
  }
}

const SuffixTreeTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong className="text-[#e9c987]">
        Suffix Tree (Cây Hậu Tố Nén · 接尾辞木)
      </strong>{" "}
      là phiên bản <strong>nén đường đi (Compressed Trie / Radix Tree)</strong>{" "}
      của toàn bộ các hậu tố thuộc chuỗi <code>T = S + &apos;$&apos;</code>. Đây
      là một trong những cấu trúc dữ liệu chuỗi quyền năng nhất trong khoa học
      máy tính.
    </p>

    <div className="rounded-xl bg-slate-950/80 border border-[#d4a359]/25 p-4 space-y-2">
      <h3 className="font-bold text-[#e9c987]">
        1. Tại sao bắt buộc gắn ký tự Sentinel &lsquo;$&rsquo;?
      </h3>
      <p>
        Nếu không có ký tự kết thúc duy nhất <code>$</code> (không xuất hiện
        trong <code>S</code>), một hậu tố ngắn hơn có thể là tiền tố của hậu tố
        khác (ví dụ trong <code>&quot;ABAB&quot;</code>, hậu tố{" "}
        <code>&quot;AB&quot;</code> là tiền tố của <code>&quot;ABAB&quot;</code>
        ) nên sẽ bị chìm vào nút trong. Khi thêm <code>$</code>,{" "}
        <strong>không hậu tố nào là tiền tố của hậu tố khác</strong> → mọi hậu
        tố <code>T[i..]</code> đều kết thúc tại đúng{" "}
        <strong>1 nút lá duy nhất</strong> mang chỉ số <code>i</code>!
      </p>
    </div>

    <div className="rounded-xl bg-slate-950/80 border border-[#d4a359]/25 p-4 space-y-2">
      <h3 className="font-bold text-[#e9c987]">
        2. Nén từ O(n²) nút xuống còn ≤ 2n nút nhờ Tách cạnh (Edge Splitting)
      </h3>
      <ul className="list-disc pl-5 space-y-1.5">
        <li>
          Một <em>Suffix Trie chưa nén</em> (1 ký tự/cạnh) có thể tốn tới{" "}
          <span className="text-rose-400 font-mono font-bold">
            O(n²) ≈ n(n+1)/2
          </span>{" "}
          nút!
        </li>
        <li>
          <strong>Suffix Tree</strong> gộp mọi chuỗi nút bậc 1 thành 1 cạnh mang{" "}
          <strong>nhãn chuỗi con nén</strong> (thực tế chỉ cần lưu cặp chỉ số{" "}
          <code>[start, end]</code> → bộ nhớ tổng đúng{" "}
          <span className="text-emerald-400 font-mono font-bold">O(n)</span>).
        </li>
        <li>
          Mỗi nút trong mới chỉ sinh ra khi <strong>tách cạnh</strong> (như{" "}
          <code>&quot;ANA$&quot; → &quot;A&quot; → (&quot;NA$&quot;, &quot;$&quot;)</code>
          ), nên mọi nút trong luôn có <strong>≥ 2 nhánh con</strong>. Một cây
          có đúng <code>n</code> lá mà mọi nút trong có ≥ 2 con thì có tối đa{" "}
          <code>n - 1</code> nút trong → tổng số nút luôn{" "}
          <span className="text-emerald-400 font-mono font-bold">
            ≤ 2n - 1 &lt; 2n
          </span>
          !
        </li>
      </ul>
    </div>

    <div className="space-y-1.5">
      <h3 className="font-bold text-[#e9c987]">
        3. Tìm kiếm chuỗi con siêu tốc O(m + k)
      </h3>
      <p>
        Để tìm mọi vị trí xuất hiện của mẫu <code>P</code> (độ dài{" "}
        <code>m</code>): ta chỉ việc đi từ <code>ROOT</code> đối chiếu đúng{" "}
        <code>m</code> ký tự dọc theo các cạnh nén (tốn{" "}
        <span className="text-emerald-400 font-mono font-bold">O(m)</span> —
        không phụ thuộc vào độ dài văn bản <code>n</code>!). Khi khớp xong{" "}
        <code>P</code> tại một nút hoặc giữa một cạnh,{" "}
        <strong>toàn bộ k lá trong cây con phía dưới</strong> chính là tất cả
        chỉ số xuất hiện của <code>P</code> trong <code>S</code> → tổng thời
        gian <span className="text-emerald-400 font-mono font-bold">O(m + k)</span>.
      </p>
    </div>

    <p className="text-xs text-slate-400 border-t border-slate-800 pt-3">
      <strong>Lưu ý chuyên sâu:</strong> Ở bản trực quan này ta dựng cây từng
      hậu tố để quan sát rõ thao tác <em>tách cạnh</em>; trong thực tế{" "}
      <strong>Thuật toán Ukkonen (1995)</strong> dựng Suffix Tree trực tuyến
      chỉ trong <span className="text-emerald-400 font-mono">O(n)</span>. Ứng
      dụng mạnh trong <em>Tin sinh học (đối chiếu hệ gen DNA)</em>, tìm chuỗi
      con lặp dài nhất (LRS), và máy tìm kiếm toàn văn.
    </p>
  </div>
);

export default function SuffixTreePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center">
          Đang tải mô phỏng Suffix Tree...
        </div>
      }
    >
      <SuffixTreeVisualizer />
    </Suspense>
  );
}

function SuffixTreeVisualizer() {
  const [baseString, setBaseString] = useState<string>(DEFAULT_PRESET.text);
  const [textInput, setTextInput] = useState<string>(DEFAULT_PRESET.text);
  const [queryInput, setQueryInput] = useState<string>(
    DEFAULT_PRESET.defaultQuery
  );
  const [activeTab, setActiveTab] = useState<SuffixTreeCodeContext>("BUILD");

  const [timeline, setTimeline] = useState<SuffixTreeStep[]>(() =>
    Array.from(generateSuffixTreeBuildSteps(DEFAULT_PRESET.text))
  );
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isTheoryOpen, setIsTheoryOpen] = useState<boolean>(false);

  const runBuildTimeline = useCallback(
    (raw: string, autoPlay: boolean): boolean => {
      const { sanitized, error } = validateSuffixBaseString(raw);
      if (error) {
        setValidationError(error);
        return false;
      }
      const steps = Array.from(generateSuffixTreeBuildSteps(sanitized));
      if (steps.length === 0) return false;
      setValidationError(null);
      setBaseString(sanitized);
      setTextInput(sanitized);
      setActiveTab("BUILD");
      setTimeline(steps);
      setCurrentStep(0);
      setIsPlaying(autoPlay);
      return true;
    },
    []
  );

  const runSearchTimeline = useCallback(
    (rawBase: string, rawQuery: string, autoPlay: boolean): boolean => {
      const baseCheck = validateSuffixBaseString(rawBase);
      if (baseCheck.error) {
        setValidationError(baseCheck.error);
        return false;
      }
      const queryCheck = validateSuffixQuery(rawQuery);
      if (queryCheck.error) {
        setValidationError(queryCheck.error);
        return false;
      }
      const steps = Array.from(
        generateSuffixTreeSearchSteps(baseCheck.sanitized, queryCheck.sanitized)
      );
      if (steps.length === 0) return false;
      setValidationError(null);
      setBaseString(baseCheck.sanitized);
      setQueryInput(queryCheck.sanitized);
      setActiveTab("SEARCH");
      setTimeline(steps);
      setCurrentStep(0);
      setIsPlaying(autoPlay);
      return true;
    },
    []
  );

  useEffect(() => {
    if (!isPlaying || timeline.length <= 1) return;
    const delayMs = Math.round(850 / speed);
    const timer = setTimeout(() => {
      if (currentStep >= timeline.length - 1) {
        setIsPlaying(false);
      } else {
        setCurrentStep((prev) => prev + 1);
      }
    }, delayMs);
    return () => clearTimeout(timer);
  }, [isPlaying, currentStep, timeline.length, speed]);

  const activeStep = timeline[currentStep] ?? timeline[0];
  const phaseBadge = getPhaseBadge(activeStep.phase);

  const handleSelectPreset = (presetText: string, presetQuery: string) => {
    setIsPlaying(false);
    setTextInput(presetText);
    setQueryInput(presetQuery);
    if (activeTab === "SEARCH") {
      runSearchTimeline(presetText, presetQuery, true);
    } else {
      runBuildTimeline(presetText, true);
    }
  };

  const handleTabSwitch = (nextTab: SuffixTreeCodeContext) => {
    if (nextTab === activeTab) return;
    setIsPlaying(false);
    setValidationError(null);
    setActiveTab(nextTab);

    if (nextTab === "BUILD") {
      const steps = Array.from(generateSuffixTreeBuildSteps(baseString));
      setTimeline(steps);
      setCurrentStep(0);
    } else {
      const queryCandidate =
        queryInput.trim().length > 0
          ? queryInput.trim()
          : baseString.slice(0, Math.min(2, baseString.length));
      const queryCheck = validateSuffixQuery(queryCandidate);
      const safeQuery = queryCheck.error
        ? baseString.slice(0, Math.min(2, baseString.length))
        : queryCheck.sanitized;
      setQueryInput(safeQuery);
      const steps = Array.from(
        generateSuffixTreeSearchSteps(baseString, safeQuery)
      );
      setTimeline(steps);
      setCurrentStep(0);
    }
  };

  const handlePlayPause = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (timeline.length <= 1) return;
    if (currentStep >= timeline.length - 1) {
      setCurrentStep(0);
    }
    setIsPlaying(true);
  };

  const handleStepBack = () => {
    if (timeline.length === 0 || currentStep <= 0) return;
    setIsPlaying(false);
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  const handleStepForward = () => {
    if (timeline.length === 0 || currentStep >= timeline.length - 1) return;
    setIsPlaying(false);
    setCurrentStep((prev) => Math.min(timeline.length - 1, prev + 1));
  };

  const handleReset = () => {
    setIsPlaying(false);
    setValidationError(null);
    setCurrentStep(0);
  };

  const currentPresetObj = SUFFIX_TREE_PRESETS.find(
    (p) => p.text === baseString
  );
  const suggestedQueries = currentPresetObj
    ? currentPresetObj.suggestedQueries
    : [
        baseString.slice(0, Math.min(2, baseString.length)),
        baseString.slice(Math.max(0, baseString.length - 2)),
        "ZZ",
      ];

  const isCompleted =
    timeline.length > 0 && currentStep >= timeline.length - 1;
  const playLabel = isPlaying
    ? "Tạm dừng"
    : isCompleted
      ? "Chạy lại"
      : currentStep === 0
        ? "Chạy"
        : "Tiếp tục";

  // Indices of S covered by found occurrences in Search mode
  const matchedCharIndices = new Set<number>();
  if (
    activeStep.mode === "SEARCH" &&
    activeStep.foundOccurrences.length > 0 &&
    activeStep.query.length > 0
  ) {
    for (const startIdx of activeStep.foundOccurrences) {
      for (let offset = 0; offset < activeStep.query.length; offset++) {
        matchedCharIndices.add(startIdx + offset);
      }
    }
  }

  const activeCodeSnippet = suffixTreeSnippets[activeStep.codeContext];
  const maxAllowedNodes = 2 * activeStep.sentinelString.length;

  return (
    <main className="flex min-h-screen flex-col items-center bg-slate-950 text-slate-100 p-4 md:p-8 relative font-sans">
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
              className="jp-shoji-panel p-6 rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto custom-scrollbar"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-4 border-b border-[#d4a359]/25 pb-3">
                <div className="flex items-center gap-2.5">
                  <HankoSeal kanji="尾" title="Cây hậu tố" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0]">
                    Lý thuyết Suffix Tree (Cây Hậu Tố Nén)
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
              <SuffixTreeTheory />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TOP BAR */}
      <div className="w-full max-w-7xl mb-5 flex justify-between items-center">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900/90 border border-[#d4a359]/25 text-slate-300 hover:text-[#e9c987] hover:border-[#d4a359]/60 transition-all text-sm"
        >
          <ArrowLeft size={16} />
          <span>Trở về Đạo Quán</span>
        </Link>
        <button
          type="button"
          onClick={() => setIsTheoryOpen(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900/90 border border-[#d4a359]/30 text-[#e9c987] hover:border-[#e05246]/60 hover:bg-slate-800/80 transition-all text-sm font-medium"
        >
          <BookOpen size={16} />
          <span>Lý thuyết Suffix Tree</span>
        </button>
      </div>

      {/* HEADER */}
      <div className="flex flex-col items-center text-center mb-6 max-w-3xl">
        <div className="flex items-center gap-2.5 mb-2">
          <HankoSeal kanji="尾" title="接尾辞木" size="sm" />
          <span className="text-xs uppercase tracking-[0.22em] text-[#d4a359] font-mono">
            String Algorithms · 接尾辞木
          </span>
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold mb-1.5 bg-linear-to-r from-[#faf5ec] via-[#e9c987] to-[#d4a359] bg-clip-text text-transparent">
          Suffix Tree (Compressed Suffix Trie)
        </h1>
        <p className="text-slate-400 text-sm">
          Nén toàn bộ hậu tố với ký tự kết thúc{" "}
          <code className="text-[#e9c987] font-mono">&apos;$&apos;</code> từ{" "}
          <span className="text-rose-400 font-mono">O(n²)</span> nút xuống còn{" "}
          <span className="text-emerald-400 font-mono font-semibold">≤ 2n</span>{" "}
          nút · Tìm chuỗi con siêu tốc{" "}
          <span className="text-[#e9c987] font-mono font-semibold">
            O(m + k)
          </span>
        </p>
        <KintsugiDivider className="w-48 mt-3" />
      </div>

      {/* PRESET BAR */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-5">
        {SUFFIX_TREE_PRESETS.map((preset) => {
          const isSelected = baseString === preset.text;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() =>
                handleSelectPreset(preset.text, preset.defaultQuery)
              }
              className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold border transition-all ${
                isSelected
                  ? "bg-[#c93b32]/25 border-[#e05246] text-[#faf5ec] shadow"
                  : "bg-slate-900/90 border-[#d4a359]/25 text-slate-300 hover:border-[#d4a359]/60 hover:text-[#e9c987]"
              }`}
            >
              &ldquo;{preset.text}&rdquo;
              <span className="text-[#d4a359]">$</span>
            </button>
          );
        })}
      </div>

      {/* MAIN GRID */}
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT COLUMN: VISUALIZATION + PLAYBACK + CONTROLS */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          {/* MAIN TREE PANEL */}
          <section className="jp-shoji-panel rounded-2xl p-4 md:p-5 relative overflow-hidden flex flex-col gap-4">
            <span
              aria-hidden="true"
              className="absolute top-2.5 left-2.5 w-3.5 h-3.5 border-t border-l border-[#d4a359]/50"
            />
            <span
              aria-hidden="true"
              className="absolute top-2.5 right-2.5 w-3.5 h-3.5 border-t border-r border-[#d4a359]/50"
            />

            {/* METRICS & PHASE BAR */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 pb-3 text-xs font-mono">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <GitBranch size={14} className="text-[#e9c987]" />
                  Nút nén:{" "}
                  <strong className="text-emerald-400">
                    {activeStep.nodeCount}
                  </strong>
                  <span className="text-slate-500">
                    (≤ 2n = {maxAllowedNodes} · Trie gốc:{" "}
                    {activeStep.uncompressedTrieNodeCount})
                  </span>
                </span>
                <span>
                  Lá hậu tố:{" "}
                  <strong className="text-[#e9c987]">
                    {activeStep.leafCount}/{activeStep.sentinelString.length}
                  </strong>
                </span>
                <span>
                  Tách cạnh:{" "}
                  <strong className="text-purple-300">
                    {activeStep.splitCount}
                  </strong>
                </span>
              </div>

              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${phaseBadge.className}`}
              >
                {phaseBadge.label}
              </span>
            </div>

            {/* ACTIVE STRING / SUFFIX / QUERY HIGHLIGHT STRIP */}
            <div className="rounded-xl bg-slate-950/85 border border-slate-800 p-3 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-semibold">
                  Chuỗi T = S + &lsquo;$&rsquo; (độ dài n ={" "}
                  {activeStep.sentinelString.length})
                </span>
                {activeStep.mode === "BUILD" &&
                  activeStep.activeSuffixIndex !== null && (
                    <span className="px-2.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-xs font-mono text-amber-200 font-bold">
                      Hậu tố S[{activeStep.activeSuffixIndex}..] = &ldquo;
                      {activeStep.sentinelString.slice(
                        activeStep.activeSuffixIndex
                      )}
                      &rdquo;
                    </span>
                  )}
                {activeStep.mode === "SEARCH" && activeStep.query.length > 0 && (
                  <span className="px-2.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/50 text-xs font-mono text-sky-200 font-bold">
                    Truy vấn P = &ldquo;{activeStep.query}&rdquo; (khớp{" "}
                    {activeStep.matchedQueryLength}/{activeStep.query.length})
                  </span>
                )}
              </div>

              {/* CHARACTER TILES FOR T = S + "$" */}
              <div className="flex flex-wrap items-center gap-1.5">
                {Array.from(activeStep.sentinelString).map((ch, idx) => {
                  const isSentinel = ch === SUFFIX_SENTINEL;
                  const inActiveSuffix =
                    activeStep.mode === "BUILD" &&
                    activeStep.activeSuffixIndex !== null &&
                    idx >= activeStep.activeSuffixIndex;
                  const isSuffixStart =
                    activeStep.mode === "BUILD" &&
                    activeStep.activeSuffixIndex === idx;
                  const isSearchMatchStart =
                    activeStep.mode === "SEARCH" &&
                    activeStep.foundOccurrences.includes(idx);
                  const isInSearchMatch = matchedCharIndices.has(idx);

                  let tileClass =
                    "bg-slate-900 border-slate-700 text-slate-200";
                  if (isSentinel) {
                    tileClass =
                      "bg-[#c93b32]/20 border-[#e05246]/60 text-[#f8b4ae]";
                  }
                  if (inActiveSuffix) {
                    tileClass =
                      "bg-amber-500/20 border-amber-400/70 text-[#fef08a]";
                  }
                  if (isSuffixStart) {
                    tileClass =
                      "bg-amber-500/35 border-[#fde68a] text-white ring-2 ring-amber-400/50";
                  }
                  if (isInSearchMatch) {
                    tileClass =
                      "bg-blue-600/35 border-blue-400 text-blue-100";
                  }
                  if (isSearchMatchStart) {
                    tileClass =
                      "bg-blue-600 border-blue-300 text-white ring-2 ring-sky-300/60";
                  }

                  return (
                    <div
                      key={`${idx}-${ch}`}
                      className={`flex flex-col items-center justify-center w-9 h-11 rounded-lg border font-mono transition-all ${tileClass}`}
                    >
                      <span className="text-sm font-extrabold leading-none">
                        {ch}
                      </span>
                      <span className="text-[9px] text-slate-400 mt-1 leading-none">
                        {idx}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* EDGE SPLIT SPOTLIGHT BANNER (BUILD MODE) */}
              {activeStep.mode === "BUILD" &&
                activeStep.phase === "SPLIT_EDGE" &&
                activeStep.lastSplit && (
                  <div className="rounded-lg bg-purple-950/45 border border-purple-400/50 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-purple-100">
                    <span className="inline-flex items-center gap-1.5 font-bold text-purple-200">
                      <Scissors size={14} />
                      Tách cạnh nén:
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-slate-300 line-through">
                        &ldquo;{activeStep.lastSplit.originalEdge}&rdquo;
                      </span>
                      <span className="text-purple-300">→</span>
                      <span className="px-2 py-0.5 rounded bg-purple-600/40 border border-purple-300 text-white font-bold">
                        &ldquo;{activeStep.lastSplit.sharedPrefix}&rdquo; (
                        {activeStep.lastSplit.splitNodeLabel})
                      </span>
                      <span className="text-purple-300">⇒</span>
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/60 text-amber-200">
                        &ldquo;{activeStep.lastSplit.oldRemainder}&rdquo;
                      </span>
                      <span className="text-slate-500">&amp;</span>
                      <span className="px-2 py-0.5 rounded bg-blue-600/30 border border-blue-400/60 text-blue-200 font-bold">
                        &ldquo;{activeStep.lastSplit.newRemainder}&rdquo; (lá{" "}
                        {activeStep.lastSplit.suffixIndex})
                      </span>
                    </div>
                  </div>
                )}

              {/* QUERY CHARACTER STRIP & RESULT BANNER (SEARCH MODE) */}
              {activeStep.mode === "SEARCH" && activeStep.query.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-mono text-slate-400 mr-1">
                      Mẫu P:
                    </span>
                    {Array.from(activeStep.query).map((qch, qIdx) => {
                      const isMatched = qIdx < activeStep.matchedQueryLength;
                      const isMismatch =
                        activeStep.mismatchQueryIndex === qIdx;
                      const qClass = isMismatch
                        ? "bg-rose-600/40 border-rose-400 text-rose-100 ring-2 ring-rose-400/50"
                        : isMatched
                          ? "bg-emerald-600/35 border-emerald-400 text-emerald-100"
                          : "bg-slate-900 border-slate-700 text-slate-400";
                      return (
                        <span
                          key={`${qIdx}-${qch}`}
                          className={`inline-flex items-center justify-center w-7 h-7 rounded border font-mono text-xs font-bold ${qClass}`}
                        >
                          {qch}
                        </span>
                      );
                    })}
                  </div>

                  {activeStep.phase === "SEARCH_MISMATCH" ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-950/60 border border-rose-500/50 text-xs font-mono font-bold text-rose-200">
                      <XCircle size={14} /> Không tìm thấy (0 vị trí)
                    </span>
                  ) : activeStep.foundOccurrences.length > 0 ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-400/50 text-xs font-mono font-bold text-emerald-200">
                      <CheckCircle2 size={14} />
                      Vị trí bắt đầu: [
                      {activeStep.foundOccurrences.join(", ")}]
                    </span>
                  ) : null}
                </div>
              )}
            </div>

            {/* COMPRESSED SUFFIX TREE CANVAS */}
            <div className="w-full rounded-xl bg-slate-950/65 border border-slate-800/90 px-2 pt-2">
              <TreeView nodes={activeStep.treeNodes} containerHeight={440} />
            </div>

            {/* LEGEND */}
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] font-mono text-slate-400 border-t border-slate-800/80 pt-2.5">
              <span className="inline-flex items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded bg-slate-950 border border-[#d4a359]/50 text-[9px] text-[#e9c987] font-bold">
                  ANA$
                </span>
                Nhãn cạnh nén
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-slate-700 border border-emerald-400 inline-block" />
                Lá hậu tố S[i..]
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-purple-600 border border-purple-300 inline-block" />
                Nút tách cạnh (Split)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-yellow-600 border border-yellow-400 inline-block" />
                Đang đối chiếu
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-blue-600 border border-blue-400 inline-block" />
                Lá mới / Lá khớp P
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-red-900/60 border border-red-500 inline-block" />
                Lệch ký tự
              </span>
            </div>
          </section>

          {/* STATUS BAR */}
          <div
            className={`jp-shoji-panel border-l-4 p-4 rounded-r-xl flex items-center justify-between gap-3 ${
              validationError
                ? "border-l-rose-500"
                : activeStep.phase === "SPLIT_EDGE"
                  ? "border-l-purple-400"
                  : activeStep.phase === "SEARCH_MISMATCH"
                    ? "border-l-rose-400"
                    : activeStep.phase === "BUILD_DONE" ||
                        activeStep.phase === "SEARCH_DONE"
                      ? "border-l-emerald-400"
                      : "border-l-[#d4a359]"
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <Activity
                size={18}
                className={
                  validationError
                    ? "text-rose-400 shrink-0"
                    : "text-[#e9c987] shrink-0"
                }
              />
              <p className="font-mono text-slate-200 text-sm leading-relaxed break-words">
                {validationError ?? activeStep.message}
              </p>
            </div>
            <span className="text-xs font-mono text-slate-400 shrink-0 px-2.5 py-1 rounded bg-slate-950/90 border border-slate-800">
              Bước{" "}
              <strong className="text-[#e9c987]">
                {timeline.length > 0 ? currentStep + 1 : 0}
              </strong>
              /{timeline.length}
            </span>
          </div>

          {/* PLAYBACK CONTROLS */}
          <div className="jp-shoji-panel rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleStepBack}
                disabled={timeline.length === 0 || currentStep <= 0}
                className="p-2 rounded-lg bg-slate-900 border border-slate-700 hover:border-[#d4a359]/60 text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                title="Bước trước"
                aria-label="Bước trước"
              >
                <SkipBack size={16} />
              </button>
              <button
                type="button"
                onClick={handlePlayPause}
                disabled={timeline.length <= 1}
                className="px-4 py-2 rounded-lg bg-[#c93b32] hover:bg-[#e05246] text-white font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow"
              >
                {isPlaying ? <Pause size={15} /> : <Play size={15} />}
                <span>{playLabel}</span>
              </button>
              <button
                type="button"
                onClick={handleStepForward}
                disabled={
                  timeline.length === 0 || currentStep >= timeline.length - 1
                }
                className="p-2 rounded-lg bg-slate-900 border border-slate-700 hover:border-[#d4a359]/60 text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                title="Bước kế tiếp"
                aria-label="Bước kế tiếp"
              >
                <SkipForward size={16} />
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw size={14} /> Reset
              </button>
            </div>

            <div className="flex items-center gap-2.5 text-xs font-mono text-slate-400">
              <label htmlFor="st-speed">Tốc độ</label>
              <input
                id="st-speed"
                type="range"
                min={0.5}
                max={2.5}
                step={0.25}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="w-28 accent-[#d4a359] cursor-pointer"
              />
              <span className="w-11 text-right text-[#e9c987] font-semibold">
                {speed.toFixed(2)}x
              </span>
            </div>
          </div>

          {/* MODE TABS & INTERACTIVE INPUTS */}
          <div className="jp-shoji-panel rounded-2xl overflow-hidden">
            <div className="flex bg-slate-950/60 border-b border-slate-800">
              <button
                type="button"
                onClick={() => handleTabSwitch("BUILD")}
                className={`flex-1 px-4 py-3 font-bold text-sm transition-all border-b-2 ${
                  activeTab === "BUILD"
                    ? "border-[#e05246] text-[#e9c987] bg-slate-900/60"
                    : "border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-900/20"
                }`}
              >
                Chế độ 1 · Xây dựng Suffix Tree
              </button>
              <button
                type="button"
                onClick={() => handleTabSwitch("SEARCH")}
                className={`flex-1 px-4 py-3 font-bold text-sm transition-all border-b-2 ${
                  activeTab === "SEARCH"
                    ? "border-[#e05246] text-[#e9c987] bg-slate-900/60"
                    : "border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-900/20"
                }`}
              >
                Chế độ 2 · Tìm chuỗi con O(m + k)
              </button>
            </div>

            {activeTab === "BUILD" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runBuildTimeline(textInput, true);
                }}
                className="p-5 flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-400">
                  <label htmlFor="st-base-input">
                    Chuỗi đầu vào S (tối đa {SUFFIX_TREE_MAX_LENGTH} ký tự, tự
                    động gắn sentinel &lsquo;$&rsquo;)
                  </label>
                  <span>
                    {textInput.trim().length}/{SUFFIX_TREE_MAX_LENGTH} ký tự
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center flex-1 min-w-[200px]">
                    <input
                      id="st-base-input"
                      type="text"
                      maxLength={SUFFIX_TREE_MAX_LENGTH}
                      value={textInput}
                      onChange={(e) => {
                        setTextInput(e.target.value);
                        if (validationError) setValidationError(null);
                      }}
                      placeholder="VD: BANANA"
                      className="flex-1 bg-slate-950 border border-slate-700 focus:border-[#d4a359] focus:outline-none rounded-l-lg px-3.5 py-2 text-white font-mono text-sm tracking-wider"
                    />
                    <span className="px-3 py-2 bg-[#c93b32]/20 border border-l-0 border-[#e05246]/50 rounded-r-lg font-mono text-sm font-bold text-[#f8b4ae]">
                      $
                    </span>
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#c93b32] hover:bg-[#e05246] text-white rounded-lg font-bold text-sm inline-flex items-center gap-1.5 transition-colors shadow"
                  >
                    <Sparkles size={16} /> Xây Suffix Tree
                  </button>
                </div>
              </form>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runSearchTimeline(baseString, queryInput, true);
                }}
                className="p-5 flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-400">
                  <label htmlFor="st-query-input">
                    Tìm mọi vị trí xuất hiện của chuỗi con P trong S = &ldquo;
                    <span className="text-[#e9c987] font-bold">
                      {baseString}
                    </span>
                    &rdquo;
                  </label>
                  <span>Phân biệt hoa/thường</span>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <input
                    id="st-query-input"
                    type="text"
                    maxLength={SUFFIX_TREE_MAX_LENGTH}
                    value={queryInput}
                    onChange={(e) => {
                      setQueryInput(e.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    placeholder="VD: ANA"
                    className="flex-1 min-w-[180px] bg-slate-950 border border-slate-700 focus:border-[#d4a359] focus:outline-none rounded-lg px-3.5 py-2 text-white font-mono text-sm tracking-wider"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#4b73a1] hover:bg-[#5c86b8] text-white rounded-lg font-bold text-sm inline-flex items-center gap-1.5 transition-colors shadow"
                  >
                    <Search size={16} /> Tìm O(m + k)
                  </button>
                </div>

                {/* QUICK QUERY CHIPS */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-[11px] font-mono text-slate-500">
                    Thử nhanh:
                  </span>
                  {suggestedQueries.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => runSearchTimeline(baseString, q, true)}
                      className={`px-2.5 py-1 rounded-md text-xs font-mono border transition-colors ${
                        activeStep.query === q
                          ? "bg-sky-500/20 border-sky-400/60 text-sky-200 font-bold"
                          : "bg-slate-950 border-slate-800 text-slate-300 hover:border-[#d4a359]/50 hover:text-[#e9c987]"
                      }`}
                    >
                      &ldquo;{q}&rdquo;
                    </button>
                  ))}
                </div>
              </form>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: SYNCHRONIZED 1-INDEXED PSEUDOCODE */}
        <div className="lg:col-span-1">
          <div className="jp-shoji-panel rounded-2xl overflow-hidden sticky top-6">
            <div className="flex items-center justify-between gap-2 p-4 border-b border-slate-800 bg-slate-950/80">
              <div className="flex items-center gap-2">
                <Code2 size={18} className="text-[#e9c987]" />
                <span className="font-bold text-slate-100 text-sm">
                  Mã giả đồng bộ
                </span>
              </div>
              <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-[#c93b32]/20 border border-[#e05246]/50 text-[#f87171] font-bold">
                {activeStep.codeContext}
              </span>
            </div>
            <div className="p-4 bg-[#141012] overflow-x-auto min-h-[420px]">
              <table className="w-full border-collapse font-mono text-xs leading-relaxed">
                <tbody>
                  {activeCodeSnippet.split("\n").map((line, i) => {
                    const isActive = activeStep.codeLine === i + 1;
                    return (
                      <tr
                        key={i}
                        className={`${
                          isActive ? "bg-[#d4a359]/25" : ""
                        } transition-colors`}
                      >
                        <td className="w-6 text-right pr-3 text-slate-600 border-r border-slate-800 select-none">
                          {i + 1}
                        </td>
                        <td
                          className={`pl-3 whitespace-pre-wrap ${
                            isActive
                              ? "text-[#faf5ec] font-bold"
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
