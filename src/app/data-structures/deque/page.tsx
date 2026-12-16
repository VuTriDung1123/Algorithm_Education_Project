"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, BookOpen, X, Code2, Activity, Plus, Minus, Eye } from "lucide-react";
import Link from "next/link";
import ArrayBlock from "@/components/Visualization/Array/ArrayBlock";
import { ArrayNode, DSAnimationStep } from "@/lib/data-structures/types";
import {
  DEQUE_MIN_VALUE,
  DEQUE_MAX_VALUE,
  createEmptyDeque,
  generateDequeInsertFront,
  generateDequeInsertRear,
  generateDequeDeleteFront,
  generateDequeDeleteRear,
  generateDequePeekFront,
  generateDequePeekRear,
} from "@/lib/data-structures/dequeLogic";
import { dequeSnippets } from "@/lib/data-structures/dequeCode";

const MAX_CAPACITY = 8;

type DequeTab = 'INS_FRONT' | 'INS_REAR' | 'DEL_FRONT' | 'DEL_REAR' | 'PEEK_FRONT' | 'PEEK_REAR';

const DEQUE_TAB_CODE: Record<DequeTab, string> = {
  INS_FRONT: dequeSnippets.INSERT_FRONT,
  INS_REAR: dequeSnippets.INSERT_REAR,
  DEL_FRONT: dequeSnippets.DELETE_FRONT,
  DEL_REAR: dequeSnippets.DELETE_REAR,
  PEEK_FRONT: dequeSnippets.PEEK_FRONT,
  PEEK_REAR: dequeSnippets.PEEK_REAR,
};

const parseValidInteger = (raw: string): number | null => {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed < DEQUE_MIN_VALUE || parsed > DEQUE_MAX_VALUE) {
    return null;
  }
  return parsed;
};

const DequeTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm">
    <p><strong>Deque (Double Ended Queue)</strong> là hàng đợi hai đầu. Hỗ trợ thêm/xóa và xem phần tử ở cả Front và Rear.</p>
    <ul className="list-disc pl-5 mt-2 space-y-1">
      <li><strong>Insert Front / Rear:</strong> <span className="text-green-400">O(1)</span></li>
      <li><strong>Delete Front / Rear:</strong> <span className="text-green-400">O(1)</span></li>
      <li><strong>Peek Front / Rear:</strong> <span className="text-green-400">O(1)</span> — Xem giá trị ở hai đầu mà không xóa phần tử.</li>
    </ul>
    <p className="mt-2 text-slate-400 italic">Thường cài đặt bằng Circular Array để tối ưu không gian bộ nhớ. Được dùng làm nền tảng cho nhiều cấu trúc dữ liệu khác, thuật toán lập lịch công việc (Work-Stealing Algorithm)...</p>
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
    className={`flex-1 px-3 py-3 font-bold text-sm whitespace-nowrap transition-all border-b-2 ${
      isActive
        ? 'border-teal-500 text-teal-400 bg-slate-900/50'
        : 'border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-900/20'
    } disabled:opacity-50 disabled:cursor-not-allowed`}
  >
    {name}
  </button>
);

export default function DequePage() {
  return (
    <Suspense fallback={<div className="text-white text-center p-10">Loading...</div>}>
      <DequeVisualizer />
    </Suspense>
  );
}

