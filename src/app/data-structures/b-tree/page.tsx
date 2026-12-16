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
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Sparkles,
  Gauge,
} from "lucide-react";
import Link from "next/link";
import MultiKeyTreeView, {
  type MultiKeyTreeState,
} from "@/components/Visualization/Tree/MultiKeyTreeView";
import {
  BTREE_ORDER,
  BTREE_MAX_KEYS,
  BTREE_MIN_KEYS,
  MIN_BTREE_VALUE,
  MAX_BTREE_VALUE,
  MAX_BTREE_KEYS,
  BTREE_SAMPLE_KEYS,
  createEmptyBTree,
  buildBTreeFromKeys,
  countBTreeKeys,
  getBTreeHeight,
  resetBTreeVisualStates,
  generateBTreeInsert,
  generateBTreeSearch,
  type BTreeAnimationStep,
} from "@/lib/data-structures/bTreeLogic";
import { bTreeSnippets, type BTreeCodeKey } from "@/lib/data-structures/bTreeCode";

type BTreeTab = "INSERT" | "SEARCH";

const SPEED_OPTIONS = [
  { label: "0.5x", ms: 1350 },
  { label: "0.75x", ms: 950 },
  { label: "1.0x", ms: 680 },
  { label: "1.5x", ms: 440 },
  { label: "2.0x", ms: 280 },
] as const;

function parseSafeBTreeInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (
    !Number.isSafeInteger(parsed) ||
    parsed < MIN_BTREE_VALUE ||
    parsed > MAX_BTREE_VALUE
  ) {
    return null;
  }
  return parsed;
}

function collectExistingKeys(state: MultiKeyTreeState): Set<number> {
  const keys = new Set<number>();
  for (const node of state.nodes) {
    for (const key of node.keys) {
      keys.add(key);
    }
  }
  return keys;
}

function pickNextSuggestedKey(state: MultiKeyTreeState): string {
  const existing = collectExistingKeys(state);
  const candidates = [25, 3, 14, 22, 35, 1, 9, 18, 28, 40, 11, 2];
  for (const candidate of candidates) {
    if (!existing.has(candidate)) return String(candidate);
  }
  for (let attempt = 0; attempt < 40; attempt++) {
    const candidate = Math.floor(Math.random() * 99) + 1;
    if (!existing.has(candidate)) return String(candidate);
  }
  return "42";
}

const BTreeTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong className="text-[#e9c987]">B-Tree (Cây B)</strong> là cây tìm kiếm đa phân tự cân
      bằng hoàn toàn (self-balancing m-way search tree), được thiết kế đặc biệt cho hệ thống lưu trữ
      đĩa (disk pages / SSD blocks) và chỉ mục cơ sở dữ liệu nhằm tối thiểu hóa số lần đọc/ghi I/O.
    </p>
    <div className="rounded-xl bg-slate-950/70 border border-slate-700/80 p-4 space-y-2">
      <h3 className="font-bold text-[#e9c987] text-xs uppercase tracking-wider">
        Tính chất B-Tree bậc m = {BTREE_ORDER} (Bậc tối thiểu t = 2)
      </h3>
      <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
        <li>
          <strong>Số khóa mỗi nút:</strong> Tối đa{" "}
          <code className="text-[#e9c987]">m - 1 = {BTREE_MAX_KEYS}</code> khóa, tối thiểu{" "}
          <code className="text-[#e9c987]">⌈m/2⌉ - 1 = {BTREE_MIN_KEYS}</code> khóa (trừ nút gốc có
          thể ít hơn khi cây nhỏ).
        </li>
        <li>
          <strong>Số con mỗi nút trong:</strong> Nút chứa <code>k</code> khóa có chính xác{" "}
          <code>k + 1</code> con trỏ con phân hoạch không gian giá trị theo thứ tự tăng dần.
        </li>
        <li>
          <strong>Cân bằng tuyệt đối:</strong> Mọi nút lá luôn nằm ở{" "}
          <strong className="text-emerald-300">cùng một độ sâu</strong>, giữ chiều cao cây ở mức{" "}
          <code className="text-emerald-300">O(log_m n)</code>.
        </li>
        <li>
          <strong>Tách nút (Node Splitting):</strong> Khi chèn khóa làm nút vượt quá{" "}
          {BTREE_MAX_KEYS} khóa (tràn 4 khóa), nút tách làm đôi và{" "}
          <strong className="text-amber-300">đẩy khóa trung vị (median)</strong> lên nút cha. Nếu
          nút gốc tách, cây tăng thêm 1 tầng chiều cao.
        </li>
      </ul>
    </div>
    <div className="grid grid-cols-3 gap-2 font-mono text-xs text-center">
      <div className="rounded-lg bg-slate-950/80 border border-slate-700/70 p-2.5">
        <div className="text-slate-400 text-[10px] uppercase">Search</div>
        <div className="text-emerald-300 font-bold mt-0.5">O(log n)</div>
      </div>
      <div className="rounded-lg bg-slate-950/80 border border-slate-700/70 p-2.5">
        <div className="text-slate-400 text-[10px] uppercase">Insert</div>
        <div className="text-[#e9c987] font-bold mt-0.5">O(log n)</div>
      </div>
      <div className="rounded-lg bg-slate-950/80 border border-slate-700/70 p-2.5">
        <div className="text-slate-400 text-[10px] uppercase">Disk Pages</div>
        <div className="text-sky-300 font-bold mt-0.5">O(log_m n)</div>
      </div>
    </div>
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
      className={`flex-1 px-4 py-3 font-bold text-sm transition-all border-b-2 disabled:opacity-50 disabled:cursor-not-allowed ${
        isActive
          ? "border-[#d4a359] text-[#e9c987] bg-slate-900/70"
          : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/30"
      }`}
    >
      {name}
    </button>
  );
}

