"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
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
  Hammer,
  Search,
  Pencil,
  Shuffle,
  Sigma,
} from "lucide-react";
import Link from "next/link";
import TreeView from "@/components/Visualization/Tree/TreeView";
import { HankoSeal } from "@/components/JapaneseDecor";
import {
  ArrayNode,
  DSAnimationStep,
  MemoryState,
  TreeNodeData,
} from "@/lib/data-structures/types";
import {
  DEFAULT_SEGMENT_ARRAY,
  SEGMENT_TREE_MAX_LEN,
  SEGMENT_TREE_MAX_VAL,
  SEGMENT_TREE_MIN_LEN,
  SEGMENT_TREE_MIN_VAL,
  SegmentOverlapCase,
  createInitialSegmentTree,
  generateSegmentTreeBuild,
  generateSegmentTreeQuery,
  generateSegmentTreeUpdate,
  isValidSegmentValue,
  parseSegmentArrayInput,
  validateSegmentIndex,
  validateSegmentRange,
} from "@/lib/data-structures/segmentTreeLogic";
import {
  SegmentTreeCodeKey,
  segmentTreeSnippets,
} from "@/lib/data-structures/segmentTreeCode";

const MAX_STEPS = 500;

const isSegmentCodeKey = (value: unknown): value is SegmentTreeCodeKey =>
  value === "BUILD" || value === "QUERY" || value === "UPDATE";

const isOverlapCase = (value: unknown): value is SegmentOverlapCase =>
  value === "NO_OVERLAP" ||
  value === "TOTAL_OVERLAP" ||
  value === "PARTIAL_OVERLAP";

function parseStrictInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function getArrayCellClasses(state: MemoryState, inQueryRange: boolean): string {
  if (state === "FOUND") {
    return "bg-blue-600 border-blue-300 text-white shadow-blue-500/30";
  }
  if (state === "SELECTED") {
    return "bg-amber-500 border-amber-300 text-slate-950 shadow-amber-500/30";
  }
  if (state === "ACCESS") {
    return "bg-emerald-600 border-emerald-300 text-white shadow-emerald-500/25";
  }
  if (state === "SHIFTING") {
    return "bg-purple-600 border-purple-300 text-white shadow-purple-500/25";
  }
  if (state === "DELETED") {
    return "bg-red-900/50 border-red-500 text-red-300";
  }
  if (inQueryRange) {
    return "bg-slate-800 border-amber-400/70 text-amber-200";
  }
  return "bg-slate-800/90 border-slate-700 text-slate-100";
}

const SegmentTreeTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong>Segment Tree (Cây phân đoạn)</strong> là cấu trúc dữ liệu dạng cây nhị phân lưu thông
      tin tổng hợp (ở đây là <strong>tổng đoạn — Range Sum</strong>) cho từng đoạn con{" "}
      <code className="text-amber-300">[l..r]</code> của mảng ban đầu, cho phép vừa truy vấn trên
      đoạn vừa cập nhật phần tử cực nhanh.
    </p>
    <ul className="list-disc pl-5 space-y-2">
      <li>
        <strong>Xây dựng cây (Build) — O(n):</strong> Đệ quy chia đôi đoạn{" "}
        <code className="text-amber-300">[l..r]</code> tại{" "}
        <code className="text-amber-300">mid = ⌊(l + r) / 2⌋</code>. Nút lá lưu{" "}
        <code className="text-amber-300">arr[l]</code>, còn mỗi nút trong tổng hợp{" "}
        <code className="text-amber-300">tree[2·v] + tree[2·v + 1]</code>. Tổng số nút tối đa không
        vượt quá <span className="text-emerald-400 font-semibold">4n</span>.
      </li>
      <li>
        <strong>Truy vấn tổng đoạn (Range Sum Query) — O(log n):</strong> Khi thăm nút{" "}
        <code className="text-amber-300">[l..r]</code> với đoạn truy vấn{" "}
        <code className="text-amber-300">[L..R]</code>, luôn rơi vào đúng 1 trong 3 trường hợp:
        <ol className="list-decimal pl-5 mt-1 space-y-1 text-slate-300">
          <li>
            <span className="text-red-400 font-semibold">Không giao (No overlap):</span>{" "}
            <code>r &lt; L</code> hoặc <code>l &gt; R</code> → bỏ qua, trả về <code>0</code>.
          </li>
          <li>
            <span className="text-blue-400 font-semibold">Bao phủ hoàn toàn (Total overlap):</span>{" "}
            <code>L ≤ l</code> và <code>r ≤ R</code> → lấy ngay giá trị <code>tree[node]</code> mà
            không cần đi sâu hơn.
          </li>
          <li>
            <span className="text-amber-300 font-semibold">Giao một phần (Partial overlap):</span>{" "}
            chia xuống cả 2 con trái/phải rồi cộng hai kết quả lại.
          </li>
        </ol>
      </li>
      <li>
        <strong>Cập nhật điểm (Point Update) — O(log n):</strong> Đi theo đúng một nhánh từ gốc
        xuống nút lá <code className="text-amber-300">[idx..idx]</code>, đổi giá trị mới, sau đó
        lan truyền ngược lên các nút cha để cập nhật tổng dọc theo chiều cao cây.
      </li>
      <li>
        <strong>Độ phức tạp:</strong> Build{" "}
        <span className="text-emerald-400 font-semibold">O(n)</span>, Query{" "}
        <span className="text-emerald-400 font-semibold">O(log n)</span>, Point Update{" "}
        <span className="text-emerald-400 font-semibold">O(log n)</span>, Bộ nhớ{" "}
        <span className="text-amber-300 font-semibold">O(4n)</span>.
      </li>
    </ul>
  </div>
);

