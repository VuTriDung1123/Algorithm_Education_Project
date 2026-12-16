"use client";

import { useState, useEffect, useCallback, useMemo, Suspense } from "react";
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
  Network,
  Sparkles,
  CheckCircle2,
  Eye,
  EyeOff,
  Layers,
  ScanSearch,
  Table2,
} from "lucide-react";
import GraphView from "@/components/Visualization/Graph/GraphView";
import { HankoSeal, KintsugiDivider } from "@/components/JapaneseDecor";
import { GraphStateData } from "@/lib/data-structures/types";
import {
  AC_MAX_PATTERNS,
  AC_MAX_PATTERN_LEN,
  AC_MAX_TEXT_LEN,
  AC_MIN_PATTERNS,
  AHO_CORASICK_PRESETS,
  AhoCorasickPhase,
  AhoCorasickStep,
  generateAhoCorasickSteps,
  parsePatternsInput,
  validateAhoCorasickInput,
} from "@/lib/string/ahoCorasickLogic";
import { ahoCorasickSnippets } from "@/lib/string/ahoCorasickCode";

const DEFAULT_PRESET = AHO_CORASICK_PRESETS[0];

function getPhaseMeta(phase: AhoCorasickPhase, phaseNumber: 1 | 2 | 3): {
  tag: string;
  label: string;
  className: string;
} {
  if (phase === "DONE") {
    return {
      tag: "Hoàn tất",
      label: "Quét 1 lượt hoàn thành",
      className: "bg-emerald-500/20 border-emerald-400/50 text-emerald-200",
    };
  }
  if (phaseNumber === 1) {
    return {
      tag: "Pha 1/3",
      label: "Dựng Keyword Trie",
      className: "bg-amber-500/20 border-amber-400/50 text-amber-200",
    };
  }
  if (phaseNumber === 2) {
    return {
      tag: "Pha 2/3",
      label: "BFS Failure & Output Links",
      className: "bg-purple-500/25 border-purple-400/60 text-purple-200",
    };
  }
  return {
    tag: "Pha 3/3",
    label:
      phase === "SCAN_MATCH"
        ? "Phát hiện mẫu khớp!"
        : phase === "SCAN_FAIL_JUMP"
          ? "Nhảy Failure Link"
          : "Quét văn bản O(n + m + z)",
    className:
      phase === "SCAN_MATCH"
        ? "bg-blue-500/25 border-blue-400/60 text-blue-200"
        : phase === "SCAN_FAIL_JUMP"
          ? "bg-purple-500/25 border-purple-400/60 text-purple-200"
          : "bg-sky-500/20 border-sky-400/50 text-sky-200",
  };
}

const AhoCorasickTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong className="text-[#e9c987]">
        Thuật toán Aho–Corasick (1975 · エイホ-コラシック法)
      </strong>{" "}
      là thuật toán <strong>so khớp đồng thời nhiều mẫu (Multi-Pattern Matching)</strong>{" "}
      kinh điển, kết hợp sức mạnh của <strong>Keyword Trie</strong> và{" "}
      <strong>hàm thất bại KMP mở rộng (Failure Links)</strong> thành một{" "}
      <em>Ô-tô-mát hữu hạn tất định</em> quét văn bản đúng{" "}
      <strong>1 lượt duy nhất</strong> không bao giờ quay lui!
    </p>

    <div className="rounded-xl bg-slate-950/80 border border-[#d4a359]/25 p-4 space-y-2.5">
      <h3 className="font-bold text-[#e9c987]">
        3 Pha kinh điển của Aho–Corasick Automaton
      </h3>
      <ol className="list-decimal pl-5 space-y-2">
        <li>
          <strong>Pha 1 — Dựng Keyword Trie (Hàm Goto):</strong> Chèn tất cả{" "}
          <code>k</code> mẫu vào một cây tiền tố chung (dùng{" "}
          <code>Map&lt;char, stateId&gt;</code>), gắn nhãn các trạng thái kết
          thúc mẫu vào <code>output[u]</code>. Độ phức tạp{" "}
          <span className="text-emerald-400 font-mono">O(m)</span> với{" "}
          <code>m = Σ|Pᵢ|</code>.
        </li>
        <li>
          <strong>
            Pha 2 — Xây Failure Links &amp; Output Links bằng BFS:
          </strong>{" "}
          Duyệt Trie từng tầng bằng BFS để tính <code>fail[u]</code> — trạng
          thái đại diện cho{" "}
          <strong>hậu tố thực sự dài nhất của chuỗi u</strong> cũng xuất hiện
          trong Trie. Đồng thời hợp tập đầu ra từ điển:{" "}
          <code className="text-purple-300">
            output[u] ← output[u] ∪ output[fail[u]]
          </code>
          . Nhờ vậy tại <code>&quot;she&quot;</code> (có{" "}
          <code>fail → &quot;he&quot;</code>), Automaton phát hiện{" "}
          <strong>đồng thời cả &quot;she&quot; lẫn &quot;he&quot;</strong>!
        </li>
        <li>
          <strong>Pha 3 — Quét văn bản 1 lượt duy nhất:</strong> Với từng ký tự{" "}
          <code>text[i]</code> từ trái sang phải: nếu không có cạnh{" "}
          <code>goto(state, text[i])</code> thì nhảy ngược theo{" "}
          <code>state = fail[state]</code>, rồi bước 1 cạnh Goto và xuất toàn bộ
          mẫu trong <code>output[state]</code>.
        </li>
      </ol>
    </div>

    <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-4 space-y-1.5">
      <h3 className="font-bold text-[#e9c987]">
        Tại sao đạt tuyến tính O(n + m + z)?
      </h3>
      <p>
        Nếu chạy KMP riêng lẻ cho từng mẫu sẽ tốn{" "}
        <span className="text-rose-400 font-mono">O(k·n + m)</span>. Với
        Aho–Corasick, mỗi bước <code>goto</code> tăng độ sâu tối đa 1 và mỗi
        bước nhảy <code>fail</code> giảm độ sâu ít nhất 1 → tổng số lần nhảy
        Failure Link trên cả văn bản luôn{" "}
        <strong className="text-emerald-400">≤ n</strong>! Tổng thời gian chỉ{" "}
        <span className="text-emerald-400 font-mono font-bold">
          O(n + m + z)
        </span>{" "}
        (<code>n</code>: độ dài văn bản, <code>m</code>: tổng độ dài các mẫu,{" "}
        <code>z</code>: tổng số lần khớp tìm thấy).
      </p>
    </div>

    <p className="text-xs text-slate-400 border-t border-slate-800 pt-3">
      <strong>Ứng dụng thực tế:</strong> Bộ quét chữ ký virus &amp; xâm nhập mạng
      (ClamAV, Snort IDS), lọc từ khóa thời gian thực trên luồng văn bản lớn,
      lệnh <code>fgrep</code> của UNIX và tìm đa motif sinh học trên DNA.
    </p>
  </div>
);

export default function AhoCorasickPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center">
          Đang tải mô phỏng Aho-Corasick Automaton...
        </div>
      }
    >
      <AhoCorasickVisualizer />
    </Suspense>
  );
}

