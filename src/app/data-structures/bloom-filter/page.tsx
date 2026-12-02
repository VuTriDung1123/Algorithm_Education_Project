"use client";

import { forwardRef, useState, useEffect, useCallback, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  BookOpen,
  X,
  Code2,
  Activity,
  Plus,
  Search,
  AlertTriangle,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { ArrayNode, DSAnimationStep } from "@/lib/data-structures/types";
import {
  BLOOM_BIT_SIZE,
  BLOOM_MAX_ITEM_LENGTH,
  createEmptyBloomFilter,
  computeBloomHashes,
  generateBloomInsert,
  generateBloomCheck,
} from "@/lib/data-structures/bloomFilterLogic";
import { bloomFilterSnippets } from "@/lib/data-structures/bloomFilterCode";

type BloomTab = "INSERT" | "CHECK";

type PendingBloomAction =
  | { type: "INSERT"; item: string }
  | { type: "CHECK"; item: string; wasInserted: boolean };

interface CheckVerdict {
  item: string;
  result: "DEFINITELY_NOT" | "POSSIBLY_PRESENT";
  wasInserted: boolean;
}

const BitBlock = forwardRef<
  HTMLDivElement,
  { node: ArrayNode; isTargeted: boolean }
>(function BitBlock({ node, isTargeted }, ref) {
  const { value, index, state } = node;
  const isSet = value === 1;

  let bgColor = isSet ? "bg-amber-500/20" : "bg-slate-800/80";
  let borderColor = isSet ? "border-amber-500/80" : "border-slate-700";
  let textColor = isSet ? "text-amber-300" : "text-slate-400";
  let scale = 1;
  let zIndex = 0;

  if (state === "ACCESS") {
    bgColor = "bg-green-600";
    borderColor = "border-green-400";
    textColor = "text-white";
    scale = 1.12;
    zIndex = 10;
  } else if (state === "SELECTED") {
    bgColor = "bg-yellow-500";
    borderColor = "border-yellow-300";
    textColor = "text-slate-950";
    scale = 1.12;
    zIndex = 10;
  } else if (state === "FOUND") {
    bgColor = "bg-blue-600";
    borderColor = "border-blue-300";
    textColor = "text-white";
    scale = 1.14;
    zIndex = 20;
  } else if (state === "DELETED") {
    bgColor = "bg-red-600";
    borderColor = "border-red-300";
    textColor = "text-white";
    scale = 1.14;
    zIndex = 20;
  } else if (isTargeted) {
    borderColor = isSet ? "border-amber-300" : "border-amber-400/70";
  }

  return (
    <motion.div
      ref={ref}
      layout
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.85 }}
      transition={{ type: "spring", stiffness: 420, damping: 26 }}
      className="flex flex-col items-center"
    >
      <motion.div
        layout
        transition={{ type: "spring", stiffness: 420, damping: 26 }}
        className={`
          w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center rounded-lg border-2
          font-extrabold font-mono text-xl shadow-lg relative
          ${bgColor} ${borderColor} ${textColor}
        `}
        style={{ scale, zIndex }}
      >
        <span>{isSet ? "1" : "0"}</span>
        <span className="absolute bottom-0.5 right-1 text-[9px] opacity-65 font-sans">
          {index}
        </span>
      </motion.div>
      <span className="text-[10px] font-mono text-slate-500 mt-1">bit[{index}]</span>
    </motion.div>
  );
});

const BloomFilterTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm">
    <p>
      <strong>Bloom Filter (Bộ lọc Bloom)</strong> là một{" "}
      <strong>cấu trúc dữ liệu xác suất (Probabilistic Data Structure)</strong> siêu gọn nhẹ dùng để
      kiểm tra một phần tử có thuộc tập hợp hay không, sử dụng một{" "}
      <strong>mảng bit ({BLOOM_BIT_SIZE} bit khởi tạo bằng 0)</strong> và{" "}
      <strong>k = 3 hàm băm độc lập</strong> (<code className="text-amber-300">h1, h2, h3</code>).
    </p>
    <ul className="list-disc pl-5 space-y-1.5">
      <li>
        <strong>0% False Negatives (Không bao giờ âm tính giả):</strong> Khi kiểm tra (Check), nếu{" "}
        <strong>bất kỳ bit nào bằng 0</strong>, phần tử đó{" "}
        <span className="text-emerald-400 font-semibold">CHẮC CHẮN KHÔNG CÓ</span> trong tập hợp.
      </li>
      <li>
        <strong>Có thể xảy ra False Positives (Dương tính giả):</strong> Nếu cả 3 bit đều bằng{" "}
        <strong>1</strong>, phần tử{" "}
        <span className="text-amber-400 font-semibold">CÓ THỂ CÓ</span> trong tập hợp — vì các bit
        này có thể đã bị bật lên trước đó do sự giao thoa từ các phần tử khác.
      </li>
      <li>
        <strong>Tại sao KHÔNG hỗ trợ xóa (Delete)?</strong> Nếu đặt lại một bit từ{" "}
        <code>1</code> về <code>0</code> để xóa một phần tử, ta có thể vô tình xóa mất bit đang
        được dùng chung bởi phần tử khác — dẫn đến <strong>False Negative</strong> (phá vỡ cam kết
        cốt lõi của Bloom Filter). Muốn hỗ trợ xóa cần dùng biến thể{" "}
        <em>Counting Bloom Filter</em>.
      </li>
      <li>
        <strong>Độ phức tạp:</strong> Cả <strong>Insert</strong> và <strong>Check</strong> đều có
        độ phức tạp <span className="text-green-400 font-semibold">O(k) = O(1)</span> với k = 3 hàm
        băm, không phụ thuộc số phần tử đã thêm!
      </li>
    </ul>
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
        ? "border-amber-500 text-amber-400 bg-slate-900/50"
        : "border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-900/20"
    }`}
  >
    {name}
  </button>
);

export default function BloomFilterPage() {
  return (
    <Suspense fallback={<div className="text-white text-center p-10">Loading...</div>}>
      <BloomFilterVisualizer />
    </Suspense>
  );
}

function BloomFilterVisualizer() {
  const [bitArray, setBitArray] = useState<ArrayNode[]>(() =>
    createEmptyBloomFilter(BLOOM_BIT_SIZE)
  );
  const [insertedItems, setInsertedItems] = useState<string[]>([]);
  const [lastCheck, setLastCheck] = useState<CheckVerdict | null>(null);
  const [activeAction, setActiveAction] = useState<PendingBloomAction | null>(null);

  const [timeline, setTimeline] = useState<DSAnimationStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const [activeTab, setActiveTab] = useState<BloomTab>("INSERT");
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);
  const [activeCode, setActiveCode] = useState(bloomFilterSnippets.INSERT);

  const [itemInput, setItemInput] = useState("apple");
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleTabChange = (tab: BloomTab) => {
    if (isAnimating) return;
    setActiveTab(tab);
    setActiveCode(bloomFilterSnippets[tab]);
    setValidationError(null);
  };

  const reset = useCallback(() => {
    setBitArray(createEmptyBloomFilter(BLOOM_BIT_SIZE));
    setInsertedItems([]);
    setLastCheck(null);
    setActiveAction(null);
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
    setValidationError(null);
  }, []);

  const runAnimation = (
    generator: Generator<DSAnimationStep>,
    action: PendingBloomAction
  ) => {
    const steps: DSAnimationStep[] = [];
    for (const step of generator) steps.push(step);
    if (steps.length === 0) return;
    setValidationError(null);
    setLastCheck(null);
    setActiveAction(action);
    setTimeline(steps);
    setCurrentStep(0);
    setIsAnimating(true);
  };

  const handleExecute = () => {
    if (isAnimating) return;
    const trimmed = itemInput.trim();
    if (trimmed.length === 0) {
      setValidationError("Please enter a non-empty item (e.g. apple, cat, 42).");
      return;
    }
    if (trimmed.length > BLOOM_MAX_ITEM_LENGTH) {
      setValidationError(`Item must be at most ${BLOOM_MAX_ITEM_LENGTH} characters.`);
      return;
    }

    if (activeTab === "INSERT") {
      setActiveCode(bloomFilterSnippets.INSERT);
      runAnimation(generateBloomInsert(bitArray, trimmed), {
        type: "INSERT",
        item: trimmed,
      });
    } else {
      setActiveCode(bloomFilterSnippets.CHECK);
      runAnimation(generateBloomCheck(bitArray, trimmed), {
        type: "CHECK",
        item: trimmed,
        wasInserted: insertedItems.includes(trimmed),
      });
    }
  };

  useEffect(() => {
    if (!isAnimating || timeline.length === 0) return;

    if (currentStep < timeline.length - 1) {
      const timer = setTimeout(() => setCurrentStep((prev) => prev + 1), 550);
      return () => clearTimeout(timer);
    }

    const timeoutId = setTimeout(() => {
      const lastStep = timeline[timeline.length - 1];
      setBitArray(lastStep.arrayState);

      if (activeAction?.type === "INSERT") {
        setInsertedItems((prev) =>
          prev.includes(activeAction.item) ? prev : [...prev, activeAction.item]
        );
      } else if (activeAction?.type === "CHECK" && lastStep.auxiliary?.bloomResult) {
        setLastCheck({
          item: activeAction.item,
          result: lastStep.auxiliary.bloomResult,
          wasInserted: activeAction.wasInserted,
        });
      }

      setIsAnimating(false);
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [isAnimating, currentStep, timeline, activeAction]);

  const currentBits =
    isAnimating && timeline.length > 0 ? timeline[currentStep].arrayState : bitArray;
  const currentMessage =
    validationError ?? (timeline.length > 0 ? timeline[currentStep]?.message ?? "Ready." : "Ready.");

  const trimmedPreview = itemInput.trim();
  const previewHashes =
    trimmedPreview.length > 0 && trimmedPreview.length <= BLOOM_MAX_ITEM_LENGTH
      ? computeBloomHashes(trimmedPreview, BLOOM_BIT_SIZE)
      : null;

  const activeHashIndices: number[] =
    isAnimating && timeline[currentStep]?.auxiliary?.hashIndices
      ? timeline[currentStep].auxiliary.hashIndices
      : previewHashes ?? [];

  const bitsSetCount = currentBits.filter((bit) => bit.value === 1).length;
  const estFalsePositiveRate = Math.pow(bitsSetCount / BLOOM_BIT_SIZE, 3) * 100;

  return (
    <main className="flex min-h-screen flex-col items-center bg-slate-950 text-white p-4 md:p-8 relative font-sans">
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
              className="bg-slate-900 border border-slate-700 p-6 rounded-2xl w-full max-w-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-white">Bloom Filter Theory</h2>
                <button
                  type="button"
                  onClick={() => setIsTheoryOpen(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X />
                </button>
              </div>
              <BloomFilterTheory />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="w-full max-w-7xl mb-6 flex justify-between items-center">
        <Link href="/" className="flex items-center text-slate-400 hover:text-white gap-2">
          <ArrowLeft size={20} /> Dashboard
        </Link>
        <button
          type="button"
          onClick={() => setIsTheoryOpen(true)}
          className="p-2 bg-slate-800 rounded-full text-amber-400 hover:text-white"
          aria-label="Open theory modal"
        >
          <BookOpen size={20} />
        </button>
      </div>

      <h1 className="text-3xl font-extrabold mb-2 bg-linear-to-r from-amber-400 to-rose-400 bg-clip-text text-transparent">
        Bloom Filter (Probabilistic Set)
      </h1>
      <p className="text-slate-500 mb-6 text-sm">
        16-bit array with 3 independent hash functions — 0% false negatives, no deletion
      </p>

      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT: VISUAL + CONTROL */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 md:p-8 relative overflow-hidden flex flex-col items-center min-h-[380px] shadow-xl gap-5">
            {/* HEADER STATS */}
            <div className="w-full flex flex-wrap justify-between gap-2 text-[10px] font-mono text-slate-500 border-b border-slate-800 pb-2 uppercase tracking-wider">
              <span>
                Bit Array: <strong className="text-amber-400">{BLOOM_BIT_SIZE} bits</strong> | Hash
                Functions: <strong className="text-rose-400">k = 3 (h1, h2, h3)</strong>
              </span>
              <div className="flex gap-4">
                <span>
                  Bits Set:{" "}
                  <strong className="text-amber-300">
                    {bitsSetCount}/{BLOOM_BIT_SIZE}
                  </strong>
                </span>
                <span>
                  Est. FP Rate:{" "}
                  <strong className="text-rose-400">{estFalsePositiveRate.toFixed(1)}%</strong>
                </span>
              </div>
            </div>

            {/* HASH FUNCTION READOUT */}
            <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-xs">
              <div className="bg-slate-950/80 border border-slate-800 rounded-lg px-3 py-2 flex justify-between items-center">
                <span className="text-slate-400">h1 (Rolling 31)</span>
                <span className="text-amber-300 font-bold">
                  {activeHashIndices[0] !== undefined ? `bit[${activeHashIndices[0]}]` : "--"}
                </span>
              </div>
              <div className="bg-slate-950/80 border border-slate-800 rounded-lg px-3 py-2 flex justify-between items-center">
                <span className="text-slate-400">h2 (djb2 37)</span>
                <span className="text-amber-300 font-bold">
                  {activeHashIndices[1] !== undefined ? `bit[${activeHashIndices[1]}]` : "--"}
                </span>
              </div>
              <div className="bg-slate-950/80 border border-slate-800 rounded-lg px-3 py-2 flex justify-between items-center">
                <span className="text-slate-400">h3 (FNV-1a)</span>
                <span className="text-amber-300 font-bold">
                  {activeHashIndices[2] !== undefined ? `bit[${activeHashIndices[2]}]` : "--"}
                </span>
              </div>
            </div>

            {/* 16-BIT ARRAY GRID */}
            <div className="w-full py-2">
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-3 justify-items-center">
                <AnimatePresence mode="popLayout">
                  {currentBits.map((bit) => (
                    <BitBlock
                      key={bit.id}
                      node={bit}
                      isTargeted={activeHashIndices.includes(bit.index)}
                    />
                  ))}
                </AnimatePresence>
              </div>
            </div>

            {/* CHECK VERDICT BADGE */}
            {lastCheck && !isAnimating && (
              <div className="w-full flex justify-center">
                {lastCheck.result === "DEFINITELY_NOT" ? (
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/15 border border-emerald-500/50 text-emerald-300 text-xs font-mono font-bold">
                    <XCircle size={16} />
                    <span>
                      True Negative — &ldquo;{lastCheck.item}&rdquo; is definitely NOT in the set
                    </span>
                  </div>
                ) : lastCheck.wasInserted ? (
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/15 border border-blue-500/50 text-blue-300 text-xs font-mono font-bold">
                    <CheckCircle2 size={16} />
                    <span>
                      True Positive — &ldquo;{lastCheck.item}&rdquo; was actually inserted
                    </span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/20 border border-amber-400 text-amber-200 text-xs font-mono font-bold">
                    <AlertTriangle size={16} className="text-amber-400" />
                    <span>
                      False Positive Detected! &ldquo;{lastCheck.item}&rdquo; was NEVER inserted,
                      but all 3 bits are 1
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* ACTUALLY INSERTED ITEMS TRACKER */}
            <div className="w-full border-t border-slate-800/80 pt-3 flex flex-wrap items-center gap-2 text-xs font-mono">
              <span className="text-slate-500 uppercase tracking-wider text-[10px]">
                Actually Inserted ({insertedItems.length}):
              </span>
              {insertedItems.length === 0 ? (
                <span className="text-slate-600 italic">None yet</span>
              ) : (
                insertedItems.map((item) => (
                  <span
                    key={item}
                    className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-200"
                  >
                    {item}
                  </span>
                ))
              )}
            </div>
          </div>

          {/* STATUS */}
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

          {/* CONTROLS (ONLY INSERT & CHECK — NO DELETE) */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="flex flex-wrap bg-slate-950/50 border-b border-slate-800">
              <TabBtn
                name="Insert (Add)"
                isActive={activeTab === "INSERT"}
                disabled={isAnimating}
                onClick={() => handleTabChange("INSERT")}
              />
              <TabBtn
                name="Check (Test)"
                isActive={activeTab === "CHECK"}
                disabled={isAnimating}
                onClick={() => handleTabChange("CHECK")}
              />
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleExecute();
              }}
              className="p-6 bg-slate-900/50 flex flex-wrap items-center justify-center gap-4 min-h-[100px]"
            >
              <div className="flex items-center gap-2">
                <span className="text-slate-500 text-sm font-bold">ITEM</span>
                <input
                  type="text"
                  maxLength={BLOOM_MAX_ITEM_LENGTH}
                  value={itemInput}
                  disabled={isAnimating}
                  placeholder="apple, cat, 42..."
                  onChange={(e) => {
                    setItemInput(e.target.value);
                    setValidationError(null);
                  }}
                  className="bg-slate-950 border border-slate-700 rounded px-3 py-2 w-44 text-center text-white font-mono disabled:opacity-50"
                />
              </div>

              {activeTab === "INSERT" && (
                <button
                  type="submit"
                  disabled={isAnimating}
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded font-bold flex items-center gap-2"
                >
                  <Plus size={18} /> Insert
                </button>
              )}
              {activeTab === "CHECK" && (
                <button
                  type="submit"
                  disabled={isAnimating}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded font-bold flex items-center gap-2"
                >
                  <Search size={18} /> Check
                </button>
              )}

              <div className="h-8 w-px bg-slate-700 mx-4 hidden md:block" />
              <button
                type="button"
                onClick={reset}
                className="text-slate-400 hover:text-white text-sm"
              >
                Reset
              </button>
            </form>
          </div>
        </div>

        {/* RIGHT: CODE */}
        <div className="lg:col-span-1">
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl sticky top-6">
            <div className="flex items-center gap-2 p-4 border-b border-slate-800 bg-slate-950">
              <Code2 size={18} className="text-amber-400" />
              <span className="font-bold text-slate-200">Pseudocode</span>
            </div>
            <div className="p-4 bg-[#1e1e1e] overflow-x-auto min-h-[400px]">
              <table className="w-full border-collapse font-mono text-xs md:text-sm">
                <tbody>
                  {activeCode.split("\n").map((line, i) => {
                    const isActive = isAnimating && timeline[currentStep]?.codeLine === i + 1;
                    return (
                      <tr
                        key={i}
                        className={`${isActive ? "bg-yellow-500/20" : ""} transition-colors`}
                      >
                        <td className="w-6 text-right pr-3 text-slate-600 border-r border-slate-700/50 select-none">
                          {i + 1}
                        </td>
                        <td
                          className={`pl-3 whitespace-pre-wrap ${
                            isActive ? "text-yellow-100 font-bold" : "text-green-400"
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
