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
  Trash2,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import TreeView from "@/components/Visualization/Tree/TreeView";
import { HankoSeal, KintsugiDivider } from "@/components/JapaneseDecor";
import { TreeNodeData, DSAnimationStep } from "@/lib/data-structures/types";
import {
  MIN_SPLAY_VALUE,
  MAX_SPLAY_VALUE,
  MAX_SPLAY_NODES,
  PRESET_SPLAY_VALUES,
  createPresetSplayTree,
  findSplayRootId,
  generateSplayInsert,
  generateSplaySearch,
  generateSplayDelete,
} from "@/lib/data-structures/splayLogic";
import { splaySnippets, type SplayCodeContext } from "@/lib/data-structures/splayCode";

type SplayTab = "INSERT" | "SEARCH" | "DELETE";

const isSplayCodeContext = (code: unknown): code is SplayCodeContext =>
  code === "INSERT" || code === "SPLAY" || code === "SEARCH" || code === "DELETE";

const parseTreeInteger = (raw: string): number | null => {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed < MIN_SPLAY_VALUE || parsed > MAX_SPLAY_VALUE) {
    return null;
  }
  return parsed;
};

const pickNextRandomValue = (nodes: TreeNodeData[]): string => {
  const existing = new Set(nodes.map((n) => n.value));
  for (let attempt = 0; attempt < 30; attempt++) {
    const candidate = Math.floor(Math.random() * 99) + 1;
    if (!existing.has(candidate)) return String(candidate);
  }
  return String(Math.floor(Math.random() * 99) + 1);
};

const SplayTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong className="text-[#e9c987]">Splay Tree (Cây tự điều chỉnh · スプレー木)</strong> do
      Daniel Sleator và Robert Tarjan phát minh, là cây tìm kiếm nhị phân tự điều chỉnh mà{" "}
      <strong>không cần lưu thêm bất kỳ siêu dữ liệu nào</strong> (không cần màu Đỏ-Đen, không cần
      chiều cao). Mọi nút vừa được truy cập (Insert, Search hay Delete) đều được kéo thẳng lên{" "}
      <strong>vị trí gốc (Root)</strong> qua phép <code>splay(x)</code>.
    </p>

    <div className="rounded-xl bg-slate-950/75 border border-[#d4a359]/25 p-4">
      <h3 className="font-bold text-[#e9c987] mb-2">3 Phép xoay cốt lõi của Splay(x)</h3>
      <ul className="list-disc pl-5 space-y-1.5">
        <li>
          <strong>Zig (Cha là gốc):</strong> Thực hiện 1 phép xoay đơn (Trái hoặc Phải) tại nút cha
          để đưa <code>x</code> lên gốc.
        </li>
        <li>
          <strong>Zig-Zig (Cùng phía — LL hoặc RR):</strong>{" "}
          <span className="text-amber-300 font-semibold">Xoay tại Ông nội trước</span>, rồi mới xoay
          tại Cha! Thứ tự này làm giảm gần một nửa độ sâu của đường đi — chìa khóa tạo nên độ phức
          tạp khấu hao.
        </li>
        <li>
          <strong>Zig-Zag (Khác phía — LR hoặc RL):</strong> Xoay tại Cha trước rồi xoay tại Ông nội
          (xoay kép đưa <code>x</code> vọt lên 2 tầng).
        </li>
      </ul>
    </div>

    <div className="space-y-1.5">
      <h3 className="font-bold text-[#e9c987]">
        Độ phức tạp Khấu hao (Amortized) &amp; Tính cục bộ thời gian (Temporal Locality)
      </h3>
      <ul className="list-disc pl-5 space-y-1">
        <li>
          <strong>Amortized O(log n):</strong> Dù một thao tác đơn lẻ có thể tốn{" "}
          <span className="text-rose-400 font-mono">O(n)</span> trên cây lệch, một chuỗi{" "}
          <code>m</code> thao tác liên tiếp luôn có tổng chi phí{" "}
          <span className="text-emerald-400 font-mono">O(m log n)</span> (trung bình{" "}
          <span className="text-emerald-400 font-mono">O(log n)</span> mỗi thao tác).
        </li>
        <li>
          <strong>Tối ưu Caching / Locality of Reference:</strong> Các khóa hay được truy cập gần
          nhau sẽ liên tục nằm sát gốc — truy cập lặp lại gần như đạt{" "}
          <span className="text-emerald-400 font-mono">O(1)</span>! Nhờ vậy Splay Tree rất mạnh
          trong bộ nhớ đệm (caches), bộ thu gom rác (GC) và định tuyến mạng.
        </li>
      </ul>
    </div>
  </div>
);

