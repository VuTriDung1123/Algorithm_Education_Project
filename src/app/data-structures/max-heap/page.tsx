"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, BookOpen, X, Code2, Activity, Plus, Minus } from "lucide-react";
import Link from "next/link";
import ArrayBlock from "@/components/Visualization/Array/ArrayBlock";
import { ArrayNode, DSAnimationStep } from "@/lib/data-structures/types";
import {
  createEmptyMaxHeap,
  generateMaxHeapInsert,
  generateMaxHeapExtractMax,
  MIN_MAX_HEAP_VALUE,
  MAX_MAX_HEAP_VALUE,
} from "@/lib/data-structures/maxHeapLogic";
import { maxHeapSnippets, MaxHeapCodeKey } from "@/lib/data-structures/maxHeapCode";

const MAX_CAPACITY = 15; // Complete binary tree of 4 levels (1 + 2 + 4 + 8 = 15)

type MaxHeapTab = "INSERT" | "EXTRACT_MAX";

const isMaxHeapCodeKey = (code: string | undefined): code is MaxHeapCodeKey =>
  code === "INSERT" ||
  code === "HEAPIFY_UP" ||
  code === "EXTRACT_MAX" ||
  code === "HEAPIFY_DOWN";

const parseStrictInt = (raw: string): number | null => {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
};

const MaxHeapTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm">
    <p>
      <strong>Max Heap</strong> là một cây nhị phân hoàn chỉnh được lưu trữ dưới
      dạng mảng, trong đó giá trị của node cha luôn{" "}
      <strong>lớn hơn hoặc bằng</strong> giá trị các node con (<code>parent &gt;= children</code>).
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
    className={`flex-1 px-4 py-3 font-bold text-sm transition-all border-b-2 disabled:opacity-50 disabled:cursor-not-allowed ${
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
    createEmptyMaxHeap(MAX_CAPACITY)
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

  const reset = useCallback(() => {
    setArrayData(createEmptyMaxHeap(MAX_CAPACITY));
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
    const willSucceed = size < MAX_CAPACITY;
    runAnimation(generateMaxHeapInsert(arrayData, parsedVal, size, MAX_CAPACITY));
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
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 relative overflow-hidden flex flex-col items-center min-h-[350px] shadow-xl">
            <div className="w-full flex justify-between text-[10px] font-mono text-slate-500 mb-4 border-b border-slate-800 pb-2 uppercase tracking-wider">
              <span>
                Size: <strong className="text-amber-400">{currentSize}</strong>
              </span>
              <span>
                Capacity:{" "}
                <strong className="text-blue-400">{MAX_CAPACITY}</strong>
              </span>
            </div>

            <div className="flex justify-center flex-wrap gap-y-8 items-center w-full py-6">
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

          {/* STATUS */}
          <div className="bg-slate-900 border-l-4 border-amber-500 p-4 rounded-r-xl shadow-lg flex items-center gap-3">
            <Activity size={18} className="text-amber-400 shrink-0" />
            <p className="font-mono text-slate-200 text-sm">{currentMessage}</p>
          </div>

          {/* CONTROLS */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="flex bg-slate-950/50 border-b border-slate-800">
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
            </div>
            <div className="p-6 bg-slate-900/50 flex flex-wrap items-center justify-center gap-4 min-h-[100px]">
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
