"use client";

import { forwardRef, useState, useEffect, useCallback, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, BookOpen, X, Code2, Activity, Plus, Minus, Search } from "lucide-react";
import Link from "next/link";
import { ArrayNode, DSAnimationStep } from "@/lib/data-structures/types";
import {
  createEmptyHashMap,
  generateHashMapPut,
  generateHashMapGet,
  generateHashMapRemove,
} from "@/lib/data-structures/hashMapLogic";
import { hashMapSnippets } from "@/lib/data-structures/hashMapCode";

type HashMapTab = "PUT" | "GET" | "REMOVE";

const MAX_CAPACITY = 7;

const parseSafeInt = (raw: string): number | null => {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
};

const HashMapBlock = forwardRef<HTMLDivElement, { node: ArrayNode }>(function HashMapBlock(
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
    bgColor = "bg-violet-600";
    borderColor = "border-violet-300";
    scale = 1.15;
    zIndex = 20;
  } else if (state === "DELETED") {
    bgColor = "bg-red-900/50";
    borderColor = "border-red-600";
    textColor = "text-red-400";
  }

  const keyLabelClass =
    state === "SELECTED"
      ? "text-slate-900 border-slate-900/30"
      : "text-violet-200 opacity-90 border-slate-600";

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
          <>
            <span
              className={`text-[11px] border-b w-full text-center pb-0.5 mb-0.5 truncate ${keyLabelClass}`}
            >
              {auxiliary?.key} -&gt;
            </span>
            <span className="text-base truncate max-w-full">{value}</span>
          </>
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

const HashMapTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm">
    <p>
      <strong>Hash Map (Từ điển / Ánh xạ băm Key -&gt; Value)</strong> là cấu trúc dữ liệu trừu
      tượng ánh xạ mỗi <strong>khóa duy nhất (Key)</strong> tới đúng một{" "}
      <strong>giá trị (Value)</strong> — tương tự <code className="text-violet-300">Map</code> trong
      Java/JavaScript hay <code className="text-violet-300">dict</code> trong Python.
    </p>
    <ul className="list-disc pl-5 space-y-1.5">
      <li>
        <strong>Khóa duy nhất (Unique Keys):</strong> Khi gọi{" "}
        <code className="text-violet-300">put(key, newVal)</code> cho khóa đã tồn tại, giá trị cũ sẽ
        được <strong>cập nhật tại chỗ</strong> thay vì tạo mục trùng lặp (kể cả khi đi qua các ô
        Tombstone).
      </li>
      <li>
        <strong>Độ phức tạp:</strong> Các thao tác{" "}
        <code className="text-violet-300">put / get / remove</code> trung bình mất{" "}
        <span className="text-green-400 font-semibold">O(1)</span>, trường hợp xấu nhất khi đụng độ
        dày đặc là <span className="text-red-400 font-semibold">O(n)</span>.
      </li>
      <li>
        <strong>Xử lý đụng độ:</strong> Dùng <strong>Linear Probing</strong> với hàm băm an toàn
        cho số âm <code className="text-violet-300">((key % M) + M) % M</code> và dấu{" "}
        <strong className="text-red-400">TOMBSTONE (DEL)</strong> khi xóa để giữ nguyên chuỗi dò.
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
        ? "border-violet-500 text-violet-400 bg-slate-900/50"
        : "border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-900/20"
    }`}
  >
    {name}
  </button>
);

export default function HashMapPage() {
  return (
    <Suspense fallback={<div className="text-white text-center p-10">Loading...</div>}>
      <HashMapVisualizer />
    </Suspense>
  );
}

function HashMapVisualizer() {
  const [arrayData, setArrayData] = useState<ArrayNode[]>(() => createEmptyHashMap(MAX_CAPACITY));

  const [timeline, setTimeline] = useState<DSAnimationStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const [activeTab, setActiveTab] = useState<HashMapTab>("PUT");
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);
  const [activeCode, setActiveCode] = useState(hashMapSnippets.PUT);

  const [keyInput, setKeyInput] = useState("15");
  const [valInput, setValInput] = useState("100");
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleTabChange = (tab: HashMapTab) => {
    if (isAnimating) return;
    setActiveTab(tab);
    setActiveCode(hashMapSnippets[tab]);
    setValidationError(null);
  };

  const reset = useCallback(() => {
    setArrayData(createEmptyHashMap(MAX_CAPACITY));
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
    const parsedKey = parseSafeInt(keyInput);
    if (parsedKey === null) {
      setValidationError("Invalid KEY: please enter a valid safe integer (e.g. -1, 0, 15).");
      return;
    }

    if (activeTab === "PUT") {
      const parsedVal = parseSafeInt(valInput);
      if (parsedVal === null) {
        setValidationError("Invalid VAL: please enter a valid safe integer.");
        return;
      }
      setActiveCode(hashMapSnippets.PUT);
      runAnimation(generateHashMapPut(arrayData, parsedKey, parsedVal, MAX_CAPACITY));
    } else if (activeTab === "GET") {
      setActiveCode(hashMapSnippets.GET);
      runAnimation(generateHashMapGet(arrayData, parsedKey, MAX_CAPACITY));
    } else {
      setActiveCode(hashMapSnippets.REMOVE);
      runAnimation(generateHashMapRemove(arrayData, parsedKey, MAX_CAPACITY));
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

  const entriesCount = currentMainArr.filter(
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
                <h2 className="text-xl font-bold text-white">Hash Map Theory</h2>
                <button
                  type="button"
                  onClick={() => setIsTheoryOpen(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X />
                </button>
              </div>
              <HashMapTheory />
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
          className="p-2 bg-slate-800 rounded-full text-violet-400 hover:text-white"
          aria-label="Open theory modal"
        >
          <BookOpen size={20} />
        </button>
      </div>

      <h1 className="text-3xl font-extrabold mb-2 bg-linear-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
        Hash Map (Key -&gt; Value Dictionary)
      </h1>
      <p className="text-slate-500 mb-6 text-sm">
        Associative dictionary mapping unique keys to values with linear probing
      </p>

      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT: VISUAL + CONTROL */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 relative overflow-hidden flex flex-col items-center min-h-[350px] shadow-xl">
            <div className="w-full flex flex-wrap justify-between gap-2 text-[10px] font-mono text-slate-500 mb-4 border-b border-slate-800 pb-2 uppercase tracking-wider">
              <span>
                Hash:{" "}
                <strong className="text-violet-400">
                  ((key % {MAX_CAPACITY}) + {MAX_CAPACITY}) % {MAX_CAPACITY}
                </strong>
              </span>
              <div className="flex gap-4">
                <span>
                  Entries:{" "}
                  <strong className="text-indigo-400">
                    {entriesCount}/{MAX_CAPACITY}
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
                    <HashMapBlock key={node.id} node={node} />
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
                <span className="w-3 h-3 rounded bg-violet-600 border border-violet-300 inline-block" />
                Matched / Put
              </span>
            </div>
          </div>

          {/* STATUS */}
          <div
            className={`bg-slate-900 border-l-4 p-4 rounded-r-xl shadow-lg flex items-center gap-3 ${
              validationError ? "border-red-500" : "border-violet-500"
            }`}
          >
            <Activity
              size={18}
              className={validationError ? "text-red-400 shrink-0" : "text-violet-400 shrink-0"}
            />
            <p className="font-mono text-slate-200 text-sm">{currentMessage}</p>
          </div>

          {/* CONTROLS */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="flex flex-wrap bg-slate-950/50 border-b border-slate-800">
              <TabBtn
                name="Put"
                isActive={activeTab === "PUT"}
                disabled={isAnimating}
                onClick={() => handleTabChange("PUT")}
              />
              <TabBtn
                name="Get"
                isActive={activeTab === "GET"}
                disabled={isAnimating}
                onClick={() => handleTabChange("GET")}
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
                <span className="text-slate-500 text-sm font-bold">KEY</span>
                <input
                  type="number"
                  step={1}
                  value={keyInput}
                  disabled={isAnimating}
                  onChange={(e) => {
                    setKeyInput(e.target.value);
                    setValidationError(null);
                  }}
                  className="bg-slate-950 border border-slate-700 rounded px-3 py-2 w-24 text-center text-white disabled:opacity-50"
                />
              </div>

              {activeTab === "PUT" && (
                <div className="flex items-center gap-3">
                  <span className="text-slate-500 text-sm font-bold ml-2">VAL</span>
                  <input
                    type="number"
                    step={1}
                    value={valInput}
                    disabled={isAnimating}
                    onChange={(e) => {
                      setValInput(e.target.value);
                      setValidationError(null);
                    }}
                    className="bg-slate-950 border border-slate-700 rounded px-3 py-2 w-24 text-center text-white disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={isAnimating}
                    className="ml-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded font-bold flex items-center gap-2"
                  >
                    <Plus size={18} /> Put
                  </button>
                </div>
              )}
              {activeTab === "GET" && (
                <button
                  type="submit"
                  disabled={isAnimating}
                  className="ml-2 px-6 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded font-bold flex items-center gap-2"
                >
                  <Search size={18} /> Get
                </button>
              )}
              {activeTab === "REMOVE" && (
                <button
                  type="submit"
                  disabled={isAnimating}
                  className="ml-2 px-6 py-2 bg-red-600 hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded font-bold flex items-center gap-2"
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
              <Code2 size={18} className="text-violet-400" />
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
