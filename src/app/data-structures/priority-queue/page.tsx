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
} from "lucide-react";
import Link from "next/link";
import ArrayBlock from "@/components/Visualization/Array/ArrayBlock";
import { ArrayNode, DSAnimationStep, MemoryState } from "@/lib/data-structures/types";
import {
  createEmptyPriorityQueue,
  generatePQEnqueue,
  generatePQDequeue,
  generatePQPeek,
  MIN_PQ_VALUE,
  MAX_PQ_VALUE,
  MIN_PQ_PRIORITY,
  MAX_PQ_PRIORITY,
} from "@/lib/data-structures/pqLogic";
import { pqSnippets, PQCodeKey } from "@/lib/data-structures/pqCode";

const MAX_CAPACITY = 15; // Complete binary tree of 4 levels (1 + 2 + 4 + 8 = 15)

type PQTab = "ENQUEUE" | "DEQUEUE" | "PEEK";

const isPQCodeKey = (code: string | undefined): code is PQCodeKey =>
  code === "ENQUEUE" ||
  code === "HEAPIFY_UP" ||
  code === "DEQUEUE" ||
  code === "HEAPIFY_DOWN" ||
  code === "PEEK";

const parseStrictInt = (raw: string): number | null => {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
};

const getTreeNodeColors = (state: MemoryState) => {
  switch (state) {
    case "ACCESS":
      return {
        fill: "#16a34a",
        stroke: "#4ade80",
        text: "#ffffff",
        subtext: "#dcfce7",
      };
    case "SELECTED":
      return {
        fill: "#ca8a04",
        stroke: "#facc15",
        text: "#0f172a",
        subtext: "#1e293b",
      };
    case "FOUND":
      return {
        fill: "#2563eb",
        stroke: "#60a5fa",
        text: "#ffffff",
        subtext: "#dbeafe",
      };
    case "DELETED":
      return {
        fill: "#7f1d1d",
        stroke: "#dc2626",
        text: "#fca5a5",
        subtext: "#fecaca",
      };
    default:
      return {
        fill: "#1e293b",
        stroke: "#475569",
        text: "#ffffff",
        subtext: "#fbbf24",
      };
  }
};