export default function BTreePage() {
  return (
    <Suspense fallback={<div className="text-white text-center p-10">Loading...</div>}>
      <BTreeVisualizer />
    </Suspense>
  );
}

function BTreeVisualizer() {
  const [committedTree, setCommittedTree] = useState<MultiKeyTreeState>(() =>
    createEmptyBTree()
  );
  const [timeline, setTimeline] = useState<BTreeAnimationStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedIndex, setSpeedIndex] = useState(2); // default 1.0x (680ms)

  const [activeTab, setActiveTab] = useState<BTreeTab>("INSERT");
  const [valInput, setValInput] = useState("10");
  const [statusError, setStatusError] = useState<string | null>(null);
  const [idleMessage, setIdleMessage] = useState(
    "Ready. Insert keys or click Sample Preset to explore B-Tree splitting."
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
    setCommittedTree(createEmptyBTree());
    setTimeline([]);
    setCurrentStep(0);
    setIsPlaying(false);
    setStatusError(null);
    setValInput("10");
    setIdleMessage("B-Tree cleared. Insert a key or load the sample preset.");
  }, []);

  const handleLoadSample = useCallback(() => {
    const presetTree = buildBTreeFromKeys(BTREE_SAMPLE_KEYS);
    setCommittedTree(presetTree);
    setTimeline([]);
    setCurrentStep(0);
    setIsPlaying(false);
    setStatusError(null);
    setValInput("25");
    setIdleMessage(
      `Loaded sample preset [${BTREE_SAMPLE_KEYS.join(", ")}]. Try inserting 25 to trigger a split!`
    );
  }, []);

  const startTimeline = (
    steps: BTreeAnimationStep[],
    commitFinalTree: boolean
  ): MultiKeyTreeState | null => {
    if (steps.length === 0) return null;
    setStatusError(null);
    setTimeline(steps);
    setCurrentStep(0);
    setIsPlaying(true);

    if (commitFinalTree) {
      const finalClean = resetBTreeVisualStates(steps[steps.length - 1].treeState);
      setCommittedTree(finalClean);
      return finalClean;
    }
    return null;
  };

  const handleExecute = () => {
    if (isPlaying) return;
    const parsed = parseSafeBTreeInt(valInput);
    if (parsed === null) {
      setStatusError(
        `Please enter a valid integer between ${MIN_BTREE_VALUE} and ${MAX_BTREE_VALUE}.`
      );
      return;
    }

    if (activeTab === "INSERT") {
      const steps = Array.from(generateBTreeInsert(committedTree, parsed));
      const nextTree = startTimeline(steps, true);
      if (nextTree && countBTreeKeys(nextTree) > countBTreeKeys(committedTree)) {
        setValInput(pickNextSuggestedKey(nextTree));
      }
    } else {
      const steps = Array.from(generateBTreeSearch(committedTree, parsed));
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

  const activeCodeContext: BTreeCodeKey =
    activeStep?.codeContext ?? (activeTab === "SEARCH" ? "SEARCH" : "INSERT");
  const activeCodeSnippet = bTreeSnippets[activeCodeContext];

  const totalKeys = countBTreeKeys(displayedTree);
  const treeHeight = getBTreeHeight(displayedTree);
  const nodeCount = displayedTree.nodes.length;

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
                  <span className="jp-hanko px-2 py-0.5 rounded text-sm font-bold">B木</span>
                  <h2 className="text-xl font-bold text-slate-100">
                    B-Tree Theory (Order m = {BTREE_ORDER})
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
              <BTreeTheory />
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
          <span>Theory</span>
        </button>
      </div>

      {/* Page Heading */}
      <div className="flex items-center gap-3 mb-1.5">
        <span className="jp-hanko px-2.5 py-0.5 rounded text-sm font-bold">B木</span>
        <h1 className="text-3xl font-extrabold bg-linear-to-r from-[#e9c987] via-[#d4a359] to-[#e05246] bg-clip-text text-transparent">
          B-Tree (Order m = {BTREE_ORDER})
        </h1>
      </div>
      <p className="text-slate-400 mb-6 text-sm text-center max-w-2xl">
        Self-balancing multi-way search tree (min degree t = 2, max {BTREE_MAX_KEYS} keys/node) with
        bottom-up splitting &amp; median promotion.
      </p>

      {/* Main Content Grid */}
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT COLUMN: Visualization + Playback + Controls */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          {/* Visualization Card */}
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl p-4 md:p-5 shadow-xl flex flex-col gap-4">
            {/* Telemetry Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800 text-[11px] font-mono uppercase tracking-wider text-slate-400">
              <span>
                Order <strong className="text-[#e9c987]">m = {BTREE_ORDER}</strong> · Keys/Node{" "}
                <strong className="text-slate-200">
                  [{BTREE_MIN_KEYS}..{BTREE_MAX_KEYS}]
                </strong>
              </span>
              <div className="flex flex-wrap items-center gap-4">
                <span>
                  Keys:{" "}
                  <strong className="text-[#e9c987]">
                    {totalKeys}/{MAX_BTREE_KEYS}
                  </strong>
                </span>
                <span>
                  Nodes: <strong className="text-slate-200">{nodeCount}</strong>
                </span>
                <span>
                  Height: <strong className="text-emerald-300">{treeHeight}</strong>
                </span>
              </div>
            </div>

            <MultiKeyTreeView
              treeState={displayedTree}
              variant="B_TREE"
              containerHeight={360}
              emptyLabel="B-Tree is empty. Insert keys (-999..999) or click Sample Preset."
            />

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
              statusError ? "border-[#c93b32]" : "border-[#d4a359]"
            }`}
          >
            <Activity
              size={18}
              className={statusError ? "text-[#e05246] shrink-0" : "text-[#d4a359] shrink-0"}
            />
            <p className="font-mono text-slate-200 text-sm">{currentMessage}</p>
          </div>

          {/* Operation Controls Panel */}
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl overflow-hidden shadow-xl">
            <div className="flex bg-slate-950/60 border-b border-slate-800">
              <TabBtn
                name="Insert & Split"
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
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleExecute();
              }}
              className="p-5 bg-slate-900/60 flex flex-wrap items-center justify-center gap-3"
            >
              <div className="flex items-center gap-2">
                <label
                  htmlFor="btree-key-input"
                  className="text-slate-400 text-xs font-mono font-bold uppercase"
                >
                  Key
                </label>
                <input
                  id="btree-key-input"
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
              <span className="px-2 py-0.5 rounded bg-[#d4a359]/15 border border-[#d4a359]/40 text-[#e9c987] font-mono text-[11px] font-bold">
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