const TabBtn = ({
  name,
  isActive,
  disabled,
  onClick,
}: {
  name: string;
  isActive: boolean;
  disabled?: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={`flex-1 px-4 py-3 font-bold text-sm transition-all border-b-2 disabled:opacity-50 disabled:cursor-not-allowed ${
      isActive
        ? "border-[#d4a359] text-[#e9c987] bg-slate-900/60"
        : "border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-900/20"
    }`}
  >
    {name}
  </button>
);

export default function SplayTreePage() {
  return (
    <Suspense fallback={<div className="text-slate-200 text-center p-10">Đang tải...</div>}>
      <SplayTreeVisualizer />
    </Suspense>
  );
}

function SplayTreeVisualizer() {
  const [treeData, setTreeData] = useState<TreeNodeData[]>(() => createPresetSplayTree());
  const [timeline, setTimeline] = useState<DSAnimationStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  const [activeTab, setActiveTab] = useState<SplayTab>("SEARCH");
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);
  const [valInput, setValInput] = useState("10");
  const [statusError, setStatusError] = useState<string | null>(null);

  const reset = useCallback(() => {
    setIsPlaying(false);
    setTreeData([]);
    setTimeline([]);
    setCurrentStep(0);
    setStatusError(null);
    setValInput("30");
  }, []);

  const loadPreset = useCallback(() => {
    setIsPlaying(false);
    const presetTree = createPresetSplayTree();
    setTreeData(presetTree);
    setTimeline([
      {
        arrayState: [],
        treeState: presetTree,
        message: `Đã nạp cây mẫu Splay Tree từ dãy [${PRESET_SPLAY_VALUES.join(", ")}]. Hãy thử Search(10) hoặc Search(50) để xem Zig-Zig!`,
        auxiliary: { code: "SEARCH" },
      },
    ]);
    setCurrentStep(0);
    setStatusError(null);
    setValInput("10");
  }, []);

  const handleTabChange = (tab: SplayTab) => {
    if (isPlaying) return;
    setActiveTab(tab);
    setStatusError(null);
  };

  const runAnimation = (generator: Generator<DSAnimationStep>): DSAnimationStep[] => {
    const steps: DSAnimationStep[] = [];
    for (const step of generator) steps.push(step);
    if (steps.length === 0) return steps;

    const finalTree = steps[steps.length - 1]?.treeState;
    if (finalTree) {
      setTreeData(finalTree);
    }

    setStatusError(null);
    setTimeline(steps);
    setCurrentStep(0);
    setIsPlaying(steps.length > 1);
    return steps;
  };

  useEffect(() => {
    if (!isPlaying || timeline.length <= 1) return;
    const delayMs = Math.round(800 / speed);
    const timer = setTimeout(() => {
      const next = currentStep + 1;
      if (next >= timeline.length - 1) {
        setCurrentStep(timeline.length - 1);
        setIsPlaying(false);
      } else {
        setCurrentStep(next);
      }
    }, delayMs);
    return () => clearTimeout(timer);
  }, [isPlaying, currentStep, timeline.length, speed]);

  const activeStep = timeline.length > 0 ? timeline[currentStep] : undefined;
  const displayTree = activeStep?.treeState ?? treeData;
  const currentMessage =
    statusError ??
    activeStep?.message ??
    "Sẵn sàng. Thử Search(10) hoặc Insert / Delete để quan sát các phép xoay Zig, Zig-Zig, Zig-Zag.";

  const stepCodeContext = activeStep?.auxiliary?.code;
  const activeCodeContext: SplayCodeContext = isSplayCodeContext(stepCodeContext)
    ? stepCodeContext
    : activeTab;
  const activeCodeSnippet = splaySnippets[activeCodeContext];

  const validateAndParse = (): number | null => {
    const parsed = parseTreeInteger(valInput);
    if (parsed === null) {
      setStatusError(
        `Vui lòng nhập số nguyên hợp lệ từ ${MIN_SPLAY_VALUE} đến ${MAX_SPLAY_VALUE}.`
      );
      return null;
    }
    return parsed;
  };

  const handleInsert = () => {
    if (isPlaying) return;
    const parsed = validateAndParse();
    if (parsed === null) return;
    const steps = runAnimation(generateSplayInsert(treeData, parsed));
    const finalTree = steps[steps.length - 1]?.treeState;
    if (finalTree && finalTree.length > treeData.length) {
      setValInput(pickNextRandomValue(finalTree));
    }
  };

  const handleSearch = () => {
    if (isPlaying) return;
    const parsed = validateAndParse();
    if (parsed === null) return;
    runAnimation(generateSplaySearch(treeData, parsed));
  };

  const handleDelete = () => {
    if (isPlaying) return;
    const parsed = validateAndParse();
    if (parsed === null) return;
    runAnimation(generateSplayDelete(treeData, parsed));
  };

  const handleSubmit = () => {
    if (activeTab === "INSERT") handleInsert();
    else if (activeTab === "SEARCH") handleSearch();
    else handleDelete();
  };

  const handleTogglePlay = () => {
    if (timeline.length <= 1) return;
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
    if (timeline.length === 0) return;
    setIsPlaying(false);
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  const handleStepForward = () => {
    if (timeline.length === 0) return;
    setIsPlaying(false);
    setCurrentStep((prev) => Math.min(timeline.length - 1, prev + 1));
  };

  const rootId = findSplayRootId(displayTree);
  const rootNode = rootId ? displayTree.find((n) => n.id === rootId) : undefined;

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
              <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2.5">
                  <HankoSeal kanji="旋" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0]">Lý thuyết Splay Tree</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsTheoryOpen(false)}
                  className="text-slate-400 hover:text-white"
                  aria-label="Đóng lý thuyết"
                >
                  <X size={20} />
                </button>
              </div>
              <SplayTheory />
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
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900/90 border border-[#d4a359]/30 text-[#e9c987] hover:border-[#d4a359]/70 hover:bg-slate-800/80 transition-all text-sm font-medium"
        >
          <BookOpen size={16} />
          <span>Lý thuyết Amortized</span>
        </button>
      </div>

      {/* HEADER */}
      <div className="flex flex-col items-center text-center mb-6">
        <div className="flex items-center gap-2.5 mb-2">
          <HankoSeal kanji="旋" title="Splay Tree" size="sm" />
          <span className="text-xs uppercase tracking-[0.22em] text-[#d4a359] font-mono">
            Self-Adjusting BST · スプレー木
          </span>
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold mb-1.5 bg-linear-to-r from-[#f4ece0] via-[#e9c987] to-[#d4a359] bg-clip-text text-transparent">
          Splay Tree
        </h1>
        <p className="text-slate-400 text-sm max-w-xl">
          Đưa nút vừa truy cập lên gốc qua các phép xoay Zig · Zig-Zig · Zig-Zag — Khấu hao O(log n)
        </p>
        <KintsugiDivider className="w-44 mt-3" />
      </div>

      {/* MAIN GRID */}
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT: VISUAL + PLAYBACK + CONTROLS */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          {/* CANVAS */}
          <div className="jp-shoji-panel rounded-2xl p-4 md:p-5 relative overflow-hidden flex flex-col gap-3">
            {/* STATS & LEGEND */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 pb-3 text-xs font-mono">
              <div className="flex flex-wrap items-center gap-3 text-slate-400">
                <span>
                  Số nút:{" "}
                  <strong className="text-[#e9c987]">
                    {displayTree.length}/{MAX_SPLAY_NODES}
                  </strong>
                </span>
                <span>
                  Gốc hiện tại:{" "}
                  <strong className="text-sky-300">{rootNode?.value ?? "—"}</strong>
                </span>
              </div>

              {/* LEGEND */}
              <div className="flex flex-wrap items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <span className="w-3 h-3 rounded-full bg-yellow-600 border border-yellow-400" />
                  Đang duyệt
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <span className="w-3 h-3 rounded-full bg-blue-600 border border-blue-400" />
                  Nút đang Splay
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <span className="w-3 h-3 rounded-full bg-purple-600 border border-purple-300" />
                  Xoay Zig/Zag
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <span className="w-3 h-3 rounded-full bg-red-900/70 border border-red-500" />
                  Xóa
                </span>
              </div>
            </div>

            {displayTree.length === 0 ? (
              <div className="h-[420px] flex flex-col items-center justify-center text-slate-500 gap-2 text-sm">
                <span>Splay Tree đang rỗng.</span>
                <span className="text-xs text-slate-600">
                  Nhập giá trị để Insert hoặc nhấn &ldquo;Cây mẫu&rdquo; để khởi tạo cây sẵn.
                </span>
              </div>
            ) : (
              <TreeView nodes={displayTree} containerHeight={420} />
            )}
          </div>

          {/* STATUS BAR */}
          <div
            className={`jp-shoji-panel border-l-4 p-4 rounded-r-xl flex items-center gap-3 ${
              statusError ? "border-l-red-500" : "border-l-[#d4a359]"
            }`}
          >
            <Activity
              size={18}
              className={statusError ? "text-red-400 shrink-0" : "text-[#e9c987] shrink-0"}
            />
            <p className="font-mono text-slate-200 text-sm leading-relaxed">{currentMessage}</p>
          </div>

          {/* PLAYBACK CONTROLS */}
          <div className="jp-shoji-panel rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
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
                onClick={handleTogglePlay}
                disabled={timeline.length <= 1}
                className="px-3.5 py-2 rounded-lg bg-[#d4a359] hover:bg-[#e9c987] text-slate-950 font-bold text-xs flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                {isPlaying ? <Pause size={15} /> : <Play size={15} />}
                <span>{isPlaying ? "Tạm dừng" : "Chạy"}</span>
              </button>
              <button
                type="button"
                onClick={handleStepForward}
                disabled={timeline.length === 0 || currentStep >= timeline.length - 1}
                className="p-2 rounded-lg bg-slate-900 border border-slate-700 hover:border-[#d4a359]/60 text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                title="Bước kế tiếp"
                aria-label="Bước kế tiếp"
              >
                <SkipForward size={16} />
              </button>
              <span className="ml-2 text-xs font-mono text-slate-400">
                Bước{" "}
                <strong className="text-[#e9c987]">
                  {timeline.length > 0 ? currentStep + 1 : 0}
                </strong>
                /{timeline.length}
              </span>
            </div>

            <div className="flex items-center gap-2.5 text-xs font-mono text-slate-400">
              <label htmlFor="splay-speed">Tốc độ</label>
              <input
                id="splay-speed"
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

          {/* OPERATION CONTROLS */}
          <div className="jp-shoji-panel rounded-2xl overflow-hidden">
            <div className="flex bg-slate-950/60 border-b border-slate-800">
              <TabBtn
                name="Insert"
                isActive={activeTab === "INSERT"}
                disabled={isPlaying}
                onClick={() => handleTabChange("INSERT")}
              />
              <TabBtn
                name="Search"
                isActive={activeTab === "SEARCH"}
                disabled={isPlaying}
                onClick={() => handleTabChange("SEARCH")}
              />
              <TabBtn
                name="Delete"
                isActive={activeTab === "DELETE"}
                disabled={isPlaying}
                onClick={() => handleTabChange("DELETE")}
              />
            </div>

            <div className="p-5 md:p-6 flex flex-wrap items-center justify-center gap-3.5">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
                  Khóa
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="-999..999"
                  value={valInput}
                  disabled={isPlaying}
                  onChange={(e) => {
                    setValInput(e.target.value);
                    if (statusError) setStatusError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSubmit();
                  }}
                  className="bg-slate-950 border border-slate-700 focus:border-[#d4a359] focus:outline-none rounded-lg px-3 py-2 w-24 text-center text-white font-mono disabled:opacity-50"
                />

                {activeTab === "INSERT" && (
                  <button
                    type="button"
                    onClick={handleInsert}
                    disabled={isPlaying}
                    className="px-4 py-2 bg-[#5d8f6b] hover:bg-[#6ca67c] text-white rounded-lg font-bold text-sm flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Plus size={16} /> Insert
                  </button>
                )}
                {activeTab === "SEARCH" && (
                  <button
                    type="button"
                    onClick={handleSearch}
                    disabled={isPlaying}
                    className="px-5 py-2 bg-[#4b73a1] hover:bg-[#5c86b8] text-white rounded-lg font-bold text-sm flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Search size={16} /> Search
                  </button>
                )}
                {activeTab === "DELETE" && (
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={isPlaying}
                    className="px-5 py-2 bg-[#c93b32] hover:bg-[#e05246] text-white rounded-lg font-bold text-sm flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Trash2 size={16} /> Delete
                  </button>
                )}
              </div>

              <div className="h-7 w-px bg-slate-700/80 hidden sm:block" />

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={loadPreset}
                  disabled={isPlaying}
                  className="px-3.5 py-2 rounded-lg bg-slate-900 border border-[#d4a359]/40 hover:border-[#e9c987] text-[#e9c987] text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Sparkles size={14} /> Cây mẫu
                </button>
                <button
                  type="button"
                  onClick={reset}
                  className="px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-400 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <RotateCcw size={14} /> Reset
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: SYNCHRONIZED PSEUDOCODE */}
        <div className="lg:col-span-1">
          <div className="jp-shoji-panel rounded-2xl overflow-hidden sticky top-6">
            <div className="flex items-center justify-between gap-2 p-4 border-b border-slate-800 bg-slate-950/80">
              <div className="flex items-center gap-2">
                <Code2 size={18} className="text-[#e9c987]" />
                <span className="font-bold text-slate-100 text-sm">Mã giả đồng bộ</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-[#d4a359]/20 border border-[#d4a359]/50 text-[#e9c987]">
                {activeCodeContext}
              </span>
            </div>
            <div className="p-4 bg-[#141012] overflow-x-auto min-h-[420px]">
              <table className="w-full border-collapse font-mono text-xs leading-relaxed">
                <tbody>
                  {activeCodeSnippet.split("\n").map((line, i) => {
                    const isActive =
                      timeline.length > 0 &&
                      activeStep?.codeLine === i + 1 &&
                      isSplayCodeContext(activeStep?.auxiliary?.code) &&
                      activeStep.auxiliary.code === activeCodeContext;
                    return (
                      <tr
                        key={i}
                        className={`${isActive ? "bg-[#d4a359]/25" : ""} transition-colors`}
                      >
                        <td className="w-6 text-right pr-3 text-slate-600 border-r border-slate-800 select-none">
                          {i + 1}
                        </td>
                        <td
                          className={`pl-3 whitespace-pre-wrap ${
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