function AhoCorasickVisualizer() {
  const [patternsText, setPatternsText] = useState<string>(
    DEFAULT_PRESET.patterns.join(", ")
  );
  const [textInput, setTextInput] = useState<string>(DEFAULT_PRESET.text);
  const [activePresetId, setActivePresetId] = useState<string | null>(
    DEFAULT_PRESET.id
  );

  const [timeline, setTimeline] = useState<AhoCorasickStep[]>(() =>
    Array.from(
      generateAhoCorasickSteps(DEFAULT_PRESET.patterns, DEFAULT_PRESET.text)
    )
  );
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1);
  const [showRootFailLinks, setShowRootFailLinks] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isTheoryOpen, setIsTheoryOpen] = useState<boolean>(false);

  const runSimulation = useCallback(
    (
      rawPatterns: readonly string[],
      rawText: string,
      autoPlay: boolean,
      presetId: string | null
    ): boolean => {
      const check = validateAhoCorasickInput(rawPatterns, rawText);
      if (check.error) {
        setValidationError(check.error);
        return false;
      }
      const steps = Array.from(
        generateAhoCorasickSteps(check.patterns, check.text)
      );
      if (steps.length === 0) return false;
      setValidationError(null);
      setActivePresetId(presetId);
      setPatternsText(check.patterns.join(", "));
      setTextInput(check.text);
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
  const phaseMeta = getPhaseMeta(activeStep.phase, activeStep.phaseNumber);

  // Filter passive fail -> 0 arrows unless toggled on (always keep active SHIFTING fail edges!)
  const displayGraph: GraphStateData = useMemo(() => {
    if (showRootFailLinks) {
      return activeStep.graphState;
    }
    return {
      nodes: activeStep.graphState.nodes,
      edges: activeStep.graphState.edges.filter((edge) => {
        const isRootFail = edge.auxiliary?.isRootFail === true;
        if (!isRootFail) return true;
        return edge.state === "SHIFTING";
      }),
    };
  }, [activeStep.graphState, showRootFailLinks]);

  // First step index of each phase for instant jump navigation
  const phaseStartIndices = useMemo(() => {
    const p1 = timeline.findIndex((s) => s.phaseNumber === 1);
    const p2 = timeline.findIndex((s) => s.phaseNumber === 2);
    const p3 = timeline.findIndex((s) => s.phaseNumber === 3);
    return { p1, p2, p3 };
  }, [timeline]);

  const handleJumpToPhase = (index: number) => {
    if (index < 0 || index >= timeline.length) return;
    setIsPlaying(false);
    setCurrentStep(index);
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

  const handleApplyCustom = () => {
    const parsedPatterns = parsePatternsInput(patternsText);
    runSimulation(parsedPatterns, textInput, true, null);
  };

  // Highlight text positions covered by detected matches (and newly matched spans)
  const matchedTextPositions = useMemo(() => {
    const allMatched = new Set<number>();
    const newlyMatched = new Set<number>();
    for (const m of activeStep.matches) {
      for (let pos = m.start; pos <= m.end; pos++) {
        allMatched.add(pos);
        if (m.isNew) newlyMatched.add(pos);
      }
    }
    return { allMatched, newlyMatched };
  }, [activeStep.matches]);

  const isCompleted =
    timeline.length > 0 && currentStep >= timeline.length - 1;
  const playLabel = isPlaying
    ? "Tạm dừng"
    : isCompleted
      ? "Chạy lại"
      : currentStep === 0
        ? "Chạy"
        : "Tiếp tục";

  const activeCodeSnippet = ahoCorasickSnippets[activeStep.codeContext];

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
                  <HankoSeal kanji="網" title="Aho-Corasick" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0]">
                    Lý thuyết Aho–Corasick Automaton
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
              <AhoCorasickTheory />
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
          <span>Lý thuyết 3 Pha</span>
        </button>
      </div>

      {/* HEADER */}
      <div className="flex flex-col items-center text-center mb-5 max-w-3xl">
        <div className="flex items-center gap-2.5 mb-2">
          <HankoSeal kanji="網" title="エイホ-コラシック法" size="sm" />
          <span className="text-xs uppercase tracking-[0.22em] text-[#d4a359] font-mono">
            Multi-Pattern Automaton · エイホ-コラシック法
          </span>
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold mb-1.5 bg-linear-to-r from-[#faf5ec] via-[#e9c987] to-[#d4a359] bg-clip-text text-transparent">
          Aho–Corasick Algorithm
        </h1>
        <p className="text-slate-400 text-sm">
          Keyword Trie + BFS Failure/Output Links + Quét đa mẫu đúng 1 lượt{" "}
          <span className="font-mono text-emerald-400 font-semibold">
            O(n + m + z)
          </span>{" "}
          không quay lui
        </p>
        <KintsugiDivider className="w-48 mt-3" />
      </div>

      {/* PRESET SELECTOR */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-5">
        {AHO_CORASICK_PRESETS.map((preset) => {
          const isSelected = activePresetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() =>
                runSimulation(preset.patterns, preset.text, true, preset.id)
              }
              className={`px-3.5 py-2 rounded-xl text-xs font-mono border transition-all flex flex-col sm:flex-row sm:items-center gap-1.5 ${
                isSelected
                  ? "bg-[#c93b32]/25 border-[#e05246] text-[#faf5ec] shadow"
                  : "bg-slate-900/90 border-[#d4a359]/25 text-slate-300 hover:border-[#d4a359]/60 hover:text-[#e9c987]"
              }`}
            >
              <span className="font-bold">{preset.label}:</span>
              <span className="text-[#e9c987]">
                [{preset.patterns.join(", ")}]
              </span>
              <span className="text-slate-400">trên &ldquo;{preset.text}&rdquo;</span>
            </button>
          );
        })}
      </div>

      {/* MAIN GRID */}
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          {/* AUTOMATON GRAPH CARD */}
          <section className="jp-shoji-panel rounded-2xl p-4 md:p-5 relative overflow-hidden flex flex-col gap-4">
            <span
              aria-hidden="true"
              className="absolute top-2.5 left-2.5 w-3.5 h-3.5 border-t border-l border-[#d4a359]/50"
            />
            <span
              aria-hidden="true"
              className="absolute top-2.5 right-2.5 w-3.5 h-3.5 border-t border-r border-[#d4a359]/50"
            />

            {/* PHASE STEPPER & CONTROLS HEADER */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 pb-3">
              <div className="flex items-center gap-2">
                <Network size={18} className="text-[#e9c987]" />
                <h2 className="text-sm sm:text-base font-bold text-[#f4ece0]">
                  Automaton (Goto &amp; Failure Links)
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowRootFailLinks((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-colors ${
                    showRootFailLinks
                      ? "bg-rose-950/50 border-rose-400/50 text-rose-200"
                      : "bg-slate-950/90 border-slate-700 text-slate-400 hover:text-slate-200"
                  }`}
                  title="Bật/tắt các mũi tên nét đứt fail trỏ về gốc 0 (các mũi tên đang nhảy vẫn luôn hiển thị)"
                >
                  {showRootFailLinks ? <Eye size={13} /> : <EyeOff size={13} />}
                  <span>
                    {showRootFailLinks ? "Đang hiện fail → 0" : "Ẩn fail → 0"}
                  </span>
                </button>

                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-bold border ${phaseMeta.className}`}
                >
                  {phaseMeta.tag} · {phaseMeta.label}
                </span>
              </div>
            </div>

            {/* QUICK 3-PHASE JUMP BAR */}
            <div className="grid grid-cols-3 gap-2 text-xs font-mono">
              <button
                type="button"
                onClick={() => handleJumpToPhase(phaseStartIndices.p1)}
                disabled={phaseStartIndices.p1 < 0}
                className={`px-2.5 py-1.5 rounded-lg border text-left transition-colors disabled:opacity-40 ${
                  activeStep.phaseNumber === 1
                    ? "bg-amber-500/20 border-amber-400/60 text-amber-200 font-bold"
                    : "bg-slate-950/75 border-slate-800 text-slate-400 hover:border-slate-600"
                }`}
              >
                1. Keyword Trie
              </button>
              <button
                type="button"
                onClick={() => handleJumpToPhase(phaseStartIndices.p2)}
                disabled={phaseStartIndices.p2 < 0}
                className={`px-2.5 py-1.5 rounded-lg border text-left transition-colors disabled:opacity-40 ${
                  activeStep.phaseNumber === 2
                    ? "bg-purple-500/20 border-purple-400/60 text-purple-200 font-bold"
                    : "bg-slate-950/75 border-slate-800 text-slate-400 hover:border-slate-600"
                }`}
              >
                2. Failure BFS
              </button>
              <button
                type="button"
                onClick={() => handleJumpToPhase(phaseStartIndices.p3)}
                disabled={phaseStartIndices.p3 < 0}
                className={`px-2.5 py-1.5 rounded-lg border text-left transition-colors disabled:opacity-40 ${
                  activeStep.phaseNumber === 3
                    ? "bg-sky-500/20 border-sky-400/60 text-sky-200 font-bold"
                    : "bg-slate-950/75 border-slate-800 text-slate-400 hover:border-slate-600"
                }`}
              >
                3. Quét văn bản
              </button>
            </div>

            {/* LIVE CONTEXT STRIP: PATTERNS (PHASE 1) / BFS QUEUE (PHASE 2) / TEXT SCAN STRIP (ALWAYS VISIBLE!) */}
            <div className="rounded-xl bg-slate-950/85 border border-slate-800 p-3 flex flex-col gap-3">
              {/* PATTERNS & BFS QUEUE ROW */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-slate-400 uppercase tracking-wider text-[11px] font-semibold mr-1">
                    Tập mẫu ({activeStep.patterns.length}):
                  </span>
                  {activeStep.patterns.map((p, idx) => {
                    const isCurrentPattern =
                      activeStep.phaseNumber === 1 &&
                      activeStep.activePatternIndex === idx;
                    const matchCount = activeStep.matches.filter(
                      (m) => m.pattern === p
                    ).length;
                    return (
                      <span
                        key={p}
                        className={`px-2 py-0.5 rounded border transition-colors ${
                          isCurrentPattern
                            ? "bg-amber-500/25 border-amber-400 text-[#fef08a] font-bold"
                            : matchCount > 0
                              ? "bg-blue-600/25 border-blue-400/60 text-blue-200 font-semibold"
                              : "bg-slate-900 border-slate-700 text-slate-300"
                        }`}
                      >
                        &ldquo;{p}&rdquo;
                        {matchCount > 0 && (
                          <span className="ml-1 text-[10px] text-emerald-300">
                            ×{matchCount}
                          </span>
                        )}
                      </span>
                    );
                  })}
                </div>

                {activeStep.phaseNumber === 2 && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-purple-950/60 border border-purple-400/45 text-purple-200 text-[11px]">
                    <Layers size={12} />
                    BFS Queue: [{activeStep.bfsQueue.join(", ")}]
                  </span>
                )}

                {activeStep.phaseNumber === 3 && (
                  <span className="inline-flex items-center gap-2 text-[11px] text-slate-400">
                    <span>
                      Trạng thái:{" "}
                      <strong className="text-[#e9c987]">
                        {activeStep.activeStateId}
                      </strong>
                    </span>
                    <span>·</span>
                    <span>
                      Goto:{" "}
                      <strong className="text-sky-300">
                        {activeStep.gotoStepCount}
                      </strong>
                    </span>
                    <span>·</span>
                    <span>
                      Fail jumps:{" "}
                      <strong className="text-purple-300">
                        {activeStep.failJumpCount}
                      </strong>
                    </span>
                  </span>
                )}
              </div>

              {/* LIVE TEXT SCAN STRIP */}
              <div className="pt-2 border-t border-slate-800/80 flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="inline-flex items-center gap-1.5 text-slate-400 uppercase tracking-wider font-semibold">
                    <ScanSearch size={13} className="text-[#e9c987]" />
                    Dải quét văn bản (Text Scan Strip · |text| ={" "}
                    {activeStep.text.length})
                  </span>
                  {activeStep.activeTextIndex !== null && (
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold">
                      Con trỏ i = {activeStep.activeTextIndex} (&lsquo;
                      {activeStep.text[activeStep.activeTextIndex]}&rsquo;)
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  {Array.from(activeStep.text).map((ch, idx) => {
                    const isCursor = activeStep.activeTextIndex === idx;
                    const isVisited =
                      activeStep.phase === "DONE" ||
                      (activeStep.activeTextIndex !== null &&
                        idx < activeStep.activeTextIndex);
                    const isNewlyMatched =
                      matchedTextPositions.newlyMatched.has(idx);
                    const isPreviouslyMatched =
                      matchedTextPositions.allMatched.has(idx);

                    let cellClass =
                      "bg-slate-900 border-slate-800 text-slate-400";
                    if (isVisited) {
                      cellClass =
                        "bg-slate-900/90 border-slate-700 text-slate-300";
                    }
                    if (isPreviouslyMatched) {
                      cellClass =
                        "bg-emerald-950/60 border-emerald-500/60 text-emerald-200";
                    }
                    if (isNewlyMatched) {
                      cellClass =
                        "bg-blue-600/40 border-blue-400 text-white ring-1 ring-blue-400/70";
                    }
                    if (isCursor) {
                      cellClass =
                        activeStep.phase === "SCAN_FAIL_JUMP"
                          ? "bg-purple-600/50 border-purple-300 text-white ring-2 ring-purple-400/70 scale-105"
                          : activeStep.phase === "SCAN_MATCH"
                            ? "bg-blue-600 border-blue-300 text-white ring-2 ring-sky-300/80 scale-105"
                            : "bg-amber-500/35 border-[#fde68a] text-white ring-2 ring-amber-400/60 scale-105";
                    }

                    return (
                      <div
                        key={`${idx}-${ch}`}
                        className={`flex flex-col items-center justify-center w-8 h-10 rounded-md border font-mono transition-all ${cellClass}`}
                      >
                        <span className="text-xs font-extrabold leading-none">
                          {ch}
                        </span>
                        <span className="text-[9px] text-slate-400 mt-1 leading-none">
                          {idx}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* LIVE GRAPHVIEW AUTOMATON CANVAS */}
            <div className="w-full rounded-xl bg-slate-950/65 border border-slate-800/90 p-2">
              <GraphView graph={displayGraph} containerHeight={420} />
            </div>

            {/* LEGEND */}
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] font-mono text-slate-400 border-t border-slate-800/80 pt-2.5">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-0.5 bg-slate-400 inline-block" />
                Cạnh Goto (nét liền + ký tự)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-0.5 border-t-2 border-dashed border-red-500 inline-block" />
                Failure Link (nét đứt)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-0.5 bg-purple-400 inline-block" />
                Failure Link đang nhảy
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-green-600 border border-green-400 inline-block" />
                Trạng thái có Output
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-yellow-600 border border-yellow-400 inline-block" />
                Trạng thái hiện tại
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-blue-600 border border-blue-400 inline-block" />
                Phát hiện mẫu khớp
              </span>
            </div>
          </section>

          {/* STATUS BAR */}
          <div
            className={`jp-shoji-panel border-l-4 p-4 rounded-r-xl flex items-center justify-between gap-3 ${
              validationError
                ? "border-l-rose-500"
                : activeStep.phase === "SCAN_MATCH"
                  ? "border-l-blue-400"
                  : activeStep.phase === "SCAN_FAIL_JUMP" ||
                      activeStep.phase === "FAIL_COMPUTE"
                    ? "border-l-purple-400"
                    : activeStep.phase === "DONE"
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
              <label htmlFor="ac-speed">Tốc độ</label>
              <input
                id="ac-speed"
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

          {/* STATE TRANSITION / FAILURE TABLE + DETECTED MATCHES LIST */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-5">
            {/* STATE TRANSITION / FAILURE TABLE */}
            <section className="md:col-span-3 jp-shoji-panel rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2">
                  <Table2 size={16} className="text-[#e9c987]" />
                  <h3 className="text-sm font-bold text-[#f4ece0]">
                    Bảng Trạng thái &amp; Failure Links
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  {activeStep.stateTable.length} trạng thái
                </span>
              </div>

              <div className="overflow-x-auto max-h-64 overflow-y-auto custom-scrollbar">
                <table className="w-full text-xs font-mono border-collapse">
                  <thead className="sticky top-0 bg-slate-950/95">
                    <tr className="border-b border-slate-800 text-slate-400 text-left">
                      <th className="py-1.5 pr-2">State</th>
                      <th className="py-1.5 px-2">Prefix</th>
                      <th className="py-1.5 px-2">Fail →</th>
                      <th className="py-1.5 pl-2">Output</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeStep.stateTable.map((row) => {
                      const rowClass = row.isActive
                        ? "bg-[#d4a359]/20 text-[#faf5ec] font-bold"
                        : row.isFailTarget
                          ? "bg-purple-500/20 text-purple-100"
                          : "text-slate-300";
                      return (
                        <tr
                          key={row.id}
                          className={`border-b border-slate-800/60 transition-colors ${rowClass}`}
                        >
                          <td className="py-1.5 pr-2 font-bold text-[#e9c987]">
                            {row.id}
                          </td>
                          <td className="py-1.5 px-2">
                            {row.id === 0 ? (
                              <span className="text-slate-500">ε</span>
                            ) : (
                              <span>&ldquo;{row.prefix}&rdquo;</span>
                            )}
                          </td>
                          <td className="py-1.5 px-2">
                            {row.fail === null ? (
                              <span className="text-slate-600">—</span>
                            ) : (
                              <span
                                className={
                                  row.fail > 0
                                    ? "px-1.5 py-0.5 rounded bg-rose-950/60 border border-rose-500/40 text-rose-300 font-bold"
                                    : "text-slate-400"
                                }
                              >
                                {row.fail}
                              </span>
                            )}
                          </td>
                          <td className="py-1.5 pl-2">
                            {row.output.length === 0 ? (
                              <span className="text-slate-600">∅</span>
                            ) : (
                              <div className="flex flex-wrap gap-1">
                                {row.output.map((out) => {
                                  const isInherited =
                                    !row.directOutputs.includes(out);
                                  return (
                                    <span
                                      key={out}
                                      className={`px-1.5 py-0.5 rounded text-[10px] border ${
                                        isInherited
                                          ? "bg-purple-500/20 border-purple-400/50 text-purple-200"
                                          : "bg-emerald-500/20 border-emerald-400/50 text-emerald-200"
                                      }`}
                                      title={
                                        isInherited
                                          ? "Kế thừa qua Output/Dictionary Link từ fail[u]"
                                          : "Kết thúc trực tiếp tại trạng thái này"
                                      }
                                    >
                                      {out}
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* DETECTED MATCHES LIST */}
            <section className="md:col-span-2 jp-shoji-panel rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-400" />
                  <h3 className="text-sm font-bold text-[#f4ece0]">
                    Mẫu đã phát hiện
                  </h3>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-[11px] font-mono font-bold text-emerald-300">
                  {activeStep.matches.length} khớp
                </span>
              </div>

              {activeStep.matches.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-xs font-mono text-slate-500 italic text-center py-6">
                  Chưa phát hiện mẫu khớp nào. Kết quả sẽ hiện ngay khi Automaton
                  bước sang Pha 3 (Quét văn bản).
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar pr-1">
                  {activeStep.matches.map((m, idx) => (
                    <div
                      key={m.id}
                      className={`rounded-lg px-3 py-2 border font-mono text-xs flex items-center justify-between gap-2 transition-colors ${
                        m.isNew
                          ? "bg-blue-600/25 border-blue-400 text-white ring-1 ring-blue-400/50"
                          : "bg-slate-950/85 border-slate-800 text-slate-200"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[10px] text-slate-500">
                          #{idx + 1}
                        </span>
                        <span className="font-bold text-[#e9c987] truncate">
                          &ldquo;{m.pattern}&rdquo;
                        </span>
                      </div>
                      <span className="shrink-0 text-[11px] text-emerald-300 font-bold">
                        @ [{m.start}..{m.end}]
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* CUSTOM PATTERNS & TEXT EDITOR */}
          <section className="jp-shoji-panel rounded-2xl p-5 flex flex-col gap-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleApplyCustom();
              }}
              className="flex flex-col gap-3.5"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="ac-patterns-input"
                    className="text-xs font-mono text-slate-300 font-semibold flex justify-between"
                  >
                    <span>
                      Danh sách mẫu ({AC_MIN_PATTERNS}–{AC_MAX_PATTERNS} mẫu,
                      ≤ {AC_MAX_PATTERN_LEN} ký tự/mẫu)
                    </span>
                  </label>
                  <input
                    id="ac-patterns-input"
                    type="text"
                    value={patternsText}
                    onChange={(e) => {
                      setPatternsText(e.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    placeholder="VD: he, she, his, hers"
                    className="bg-slate-950 border border-slate-700 focus:border-[#d4a359] focus:outline-none rounded-lg px-3 py-2 text-white font-mono text-sm"
                  />
                  <span className="text-[10px] font-mono text-slate-500">
                    Ngăn cách các mẫu bằng dấu phẩy hoặc khoảng trắng.
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="ac-text-input"
                    className="text-xs font-mono text-slate-300 font-semibold flex justify-between"
                  >
                    <span>Văn bản quét (tối đa {AC_MAX_TEXT_LEN} ký tự)</span>
                    <span className="text-slate-500">
                      {textInput.trim().length}/{AC_MAX_TEXT_LEN}
                    </span>
                  </label>
                  <input
                    id="ac-text-input"
                    type="text"
                    maxLength={AC_MAX_TEXT_LEN}
                    value={textInput}
                    onChange={(e) => {
                      setTextInput(e.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    placeholder="VD: ushers"
                    className="bg-slate-950 border border-slate-700 focus:border-[#d4a359] focus:outline-none rounded-lg px-3 py-2 text-white font-mono text-sm tracking-wider"
                  />
                  <span className="text-[10px] font-mono text-slate-500">
                    Quét 1 lượt từ trái sang phải, phân biệt chữ hoa/thường.
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#c93b32] hover:bg-[#e05246] text-white rounded-lg font-bold text-sm inline-flex items-center gap-1.5 transition-colors shadow"
                >
                  <Sparkles size={16} /> Chạy Aho–Corasick
                </button>
              </div>
            </form>
          </section>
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
                PHASE {activeStep.phaseNumber}: {activeStep.codeContext}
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