const TabBtn = ({
  name,
  icon,
  isActive,
  disabled,
  onClick,
}: {
  name: string;
  icon: React.ReactNode;
  isActive: boolean;
  disabled?: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={`flex-1 px-4 py-3 font-bold text-sm transition-all border-b-2 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${
      isActive
        ? "border-amber-500 text-amber-400 bg-slate-900/60"
        : "border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-900/20"
    }`}
  >
    {icon}
    <span>{name}</span>
  </button>
);

export default function SegmentTreePage() {
  return (
    <Suspense fallback={<div className="text-white text-center p-10">Đang tải...</div>}>
      <SegmentTreeVisualizer />
    </Suspense>
  );
}

function SegmentTreeVisualizer() {
  const [baseArray, setBaseArray] = useState<number[]>(() => [...DEFAULT_SEGMENT_ARRAY]);
  const [committedSnapshot, setCommittedSnapshot] = useState<{
    arrayState: ArrayNode[];
    treeState: TreeNodeData[];
  }>(() => createInitialSegmentTree(DEFAULT_SEGMENT_ARRAY));

  const [timeline, setTimeline] = useState<DSAnimationStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speed, setSpeed] = useState(700);

  const [activeTab, setActiveTab] = useState<SegmentTreeCodeKey>("QUERY");
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Inputs
  const [arrayInput, setArrayInput] = useState(() => DEFAULT_SEGMENT_ARRAY.join(", "));
  const [queryLInput, setQueryLInput] = useState("1");
  const [queryRInput, setQueryRInput] = useState("5");
  const [updateIdxInput, setUpdateIdxInput] = useState("3");
  const [updateValInput, setUpdateValInput] = useState("10");

  const collectSteps = useCallback(
    (generator: Generator<DSAnimationStep>, autoPlay: boolean): DSAnimationStep[] => {
      const steps: DSAnimationStep[] = [];
      for (const step of generator) {
        steps.push(step);
        if (steps.length >= MAX_STEPS) break;
      }
      if (steps.length === 0) return steps;
      setValidationError(null);
      setTimeline(steps);
      setCurrentStep(0);
      setIsAnimating(autoPlay);
      return steps;
    },
    []
  );

  useEffect(() => {
    if (!isAnimating || timeline.length === 0) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    if (currentStep < timeline.length - 1) {
      timer = setTimeout(() => {
        setCurrentStep((prev) => prev + 1);
      }, speed);
    } else {
      timer = setTimeout(() => {
        setIsAnimating(false);
      }, Math.min(speed, 450));
    }

    return () => {
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [isAnimating, currentStep, timeline.length, speed]);

  const handleReset = useCallback(() => {
    const defaultArr = [...DEFAULT_SEGMENT_ARRAY];
    setBaseArray(defaultArr);
    setCommittedSnapshot(createInitialSegmentTree(defaultArr));
    setArrayInput(defaultArr.join(", "));
    setQueryLInput("1");
    setQueryRInput("5");
    setUpdateIdxInput("3");
    setUpdateValInput("10");
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
    setValidationError(null);
  }, []);

  const handleTabChange = (tab: SegmentTreeCodeKey) => {
    if (isAnimating) return;
    setActiveTab(tab);
    setTimeline([]);
    setCurrentStep(0);
    setValidationError(null);
  };

  const handleBuild = (autoPlay = true) => {
    if (isAnimating) return;
    const { values, error } = parseSegmentArrayInput(arrayInput);
    if (error || !values) {
      setValidationError(error ?? "Mảng không hợp lệ.");
      return;
    }
    setActiveTab("BUILD");
    setBaseArray(values);
    setCommittedSnapshot(createInitialSegmentTree(values));
    // Clamp query/update inputs to new array bounds cleanly
    const maxIdx = values.length - 1;
    const curL = parseStrictInt(queryLInput);
    const curR = parseStrictInt(queryRInput);
    if (curL === null || curL < 0 || curL > maxIdx) setQueryLInput("0");
    if (curR === null || curR < 0 || curR > maxIdx) setQueryRInput(String(maxIdx));
    const curIdx = parseStrictInt(updateIdxInput);
    if (curIdx === null || curIdx < 0 || curIdx > maxIdx) setUpdateIdxInput("0");

    collectSteps(generateSegmentTreeBuild(values), autoPlay);
  };

  const handleRandomArray = () => {
    if (isAnimating) return;
    const len = 8;
    const randomArr = Array.from({ length: len }, () => Math.floor(Math.random() * 19) - 4);
    setArrayInput(randomArr.join(", "));
    setValidationError(null);
  };

  const handleDefaultArray = () => {
    if (isAnimating) return;
    setArrayInput(DEFAULT_SEGMENT_ARRAY.join(", "));
    setValidationError(null);
  };

  const handleQuery = (autoPlay = true) => {
    if (isAnimating) return;
    const ql = parseStrictInt(queryLInput);
    const qr = parseStrictInt(queryRInput);
    if (ql === null || qr === null) {
      setValidationError("L và R phải là số nguyên hợp lệ.");
      return;
    }
    const rangeErr = validateSegmentRange(ql, qr, baseArray.length);
    if (rangeErr) {
      setValidationError(rangeErr);
      return;
    }
    setActiveTab("QUERY");
    collectSteps(generateSegmentTreeQuery(baseArray, ql, qr), autoPlay);
  };

  const handleUpdate = (autoPlay = true) => {
    if (isAnimating) return;
    const idx = parseStrictInt(updateIdxInput);
    const newVal = parseStrictInt(updateValInput);
    if (idx === null) {
      setValidationError("Chỉ số idx phải là số nguyên hợp lệ.");
      return;
    }
    const idxErr = validateSegmentIndex(idx, baseArray.length);
    if (idxErr) {
      setValidationError(idxErr);
      return;
    }
    if (newVal === null || !isValidSegmentValue(newVal)) {
      setValidationError(
        `Giá trị mới phải là số nguyên trong đoạn [${SEGMENT_TREE_MIN_VAL}, ${SEGMENT_TREE_MAX_VAL}].`
      );
      return;
    }

    setActiveTab("UPDATE");
    const steps = collectSteps(generateSegmentTreeUpdate(baseArray, idx, newVal), autoPlay);
    if (steps.length > 0 && !steps[steps.length - 1]?.auxiliary?.error) {
      const nextArr = [...baseArray];
      nextArr[idx] = newVal;
      setBaseArray(nextArr);
      setArrayInput(nextArr.join(", "));
      setCommittedSnapshot(createInitialSegmentTree(nextArr));
    }
  };

  const handlePlayPause = () => {
    if (isAnimating) {
      setIsAnimating(false);
      return;
    }
    if (timeline.length === 0) {
      if (activeTab === "BUILD") handleBuild(true);
      else if (activeTab === "QUERY") handleQuery(true);
      else handleUpdate(true);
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
      if (activeTab === "BUILD") handleBuild(false);
      else if (activeTab === "QUERY") handleQuery(false);
      else handleUpdate(false);
      return;
    }
    if (currentStep < timeline.length - 1) {
      setCurrentStep((prev) => Math.min(timeline.length - 1, prev + 1));
    }
  };

  const activeStep = timeline.length > 0 ? timeline[currentStep] : undefined;
  const displayedArray = activeStep?.arrayState ?? committedSnapshot.arrayState;
  const displayedTree = activeStep?.treeState ?? committedSnapshot.treeState;
  const currentMessage =
    validationError ??
    activeStep?.message ??
    "Sẵn sàng. Chọn Build, Truy vấn đoạn [L, R] hoặc Cập nhật điểm để bắt đầu mô phỏng.";

  const stepAux = activeStep?.auxiliary;
  const activeCodeKey: SegmentTreeCodeKey = isSegmentCodeKey(stepAux?.code)
    ? stepAux.code
    : activeTab;
  const activeCodeSnippet = segmentTreeSnippets[activeCodeKey];

  const rawQueryRange = stepAux?.queryRange;
  const activeQueryRange: [number, number] | null =
    Array.isArray(rawQueryRange) &&
    rawQueryRange.length === 2 &&
    typeof rawQueryRange[0] === "number" &&
    typeof rawQueryRange[1] === "number"
      ? [rawQueryRange[0], rawQueryRange[1]]
      : null;

  const runningSum = typeof stepAux?.runningSum === "number" ? stepAux.runningSum : null;
  const finalSum = typeof stepAux?.finalSum === "number" ? stepAux.finalSum : null;
  const overlapCase = isOverlapCase(stepAux?.overlapCase) ? stepAux.overlapCase : null;
  const contributingRanges = Array.isArray(stepAux?.contributingRanges)
    ? stepAux.contributingRanges.filter((item): item is string => typeof item === "string")
    : [];
  const updateIndex = typeof stepAux?.updateIndex === "number" ? stepAux.updateIndex : null;
  const updateOldVal = typeof stepAux?.updateOldVal === "number" ? stepAux.updateOldVal : null;
  const updateNewVal = typeof stepAux?.updateNewVal === "number" ? stepAux.updateNewVal : null;

  const previewL = parseStrictInt(queryLInput);
  const previewR = parseStrictInt(queryRInput);
  const previewIdx = parseStrictInt(updateIdxInput);

  const isCompleted = timeline.length > 0 && currentStep >= timeline.length - 1;
  const playButtonLabel = isAnimating
    ? "Tạm dừng"
    : timeline.length === 0
      ? "Chạy"
      : isCompleted
        ? "Phát lại"
        : "Tiếp tục";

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
              className="bg-slate-900 border border-[#d4a359]/40 p-6 rounded-2xl w-full max-w-2xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-4 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <HankoSeal kanji="段" title="Segment Tree" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0]">
                    Lý thuyết Segment Tree (Cây phân đoạn)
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
              <SegmentTreeTheory />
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
          aria-label="Mở lý thuyết Segment Tree"
        >
          <BookOpen size={18} />
          <span>Lý thuyết</span>
        </button>
      </div>

      {/* TITLE */}
      <div className="flex items-center gap-3 mb-1.5">
        <HankoSeal kanji="段" title="セグメント木" size="md" />
        <h1 className="text-3xl md:text-4xl font-extrabold bg-linear-to-r from-[#f4ece0] via-[#e9c987] to-amber-500 bg-clip-text text-transparent">
          Segment Tree
        </h1>
      </div>
      <p className="text-slate-400 mb-6 text-sm text-center">
        Cây phân đoạn (セグメント木) — Xây dựng O(n) · Truy vấn tổng đoạn [L, R] &amp; Cập nhật điểm O(log n)
      </p>

      {/* MAIN GRID */}
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT COLUMN: VISUALIZATION + PLAYBACK + CONTROLS */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          {/* VISUALIZATION CARD */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 md:p-5 relative overflow-hidden flex flex-col gap-4 shadow-xl">
            {/* BASE ARRAY BAR + LIVE QUERY READOUT */}
            <div className="w-full bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <span className="text-slate-400 uppercase tracking-wider font-semibold">
                  Mảng gốc arr[0..{displayedArray.length - 1}]
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {activeQueryRange && (
                    <span className="px-2.5 py-1 rounded-md bg-amber-500/15 border border-amber-500/40 text-amber-300 font-bold">
                      Truy vấn [{activeQueryRange[0]}..{activeQueryRange[1]}]
                    </span>
                  )}
                  {runningSum !== null && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-blue-500/20 border border-blue-400/50 text-blue-200 font-bold">
                      <Sigma size={14} />
                      {finalSum !== null ? `Kết quả = ${finalSum}` : `Tổng tạm = ${runningSum}`}
                    </span>
                  )}
                  {updateIndex !== null && updateOldVal !== null && updateNewVal !== null && (
                    <span className="px-2.5 py-1 rounded-md bg-purple-500/20 border border-purple-400/50 text-purple-200 font-bold">
                      arr[{updateIndex}]: {updateOldVal} → {updateNewVal}
                    </span>
                  )}
                </div>
              </div>

              {/* ARRAY CELLS */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                {displayedArray.map((cell) => {
                  const inActiveQuery =
                    activeQueryRange !== null
                      ? cell.index >= activeQueryRange[0] && cell.index <= activeQueryRange[1]
                      : activeTab === "QUERY" &&
                          timeline.length === 0 &&
                          previewL !== null &&
                          previewR !== null &&
                          previewL <= previewR
                        ? cell.index >= previewL && cell.index <= previewR
                        : activeTab === "UPDATE" && timeline.length === 0 && previewIdx === cell.index;

                  return (
                    <motion.div
                      key={cell.id}
                      layout
                      className="flex flex-col items-center gap-1"
                    >
                      <div
                        className={`w-12 h-11 sm:w-14 sm:h-12 rounded-lg border-2 flex items-center justify-center font-mono font-bold text-base shadow transition-colors ${getArrayCellClasses(
                          cell.state,
                          inActiveQuery
                        )}`}
                      >
                        {cell.value}
                      </div>
                      <span
                        className={`text-[10px] font-mono ${
                          inActiveQuery ? "text-amber-300 font-bold" : "text-slate-500"
                        }`}
                      >
                        [{cell.index}]
                      </span>
                    </motion.div>
                  );
                })}
              </div>

              {/* QUERY OVERLAP CASE & CONTRIBUTING NODES STRIP */}
              {(overlapCase !== null || contributingRanges.length > 0) && (
                <div className="border-t border-slate-800/90 pt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500">Trường hợp:</span>
                    {overlapCase === "NO_OVERLAP" && (
                      <span className="px-2 py-0.5 rounded bg-red-500/15 border border-red-500/40 text-red-300 font-bold">
                        Không giao (No overlap → 0)
                      </span>
                    )}
                    {overlapCase === "TOTAL_OVERLAP" && (
                      <span className="px-2 py-0.5 rounded bg-blue-500/20 border border-blue-400/50 text-blue-200 font-bold">
                        Bao phủ hoàn toàn (Total overlap)
                      </span>
                    )}
                    {overlapCase === "PARTIAL_OVERLAP" && (
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold">
                        Giao một phần (Partial overlap)
                      </span>
                    )}
                    {overlapCase === null && finalSum !== null && (
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/50 text-emerald-300 font-bold">
                        Hoàn tất truy vấn
                      </span>
                    )}
                  </div>
                  {contributingRanges.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-slate-500">Các nút cộng dồn:</span>
                      {contributingRanges.map((entry, idx) => (
                        <span
                          key={`${entry}-${idx}`}
                          className="px-2 py-0.5 rounded bg-blue-950/90 border border-blue-500/40 text-blue-200"
                        >
                          {entry}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* TREE VIEW */}
            <div className="w-full rounded-xl bg-slate-950/50 border border-slate-800/80 px-2 pt-2">
              <TreeView nodes={displayedTree} containerHeight={390} />
            </div>

            {/* LEGEND */}
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] font-mono text-slate-400 pt-1 border-t border-slate-800/80">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-yellow-600 border border-yellow-400 inline-block" />
                Giao một phần / Đang chia
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-blue-600 border border-blue-400 inline-block" />
                Bao phủ toàn phần / Cập nhật lá
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-red-900/70 border border-red-500 inline-block" />
                Không giao (bỏ qua → 0)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-purple-600 border border-purple-300 inline-block" />
                Lan truyền / Tổng hợp
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-green-600 border border-green-400 inline-block" />
                Đã tính xong
              </span>
            </div>
          </div>

          {/* STATUS MESSAGE */}
          <div
            className={`bg-slate-900 border-l-4 p-4 rounded-r-xl shadow-lg flex items-center gap-3 ${
              validationError ? "border-red-500" : "border-amber-500"
            }`}
          >
            <Activity
              size={18}
              className={validationError ? "text-red-400 shrink-0" : "text-amber-400 shrink-0"}
            />
            <p className="font-mono text-slate-200 text-sm">{currentMessage}</p>
          </div>

          {/* PLAYBACK BAR */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 shadow-lg flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePlayPause}
                className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-colors"
              >
                {isAnimating ? <Pause size={16} /> : <Play size={16} />}
                <span>{playButtonLabel}</span>
              </button>
              <button
                type="button"
                onClick={handleStepBack}
                disabled={isAnimating || timeline.length === 0 || currentStep <= 0}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                title="Bước trước"
                aria-label="Bước trước"
              >
                <SkipBack size={16} />
              </button>
              <button
                type="button"
                onClick={handleStepForward}
                disabled={
                  isAnimating || (timeline.length > 0 && currentStep >= timeline.length - 1)
                }
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                title="Bước tiếp theo"
                aria-label="Bước tiếp theo"
              >
                <SkipForward size={16} />
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs sm:text-sm inline-flex items-center gap-1.5 transition-colors"
                title="Đặt lại mặc định"
              >
                <RotateCcw size={15} />
                <span>Reset</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-slate-400">
              <label className="flex items-center gap-2">
                <span>Tốc độ:</span>
                <input
                  type="range"
                  min={200}
                  max={1400}
                  step={100}
                  value={1600 - speed}
                  onChange={(e) => setSpeed(1600 - Number(e.target.value))}
                  className="w-24 accent-amber-500 cursor-pointer"
                  aria-label="Tốc độ mô phỏng"
                />
                <span className="text-amber-300 w-14 text-right">{speed}ms</span>
              </label>
              <span className="px-2.5 py-1 rounded bg-slate-950 border border-slate-800 text-slate-300">
                Bước {timeline.length > 0 ? currentStep + 1 : 0} / {timeline.length}
              </span>
            </div>
          </div>

          {/* OPERATION TABS & CONTROLS */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="flex flex-wrap bg-slate-950/60 border-b border-slate-800">
              <TabBtn
                name="Build Tree"
                icon={<Hammer size={15} />}
                isActive={activeTab === "BUILD"}
                disabled={isAnimating}
                onClick={() => handleTabChange("BUILD")}
              />
              <TabBtn
                name="Range Sum Query"
                icon={<Search size={15} />}
                isActive={activeTab === "QUERY"}
                disabled={isAnimating}
                onClick={() => handleTabChange("QUERY")}
              />
              <TabBtn
                name="Point Update"
                icon={<Pencil size={15} />}
                isActive={activeTab === "UPDATE"}
                disabled={isAnimating}
                onClick={() => handleTabChange("UPDATE")}
              />
            </div>

            <div className="p-5 bg-slate-900/50">
              {activeTab === "BUILD" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleBuild();
                  }}
                  className="flex flex-col gap-3"
                >
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <label className="flex items-center gap-2 text-xs font-mono text-slate-400">
                      <span className="font-bold text-slate-300 uppercase">Mảng ({SEGMENT_TREE_MIN_LEN}..{SEGMENT_TREE_MAX_LEN})</span>
                      <input
                        type="text"
                        value={arrayInput}
                        disabled={isAnimating}
                        onChange={(e) => {
                          setArrayInput(e.target.value);
                          setValidationError(null);
                        }}
                        placeholder="2, 5, 1, 4, 9, 3, 6, 8"
                        className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 w-64 sm:w-72 text-white font-mono text-sm disabled:opacity-50"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={isAnimating}
                      className="px-5 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-bold text-sm inline-flex items-center gap-2"
                    >
                      <Hammer size={16} />
                      <span>Build</span>
                    </button>
                    <button
                      type="button"
                      disabled={isAnimating}
                      onClick={handleRandomArray}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 rounded-lg text-xs font-mono inline-flex items-center gap-1.5"
                    >
                      <Shuffle size={14} />
                      <span>Ngẫu nhiên</span>
                    </button>
                    <button
                      type="button"
                      disabled={isAnimating}
                      onClick={handleDefaultArray}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 rounded-lg text-xs font-mono"
                    >
                      Mặc định
                    </button>
                  </div>
                  <p className="text-center text-xs text-slate-500 font-mono">
                    Nhập {SEGMENT_TREE_MIN_LEN}–{SEGMENT_TREE_MAX_LEN} số nguyên trong đoạn [{SEGMENT_TREE_MIN_VAL}, {SEGMENT_TREE_MAX_VAL}], cách nhau bằng dấu phẩy.
                  </p>
                </form>
              )}

              {activeTab === "QUERY" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleQuery();
                  }}
                  className="flex flex-wrap items-center justify-center gap-4"
                >
                  <label className="flex items-center gap-2 text-xs font-mono">
                    <span className="text-slate-400 font-bold">L (0..{baseArray.length - 1})</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={queryLInput}
                      disabled={isAnimating}
                      onChange={(e) => {
                        setQueryLInput(e.target.value);
                        setValidationError(null);
                      }}
                      className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 w-20 text-center text-white font-mono disabled:opacity-50"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs font-mono">
                    <span className="text-slate-400 font-bold">R (0..{baseArray.length - 1})</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={queryRInput}
                      disabled={isAnimating}
                      onChange={(e) => {
                        setQueryRInput(e.target.value);
                        setValidationError(null);
                      }}
                      className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 w-20 text-center text-white font-mono disabled:opacity-50"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={isAnimating}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-bold text-sm inline-flex items-center gap-2"
                  >
                    <Search size={16} />
                    <span>Tính tổng đoạn [L, R]</span>
                  </button>
                </form>
              )}

              {activeTab === "UPDATE" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleUpdate();
                  }}
                  className="flex flex-wrap items-center justify-center gap-4"
                >
                  <label className="flex items-center gap-2 text-xs font-mono">
                    <span className="text-slate-400 font-bold">idx (0..{baseArray.length - 1})</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={updateIdxInput}
                      disabled={isAnimating}
                      onChange={(e) => {
                        setUpdateIdxInput(e.target.value);
                        setValidationError(null);
                      }}
                      className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 w-20 text-center text-white font-mono disabled:opacity-50"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs font-mono">
                    <span className="text-slate-400 font-bold">Giá trị mới</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={updateValInput}
                      disabled={isAnimating}
                      onChange={(e) => {
                        setUpdateValInput(e.target.value);
                        setValidationError(null);
                      }}
                      placeholder="-999..999"
                      className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 w-24 text-center text-white font-mono disabled:opacity-50"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={isAnimating}
                    className="px-5 py-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-bold text-sm inline-flex items-center gap-2"
                  >
                    <Pencil size={16} />
                    <span>Cập nhật điểm</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: PSEUDOCODE */}
        <div className="lg:col-span-1">
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl sticky top-6">
            <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-950">
              <div className="flex items-center gap-2">
                <Code2 size={18} className="text-amber-400" />
                <span className="font-bold text-slate-200">Pseudocode</span>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300">
                {activeCodeKey}
              </span>
            </div>
            <div className="p-4 bg-[#161214] overflow-x-auto min-h-[360px]">
              <table className="w-full border-collapse font-mono text-xs md:text-sm">
                <tbody>
                  {activeCodeSnippet.split("\n").map((line, i) => {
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
                            isActive ? "text-amber-100 font-bold" : "text-emerald-400"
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
