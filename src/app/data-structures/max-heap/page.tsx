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
  Minus,
  Eye,
  Layers,
  Shuffle,
} from "lucide-react";
import Link from "next/link";
import ArrayBlock from "@/components/Visualization/Array/ArrayBlock";
import {
  ArrayNode,
  DSAnimationStep,
  MemoryState,
  TreeNodeData,
} from "@/lib/data-structures/types";
import {
  MAX_HEAP_SIZE,
  MIN_MAX_HEAP_VALUE,
  MAX_MAX_HEAP_VALUE,
  createEmptyMaxHeap,
  buildMaxHeapTreeState,
  generateMaxHeapInsert,
  generateMaxHeapExtractMax,
  generateMaxHeapPeek,
  generateBuildMaxHeap,
} from "@/lib/data-structures/maxHeapLogic";
import {
  maxHeapSnippets,
  MaxHeapCodeKey,
} from "@/lib/data-structures/maxHeapCode";

type MaxHeapTab = "INSERT" | "EXTRACT_MAX" | "PEEK" | "BUILD_HEAP";

const DEFAULT_BUILD_INPUT = "35, 12, 48, 7, 25, 19, 3, 40";

const isMaxHeapCodeKey = (code: string | undefined): code is MaxHeapCodeKey =>
  code === "INSERT" ||
  code === "HEAPIFY_UP" ||
  code === "EXTRACT_MAX" ||
  code === "HEAPIFY_DOWN" ||
  code === "PEEK" ||
  code === "BUILD_HEAP";

const parseStrictInt = (raw: string): number | null => {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
};

const parseCommaSeparatedInts = (raw: string): number[] | null => {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const parts = trimmed.split(",").map((s) => s.trim());
  const values: number[] = [];
  for (const part of parts) {
    const parsed = parseStrictInt(part);
    if (parsed === null) return null;
    values.push(parsed);
  }
  return values;
};

const getTreeNodeColors = (state: MemoryState) => {
  switch (state) {
    case "ACCESS":
      return {
        fill: "#16a34a",
        stroke: "#4ade80",
        text: "#ffffff",
      };
    case "SELECTED":
      return {
        fill: "#ca8a04",
        stroke: "#facc15",
        text: "#0f172a",
      };
    case "FOUND":
      return {
        fill: "#2563eb",
        stroke: "#60a5fa",
        text: "#ffffff",
      };
    case "DELETED":
      return {
        fill: "#7f1d1d",
        stroke: "#dc2626",
        text: "#fca5a5",
      };
    default:
      return {
        fill: "#1e293b",
        stroke: "#475569",
        text: "#ffffff",
      };
  }
};