function DequeVisualizer() {
  const [arrayData, setArrayData] = useState<ArrayNode[]>(() => createEmptyDeque(MAX_CAPACITY));
  const [front, setFront] = useState(-1);
  const [rear, setRear] = useState(-1);

  const [timeline, setTimeline] = useState<DSAnimationStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const [activeTab, setActiveTab] = useState<DequeTab>('INS_REAR');
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);
  const [activeCode, setActiveCode] = useState(dequeSnippets.INSERT_REAR);

  const [valInput, setValInput] = useState("10");
  const [inputError, setInputError] = useState<string | null>(null);

  const reset = useCallback(() => {
    setArrayData(createEmptyDeque(MAX_CAPACITY));
    setFront(-1);
    setRear(-1);
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
    setInputError(null);
  }, []);

  const runAnimation = (generator: Generator<DSAnimationStep>) => {
    const steps: DSAnimationStep[] = [];
    for (const step of generator) steps.push(step);
    if (steps.length === 0) return;
    setInputError(null);
    setTimeline(steps);
    setCurrentStep(0);
    setIsAnimating(true);
  };

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (isAnimating && currentStep < timeline.length - 1) {
      timer = setTimeout(() => setCurrentStep((p) => p + 1), 600);
    } else if (isAnimating && currentStep === timeline.length - 1) {
      timer = setTimeout(() => {
        setIsAnimating(false);
        const lastStep = timeline[timeline.length - 1];
        setArrayData(lastStep.arrayState);

        if (
          typeof lastStep.auxiliary?.front === 'number' &&
          typeof lastStep.auxiliary?.rear === 'number'
        ) {
          setFront(lastStep.auxiliary.front);
          setRear(lastStep.auxiliary.rear);
        }
      }, 500);
    }
    return () => {
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [isAnimating, currentStep, timeline]);

  const currentMainArr = isAnimating && timeline.length > 0 ? timeline[currentStep].arrayState : arrayData;
  const displayedFront =
    isAnimating && typeof timeline[currentStep]?.auxiliary?.front === 'number'
      ? timeline[currentStep].auxiliary.front
      : front;
  const displayedRear =
    isAnimating && typeof timeline[currentStep]?.auxiliary?.rear === 'number'
      ? timeline[currentStep].auxiliary.rear
      : rear;
  const currentMessage = inputError ?? timeline[currentStep]?.message ?? "Ready.";
  const isEmptyAlert = !inputError && timeline[currentStep]?.auxiliary?.isEmpty === true;

  const handleTabChange = (tab: DequeTab) => {
    if (isAnimating) return;
    setActiveTab(tab);
    setActiveCode(DEQUE_TAB_CODE[tab]);
    setInputError(null);
  };

  const handleInsertFront = () => {
    if (isAnimating) return;
    const parsed = parseValidInteger(valInput);
    if (parsed === null) {
      setInputError(`Invalid value! Enter an integer between ${DEQUE_MIN_VALUE} and ${DEQUE_MAX_VALUE}.`);
      return;
    }
    setActiveCode(dequeSnippets.INSERT_FRONT);
    runAnimation(generateDequeInsertFront(arrayData, parsed, front, rear, MAX_CAPACITY));
  };

  const handleInsertRear = () => {
    if (isAnimating) return;
    const parsed = parseValidInteger(valInput);
    if (parsed === null) {
      setInputError(`Invalid value! Enter an integer between ${DEQUE_MIN_VALUE} and ${DEQUE_MAX_VALUE}.`);
      return;
    }
    setActiveCode(dequeSnippets.INSERT_REAR);
    runAnimation(generateDequeInsertRear(arrayData, parsed, front, rear, MAX_CAPACITY));
  };

  const handleDeleteFront = () => {
    if (isAnimating) return;
    setActiveCode(dequeSnippets.DELETE_FRONT);
    runAnimation(generateDequeDeleteFront(arrayData, front, rear, MAX_CAPACITY));
  };

  const handleDeleteRear = () => {
    if (isAnimating) return;
    setActiveCode(dequeSnippets.DELETE_REAR);
    runAnimation(generateDequeDeleteRear(arrayData, front, rear, MAX_CAPACITY));
  };

  const handlePeekFront = () => {
    if (isAnimating) return;
    setActiveCode(dequeSnippets.PEEK_FRONT);
    runAnimation(generateDequePeekFront(arrayData, front, rear));
  };

  const handlePeekRear = () => {
    if (isAnimating) return;
    setActiveCode(dequeSnippets.PEEK_REAR);
    runAnimation(generateDequePeekRear(arrayData, front, rear));
  };

  return (
    <main className="flex min-h-screen flex-col items-center bg-slate-950 text-white p-4 md:p-8 relative font-sans">

      <AnimatePresence>
        {isTheoryOpen && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
            onClick={() => setIsTheoryOpen(false)}
          >
            <motion.div
              className="bg-slate-900 border border-slate-700 p-6 rounded-2xl w-full max-w-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-white">Deque Theory</h2>
                <button type="button" onClick={() => setIsTheoryOpen(false)}>
                  <X />
                </button>
              </div>
              <DequeTheory />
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
          className="p-2 bg-slate-800 rounded-full text-teal-400 hover:text-white"
        >
          <BookOpen size={20} />
        </button>
      </div>

      <h1 className="text-3xl font-extrabold mb-2 bg-linear-to-r from-teal-400 to-emerald-400 bg-clip-text text-transparent">
        Deque (Double Ended Queue)
      </h1>
      <p className="text-slate-500 mb-6 text-sm">Circular Array Implementation Visualization</p>

      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* LEFT: VISUAL + CONTROL */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 relative overflow-hidden flex flex-col items-center min-h-[350px] shadow-xl">
            <div className="w-full flex justify-between text-[10px] font-mono text-slate-500 mb-4 border-b border-slate-800 pb-2 uppercase tracking-wider">
              <span>
                Front: <strong className="text-teal-400">{displayedFront}</strong> | Rear:{' '}
                <strong className="text-emerald-400">{displayedRear}</strong>
              </span>
              <span>Capacity: <strong className="text-blue-400">{MAX_CAPACITY}</strong></span>
            </div>

            <div className="flex justify-center items-center w-full py-10 overflow-x-auto">
              <div className="flex items-center gap-2 p-4 border-t-4 border-b-4 border-slate-700 relative min-w-max bg-slate-950/30 rounded">
                <AnimatePresence mode="popLayout">
                  {currentMainArr.map((node, i) => (
                    <motion.div
                      layout
                      key={node.id}
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.2 }}
                      className="relative flex flex-col items-center"
                    >
                      {/* Mũi tên trỏ vào Front */}
                      {displayedFront !== -1 && i === displayedFront && (
                        <motion.div
                          initial={{ y: -20, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          className="absolute -top-10 flex flex-col items-center gap-1 text-teal-400 font-bold text-xs"
                        >
                          FRONT <span>⬇</span>
                        </motion.div>
                      )}
                      <ArrayBlock node={node} isActive={node.value !== null || node.state !== 'DEFAULT'} />
                      {/* Mũi tên trỏ vào Rear */}
                      {displayedRear !== -1 && i === displayedRear && (
                        <motion.div
                          initial={{ y: 20, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          className="absolute -bottom-10 flex flex-col items-center gap-1 text-emerald-400 font-bold text-xs"
                        >
                          <span>⬆</span> REAR
                        </motion.div>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* STATUS */}
          <div
            className={`bg-slate-900 border-l-4 ${
              inputError
                ? 'border-red-500'
                : isEmptyAlert
                  ? 'border-amber-500'
                  : 'border-teal-500'
            } p-4 rounded-r-xl shadow-lg flex items-center gap-3`}
          >
            <Activity
              size={18}
              className={
                inputError
                  ? 'text-red-400'
                  : isEmptyAlert
                    ? 'text-amber-400'
                    : 'text-teal-400'
              }
            />
            <p
              className={`font-mono text-sm ${
                inputError
                  ? 'text-red-300'
                  : isEmptyAlert
                    ? 'text-amber-200'
                    : 'text-slate-200'
              }`}
            >
              {currentMessage}
            </p>
          </div>

          {/* CONTROLS */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="flex flex-wrap bg-slate-950/50 border-b border-slate-800">
              <TabBtn name="Insert Front" isActive={activeTab === 'INS_FRONT'} disabled={isAnimating} onClick={() => handleTabChange('INS_FRONT')} />
              <TabBtn name="Insert Rear" isActive={activeTab === 'INS_REAR'} disabled={isAnimating} onClick={() => handleTabChange('INS_REAR')} />
              <TabBtn name="Delete Front" isActive={activeTab === 'DEL_FRONT'} disabled={isAnimating} onClick={() => handleTabChange('DEL_FRONT')} />
              <TabBtn name="Delete Rear" isActive={activeTab === 'DEL_REAR'} disabled={isAnimating} onClick={() => handleTabChange('DEL_REAR')} />
              <TabBtn name="Peek Front" isActive={activeTab === 'PEEK_FRONT'} disabled={isAnimating} onClick={() => handleTabChange('PEEK_FRONT')} />
              <TabBtn name="Peek Rear" isActive={activeTab === 'PEEK_REAR'} disabled={isAnimating} onClick={() => handleTabChange('PEEK_REAR')} />
            </div>
            <div className="p-6 bg-slate-900/50 flex flex-wrap items-center justify-center gap-4 min-h-[100px]">
              {activeTab === 'INS_FRONT' && (
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min={DEQUE_MIN_VALUE}
                    max={DEQUE_MAX_VALUE}
                    step={1}
                    value={valInput}
                    onChange={(e) => {
                      setValInput(e.target.value);
                      setInputError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !isAnimating) handleInsertFront();
                    }}
                    aria-label="Value to insert at front"
                    className="bg-slate-950 border border-slate-700 rounded px-3 py-2 w-24 text-center text-white"
                  />
                  <button
                    type="button"
                    onClick={handleInsertFront}
                    disabled={isAnimating}
                    className="px-4 py-2 bg-teal-600 hover:bg-teal-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded font-bold flex items-center gap-2"
                  >
                    <Plus size={18} /> Insert Front
                  </button>
                </div>
              )}
              {activeTab === 'INS_REAR' && (
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min={DEQUE_MIN_VALUE}
                    max={DEQUE_MAX_VALUE}
                    step={1}
                    value={valInput}
                    onChange={(e) => {
                      setValInput(e.target.value);
                      setInputError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !isAnimating) handleInsertRear();
                    }}
                    aria-label="Value to insert at rear"
                    className="bg-slate-950 border border-slate-700 rounded px-3 py-2 w-24 text-center text-white"
                  />
                  <button
                    type="button"
                    onClick={handleInsertRear}
                    disabled={isAnimating}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded font-bold flex items-center gap-2"
                  >
                    <Plus size={18} /> Insert Rear
                  </button>
                </div>
              )}
              {activeTab === 'DEL_FRONT' && (
                <button
                  type="button"
                  onClick={handleDeleteFront}
                  disabled={isAnimating}
                  className="px-6 py-2 bg-red-600 hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded font-bold flex items-center gap-2"
                >
                  <Minus size={18} /> Delete Front
                </button>
              )}
              {activeTab === 'DEL_REAR' && (
                <button
                  type="button"
                  onClick={handleDeleteRear}
                  disabled={isAnimating}
                  className="px-6 py-2 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded font-bold flex items-center gap-2"
                >
                  <Minus size={18} /> Delete Rear
                </button>
              )}
              {activeTab === 'PEEK_FRONT' && (
                <button
                  type="button"
                  onClick={handlePeekFront}
                  disabled={isAnimating}
                  className="px-6 py-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded font-bold flex items-center gap-2"
                >
                  <Eye size={18} /> Peek Front
                </button>
              )}
              {activeTab === 'PEEK_REAR' && (
                <button
                  type="button"
                  onClick={handlePeekRear}
                  disabled={isAnimating}
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded font-bold flex items-center gap-2"
                >
                  <Eye size={18} /> Peek Rear
                </button>
              )}
              <div className="h-8 w-px bg-slate-700 mx-4 hidden md:block"></div>
              <button type="button" onClick={reset} className="text-slate-500 hover:text-white text-sm">
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT: CODE */}
        <div className="lg:col-span-1">
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl sticky top-6">
            <div className="flex items-center gap-2 p-4 border-b border-slate-800 bg-slate-950">
              <Code2 size={18} className="text-teal-400" />
              <span className="font-bold text-slate-200">Pseudocode</span>
            </div>
            <div className="p-4 bg-[#1e1e1e] overflow-x-auto min-h-[400px]">
              <table className="w-full border-collapse font-mono text-xs md:text-sm">
                <tbody>
                  {activeCode.split('\n').map((line, i) => {
                    const isActive = isAnimating && timeline[currentStep]?.codeLine === i + 1;
                    return (
                      <tr key={i} className={`${isActive ? 'bg-yellow-500/20' : ''} transition-colors`}>
                        <td className="w-6 text-right pr-3 text-slate-600 border-r border-slate-700/50">{i + 1}</td>
                        <td className={`pl-3 whitespace-pre-wrap ${isActive ? 'text-yellow-100 font-bold' : 'text-green-400'}`}>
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
