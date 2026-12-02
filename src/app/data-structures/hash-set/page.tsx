"use client";

import { forwardRef, useState, useEffect, useCallback, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, BookOpen, X, Code2, Activity, Plus, Minus, Search } from "lucide-react";
import Link from "next/link";
import { ArrayNode, DSAnimationStep } from "@/lib/data-structures/types";
import {
  createEmptyHashSet,
  generateHashSetAdd,
  generateHashSetContains,
  generateHashSetRemove,
} from "@/lib/data-structures/hashSetLogic";
import { hashSetSnippets } from "@/lib/data-structures/hashSetCode";

type HashSetTab = "ADD" | "CONTAINS" | "REMOVE";

const MAX_CAPACITY = 7;

const parseSafeInt = (raw: string): number | null => {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
};

const SetBlock = forwardRef<HTMLDivElement, { node: ArrayNode }>(function SetBlock(
  { node },
  ref
) {
  const { value, index, address, state, auxiliary } = node;
  const isTombstone = auxiliary?.isTombstone === true;

  let bgColor = "bg-slate-800";
  let borderColor = "border-slate-700";
  let textColor = "text-white";
  let scale = 1;
  let zIndex = 0;

  if (state === "ACCESS") {
    bgColor = "bg-green-600";
    borderColor = "border-green-400";
    scale = 1.1;
    zIndex = 10;
  } else if (state === "SELECTED") {
    bgColor = "bg-yellow-500";
    borderColor = "border-yellow-300";
    textColor = "text-slate-950";
    scale = 1.1;
    zIndex = 10;
  } else if (state === "FOUND") {
    bgColor = "bg-emerald-600";
    borderColor = "border-emerald-300";
    scale = 1.15;
    zIndex = 20;
  } else if (state === "DELETED") {
    bgColor = "bg-red-900/50";
    borderColor = "border-red-600";
    textColor = "text-red-400";
  }

  return (
    <motion.div
      ref={ref}
      layout
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.85 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      className="flex flex-col items-center mx-1"
    >
      <span className="text-[10px] font-mono text-slate-500 mb-1">{address}</span>
      <motion.div
        layout
        transition={{ type: "spring", stiffness: 400, damping: 25 }}
        className={`
          w-20 h-20 flex flex-col items-center justify-center rounded-lg border-2
          font-bold font-mono shadow-lg relative px-1
          ${bgColor} ${borderColor} ${textColor}
        `}
        style={{ scale, zIndex }}
      >
        {isTombstone ? (
          <span className="opacity-75 text-sm italic">DEL</span>
        ) : value !== null ? (
          <span className="text-xl font-extrabold truncate max-w-full">{value}</span>
        ) : (
          <span className="opacity-25 text-base">?</span>
        )}

        <span className="absolute bottom-0.5 right-1 text-[9px] opacity-60 font-sans">
          {index}
        </span>
      </motion.div>
    </motion.div>
  );
});

const HashSetTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm">
    <p>
      <strong>Hash Set (Tập hợp băm)</strong> là cấu trúc dữ liệu biểu diễn{" "}
      <strong>tập hợp các phần tử duy nhất</strong> — <strong>không lưu cặp Key-Value</strong>, tự
      động loại bỏ trùng lặp. Mỗi phần tử được băm trực tiếp bằng hàm{" "}
      <code className="text-emerald-300">((val % M) + M) % M</code> để xác định vị trí lưu trữ.
    </p>
    <ul className="list-disc pl-5 space-y-1.5">
      <li>
        <strong>Tự động chống trùng lặp:</strong> Khi gọi{" "}
        <code className="text-emerald-300">add(val)</code>, thuật toán dò qua cả các ô{" "}
        <strong className="text-red-400">Tombstone (DEL)</strong> cho đến khi gặp ô trống thực sự để
        chắc chắn <code className="text-emerald-300">val</code> chưa tồn tại; nếu đã có, thao tác sẽ
        bị bỏ qua.
      </li>
      <li>
        <strong>Độ phức tạp trung bình:</strong>{" "}
        <code className="text-emerald-300">add / contains / remove</code> mất{" "}
        <span className="text-green-400 font-semibold">O(1)</span>; trường hợp xấu nhất khi đụng độ
        nhiều là <span className="text-red-400 font-semibold">O(n)</span>.
      </li>
      <li>
        <strong>Linear Probing &amp; Tombstone:</strong> Khi xóa phần tử, ô được đánh dấu{" "}
        <strong className="text-red-400">DEL</strong> để không làm đứt chuỗi dò của{" "}
        <code className="text-emerald-300">contains</code> và{" "}
        <code className="text-emerald-300">remove</code>, đồng thời có thể được tái sử dụng trong
        các lần <code className="text-emerald-300">add</code> tiếp theo.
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
        ? "border-emerald-500 text-emerald-400 bg-slate-900/50"
        : "border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-900/20"
    }`}
  >
    {name}
  </button>
);

export default function HashSetPage() {
  return (
    <Suspense fallback={<div className="text-white text-center p-10">Loading...</div>}>
      <HashSetVisualizer />
    </Suspense>
  );
}

function HashSetVisualizer() {
  const [arrayData, setArrayData] = useState<ArrayNode[]>(() => createEmptyHashSet(MAX_CAPACITY));

  const [timeline, setTimeline] = useState<DSAnimationStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const [activeTab, setActiveTab] = useState<HashSetTab>("ADD");
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);
  const [activeCode, setActiveCode] = useState(hashSetSnippets.ADD);

  const [valInput, setValInput] = useState("15");
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleTabChange = (tab: HashSetTab) => {
    if (isAnimating) return;
    setActiveTab(tab);
    setActiveCode(hashSetSnippets[tab]);
    setValidationError(null);
  };

  const reset = useCallback(() => {
    setArrayData(createEmptyHashSet(MAX_CAPACITY));
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
    setValidationError(null);
  }, []);

  const runAnimation = (generator: Generator<DSAnimationStep>) => {
    const steps: DSAnimationStep[] = [];
    for (const step of generator) steps.push(step);
    if (steps.length === 0) return;
    setValidationError(null);
    setTimeline(steps);
    setCurrentStep(0);
    setIsAnimating(true);
  };

  const handleExecute = () => {
    if (isAnimating) return;
    const parsedVal = parseSafeInt(valInput);
    if (parsedVal === null) {
      setValidationError("Invalid VALUE: please enter a valid safe integer (e.g. -1, 0, 15).");
      return;
    }

    if (activeTab === "ADD") {
      setActiveCode(hashSetSnippets.ADD);
      runAnimation(generateHashSetAdd(arrayData, parsedVal, MAX_CAPACITY));
    } else if (activeTab === "CONTAINS") {
      setActiveCode(hashSetSnippets.CONTAINS);
      runAnimation(generateHashSetContains(arrayData, parsedVal, MAX_CAPACITY));
    } else {
      setActiveCode(hashSetSnippets.REMOVE);
      runAnimation(generateHashSetRemove(arrayData, parsedVal, MAX_CAPACITY));
    }
  };

  useEffect(() => {
    if (!isAnimating || timeline.length === 0) return;

    if (currentStep < timeline.length - 1) {
      const timer = setTimeout(() => setCurrentStep((prev) => prev + 1), 600);
      return () => clearTimeout(timer);
    }

    const timeoutId = setTimeout(() => {
      const lastStep = timeline[timeline.length - 1];
      setArrayData(lastStep.arrayState);
      setIsAnimating(false);
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [isAnimating, currentStep, timeline]);

  const currentMainArr =
    isAnimating && timeline.length > 0 ? timeline[currentStep].arrayState : arrayData;
  const currentMessage =
    validationError ?? (timeline.length > 0 ? timeline[currentStep]?.message ?? "Ready." : "Ready.");

  const sizeCount = currentMainArr.filter(
    (node) => node.value !== null && node.auxiliary?.isTombstone !== true
  ).length;
  const tombstoneCount = currentMainArr.filter(
    (node) => node.auxiliary?.isTombstone === true
  ).length;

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
                <h2 className="text-xl font-bold text-white">Hash Set Theory</h2>
                <button
                  type="button"
                  onClick={() => setIsTheoryOpen(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X />
                </button>
              </div>
              <HashSetTheory />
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
          className="p-2 bg-slate-800 rounded-full text-emerald-400 hover:text-white"
          aria-label="Open theory modal"
        >
          <BookOpen size={20} />
        </button>
      </div>

      <h1 className="text-3xl font-extrabold mb-2 bg-linear-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
        Hash Set (Unique Elements)
      </h1>
      <p className="text-slate-500 mb-6 text-sm">
        Unordered collection of unique integers with O(1) average membership checks
      </p>

      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT: VISUAL + CONTROL */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 relative overflow-hidden flex flex-col items-center min-h-[350px] shadow-xl">
            <div className="w-full flex flex-wrap justify-between gap-2 text-[10px] font-mono text-slate-500 mb-4 border-b border-slate-800 pb-2 uppercase tracking-wider">
              <span>
                Hash:{" "}
                <strong className="text-emerald-400">
                  ((val % {MAX_CAPACITY}) + {MAX_CAPACITY}) % {MAX_CAPACITY}
                </strong>
              </span>
              <div className="flex gap-4">
                <span>
                  Size:{" "}
                  <strong className="text-teal-400">
                    {sizeCount}/{MAX_CAPACITY}
                  </strong>
                </span>
                <span>
                  Tombstones: <strong className="text-red-400">{tombstoneCount}</strong>
                </span>
              </div>
            </div>

            <div className="flex justify-center items-center w-full py-10 overflow-x-auto">
              <div className="flex items-center gap-2 relative min-w-max">
                <AnimatePresence mode="popLayout">
                  {currentMainArr.map((node) => (
                    <SetBlock key={node.id} node={node} />
                  ))}
                </AnimatePresence>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-4 text-[11px] font-mono text-slate-400 mt-auto pt-2 border-t border-slate-800/70 w-full">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-slate-800 border border-slate-600 inline-block" />
                Empty (?)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-red-900/60 border border-red-600 inline-block" />
                Tombstone (DEL)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-green-600 border border-green-400 inline-block" />
                Probing
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-600 border border-emerald-300 inline-block" />
                Added / Found
              </span>
            </div>
          </div>

          {/* STATUS */}
          <div
            className={`bg-slate-900 border-l-4 p-4 rounded-r-xl shadow-lg flex items-center gap-3 ${
              validationError ? "border-red-500" : "border-emerald-500"
            }`}
          >
            <Activity
              size={18}
              className={validationError ? "text-red-400 shrink-0" : "text-emerald-400 shrink-0"}
            />
            <p className="font-mono text-slate-200 text-sm">{currentMessage}</p>
          </div>

          {/* CONTROLS */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="flex flex-wrap bg-slate-950/50 border-b border-slate-800">
              <TabBtn
                name="Add"
                isActive={activeTab === "ADD"}
                disabled={isAnimating}
                onClick={() => handleTabChange("ADD")}
              />
              <TabBtn
                name="Contains"
                isActive={activeTab === "CONTAINS"}
                disabled={isAnimating}
                onClick={() => handleTabChange("CONTAINS")}
              />
              <TabBtn
                name="Remove"
                isActive={activeTab === "REMOVE"}
                disabled={isAnimating}
                onClick={() => handleTabChange("REMOVE")}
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
                <span className="text-slate-500 text-sm font-bold">VALUE</span>
                <input
                  type="number"
                  step={1}
                  value={valInput}
                  disabled={isAnimating}
                  onChange={(e) => {
                    setValInput(e.target.value);
                    setValidationError(null);
                  }}
                  className="bg-slate-950 border border-slate-700 rounded px-3 py-2 w-28 text-center text-white disabled:opacity-50"
                />
              </div>

              {activeTab === "ADD" && (
                <button
                  type="submit"
                  disabled={isAnimating}
                  className="ml-2 px-5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded font-bold flex items-center gap-2"
                >
                  <Plus size={18} /> Add
                </button>
              )}
              {activeTab === "CONTAINS" && (
                <button
                  type="submit"
                  disabled={isAnimating}
                  className="ml-2 px-5 py-2 bg-teal-600 hover:bg-teal-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded font-bold flex items-center gap-2"
                >
                  <Search size={18} /> Contains
                </button>
              )}
              {activeTab === "REMOVE" && (
                <button
                  type="submit"
                  disabled={isAnimating}
                  className="ml-2 px-5 py-2 bg-red-600 hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded font-bold flex items-center gap-2"
                >
                  <Minus size={18} /> Remove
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
              <Code2 size={18} className="text-emerald-400" />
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