const PriorityQueueTree = ({
  nodes,
  size,
}: {
  nodes: ArrayNode[];
  size: number;
}) => {
  const activeNodes = nodes.slice(0, size).filter((n) => n.value !== null);

  if (activeNodes.length === 0) {
    return (
      <div className="w-full h-[180px] flex items-center justify-center rounded-lg border border-dashed border-slate-800 bg-slate-950/40 text-slate-500 text-xs font-mono">
        Priority Queue is empty — Enqueue an item with (Value, Priority) to see
        the Min-Priority Heap tree.
      </div>
    );
  }

  const width = 760;
  const maxLevel = Math.floor(Math.log2(activeNodes.length));
  const rowHeight = 68;
  const topPadding = 34;
  const height = Math.max(180, topPadding + maxLevel * rowHeight + 46);
  const pillWidth = 74;
  const pillHeight = 40;

  const getPosition = (index: number) => {
    const level = Math.floor(Math.log2(index + 1));
    const maxInLevel = Math.pow(2, level);
    const posInLevel = index - (maxInLevel - 1);
    const sectionWidth = width / maxInLevel;
    return {
      x: sectionWidth * posInLevel + sectionWidth / 2,
      y: topPadding + level * rowHeight,
    };
  };

  return (
    <div className="w-full rounded-lg border border-slate-800/80 bg-slate-950/50 p-2 overflow-hidden">
      <svg
        width="100%"
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        className="max-h-[290px]"
        role="img"
        aria-label="Priority Queue Min-Heap Tree"
      >
        {/* Parent-Child Edges */}
        {activeNodes.map((node, index) => {
          if (index === 0) return null;
          const parentIndex = Math.floor((index - 1) / 2);
          const start = getPosition(parentIndex);
          const end = getPosition(index);
          return (
            <line
              key={`edge-${node.id}-${index}`}
              x1={start.x}
              y1={start.y}
              x2={end.x}
              y2={end.y}
              stroke="#475569"
              strokeWidth="2"
            />
          );
        })}

        {/* Heap Nodes */}
        {activeNodes.map((node, index) => {
          const pos = getPosition(index);
          const colors = getTreeNodeColors(node.state);
          const priority = node.auxiliary?.priority ?? "?";
          const seq = node.auxiliary?.seq;

          return (
            <g key={`tree-node-${node.id}`}>
              <motion.rect
                x={pos.x - pillWidth / 2}
                y={pos.y - pillHeight / 2}
                width={pillWidth}
                height={pillHeight}
                rx={12}
                fill={colors.fill}
                stroke={colors.stroke}
                strokeWidth="2"
                animate={{ fill: colors.fill, stroke: colors.stroke }}
                transition={{ duration: 0.25 }}
              />
              <text
                x={pos.x}
                y={pos.y - 4}
                textAnchor="middle"
                fill={colors.text}
                fontSize="12"
                fontWeight="700"
                fontFamily="monospace"
              >
                {node.value}
              </text>
              <text
                x={pos.x}
                y={pos.y + 11}
                textAnchor="middle"
                fill={colors.subtext}
                fontSize="9.5"
                fontWeight="600"
                fontFamily="monospace"
              >
                {seq !== undefined ? `P:${priority} #${seq}` : `P:${priority}`}
              </text>
              <text
                x={pos.x}
                y={pos.y + pillHeight / 2 + 11}
                textAnchor="middle"
                fill="#64748b"
                fontSize="9"
                fontFamily="monospace"
              >
                [{index}]
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

const PriorityQueueTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm">
    <p>
      <strong>Priority Queue (Hàng đợi ưu tiên)</strong> là cấu trúc dữ liệu
      trừu tượng trong đó mỗi phần tử mang một <strong>Giá trị (Value)</strong>{" "}
      và một <strong>Độ ưu tiên (Priority)</strong>. Phần tử có độ ưu tiên cao
      nhất luôn được phục vụ trước, bất kể thứ tự thêm vào.
    </p>
    <ul className="list-disc pl-5 mt-2 space-y-1">
      <li>
        <strong>Cài đặt bằng Min-Priority Binary Heap:</strong> Số{" "}
        <code>Priority</code> càng nhỏ thì độ ưu tiên càng cao (ví dụ{" "}
        <code>P:1</code> khẩn cấp hơn <code>P:10</code>). Root tại index{" "}
        <code>0</code> luôn là phần tử ưu tiên cao nhất.
      </li>
      <li>
        <strong>FIFO Tie-Breaking (Phá vỡ hòa thứ tự):</strong> Khi hai phần tử
        có cùng <code>Priority</code>, phần tử được thêm vào trước (chỉ số thứ
        tự <code>#seq</code> nhỏ hơn) sẽ được lấy ra trước — đảm bảo hành vi
        ổn định và xác định.
      </li>
      <li>
        <strong>Enqueue (Value, Priority):</strong> Thêm phần tử vào cuối heap
        và đẩy lên (Heapify Up).{" "}
        <span className="text-yellow-400">O(log n)</span>
      </li>
      <li>
        <strong>Dequeue:</strong> Lấy phần tử ưu tiên cao nhất ở Root, đưa phần
        tử cuối lên Root và đẩy xuống (Heapify Down).{" "}
        <span className="text-yellow-400">O(log n)</span>
      </li>
      <li>
        <strong>Peek:</strong> Xem nhanh phần tử ưu tiên cao nhất ở Root mà
        không xóa. <span className="text-emerald-400">O(1)</span>
      </li>
    </ul>
    <p className="mt-2 text-slate-400 italic">
      Ứng dụng thực tế: lập lịch tiến trình CPU (OS Scheduling), hàng đợi gói
      tin mạng, thuật toán Dijkstra, A*, mã hóa Huffman...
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
    className={`flex-1 px-4 py-3 font-bold text-sm transition-all border-b-2 disabled:opacity-50 disabled:cursor-not-allowed ${
      isActive
        ? "border-amber-500 text-amber-400 bg-slate-900/50"
        : "border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-900/20"
    }`}
  >
    {name}
  </button>
);

export default function PriorityQueuePage() {
  return (
    <Suspense
      fallback={<div className="text-white text-center p-10">Loading...</div>}
    >
      <PriorityQueueVisualizer />
    </Suspense>
  );
}

function PriorityQueueVisualizer() {
  const [arrayData, setArrayData] = useState<ArrayNode[]>(() =>
    createEmptyPriorityQueue(MAX_CAPACITY)
  );
  const [size, setSize] = useState(0);
  const [nextSeq, setNextSeq] = useState(1);

  const [timeline, setTimeline] = useState<DSAnimationStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>("Ready.");

  const [activeTab, setActiveTab] = useState<PQTab>("ENQUEUE");
  const [activeCodeContext, setActiveCodeContext] =
    useState<PQCodeKey>("ENQUEUE");
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);

  const [valInput, setValInput] = useState<string>("50");
  const [priorityInput, setPriorityInput] = useState<string>("1");

  const reset = useCallback(() => {
    setArrayData(createEmptyPriorityQueue(MAX_CAPACITY));
    setSize(0);
    setNextSeq(1);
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
    if (isPQCodeKey(firstCode)) {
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
        if (isPQCodeKey(nextCode)) {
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

  const activeCodeSnippet = pqSnippets[activeCodeContext] || pqSnippets.ENQUEUE;
  const currentSize =
    isAnimating &&
    timeline.length > 0 &&
    typeof timeline[currentStep].auxiliary?.size === "number"
      ? timeline[currentStep].auxiliary.size
      : size;

  const handleTabChange = (tab: PQTab) => {
    if (isAnimating) return;
    setActiveTab(tab);
    setActiveCodeContext(tab);
  };

  const handleEnqueue = () => {
    if (isAnimating) return;

    const parsedVal = parseStrictInt(valInput);
    if (
      parsedVal === null ||
      parsedVal < MIN_PQ_VALUE ||
      parsedVal > MAX_PQ_VALUE
    ) {
      setStatusMessage(
        `Invalid value! Please enter an integer between ${MIN_PQ_VALUE} and ${MAX_PQ_VALUE}.`
      );
      return;
    }

    const parsedPriority = parseStrictInt(priorityInput);
    if (
      parsedPriority === null ||
      parsedPriority < MIN_PQ_PRIORITY ||
      parsedPriority > MAX_PQ_PRIORITY
    ) {
      setStatusMessage(
        `Invalid priority! Please enter an integer between ${MIN_PQ_PRIORITY} and ${MAX_PQ_PRIORITY} (1 = highest).`
      );
      return;
    }

    setActiveTab("ENQUEUE");
    setActiveCodeContext("ENQUEUE");
    const willSucceed = size < MAX_CAPACITY;
    runAnimation(
      generatePQEnqueue(
        arrayData,
        parsedVal,
        parsedPriority,
        nextSeq,
        size,
        MAX_CAPACITY
      )
    );
    if (willSucceed) {
      setNextSeq((prev) => prev + 1);
      setValInput(String(Math.floor(Math.random() * 100)));
      setPriorityInput(String(Math.floor(Math.random() * 10) + 1));
    }
  };

  const handleDequeue = () => {
    if (isAnimating) return;
    setActiveTab("DEQUEUE");
    setActiveCodeContext("DEQUEUE");
    runAnimation(generatePQDequeue(arrayData, size));
  };

  const handlePeek = () => {
    if (isAnimating) return;
    setActiveTab("PEEK");
    setActiveCodeContext("PEEK");
    runAnimation(generatePQPeek(arrayData, size));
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
                <h2 className="text-xl font-bold text-white">
                  Priority Queue Theory
                </h2>
                <button
                  type="button"
                  aria-label="Close theory modal"
                  onClick={() => setIsTheoryOpen(false)}
                >
                  <X />
                </button>
              </div>
              <PriorityQueueTheory />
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
          aria-label="Open Priority Queue theory"
          onClick={() => setIsTheoryOpen(true)}
          className="p-2 bg-slate-800 rounded-full text-amber-400 hover:text-white"
        >
          <BookOpen size={20} />
        </button>
      </div>

      <h1 className="text-3xl font-extrabold mb-2 bg-linear-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent">
        Priority Queue
      </h1>
      <p className="text-slate-500 mb-6 text-sm">
        Min-Priority Binary Heap (Lower Priority # = Higher Urgency, FIFO
        Tie-Breaking)
      </p>

      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT: VISUAL + CONTROL */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 relative overflow-hidden flex flex-col items-center gap-6 shadow-xl">
            <div className="w-full flex flex-wrap justify-between gap-2 text-[10px] font-mono text-slate-500 border-b border-slate-800 pb-2 uppercase tracking-wider">
              <span>
                Size: <strong className="text-amber-400">{currentSize}</strong>
              </span>
              <span className="text-slate-400">
                P:1 = Highest Priority &middot; #seq = FIFO Order
              </span>
              <span>
                Capacity:{" "}
                <strong className="text-blue-400">{MAX_CAPACITY}</strong>
              </span>
            </div>

            {/* BINARY HEAP TREE VIEW */}
            <div className="w-full">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-2">
                Min-Priority Heap Tree
              </div>
              <PriorityQueueTree nodes={currentMainArr} size={currentSize} />
            </div>

            {/* UNDERLYING ARRAY VIEW */}
            <div className="w-full">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-4">
                Underlying Array Memory
              </div>
              <div className="flex justify-center flex-wrap gap-y-10 items-start w-full py-4">
                <AnimatePresence mode="popLayout">
                  {currentMainArr.map((node, i) => (
                    <motion.div
                      layout
                      key={node.id}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{
                        type: "spring",
                        stiffness: 400,
                        damping: 28,
                      }}
                      className="relative flex flex-col items-center"
                    >
                      {(i === 0 || i === 1 || i === 3 || i === 7) && (
                        <span className="absolute -top-5 text-[9px] text-slate-600">
                          Level {Math.floor(Math.log2(i + 1))}
                        </span>
                      )}
                      <ArrayBlock node={node} isActive={i < currentSize} />
                      {i < currentSize &&
                        node.auxiliary?.priority !== undefined && (
                          <span className="mt-1 px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-[10px] font-mono text-amber-300 leading-none">
                            P:{node.auxiliary.priority}
                            {node.auxiliary.seq !== undefined
                              ? ` #${node.auxiliary.seq}`
                              : ""}
                          </span>
                        )}
                      {i < currentSize && i > 0 && !isAnimating && (
                        <span className="mt-0.5 text-[8px] text-slate-600 font-mono">
                          Parent: {Math.floor((i - 1) / 2)}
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
            <div className="flex bg-slate-950/50 border-b border-slate-800">
              <TabBtn
                name="Enqueue"
                isActive={activeTab === "ENQUEUE"}
                disabled={isAnimating}
                onClick={() => handleTabChange("ENQUEUE")}
              />
              <TabBtn
                name="Dequeue"
                isActive={activeTab === "DEQUEUE"}
                disabled={isAnimating}
                onClick={() => handleTabChange("DEQUEUE")}
              />
              <TabBtn
                name="Peek"
                isActive={activeTab === "PEEK"}
                disabled={isAnimating}
                onClick={() => handleTabChange("PEEK")}
              />
            </div>
            <div className="p-6 bg-slate-900/50 flex flex-wrap items-center justify-center gap-4 min-h-[100px]">
              {activeTab === "ENQUEUE" && (
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-slate-400 font-mono">
                      Value:
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label="Value to enqueue (-999 to 999)"
                      placeholder="-999..999"
                      value={valInput}
                      disabled={isAnimating}
                      onChange={(e) => setValInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleEnqueue();
                      }}
                      className="bg-slate-950 border border-slate-700 rounded px-3 py-2 w-24 text-center text-white font-mono disabled:opacity-50"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-amber-400 font-mono">
                      Priority (1-99):
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label="Priority (1 to 99, lower is higher priority)"
                      placeholder="1..99"
                      value={priorityInput}
                      disabled={isAnimating}
                      onChange={(e) => setPriorityInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleEnqueue();
                      }}
                      className="bg-slate-950 border border-amber-500/40 rounded px-3 py-2 w-20 text-center text-amber-300 font-mono disabled:opacity-50"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleEnqueue}
                    disabled={isAnimating}
                    className="px-4 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded font-bold flex items-center gap-2"
                  >
                    <Plus size={18} /> Enqueue
                  </button>
                </div>
              )}
              {activeTab === "DEQUEUE" && (
                <button
                  type="button"
                  onClick={handleDequeue}
                  disabled={isAnimating}
                  className="px-6 py-2 bg-red-600 hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded font-bold flex items-center gap-2"
                >
                  <Minus size={18} /> Dequeue (Highest Priority)
                </button>
              )}
              {activeTab === "PEEK" && (
                <button
                  type="button"
                  onClick={handlePeek}
                  disabled={isAnimating}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded font-bold flex items-center gap-2"
                >
                  <Eye size={18} /> Peek Front
                </button>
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
