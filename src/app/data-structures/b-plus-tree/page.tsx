"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  BookOpen,
  X,
  Code2,
  Activity,
  Plus,
  Search,
  SlidersHorizontal,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Sparkles,
  Gauge,
  Link2,
} from "lucide-react";
import Link from "next/link";
import MultiKeyTreeView, {
  type MultiKeyTreeState,
} from "@/components/Visualization/Tree/MultiKeyTreeView";
import {
  BPLUS_ORDER,
  BPLUS_MAX_KEYS,
  MIN_BPLUS_VALUE,
  MAX_BPLUS_VALUE,
  MAX_BPLUS_KEYS,
  BPLUS_SAMPLE_KEYS,
  createEmptyBPlusTree,
  buildBPlusTreeFromKeys,
  countBPlusDataKeys,
  countBPlusLeaves,
  getBPlusHeight,
  getBPlusLeafChainKeys,
  resetBPlusVisualStates,
  generateBPlusInsert,
  generateBPlusSearch,
  generateBPlusRangeQuery,
  type BPlusTreeAnimationStep,
} from "@/lib/data-structures/bPlusTreeLogic";
import {
  bPlusTreeSnippets,
  type BPlusTreeCodeKey,
} from "@/lib/data-structures/bPlusTreeCode";

type BPlusTab = "INSERT" | "SEARCH" | "RANGE_QUERY";

const SPEED_OPTIONS = [
  { label: "0.5x", ms: 1350 },
  { label: "0.75x", ms: 950 },
  { label: "1.0x", ms: 680 },
  { label: "1.5x", ms: 440 },
  { label: "2.0x", ms: 280 },
] as const;

function parseSafeBPlusInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (
    !Number.isSafeInteger(parsed) ||
    parsed < MIN_BPLUS_VALUE ||
    parsed > MAX_BPLUS_VALUE
  ) {
    return null;
  }
  return parsed;
}

function pickNextSuggestedKey(state: MultiKeyTreeState): string {
  const existing = new Set(getBPlusLeafChainKeys(state));
  const candidates = [50, 12, 22, 28, 38, 2, 18, 33, 48, 7, 27, 42];
  for (const candidate of candidates) {
    if (!existing.has(candidate)) return String(candidate);
  }
  for (let attempt = 0; attempt < 40; attempt++) {
    const candidate = Math.floor(Math.random() * 99) + 1;
    if (!existing.has(candidate)) return String(candidate);
  }
  return "55";
}

const BPlusTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong className="text-[#e9c987]">B+ Tree (Cây B+)</strong> là biến thể tiêu chuẩn của
      B-Tree được sử dụng trong hầu hết các hệ quản trị cơ sở dữ liệu hiện đại (MySQL InnoDB,
      PostgreSQL, SQLite, NTFS). Khác với B-Tree,{" "}
      <strong className="text-emerald-300">toàn bộ bản ghi dữ liệu chỉ nằm ở tầng nút lá</strong>,
      còn các nút trong chỉ đóng vai trò khóa phân tách định tuyến (routing separators).
    </p>

    <div className="rounded-xl bg-slate-950/75 border border-slate-700/80 p-4 space-y-2">
      <h3 className="font-bold text-[#e9c987] text-xs uppercase tracking-wider">
        Điểm khác biệt cốt lõi: B+ Tree vs B-Tree (Order m = {BPLUS_ORDER})
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse font-mono">
          <thead>
            <tr className="border-b border-slate-700 text-slate-400 text-left">
              <th className="py-1.5 pr-3">Đặc điểm</th>
              <th className="py-1.5 pr-3 text-[#e9c987]">B-Tree</th>
              <th className="py-1.5 text-emerald-300">B+ Tree</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80 text-slate-300">
            <tr>
              <td className="py-1.5 pr-3 text-slate-400">Vị trí dữ liệu</td>
              <td className="py-1.5 pr-3">Mọi nút (trong &amp; lá)</td>
              <td className="py-1.5 text-emerald-200">Chỉ ở các nút lá</td>
            </tr>
            <tr>
              <td className="py-1.5 pr-3 text-slate-400">Tách nút lá</td>
              <td className="py-1.5 pr-3">Đẩy khóa giữa lên (Move)</td>
              <td className="py-1.5 text-amber-300">SAO CHÉP khóa đầu lá phải lên (Copy)</td>
            </tr>
            <tr>
              <td className="py-1.5 pr-3 text-slate-400">Liên kết lá</td>
              <td className="py-1.5 pr-3">Không có</td>
              <td className="py-1.5 text-emerald-300">Danh sách liên kết ngang (nextLeafId)</td>
            </tr>
            <tr>
              <td className="py-1.5 pr-3 text-slate-400">Range Query [L, R]</td>
              <td className="py-1.5 pr-3">Duyệt lại nhiều tầng cây</td>
              <td className="py-1.5 text-emerald-300">O(log_m n + k) quét thẳng chuỗi lá!</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <ul className="list-disc pl-5 space-y-1 text-slate-300">
      <li>
        <strong>Định tuyến nút trong:</strong> Khóa nhỏ hơn separator đi nhánh trái (
        <code>key &lt; sep</code>), lớn hơn hoặc bằng đi nhánh phải (<code>key &gt;= sep</code>) —
        luôn đi hết xuống tầng lá.
      </li>
      <li>
        <strong>Tách nút trong:</strong> Khi nút trong tràn {BPLUS_MAX_KEYS + 1} khóa, khóa giữa
        được <em>di chuyển</em> (move) lên cha tương tự B-Tree.
      </li>
    </ul>
  </div>
);