const MaxHeapTreePreview = ({ nodes }: { nodes: TreeNodeData[] }) => {
  if (nodes.length === 0) {
    return (
      <div className="w-full h-[150px] flex items-center justify-center rounded-lg border border-dashed border-slate-800 bg-slate-950/40 text-slate-500 text-xs font-mono text-center px-4">
        Max Heap is empty — Insert a value or run Build Heap (O(n)) to visualize
        the tree.
      </div>
    );
  }

  const width = 760;
  const maxY = nodes.reduce((acc, n) => Math.max(acc, n.y), 24);
  const height = Math.max(150, maxY + 64);
  const nodeRadius = 22;

  const nodeMap = new Map<string, TreeNodeData>();
  for (const node of nodes) {
    nodeMap.set(node.id, node);
  }

  const toCoords = (node: TreeNodeData) => ({
    cx: (node.x / 100) * width,
    cy: node.y + 18,
  });

  const edges: { key: string; x1: number; y1: number; x2: number; y2: number }[] =
    [];
  for (const node of nodes) {
    const start = toCoords(node);
    const childIds = [node.left, node.right];
    for (const childId of childIds) {
      if (!childId) continue;
      const child = nodeMap.get(childId);
      if (!child) continue;
      const end = toCoords(child);
      edges.push({
        key: `edge-${node.id}-${child.id}`,
        x1: start.cx,
        y1: start.cy,
        x2: end.cx,
        y2: end.cy,
      });
    }
  }

  return (
    <div className="w-full rounded-lg border border-slate-800/80 bg-slate-950/50 p-2 overflow-hidden">
      <svg
        width="100%"
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        className="max-h-[280px]"
        role="img"
        aria-label="Max Heap Complete Binary Tree"
      >
        {edges.map((edge) => (
          <line
            key={edge.key}
            x1={edge.x1}
            y1={edge.y1}
            x2={edge.x2}
            y2={edge.y2}
            stroke="#475569"
            strokeWidth="2"
          />
        ))}

        {nodes.map((node, fallbackIdx) => {
          const { cx, cy } = toCoords(node);
          const colors = getTreeNodeColors(node.state);
          const label = node.value === null ? "" : String(node.value);
          const idx =
            typeof node.auxiliary?.index === "number"
              ? node.auxiliary.index
              : fallbackIdx;
          const fontSize = label.length >= 4 ? "10" : label.length === 3 ? "11.5" : "13";

          return (
            <g key={`tree-node-${node.id}`}>
              <motion.circle
                cx={cx}
                cy={cy}
                r={nodeRadius}
                fill={colors.fill}
                stroke={colors.stroke}
                strokeWidth="2.25"
                animate={{ fill: colors.fill, stroke: colors.stroke }}
                transition={{ duration: 0.25 }}
              />
              <text
                x={cx}
                y={cy}
                dy="0.35em"
                textAnchor="middle"
                fill={colors.text}
                fontSize={fontSize}
                fontWeight="700"
                fontFamily="monospace"
              >
                {label}
              </text>
              <text
                x={cx}
                y={cy + nodeRadius + 12}
                textAnchor="middle"
                fill="#64748b"
                fontSize="9.5"
                fontFamily="monospace"
              >
                [{idx}]
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

const MaxHeapTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm">
    <p>
      <strong>Max Heap</strong> là một cây nhị phân hoàn chỉnh được lưu trữ dưới
      dạng mảng, trong đó giá trị của node cha luôn{" "}
      <strong>lớn hơn hoặc bằng</strong> giá trị các node con (
      <code>parent &gt;= children</code>).
    </p>
    <ul className="list-disc pl-5 mt-2 space-y-1">
      <li>
        <strong>Vị trí:</strong> Node tại index <code>i</code> có con trái tại{" "}
        <code>2i + 1</code>, con phải tại <code>2i + 2</code>, và cha tại{" "}
        <code>Math.floor((i - 1) / 2)</code>.
      </li>
      <li>
        <strong>Insert:</strong> Thêm vào cuối mảng, sau đó nổi bọt lên trên
        (Heapify Up) nếu lớn hơn node cha.{" "}
        <span className="text-yellow-400">O(log n)</span>
      </li>
      <li>
        <strong>Extract Max:</strong> Lấy phần tử lớn nhất ở đầu mảng (Root),
        đưa phần tử cuối lên đầu rồi đẩy xuống (Heapify Down) bằng cách hoán đổi
        với node con lớn nhất. <span className="text-yellow-400">O(log n)</span>
      </li>
      <li>
        <strong>Peek:</strong> Đọc trực tiếp phần tử lớn nhất tại{" "}
        <code>heap[0]</code> mà không làm thay đổi cấu trúc Heap.{" "}
        <span className="text-emerald-400">O(1)</span>
      </li>
      <li>
        <strong>Build Heap (Floyd&apos;s Bottom-Up):</strong> Nạp mảng chưa sắp
        xếp rồi gọi <code>heapifyDown(i)</code> từ node không phải lá cuối cùng{" "}
        <code>Math.floor(n / 2) - 1</code> ngược về <code>0</code> để tạo
        Max-Heap hợp lệ chỉ trong{" "}
        <span className="text-emerald-400">O(n)</span> (nhanh hơn chèn từng phần
        tử <code>O(n log n)</code>).
      </li>
    </ul>
    <p className="mt-2 text-slate-400 italic">
      Thường được sử dụng trong thuật toán <strong>Heap Sort</strong>, lập lịch
      ưu tiên giá trị lớn nhất, tìm Top-K phần tử nhỏ nhất...
    </p>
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
    disabled={disabled}
    onClick={onClick}
    className={`flex-1 px-3 py-3 font-bold text-xs sm:text-sm transition-all border-b-2 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${
      isActive
        ? "border-amber-500 text-amber-400 bg-slate-900/50"
        : "border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-900/20"
    }`}
  >
    {name}
  </button>
);

export default function MaxHeapPage() {
  return (
    <Suspense
      fallback={<div className="text-white text-center p-10">Loading...</div>}
    >
      <MaxHeapVisualizer />
    </Suspense>
  );
}

function MaxHeapVisualizer() {
  const [arrayData, setArrayData] = useState<ArrayNode[]>(() =>
    createEmptyMaxHeap(MAX_HEAP_SIZE)
  );
  const [size, setSize] = useState(0);

  const [timeline, setTimeline] = useState<DSAnimationStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>("Ready.");

  const [activeTab, setActiveTab] = useState<MaxHeapTab>("INSERT");
  const [activeCodeContext, setActiveCodeContext] =
    useState<MaxHeapCodeKey>("INSERT");
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);

  const [valInput, setValInput] = useState<string>("50");
  const [buildInput, setBuildInput] = useState<string>(DEFAULT_BUILD_INPUT);

  const reset = useCallback(() => {
    setArrayData(createEmptyMaxHeap(MAX_HEAP_SIZE));
    setSize(0);
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
    setStatusMessage("Ready.");
    setActiveCodeContext(activeTab);
  }, [activeTab]);

  const runAnimation = (generator: Generator<DSAnimationStep>) => {
    const steps: DSAnimationStep[] = [];
    for (const step of generator) steps.push(step);
    if (steps.length === 0) return;

    const firstCode = steps[0].auxiliary?.code;
    if (isMaxHeapCodeKey(firstCode)) {
      setActiveCodeContext(firstCode);
    }
    setTimeline(steps);
    setCurrentStep(0);
    setIsAnimating(true);
  };

  useEffect(() => {
    if (!isAnimating || timeline.length === 0) return;

    if (currentStep < timeline.length - 1) {
      const timer = setTimeout(() => {
        const nextIdx = currentStep + 1;
        setCurrentStep(nextIdx);
        const nextCode = timeline[nextIdx]?.auxiliary?.code;
        if (isMaxHeapCodeKey(nextCode)) {
          setActiveCodeContext(nextCode);
        }
      }, 600);
      return () => clearTimeout(timer);
    }

    const timeoutId = setTimeout(() => {
      const lastStep = timeline[timeline.length - 1];
      setIsAnimating(false);
      setArrayData(lastStep.arrayState);
      if (typeof lastStep.auxiliary?.size === "number") {
        setSize(lastStep.auxiliary.size);
      }
      setStatusMessage(lastStep.message);
      setActiveCodeContext(activeTab);
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [isAnimating, currentStep, timeline, activeTab]);

  const currentMainArr =
    isAnimating && timeline.length > 0
      ? timeline[currentStep].arrayState
      : arrayData;
  const currentMessage =
    isAnimating && timeline.length > 0
      ? timeline[currentStep].message
      : statusMessage;

  const activeCodeSnippet =
    maxHeapSnippets[activeCodeContext] || maxHeapSnippets.INSERT;
  const currentSize =
    isAnimating &&
    timeline.length > 0 &&
    typeof timeline[currentStep].auxiliary?.size === "number"
      ? timeline[currentStep].auxiliary.size
      : size;

  const currentTreeNodes =
    isAnimating && timeline.length > 0 && timeline[currentStep].treeState
      ? timeline[currentStep].treeState!
      : buildMaxHeapTreeState(currentMainArr, currentSize);

  const handleTabChange = (tab: MaxHeapTab) => {
    if (isAnimating) return;
    setActiveTab(tab);
    setActiveCodeContext(tab);
  };

  const handleInsert = () => {
    if (isAnimating) return;

    const parsedVal = parseStrictInt(valInput);
    if (
      parsedVal === null ||
      parsedVal < MIN_MAX_HEAP_VALUE ||
      parsedVal > MAX_MAX_HEAP_VALUE
    ) {
      setStatusMessage(
        `Invalid input! Please enter an integer between ${MIN_MAX_HEAP_VALUE} and ${MAX_MAX_HEAP_VALUE}.`
      );
      return;
    }

    setActiveTab("INSERT");
    setActiveCodeContext("INSERT");
    const willSucceed = size < MAX_HEAP_SIZE;
    runAnimation(
      generateMaxHeapInsert(arrayData, parsedVal, size, MAX_HEAP_SIZE)
    );
    if (willSucceed) {
      setValInput(String(Math.floor(Math.random() * 100)));
    }
  };

  const handleExtractMax = () => {
    if (isAnimating) return;
    setActiveTab("EXTRACT_MAX");
    setActiveCodeContext("EXTRACT_MAX");
    runAnimation(generateMaxHeapExtractMax(arrayData, size));
  };

  const handlePeek = () => {
    if (isAnimating) return;
    setActiveTab("PEEK");
    setActiveCodeContext("PEEK");
    runAnimation(generateMaxHeapPeek(arrayData, size));
  };

  const handleRandomBuildInput = () => {
    if (isAnimating) return;
    const count = 8;
    const nums = Array.from(
      { length: count },
      () => Math.floor(Math.random() * 95) + 1
    );
    setBuildInput(nums.join(", "));
  };

  const handleBuildHeap = () => {
    if (isAnimating) return;

    const parsedValues = parseCommaSeparatedInts(buildInput);
    if (!parsedValues || parsedValues.length === 0) {
      setStatusMessage(
        `Invalid array! Please enter 1 to ${MAX_HEAP_SIZE} comma-separated integers.`
      );
      return;
    }

    if (parsedValues.length > MAX_HEAP_SIZE) {
      setStatusMessage(
        `Too many elements (${parsedValues.length})! Maximum heap capacity is ${MAX_HEAP_SIZE}.`
      );
      return;
    }

    if (
      parsedValues.some(
        (v) => v < MIN_MAX_HEAP_VALUE || v > MAX_MAX_HEAP_VALUE
      )
    ) {
      setStatusMessage(
        `Out of bounds! All integers must be between ${MIN_MAX_HEAP_VALUE} and ${MAX_MAX_HEAP_VALUE}.`
      );
      return;
    }

    setActiveTab("BUILD_HEAP");
    setActiveCodeContext("BUILD_HEAP");
    runAnimation(generateBuildMaxHeap(parsedValues, MAX_HEAP_SIZE));
  };

  return (
    <main className="flex min-h-screen flex-col items-center bg-slate-950 text-white p-4 md:p-8 relative font-sans">
      <AnimatePresence>
        {isTheoryOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
            onClick={() => setIsTheoryOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-slate-700 p-6 rounded-2xl w-full max-w-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-white">Max Heap Theory</h2>
                <button
                  type="button"
                  aria-label="Close theory modal"
                  onClick={() => setIsTheoryOpen(false)}
                >
                  <X />
                </button>
              </div>
              <MaxHeapTheory />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="w-full max-w-7xl mb-6 flex justify-between items-center">
        <Link
          href="/"
          className="flex items-center text-slate-400 hover:text-white gap-2"
        >
          <ArrowLeft size={20} /> Dashboard
        </Link>
        <button
          type="button"
          aria-label="Open Max Heap theory"
          onClick={() => setIsTheoryOpen(true)}
          className="p-2 bg-slate-800 rounded-full text-amber-400 hover:text-white"
        >
          <BookOpen size={20} />
        </button>
      </div>

      <h1 className="text-3xl font-extrabold mb-2 bg-linear-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent">
        Max Heap
      </h1>
      <p className="text-slate-500 mb-6 text-sm">
        Array-based Complete Binary Tree Representation (Parent &gt;= Children)
      </p>

      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT: VISUAL + CONTROL */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 relative overflow-hidden flex flex-col items-center gap-6 min-h-[380px] shadow-xl">
            <div className="w-full flex justify-between text-[10px] font-mono text-slate-500 border-b border-slate-800 pb-2 uppercase tracking-wider">
              <span>
                Size: <strong className="text-amber-400">{currentSize}</strong>
              </span>
              <span>
                Root Max:{" "}
                <strong className="text-emerald-400">
                  {currentSize > 0 && currentMainArr[0]?.value !== null
                    ? currentMainArr[0].value
                    : "—"}
                </strong>
              </span>
              <span>
                Capacity:{" "}
                <strong className="text-blue-400">{MAX_HEAP_SIZE}</strong>
              </span>
            </div>

            {/* TREE REPRESENTATION */}
            <div className="w-full">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-2">
                Complete Binary Tree View
              </div>
              <MaxHeapTreePreview nodes={currentTreeNodes} />
            </div>

            {/* ARRAY REPRESENTATION */}
            <div className="w-full">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-4">
                Underlying Array Memory
              </div>
              <div className="flex justify-center flex-wrap gap-y-8 items-center w-full py-4">
                <AnimatePresence mode="popLayout">
                  {currentMainArr.map((node, i) => (
                    <motion.div
                      layout
                      key={node.id}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ type: "spring", stiffness: 400, damping: 28 }}
                      className="relative flex flex-col items-center"
                    >
                      {(i === 0 || i === 1 || i === 3 || i === 7) && (
                        <span className="absolute -top-6 text-[9px] text-slate-600">
                          Level {Math.floor(Math.log2(i + 1))}
                        </span>
                      )}
                      <ArrayBlock node={node} isActive={i < currentSize} />
                      {i < currentSize && i > 0 && !isAnimating && (
                        <span className="absolute -bottom-6 text-[8px] text-slate-600">
                          P: {Math.floor((i - 1) / 2)}
                        </span>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* STATUS */}
          <div className="bg-slate-900 border-l-4 border-amber-500 p-4 rounded-r-xl shadow-lg flex items-center gap-3">
            <Activity size={18} className="text-amber-400 shrink-0" />
            <p className="font-mono text-slate-200 text-sm">{currentMessage}</p>
          </div>

          {/* CONTROLS */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="flex bg-slate-950/50 border-b border-slate-800 overflow-x-auto">
              <TabBtn
                name="Insert"
                isActive={activeTab === "INSERT"}
                disabled={isAnimating}
                onClick={() => handleTabChange("INSERT")}
              />
              <TabBtn
                name="Extract Max"
                isActive={activeTab === "EXTRACT_MAX"}
                disabled={isAnimating}
                onClick={() => handleTabChange("EXTRACT_MAX")}
              />
              <TabBtn
                name="Peek O(1)"
                isActive={activeTab === "PEEK"}
                disabled={isAnimating}
                onClick={() => handleTabChange("PEEK")}
              />
              <TabBtn
                name="Build Heap O(n)"
                isActive={activeTab === "BUILD_HEAP"}
                disabled={isAnimating}
                onClick={() => handleTabChange("BUILD_HEAP")}
              />
            </div>
            <div className="p-6 bg-slate-900/50 flex flex-wrap items-center justify-center gap-4 min-h-[108px]">
              {activeTab === "INSERT" && (
                <div className="flex items-center gap-3">
                  <label className="text-xs text-slate-400 font-mono">
                    Value:
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label="Value to insert (-999 to 999)"
                    placeholder="-999..999"
                    value={valInput}
                    disabled={isAnimating}
                    onChange={(e) => setValInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleInsert();
                    }}
                    className="bg-slate-950 border border-slate-700 rounded px-3 py-2 w-24 text-center text-white font-mono disabled:opacity-50"
                  />
                  <button
                    type="button"
                    onClick={handleInsert}
                    disabled={isAnimating}
                    className="px-4 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded font-bold flex items-center gap-2"
                  >
                    <Plus size={18} /> Insert
                  </button>
                </div>
              )}
              {activeTab === "EXTRACT_MAX" && (
                <button
                  type="button"
                  onClick={handleExtractMax}
                  disabled={isAnimating}
                  className="px-6 py-2 bg-red-600 hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded font-bold flex items-center gap-2"
                >
                  <Minus size={18} /> Extract Max
                </button>
              )}
              {activeTab === "PEEK" && (
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handlePeek}
                    disabled={isAnimating}
                    className="px-6 py-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded font-bold flex items-center gap-2"
                  >
                    <Eye size={18} /> Peek Max (O(1))
                  </button>
                  <span className="text-xs font-mono text-slate-400">
                    Inspects root index 0 without removing
                  </span>
                </div>
              )}
              {activeTab === "BUILD_HEAP" && (
                <div className="flex flex-wrap items-center justify-center gap-3 w-full">
                  <label className="text-xs text-slate-400 font-mono">
                    Array (1–{MAX_HEAP_SIZE}):
                  </label>
                  <input
                    type="text"
                    aria-label="Comma-separated integers to build Max Heap"
                    placeholder="35, 12, 48, 7, 25, 19, 3, 40"
                    value={buildInput}
                    disabled={isAnimating}
                    onChange={(e) => setBuildInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleBuildHeap();
                    }}
                    className="bg-slate-950 border border-slate-700 rounded px-3 py-2 flex-1 min-w-[210px] max-w-md text-white font-mono text-sm disabled:opacity-50"
                  />
                  <button
                    type="button"
                    onClick={handleRandomBuildInput}
                    disabled={isAnimating}
                    title="Generate random unsorted array"
                    className="px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed text-slate-200 rounded font-medium text-sm flex items-center gap-1.5"
                  >
                    <Shuffle size={16} /> Random
                  </button>
                  <button
                    type="button"
                    onClick={handleBuildHeap}
                    disabled={isAnimating}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded font-bold flex items-center gap-2"
                  >
                    <Layers size={18} /> Build Heap
                  </button>
                </div>
              )}
              <div className="h-8 w-px bg-slate-700 mx-4 hidden md:block"></div>
              <button
                type="button"
                onClick={reset}
                className="text-slate-500 hover:text-white text-sm"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT: CODE */}
        <div className="lg:col-span-1">
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl sticky top-6">
            <div className="flex items-center gap-2 p-4 border-b border-slate-800 bg-slate-950">
              <Code2 size={18} className="text-amber-400" />
              <span className="font-bold text-slate-200">
                Pseudocode ({activeCodeContext})
              </span>
            </div>
            <div className="p-4 bg-[#1e1e1e] overflow-x-auto min-h-[400px]">
              <table className="w-full border-collapse font-mono text-xs md:text-sm">
                <tbody>
                  {activeCodeSnippet.split("\n").map((line, i) => {
                    const isActive =
                      isAnimating &&
                      timeline[currentStep]?.codeLine === i + 1 &&
                      timeline[currentStep]?.auxiliary?.code ===
                        activeCodeContext;
                    return (
                      <tr
                        key={i}
                        className={`${
                          isActive ? "bg-yellow-500/20" : ""
                        } transition-colors`}
                      >
                        <td className="w-6 text-right pr-3 text-slate-600 border-r border-slate-700/50">
                          {i + 1}
                        </td>
                        <td
                          className={`pl-3 whitespace-pre-wrap ${
                            isActive
                              ? "text-yellow-100 font-bold"
                              : "text-green-400"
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
