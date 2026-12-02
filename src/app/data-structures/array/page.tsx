"use client";

import { useState, useEffect, useCallback, useRef, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { 
  Maximize2, Minimize2, Edit3, ArrowLeft, BookOpen, X, 
  Activity, List, ListOrdered, BarChart3, Calculator, Code2,
  LucideIcon
} from "lucide-react";
import Link from "next/link";
import ArrayBlock from "@/components/Visualization/Array/ArrayBlock";
import { ArrayNode, DSAnimationStep } from "@/lib/data-structures/types"; 
import { 
    createEmptyArray, createArrayFromInput, createPrefixArrayEmpty,
    generateInsertSteps, generateDeleteSteps, 
    generateSearchSteps, generateMinMaxSteps, generateUpdateSteps,
    generateSortedInsertSteps, generateBinarySearchSteps,
    generateBuildPrefixSumSteps, generatePrefixSumQuerySteps
} from "@/lib/data-structures/arrayLogic";
import { arrayCodeSnippets } from "@/lib/data-structures/codeSnippets";

const MAX_CAPACITY = 12;
const MIN_VALUE = -9999;
const MAX_VALUE = 9999;

type ArrayMode = 'UNSORTED' | 'SORTED' | 'RANGE';
type ArrayTab = 'CREATE' | 'SEARCH' | 'INSERT' | 'REMOVE' | 'UPDATE' | 'QUERY';

const parseStrictInt = (raw: string): number | null => {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  const num = Number(trimmed);
  return Number.isSafeInteger(num) ? num : null;
};

const getDefaultCodeForTab = (tab: ArrayTab, targetMode: ArrayMode): string => {
  if (targetMode === 'RANGE') return arrayCodeSnippets.RANGE_QUERY;
  switch (tab) {
    case 'SEARCH':
      return targetMode === 'SORTED' ? arrayCodeSnippets.SEARCH_BINARY : arrayCodeSnippets.SEARCH_LINEAR;
    case 'INSERT':
      return targetMode === 'SORTED' ? arrayCodeSnippets.INSERT_SORTED : arrayCodeSnippets.INSERT_INDEX;
    case 'REMOVE':
      return arrayCodeSnippets.DELETE_INDEX;
    case 'UPDATE':
      return arrayCodeSnippets.UPDATE;
    default:
      return "";
  }
};

// --- 1. THEORY CONTENT ---
const ArrayTheory = () => (
  <div className="space-y-6 text-slate-300 leading-relaxed text-sm md:text-base">
    <section>
      <h3 className="text-xl font-bold text-white mb-3 flex items-center gap-2">
        <List size={20} className="text-blue-400" /> 1. Mảng thường (Unsorted Array)
      </h3>
      <p className="mb-2">Là tập hợp các phần tử được lưu trữ liên tiếp trong bộ nhớ.</p>
      <ul className="list-disc pl-5 space-y-1 text-slate-400 marker:text-blue-500">
        <li><strong>Truy cập:</strong> O(1)</li>
        <li><strong>Chèn/Xóa:</strong> O(N) (trừ khi chèn/xóa cuối O(1))</li>
        <li><strong>Tìm kiếm:</strong> O(N)</li>
      </ul>
    </section>
    <div className="w-full h-px bg-slate-700/50 my-4"></div>
    <section>
      <h3 className="text-xl font-bold text-white mb-3 flex items-center gap-2">
        <ListOrdered size={20} className="text-purple-400" /> 2. Mảng đã sắp xếp (Sorted)
      </h3>
      <ul className="list-disc pl-5 space-y-1 text-slate-400 marker:text-purple-500">
        <li><strong>Tìm kiếm:</strong> Binary Search O(log N)</li>
        <li><strong>Chèn:</strong> O(N) (vẫn phải dịch chuyển)</li>
      </ul>
    </section>
  </div>
);

// --- COMPONENTS ---
const ModeBtn = ({
    name,
    icon: Icon,
    isActive,
    disabled,
    onClick,
}: {
    name: string;
    icon: LucideIcon;
    isActive: boolean;
    disabled?: boolean;
    onClick: () => void;
}) => (
    <button
        onClick={onClick}
        disabled={disabled}
        className={`flex items-center gap-2 px-4 md:px-6 py-3 rounded-t-lg font-bold text-xs md:text-sm transition-all border-t border-l border-r whitespace-nowrap disabled:opacity-50 disabled:pointer-events-none ${isActive ? 'bg-slate-900 border-slate-700 text-blue-400 translate-y-px z-10' : 'bg-slate-950 border-transparent text-slate-500 hover:text-slate-300'}`}
    >
        <Icon size={16} /> {name}
    </button>
);

const TabBtn = ({ name, isActive, onClick }: { name: string; isActive: boolean; onClick: () => void }) => (
    <button onClick={onClick} className={`flex-1 px-4 py-3 font-bold text-sm transition-all border-b-2 whitespace-nowrap ${isActive ? 'border-blue-500 text-blue-400 bg-slate-900/50' : 'border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-900/20'}`}>
        {name}
    </button>
);

export default function ArrayPage() {
    return (
        <Suspense fallback={<div className="text-white text-center p-10">Loading...</div>}>
            <ArrayVisualizer />
        </Suspense>
    );
}

function ArrayVisualizer() {
  const [arrayData, setArrayData] = useState<ArrayNode[]>([]);
  const [prefixData, setPrefixData] = useState<ArrayNode[]>([]);
  const [isMounted, setIsMounted] = useState(false);

  const [size, setSize] = useState(0);
  const [timeline, setTimeline] = useState<DSAnimationStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const [mode, setMode] = useState<ArrayMode>('UNSORTED');
  const [activeTab, setActiveTab] = useState<ArrayTab>('INSERT');
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);
  const [activeCode, setActiveCode] = useState(arrayCodeSnippets.INSERT_INDEX);

  const [valInput, setValInput] = useState("50");
  const [idxInput, setIdxInput] = useState("0");
  const [userInputArray, setUserInputArray] = useState("3, 1, 4, 1, 5, 9");
  const [rangeStart, setRangeStart] = useState("0");
  const [rangeEnd, setRangeEnd] = useState("2");

  const prefixTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearPrefixTimer = useCallback(() => {
    if (prefixTimerRef.current !== null) {
      clearTimeout(prefixTimerRef.current);
      prefixTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
      const initTimer = setTimeout(() => {
          setIsMounted(true);
          setArrayData(createEmptyArray(MAX_CAPACITY));
          setPrefixData(createPrefixArrayEmpty(MAX_CAPACITY));
      }, 0);
      return () => {
          clearTimeout(initTimer);
          clearPrefixTimer();
      };
  }, [clearPrefixTimer]);

  const runAnimation = useCallback((generator: Generator<DSAnimationStep>) => {
    const steps: DSAnimationStep[] = [];
    for (const step of generator) steps.push(step);
    if (steps.length === 0) return;
    setTimeline(steps);
    setCurrentStep(0);
    setIsAnimating(true);
  }, []);

  // --- HELPERS ---
  const resetWithData = useCallback((
      input: number[],
      forceSort: boolean = false,
      targetMode: ArrayMode = mode
  ) => {
      clearPrefixTimer();

      const validData = input.slice(0, MAX_CAPACITY);
      if (forceSort || targetMode === 'SORTED') validData.sort((a, b) => a - b);

      const newArray = createArrayFromInput(validData, MAX_CAPACITY);
      setArrayData(newArray);
      setPrefixData(createPrefixArrayEmpty(MAX_CAPACITY));
      setSize(validData.length);
      setTimeline([]);
      setCurrentStep(0);
      setIsAnimating(false);

      if (targetMode === 'RANGE' && validData.length > 0) {
          prefixTimerRef.current = setTimeout(() => {
              prefixTimerRef.current = null;
              runAnimation(generateBuildPrefixSumSteps(newArray, validData.length, MAX_CAPACITY));
          }, 100);
      }
  }, [clearPrefixTimer, mode, runAnimation]);

  const switchMode = (newMode: ArrayMode) => {
      if (isAnimating) return;
      clearPrefixTimer();
      setMode(newMode);

      const nextTab: ArrayTab = newMode === 'RANGE' ? 'QUERY' : 'INSERT';
      setActiveTab(nextTab);
      setActiveCode(getDefaultCodeForTab(nextTab, newMode));

      const currentValues = arrayData
          .slice(0, size)
          .map((n) => n.value)
          .filter((v): v is number => v !== null);
      resetWithData(currentValues, newMode === 'SORTED', newMode);
  };

  const handleTabChange = (tab: ArrayTab) => {
      setActiveTab(tab);
      if (!isAnimating) {
          setActiveCode(getDefaultCodeForTab(tab, mode));
      }
  };

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (isAnimating && currentStep < timeline.length - 1) {
        timer = setTimeout(() => setCurrentStep((p) => p + 1), 600);
    } else if (isAnimating && currentStep === timeline.length - 1) {
        const timeoutId = setTimeout(() => {
            setIsAnimating(false);
            const lastStep = timeline[timeline.length - 1];
            setArrayData(lastStep.arrayState);
            if (lastStep.secondArrayState) setPrefixData(lastStep.secondArrayState);
            const newSize = lastStep.arrayState.filter((n: ArrayNode) => n.value !== null).length;
            setSize(newSize);
        }, 500);
        return () => clearTimeout(timeoutId);
    }
    return () => clearTimeout(timer);
  }, [isAnimating, currentStep, timeline]);

  // --- VALIDATION HELPERS ---
  const parseValueInput = (): number | null => {
      const val = parseStrictInt(valInput);
      if (val === null || val < MIN_VALUE || val > MAX_VALUE) {
          alert(`Please enter an integer value between ${MIN_VALUE} and ${MAX_VALUE}.`);
          return null;
      }
      return val;
  };

  const parseIndexInput = (min: number, max: number): number | null => {
      const idx = parseStrictInt(idxInput);
      if (idx === null || idx < min || idx > max) {
          alert(`Invalid Index! Enter an integer between ${min} and ${max}.`);
          return null;
      }
      return idx;
  };

  // --- Handlers ---
  const handleCreateEmpty = () => {
      if (isAnimating) return;
      resetWithData([]);
  };

  const handleCreateRandom = () => {
      if (isAnimating) return;
      const len = Math.floor(Math.random() * (MAX_CAPACITY - 3)) + 3;
      const arr = Array.from({ length: len }, () => Math.floor(Math.random() * 20));
      resetWithData(arr);
  };

  const handleCreateUser = () => {
      if (isAnimating) return;
      const rawParts = userInputArray.split(',', MAX_CAPACITY);
      const arr: number[] = [];
      for (const rawPart of rawParts) {
          const trimmed = rawPart.trim();
          if (trimmed === '') continue;
          const parsed = parseStrictInt(trimmed);
          if (parsed === null || parsed < MIN_VALUE || parsed > MAX_VALUE) {
              alert(`Invalid value "${trimmed}". Please enter integers between ${MIN_VALUE} and ${MAX_VALUE}.`);
              return;
          }
          arr.push(parsed);
      }
      resetWithData(arr);
  };

  const handleSearch = () => {
      const val = parseValueInput();
      if (val === null) return;
      if (mode === 'SORTED') {
          setActiveCode(arrayCodeSnippets.SEARCH_BINARY);
          runAnimation(generateBinarySearchSteps(arrayData, val, size));
      } else {
          setActiveCode(arrayCodeSnippets.SEARCH_LINEAR);
          runAnimation(generateSearchSteps(arrayData, val, size));
      }
  };

  const handleFindMin = () => {
      setActiveCode(arrayCodeSnippets.FIND_MIN);
      runAnimation(generateMinMaxSteps(arrayData, size, 'MIN'));
  };

  const handleFindMax = () => {
      setActiveCode(arrayCodeSnippets.FIND_MAX);
      runAnimation(generateMinMaxSteps(arrayData, size, 'MAX'));
  };

  const handleInsert = (position: 'HEAD' | 'TAIL' | 'INDEX') => {
      if (size >= MAX_CAPACITY) return alert("Array is Full!");
      const val = parseValueInput();
      if (val === null) return;

      if (mode === 'SORTED') {
          setActiveCode(arrayCodeSnippets.INSERT_SORTED);
          runAnimation(generateSortedInsertSteps(arrayData, val, size, MAX_CAPACITY));
      } else {
          let idx: number;
          if (position === 'HEAD') {
              idx = 0;
              setActiveCode(arrayCodeSnippets.INSERT_HEAD);
          } else if (position === 'TAIL') {
              idx = size;
              setActiveCode(arrayCodeSnippets.INSERT_TAIL);
          } else {
              const parsedIdx = parseIndexInput(0, size);
              if (parsedIdx === null) return;
              idx = parsedIdx;
              setActiveCode(arrayCodeSnippets.INSERT_INDEX);
          }

          runAnimation(generateInsertSteps(arrayData, idx, val, size, MAX_CAPACITY, position));
      }
  };

  const handleRemove = (position: 'HEAD' | 'TAIL' | 'INDEX') => {
      if (size === 0) return alert("Array is Empty!");
      let idx: number;
      if (position === 'HEAD') {
          idx = 0;
      } else if (position === 'TAIL') {
          idx = size - 1;
      } else {
          const parsedIdx = parseIndexInput(0, size - 1);
          if (parsedIdx === null) return;
          idx = parsedIdx;
      }

      if (position === 'TAIL') setActiveCode(arrayCodeSnippets.DELETE_TAIL);
      else setActiveCode(arrayCodeSnippets.DELETE_INDEX);

      runAnimation(generateDeleteSteps(arrayData, idx, size, position === 'TAIL'));
  };

  const handleUpdate = () => {
      if (size === 0) return alert("Array is Empty!");
      const idx = parseIndexInput(0, size - 1);
      if (idx === null) return;
      const val = parseValueInput();
      if (val === null) return;

      setActiveCode(arrayCodeSnippets.UPDATE);
      runAnimation(generateUpdateSteps(arrayData, idx, val, size));
  };

  const handleRangeSum = () => {
      if (size === 0) return alert("Array is Empty!");
      const start = parseStrictInt(rangeStart);
      const end = parseStrictInt(rangeEnd);
      if (start === null || end === null || start < 0 || end >= size || start > end) {
          return alert(`Invalid Range! Enter integers 0 <= Start <= End <= ${size - 1}.`);
      }
      if (prefixData[end]?.value === null || (start > 0 && prefixData[start - 1]?.value === null)) {
          return alert("Prefix Sum array is not ready yet. Please wait for it to finish building.");
      }
      setActiveCode(arrayCodeSnippets.RANGE_QUERY);
      runAnimation(generatePrefixSumQuerySteps(arrayData, prefixData, start, end, size));
  };

  const currentMainArr = isAnimating && timeline.length > 0 ? timeline[currentStep].arrayState : arrayData;
  const currentPrefixArr = isAnimating && timeline.length > 0 && timeline[currentStep].secondArrayState
        ? timeline[currentStep].secondArrayState
        : prefixData;
  const currentMessage = timeline.length > 0 ? (timeline[currentStep]?.message ?? "Ready.") : "Ready.";
  const displaySize = currentMainArr.filter((n: ArrayNode) => n.value !== null).length;

  // Styles
  const btnPrimary = "px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded font-bold transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none flex items-center gap-2 justify-center";
  const btnSecondary = "px-4 py-2 bg-slate-800 border border-slate-700 hover:bg-slate-700 text-slate-200 rounded font-bold transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none flex items-center gap-2 justify-center";
  const inputField = "bg-slate-950 border border-slate-700 rounded px-3 py-2 font-mono text-white focus:outline-none focus:border-blue-500 text-center";
  const labelStyle = "text-xs text-slate-500 uppercase font-bold";

  if (!isMounted) {
      return <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-500 font-mono">Initializing Array Memory...</div>;
  }

  return (
    <main className="flex min-h-screen flex-col items-center bg-slate-950 text-white p-4 md:p-8 relative font-sans">

      <AnimatePresence>{isTheoryOpen && (<motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm" onClick={() => setIsTheoryOpen(false)}><motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-slate-900 border border-slate-700 p-0 rounded-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
          <div className="flex justify-between items-center p-6 border-b border-slate-800 bg-slate-950"><h2 className="text-2xl font-bold text-white flex items-center gap-2"><BookOpen className="text-blue-400" /> Theory</h2><button onClick={() => setIsTheoryOpen(false)}><X size={24} className="text-slate-400 hover:text-white" /></button></div>
          <div className="p-6 overflow-y-auto custom-scrollbar"><ArrayTheory /></div>
      </motion.div></motion.div>)}</AnimatePresence>

      <div className="w-full max-w-7xl mb-6 flex flex-col md:flex-row justify-between items-center gap-4">
        <Link href="/" className="flex items-center text-slate-400 hover:text-white gap-2"><ArrowLeft size={20} /> Dashboard</Link>
        <div className="flex gap-3">
            <button onClick={() => setIsTheoryOpen(true)} className="p-2 bg-slate-800 rounded-full text-blue-400 hover:text-white"><BookOpen size={20} /></button>
        </div>
      </div>

      <div className="w-full max-w-7xl flex overflow-x-auto border-b border-slate-800 mb-0 scrollbar-hide">
          <ModeBtn name="Array (Unsorted)" icon={List} isActive={mode === 'UNSORTED'} disabled={isAnimating} onClick={() => switchMode('UNSORTED')} />
          <ModeBtn name="Sorted Array" icon={ListOrdered} isActive={mode === 'SORTED'} disabled={isAnimating} onClick={() => switchMode('SORTED')} />
          <ModeBtn name="Range Query" icon={BarChart3} isActive={mode === 'RANGE'} disabled={isAnimating} onClick={() => switchMode('RANGE')} />
      </div>

      {/* --- MAIN LAYOUT GRID --- */}
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">

        {/* LEFT COLUMN: VISUAL + CONTROL */}
        <div className="lg:col-span-2 flex flex-col gap-6">
            {/* VISUALIZATION BOX */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 relative overflow-hidden flex flex-col items-center min-h-80 shadow-xl">
                <div className="w-full flex justify-between text-[10px] font-mono text-slate-500 mb-4 border-b border-slate-800 pb-2 uppercase tracking-wider">
                    <span>Mode: <strong className="text-yellow-400">{mode}</strong></span>
                    <span>Size: <strong className="text-blue-400">{displaySize}</strong>/{MAX_CAPACITY}</span>
                </div>

                <div className="mb-2 text-xs text-slate-400 font-bold uppercase tracking-widest w-full text-center">Original Array A</div>
                <div className="flex items-center justify-center gap-2 flex-wrap py-2">
                    <AnimatePresence mode="popLayout">
                        {currentMainArr.map((node) => (
                            <ArrayBlock key={node.id} node={node} isActive={node.value !== null || node.state !== 'DEFAULT'} />
                        ))}
                    </AnimatePresence>
                </div>

                {mode === 'RANGE' && (
                    <>
                        <div className="my-4 w-full border-t border-slate-800/50"></div>
                        <div className="mb-2 text-xs text-blue-400 font-bold uppercase tracking-widest w-full text-center">Prefix Sum Array P</div>
                        <div className="flex items-center justify-center gap-2 flex-wrap py-2">
                            <AnimatePresence mode="popLayout">
                                {currentPrefixArr.map((node: ArrayNode) => (
                                    <ArrayBlock key={node.id} node={node} isActive={node.value !== null} />
                                ))}
                            </AnimatePresence>
                        </div>
                    </>
                )}
            </div>

            {/* STATUS & CONTROL */}
            <div className="flex flex-col gap-4">
                <div className="bg-slate-900 border-l-4 border-blue-500 p-4 rounded-r-xl shadow-lg flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Activity size={18} className="text-blue-400" />
                        <p className="font-mono text-slate-200 text-sm">{currentMessage}</p>
                    </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                    <div className="flex bg-slate-950/50 border-b border-slate-800 overflow-x-auto scrollbar-hide">
                        {mode !== 'RANGE' ? (
                            <>
                                <TabBtn name="Create" isActive={activeTab === 'CREATE'} onClick={() => handleTabChange('CREATE')} />
                                <TabBtn name="Search" isActive={activeTab === 'SEARCH'} onClick={() => handleTabChange('SEARCH')} />
                                <TabBtn name="Insert" isActive={activeTab === 'INSERT'} onClick={() => handleTabChange('INSERT')} />
                                <TabBtn name="Remove" isActive={activeTab === 'REMOVE'} onClick={() => handleTabChange('REMOVE')} />
                                <TabBtn name="Update" isActive={activeTab === 'UPDATE'} onClick={() => handleTabChange('UPDATE')} />
                            </>
                        ) : (
                            <>
                                <TabBtn name="Create" isActive={activeTab === 'CREATE'} onClick={() => handleTabChange('CREATE')} />
                                <TabBtn name="Range Sum Query" isActive={activeTab === 'QUERY'} onClick={() => handleTabChange('QUERY')} />
                            </>
                        )}
                    </div>

                    <div className="p-6 min-h-30 flex items-center bg-slate-900/50">
                        {activeTab === 'CREATE' && (
                            <div className="flex flex-wrap gap-4 items-center w-full">
                                <button onClick={handleCreateEmpty} disabled={isAnimating} className={btnSecondary}>Empty</button>
                                <button onClick={handleCreateRandom} disabled={isAnimating} className={btnSecondary}>Random</button>
                                <div className="h-8 w-px bg-slate-700 mx-2 hidden md:block"></div>
                                <div className="flex gap-2 items-center flex-wrap">
                                    <input type="text" value={userInputArray} onChange={(e) => setUserInputArray(e.target.value)} className={`${inputField} w-48`} placeholder="3, 1, 4..." />
                                    <button onClick={handleCreateUser} disabled={isAnimating} className={btnPrimary}>User Defined</button>
                                </div>
                            </div>
                        )}
                        {activeTab === 'QUERY' && mode === 'RANGE' && (
                            <div className="flex flex-wrap gap-4 items-center w-full justify-center md:justify-start">
                                <div className="flex gap-2 items-center p-2 bg-slate-950 rounded-lg border border-slate-800">
                                    <label className={labelStyle}>Start i =</label>
                                    <input type="number" step={1} value={rangeStart} onChange={(e) => setRangeStart(e.target.value)} className={`${inputField} w-16`} />
                                </div>
                                <div className="flex gap-2 items-center p-2 bg-slate-950 rounded-lg border border-slate-800">
                                    <label className={labelStyle}>End j =</label>
                                    <input type="number" step={1} value={rangeEnd} onChange={(e) => setRangeEnd(e.target.value)} className={`${inputField} w-16`} />
                                </div>
                                <button onClick={handleRangeSum} disabled={isAnimating} className={btnPrimary}>
                                    <Calculator size={16} /> Range Sum O(1)
                                </button>
                            </div>
                        )}
                        {activeTab === 'SEARCH' && mode !== 'RANGE' && (
                            <div className="flex flex-wrap gap-4 items-center w-full justify-center md:justify-start">
                                <div className="flex gap-2 items-center">
                                    <label className={labelStyle}>Value v =</label>
                                    <input type="number" step={1} min={MIN_VALUE} max={MAX_VALUE} value={valInput} onChange={(e) => setValInput(e.target.value)} className={`${inputField} w-20`} />
                                    <button onClick={handleSearch} disabled={isAnimating} className={btnPrimary}>Go</button>
                                </div>
                                <div className="h-8 w-px bg-slate-700 mx-2 hidden md:block"></div>
                                <button onClick={handleFindMin} disabled={isAnimating} className={btnSecondary}><Minimize2 size={16} /> Min</button>
                                <button onClick={handleFindMax} disabled={isAnimating} className={btnSecondary}><Maximize2 size={16} /> Max</button>
                            </div>
                        )}
                        {activeTab === 'INSERT' && mode !== 'RANGE' && (
                            <div className="flex flex-wrap gap-4 items-center w-full justify-center md:justify-start">
                                <div className="flex gap-2 items-center p-2 bg-slate-950 rounded-lg border border-slate-800">
                                    <label className={labelStyle}>Value v =</label>
                                    <input type="number" step={1} min={MIN_VALUE} max={MAX_VALUE} value={valInput} onChange={(e) => setValInput(e.target.value)} className={`${inputField} w-20`} />
                                </div>
                                {mode === 'UNSORTED' ? (
                                    <>
                                        <button onClick={() => handleInsert('HEAD')} disabled={isAnimating} className={btnSecondary}>Head</button>
                                        <button onClick={() => handleInsert('TAIL')} disabled={isAnimating} className={btnSecondary}>Tail</button>
                                        <div className="flex gap-2 items-center p-2 bg-slate-950 rounded-lg border border-slate-800">
                                            <label className={labelStyle}>Index i =</label>
                                            <input type="number" step={1} value={idxInput} onChange={(e) => setIdxInput(e.target.value)} className={`${inputField} w-16`} />
                                            <button onClick={() => handleInsert('INDEX')} disabled={isAnimating} className={btnPrimary}>Insert at i</button>
                                        </div>
                                    </>
                                ) : (
                                    <button onClick={() => handleInsert('HEAD')} disabled={isAnimating} className={btnPrimary}>Sorted Insert (Auto)</button>
                                )}
                            </div>
                        )}
                        {activeTab === 'REMOVE' && mode !== 'RANGE' && (
                            <div className="flex flex-wrap gap-4 items-center w-full justify-center md:justify-start">
                                <button onClick={() => handleRemove('HEAD')} disabled={isAnimating} className={`${btnSecondary} text-red-400 border-red-900/30`}>Head</button>
                                <button onClick={() => handleRemove('TAIL')} disabled={isAnimating} className={`${btnSecondary} text-red-400 border-red-900/30`}>Tail</button>
                                <div className="flex gap-2 items-center p-2 bg-slate-950 rounded-lg border border-slate-800">
                                    <label className={labelStyle}>Index i =</label>
                                    <input type="number" step={1} value={idxInput} onChange={(e) => setIdxInput(e.target.value)} className={`${inputField} w-16`} />
                                    <button onClick={() => handleRemove('INDEX')} disabled={isAnimating} className={`${btnPrimary} bg-red-600 hover:bg-red-500`}>Remove at i</button>
                                </div>
                            </div>
                        )}
                        {activeTab === 'UPDATE' && mode !== 'RANGE' && (
                            <div className="flex flex-wrap gap-4 items-center w-full justify-center md:justify-start">
                                {mode === 'SORTED' ? (
                                    <p className="text-yellow-500 italic">Update restricted in Sorted Mode.</p>
                                ) : (
                                    <>
                                        <div className="flex gap-2 items-center p-2 bg-slate-950 rounded-lg border border-slate-800">
                                            <label className={labelStyle}>Index i =</label>
                                            <input type="number" step={1} value={idxInput} onChange={(e) => setIdxInput(e.target.value)} className={`${inputField} w-16`} />
                                        </div>
                                        <div className="flex gap-2 items-center p-2 bg-slate-950 rounded-lg border border-slate-800">
                                            <label className={labelStyle}>Value v =</label>
                                            <input type="number" step={1} min={MIN_VALUE} max={MAX_VALUE} value={valInput} onChange={(e) => setValInput(e.target.value)} className={`${inputField} w-20`} />
                                        </div>
                                        <button onClick={handleUpdate} disabled={isAnimating} className={btnPrimary}><Edit3 size={16} /> Update (O(1))</button>
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>

        {/* RIGHT COLUMN: CODE SNIPPET */}
        <div className="lg:col-span-1">
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl sticky top-6">
                <div className="flex items-center gap-2 p-4 border-b border-slate-800 bg-slate-950">
                    <Code2 size={18} className="text-purple-400" />
                    <span className="font-bold text-slate-200">Pseudocode</span>
                </div>
                <div className="p-4 bg-[#1e1e1e] overflow-x-auto min-h-100 font-mono text-xs md:text-sm">
                    {activeCode ? (
                        <table className="w-full border-collapse">
                            <tbody>
                                {activeCode.split('\n').map((line, i) => {
                                    const isActive = isAnimating && timeline[currentStep]?.codeLine === i + 1;

                                    return (
                                        <tr key={i} className={`${isActive ? 'bg-yellow-500/20' : ''} transition-colors duration-200`}>
                                            <td className="w-8 text-right pr-3 text-slate-600 select-none border-r border-slate-700/50 align-top">
                                                {i + 1}
                                            </td>
                                            <td className={`pl-3 align-top whitespace-pre-wrap ${isActive ? 'text-yellow-100 font-bold' : 'text-green-400'}`}>
                                                {line}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    ) : (
                        <div className="text-slate-500 italic p-2">{"// Select an action to see code..."}</div>
                    )}
                </div>
            </div>
        </div>

      </div>
    </main>
  );
}