function TabBtn({
  name,
  isActive,
  disabled,
  onClick,
}: {
  name: string;
  isActive: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex-1 px-3 py-3 font-bold text-xs sm:text-sm transition-all border-b-2 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${
        isActive
          ? "border-[#d4a359] text-[#e9c987] bg-slate-900/70"
          : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/30"
      }`}
    >
      {name}
    </button>
  );
}

export default function BPlusTreePage() {
  return (
    <Suspense fallback={<div className="text-white text-center p-10">Loading...</div>}>
      <BPlusTreeVisualizer />
    </Suspense>
  );
}

function BPlusTreeVisualizer() {
  const [committedTree, setCommittedTree] = useState<MultiKeyTreeState>(() =>
    createEmptyBPlusTree()
  );
  const [timeline, setTimeline] = useState<BPlusTreeAnimationStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedIndex, setSpeedIndex] = useState(2); // default 1.0x (680ms)

  const [activeTab, setActiveTab] = useState<BPlusTab>("INSERT");
  const [valInput, setValInput] = useState("15");
  const [rangeStartInput, setRangeStartInput] = useState("12");
  const [rangeEndInput, setRangeEndInput] = useState("38");
  const [lastRangeBounds, setLastRangeBounds] = useState<{
    l: number;
    r: number;
  } | null>(null);

  const [statusError, setStatusError] = useState<string | null>(null);
  const [idleMessage, setIdleMessage] = useState(
    "Ready. Load the Sample Preset to see linked leaves and run Range Query [12, 38]!"
  );
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);

  const currentSpeed = SPEED_OPTIONS[speedIndex] ?? SPEED_OPTIONS[2];

  useEffect(() => {
    if (!isPlaying || timeline.length === 0) return;

    if (currentStep >= timeline.length - 1) {
      const stopTimer = setTimeout(() => {
        setIsPlaying(false);
      }, 0);
      return () => clearTimeout(stopTimer);
    }

    const timer = setTimeout(() => {
      setCurrentStep((prev) => Math.min(prev + 1, timeline.length - 1));
    }, currentSpeed.ms);

    return () => clearTimeout(timer);
  }, [isPlaying, currentStep, timeline.length, currentSpeed.ms]);

  const handleReset = useCallback(() => {
    setCommittedTree(createEmptyBPlusTree());
    setTimeline([]);
    setCurrentStep(0);
    setIsPlaying(false);
    setStatusError(null);
    setLastRangeBounds(null);
    setValInput("15");
    setIdleMessage("B+ Tree cleared. Insert keys or click Sample Preset.");
  }, []);

  const handleLoadSample = useCallback(() => {
    const presetTree = buildBPlusTreeFromKeys(BPLUS_SAMPLE_KEYS);
    setCommittedTree(presetTree);
    setTimeline([]);
    setCurrentStep(0);
    setIsPlaying(false);
    setStatusError(null);
    setLastRangeBounds(null);
    setValInput("50");
    setRangeStartInput("12");
    setRangeEndInput("38");
    setIdleMessage(
      `Loaded preset [${BPLUS_SAMPLE_KEYS.join(", ")}]. Try Range Query [12, 38] or Insert 50 to grow height to 3!`
    );
  }, []);

  const startTimeline = (
    steps: BPlusTreeAnimationStep[],
    commitFinalTree: boolean
  ): MultiKeyTreeState | null => {
    if (steps.length === 0) return null;
    setStatusError(null);
    setTimeline(steps);
    setCurrentStep(0);
    setIsPlaying(true);

    if (commitFinalTree) {
      const finalClean = resetBPlusVisualStates(steps[steps.length - 1].treeState);
      setCommittedTree(finalClean);
      return finalClean;
    }
    return null;
  };

  const handleExecute = () => {
    if (isPlaying) return;

    if (activeTab === "RANGE_QUERY") {
      const parsedL = parseSafeBPlusInt(rangeStartInput);
      const parsedR = parseSafeBPlusInt(rangeEndInput);
      if (parsedL === null || parsedR === null) {
        setStatusError(
          `Range bounds L and R must be integers between ${MIN_BPLUS_VALUE} and ${MAX_BPLUS_VALUE}.`
        );
        return;
      }
      if (parsedL > parsedR) {
        setStatusError(
          `Invalid range [${parsedL}, ${parsedR}]: lower bound L must be <= upper bound R.`
        );
        return;
      }
      setLastRangeBounds({ l: parsedL, r: parsedR });
      const steps = Array.from(
        generateBPlusRangeQuery(committedTree, parsedL, parsedR)
      );
      startTimeline(steps, false);
      return;
    }

    const parsed = parseSafeBPlusInt(valInput);
    if (parsed === null) {
      setStatusError(
        `Please enter a valid integer between ${MIN_BPLUS_VALUE} and ${MAX_BPLUS_VALUE}.`
      );
      return;
    }

    setLastRangeBounds(null);

    if (activeTab === "INSERT") {
      const prevCount = countBPlusDataKeys(committedTree);
      const steps = Array.from(generateBPlusInsert(committedTree, parsed));
      const nextTree = startTimeline(steps, true);
      if (nextTree && countBPlusDataKeys(nextTree) > prevCount) {
        setValInput(pickNextSuggestedKey(nextTree));
      }
    } else {
      const steps = Array.from(generateBPlusSearch(committedTree, parsed));
      startTimeline(steps, false);
    }
  };

  const handleTogglePlay = () => {
    if (timeline.length === 0) return;
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (currentStep >= timeline.length - 1) {
        setCurrentStep(0);
      }
      setIsPlaying(true);
    }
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

  const activeStep = timeline.length > 0 ? timeline[currentStep] : undefined;
  const displayedTree = activeStep ? activeStep.treeState : committedTree;
  const currentMessage = statusError ?? activeStep?.message ?? idleMessage;

  const activeCodeContext: BPlusTreeCodeKey =
    activeStep?.codeContext ?? activeTab;
  const activeCodeSnippet = bPlusTreeSnippets[activeCodeContext];

  const dataKeyCount = countBPlusDataKeys(displayedTree);
  const leafCount = countBPlusLeaves(displayedTree);
  const treeHeight = getBPlusHeight(displayedTree);
  const leafChainKeys = getBPlusLeafChainKeys(displayedTree);

  const showRangeResultPanel =
    activeStep?.codeContext === "RANGE_QUERY" && activeStep.rangeResult !== undefined;
  const currentRangeResults = activeStep?.rangeResult ?? [];

  return (
    <main className="flex min-h-screen flex-col items-center bg-slate-950 text-slate-100 p-4 md:p-8 relative font-sans">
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
              className="bg-slate-900 border border-slate-700 p-6 rounded-2xl w-full max-w-2xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <span className="jp-hanko px-2 py-0.5 rounded text-sm font-bold">B+木</span>
                  <h2 className="text-xl font-bold text-slate-100">
                    B+ Tree Theory &amp; B-Tree Comparison
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsTheoryOpen(false)}
                  className="text-slate-400 hover:text-white p-1"
                  aria-label="Close theory modal"
                >
                  <X size={20} />
                </button>
              </div>
              <BPlusTheory />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Navigation */}
      <div className="w-full max-w-7xl mb-5 flex justify-between items-center">
        <Link
          href="/"
          className="flex items-center text-slate-400 hover:text-[#e9c987] gap-2 transition-colors text-sm font-medium"
        >
          <ArrowLeft size={18} /> Dashboard
        </Link>
        <button
          type="button"
          onClick={() => setIsTheoryOpen(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-900 border border-slate-700 hover:border-[#d4a359]/70 rounded-full text-[#e9c987] hover:text-white text-xs font-semibold transition-colors"
        >
          <BookOpen size={16} />
          <span>Theory &amp; Comparison</span>
        </button>
      </div>

      {/* Page Heading */}
      <div className="flex items-center gap-3 mb-1.5">
        <span className="jp-hanko px-2.5 py-0.5 rounded text-sm font-bold">B+木</span>
        <h1 className="text-3xl font-extrabold bg-linear-to-r from-[#e9c987] via-emerald-300 to-[#d4a359] bg-clip-text text-transparent">
          B+ Tree (Order m = {BPLUS_ORDER})
        </h1>
      </div>
      <p className="text-slate-400 mb-6 text-sm text-center max-w-2xl">
        All data keys stored in a horizontal linked leaf chain for blazing-fast{" "}
        <span className="text-emerald-300 font-mono">O(log n + k)</span> Range Queries.
      </p>

      {/* Main Content Grid */}
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT COLUMN: Visualization + Range Badges + Playback + Controls */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          {/* Visualization Card */}
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl p-4 md:p-5 shadow-xl flex flex-col gap-4">
            {/* Telemetry Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800 text-[11px] font-mono uppercase tracking-wider text-slate-400">
              <span>
                Order <strong className="text-[#e9c987]">m = {BPLUS_ORDER}</strong> · Max{" "}
                <strong className="text-slate-200">{BPLUS_MAX_KEYS}</strong> keys/node
              </span>
              <div className="flex flex-wrap items-center gap-4">
                <span>
                  Data Keys:{" "}
                  <strong className="text-emerald-300">
                    {dataKeyCount}/{MAX_BPLUS_KEYS}
                  </strong>
                </span>
                <span>
                  Leaves: <strong className="text-[#e9c987]">{leafCount}</strong>
                </span>
                <span>
                  Height: <strong className="text-sky-300">{treeHeight}</strong>
                </span>
              </div>
            </div>

            <MultiKeyTreeView
              treeState={displayedTree}
              variant="B_PLUS_TREE"
              containerHeight={360}
              highlightLeafChain={activeStep?.highlightLeafChain ?? false}
              activeLeafLinkFromIds={activeStep?.activeLeafLinkFromIds ?? []}
              emptyLabel="B+ Tree is empty. Insert keys (-999..999) or click Sample Preset."
            />

            {/* Range Query Result Badges */}
            {showRangeResultPanel && (
              <div className="rounded-xl bg-emerald-950/35 border border-emerald-500/40 px-4 py-3 flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-300 uppercase tracking-wider mr-1">
                  <SlidersHorizontal size={14} />
                  <span>
                    Range{" "}
                    {lastRangeBounds
                      ? `[${lastRangeBounds.l}, ${lastRangeBounds.r}]`
                      : "Result"}{" "}
                    ({currentRangeResults.length}):
                  </span>
                </div>
                {currentRangeResults.length === 0 ? (
                  <span className="text-xs font-mono text-slate-400 italic">
                    No keys matched yet
                  </span>
                ) : (
                  currentRangeResults.map((val) => (
                    <motion.span
                      key={`range-hit-${val}`}
                      initial={{ scale: 0.75, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="px-2.5 py-0.5 rounded-md bg-emerald-400/20 border border-emerald-400/70 text-emerald-200 font-mono text-xs font-bold shadow-sm"
                    >
                      {val}
                    </motion.span>
                  ))
                )}
              </div>
            )}

            {/* Leaf Chain Sorted Order Readout */}
            {leafChainKeys.length > 0 && (
              <div className="rounded-lg bg-slate-950/75 border border-slate-800 px-3.5 py-2 flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                <span className="inline-flex items-center gap-1 text-[#d4a359] uppercase tracking-wider mr-1">
                  <Link2 size={13} /> Leaf Chain:
                </span>
                {leafChainKeys.map((k, idx) => (
                  <span key={`chain-${k}-${idx}`} className="inline-flex items-center gap-1.5">
                    <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200">
                      {k}
                    </span>
                    {idx < leafChainKeys.length - 1 && (
                      <span className="text-slate-600">→</span>
                    )}
                  </span>
                ))}
              </div>
            )}

            {/* Playback Controls Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleStepBack}
                  disabled={timeline.length === 0 || currentStep <= 0}
                  className="p-2 rounded-lg bg-slate-800 border border-slate-700 hover:border-[#d4a359]/60 text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  title="Step Back"
                  aria-label="Step Back"
                >
                  <SkipBack size={16} />
                </button>
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  disabled={timeline.length === 0}
                  className="px-3.5 py-2 rounded-lg bg-[#d4a359] hover:bg-[#e9c987] text-[#100d0e] font-bold text-xs flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  {isPlaying ? <Pause size={15} /> : <Play size={15} />}
                  <span>
                    {isPlaying
                      ? "Pause"
                      : timeline.length > 0 && currentStep >= timeline.length - 1
                        ? "Replay"
                        : "Play"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleStepForward}
                  disabled={timeline.length === 0 || currentStep >= timeline.length - 1}
                  className="p-2 rounded-lg bg-slate-800 border border-slate-700 hover:border-[#d4a359]/60 text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  title="Step Forward"
                  aria-label="Step Forward"
                >
                  <SkipForward size={16} />
                </button>
                <span className="ml-1 text-xs font-mono text-slate-400">
                  {timeline.length > 0
                    ? `Step ${currentStep + 1} / ${timeline.length}`
                    : "Idle"}
                </span>
              </div>

              {/* Speed Slider */}
              <div className="flex items-center gap-2.5 text-xs font-mono text-slate-400">
                <Gauge size={15} className="text-[#d4a359]" />
                <span>Speed</span>
                <input
                  type="range"
                  min={0}
                  max={SPEED_OPTIONS.length - 1}
                  step={1}
                  value={speedIndex}
                  onChange={(e) => setSpeedIndex(Number(e.target.value))}
                  className="w-24 accent-[#d4a359] cursor-pointer"
                  aria-label="Animation speed"
                />
                <span className="text-[#e9c987] font-bold w-10 text-right">
                  {currentSpeed.label}
                </span>
              </div>
            </div>
          </div>

          {/* Live Status Banner */}
          <div
            className={`bg-slate-900 border-l-4 p-4 rounded-r-xl shadow-lg flex items-center gap-3 ${
              statusError ? "border-[#c93b32]" : "border-emerald-400"
            }`}
          >
            <Activity
              size={18}
              className={statusError ? "text-[#e05246] shrink-0" : "text-emerald-400 shrink-0"}
            />
            <p className="font-mono text-slate-200 text-sm">{currentMessage}</p>
          </div>

          {/* Operation Controls Panel */}
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl overflow-hidden shadow-xl">
            <div className="flex bg-slate-950/60 border-b border-slate-800">
              <TabBtn
                name="Insert"
                isActive={activeTab === "INSERT"}
                disabled={isPlaying}
                onClick={() => {
                  setActiveTab("INSERT");
                  setStatusError(null);
                }}
              />
              <TabBtn
                name="Search"
                isActive={activeTab === "SEARCH"}
                disabled={isPlaying}
                onClick={() => {
                  setActiveTab("SEARCH");
                  setStatusError(null);
                }}
              />
              <TabBtn
                name="Range Query [L, R]"
                isActive={activeTab === "RANGE_QUERY"}
                disabled={isPlaying}
                onClick={() => {
                  setActiveTab("RANGE_QUERY");
                  setStatusError(null);
                }}
              />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleExecute();
              }}
              className="p-5 bg-slate-900/60 flex flex-wrap items-center justify-center gap-3"
            >
              {activeTab === "RANGE_QUERY" ? (
                <>
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="bplus-range-l"
                      className="text-slate-400 text-xs font-mono font-bold uppercase"
                    >
                      L
                    </label>
                    <input
                      id="bplus-range-l"
                      type="text"
                      inputMode="numeric"
                      placeholder="Min"
                      value={rangeStartInput}
                      disabled={isPlaying}
                      onChange={(e) => {
                        setRangeStartInput(e.target.value);
                        if (statusError) setStatusError(null);
                      }}
                      className="bg-slate-950 border border-slate-700 focus:border-emerald-400 focus:outline-none rounded-lg px-3 py-2 w-24 text-center text-white font-mono disabled:opacity-50"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="bplus-range-r"
                      className="text-slate-400 text-xs font-mono font-bold uppercase"
                    >
                      R
                    </label>
                    <input
                      id="bplus-range-r"
                      type="text"
                      inputMode="numeric"
                      placeholder="Max"
                      value={rangeEndInput}
                      disabled={isPlaying}
                      onChange={(e) => {
                        setRangeEndInput(e.target.value);
                        if (statusError) setStatusError(null);
                      }}
                      className="bg-slate-950 border border-slate-700 focus:border-emerald-400 focus:outline-none rounded-lg px-3 py-2 w-24 text-center text-white font-mono disabled:opacity-50"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isPlaying}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-sm flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <SlidersHorizontal size={16} /> Scan Range
                  </button>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="bplus-key-input"
                      className="text-slate-400 text-xs font-mono font-bold uppercase"
                    >
                      Key
                    </label>
                    <input
                      id="bplus-key-input"
                      type="text"
                      inputMode="numeric"
                      placeholder="-999..999"
                      value={valInput}
                      disabled={isPlaying}
                      onChange={(e) => {
                        setValInput(e.target.value);
                        if (statusError) setStatusError(null);
                      }}
                      className="bg-slate-950 border border-slate-700 focus:border-[#d4a359] focus:outline-none rounded-lg px-3 py-2 w-28 text-center text-white font-mono disabled:opacity-50"
                    />
                  </div>
                  {activeTab === "INSERT" ? (
                    <button
                      type="submit"
                      disabled={isPlaying}
                      className="px-4 py-2 bg-[#d4a359] hover:bg-[#e9c987] text-[#100d0e] rounded-lg font-bold text-sm flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <Plus size={17} /> Insert
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={isPlaying}
                      className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-lg font-bold text-sm flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <Search size={17} /> Search
                    </button>
                  )}
                </>
              )}

              <div className="h-7 w-px bg-slate-700 mx-1 hidden sm:block" />

              <button
                type="button"
                onClick={handleLoadSample}
                disabled={isPlaying}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 border border-[#d4a359]/40 text-[#e9c987] rounded-lg text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Sparkles size={15} /> Sample Preset
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="px-3 py-2 bg-slate-950 hover:bg-[#c93b32]/20 border border-slate-700 hover:border-[#c93b32]/60 text-slate-300 hover:text-[#e05246] rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw size={14} /> Reset
              </button>
            </form>
          </div>
        </div>

        {/* RIGHT COLUMN: Synchronized Pseudocode */}
        <div className="lg:col-span-1">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl overflow-hidden shadow-xl sticky top-6">
            <div className="flex items-center justify-between gap-2 p-4 border-b border-slate-800 bg-slate-950">
              <div className="flex items-center gap-2">
                <Code2 size={18} className="text-[#d4a359]" />
                <span className="font-bold text-slate-100 text-sm">Pseudocode</span>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 font-mono text-[11px] font-bold">
                {activeCodeContext}
              </span>
            </div>

            <div className="p-4 bg-[#141012] overflow-x-auto min-h-[380px]">
              <table className="w-full border-collapse font-mono text-xs md:text-[13px]">
                <tbody>
                  {activeCodeSnippet.split("\n").map((line, i) => {
                    const isActive =
                      activeStep !== undefined &&
                      activeStep.codeContext === activeCodeContext &&
                      activeStep.codeLine === i + 1;
                    return (
                      <tr
                        key={`${activeCodeContext}-${i}`}
                        className={`${isActive ? "bg-[#d4a359]/25" : ""} transition-colors`}
                      >
                        <td className="w-7 text-right pr-3 text-slate-600 border-r border-slate-800 select-none">
                          {i + 1}
                        </td>
                        <td
                          className={`pl-3 py-0.5 whitespace-pre ${
                            isActive ? "text-[#faf5ec] font-bold" : "text-emerald-300/90"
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
