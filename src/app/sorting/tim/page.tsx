"use client";

import { useState, useEffect, useRef, Suspense, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play, Pause, StepForward, StepBack,
  ArrowLeft, SkipBack, SkipForward,
  ListRestart, CheckCircle2, Code2, Activity,
  Hash, ArrowRightLeft, Clock, Zap,
  Info, X, BookOpen,
  Volume2, VolumeX, Share2, Gamepad2, Trophy, ThumbsDown,
  ArrowRight, ArrowDown
} from "lucide-react";
import Link from "next/link";
import { generateTimSortTimeline } from "@/lib/algorithms/timSort";
import { AnimationStep } from "@/lib/algorithms/types";
import { timSortCode, Language } from "@/lib/algorithms/codeSnippets";
import {
  parseSafeIntegerArray,
  computeNormalizedBarHeight,
  copyToClipboardSafe,
} from "@/lib/algorithms/inputUtils";
import {
  playCompareSound,
  playSwapSound,
  playSuccessSound,
  playErrorSound,
  playNote,
  stopAllSounds,
} from "@/lib/sound";
import TimSortTiles from "@/components/Visualization/TimSortTiles";

// --- 1. CONFIG ---
const ARRAY_SIZE = 12;
const MIN_VALUE = 10;
const MAX_VALUE = 99;
const ANIMATION_SPEED_MIN = 10;
const ANIMATION_SPEED_MAX = 500;
const INPUT_OPTIONS = { min: -999, max: 999, maxLength: 20 };

const emptySubscribe = () => () => {};

// --- THEORY ---
const TimSortTheory = () => (
  <div className="space-y-6 text-slate-300 leading-relaxed">
    <div>
      <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
        <Info size={20} className="text-cyan-400" /> 1. What is Tim Sort?
      </h3>
      <p>
        <strong>Tim Sort</strong> is a hybrid stable sorting algorithm, derived from merge sort and insertion sort. It finds subsequences of the data that are already ordered (runs) and uses them to sort the remainder more efficiently.
      </p>
    </div>
    <div>
      <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
        <Activity size={20} className="text-yellow-400" /> 2. How it works
      </h3>
      <ul className="list-disc pl-5 space-y-2 marker:text-yellow-500">
        <li>Divide the array into small blocks called <strong>Runs</strong> (e.g., size 32 or 64).</li>
        <li>Sort each Run using <strong>Insertion Sort</strong>.</li>
        <li>Merge the sorted Runs using <strong>Merge Sort</strong> logic.</li>
      </ul>
    </div>
    <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700">
      <h3 className="text-white font-bold mb-2">Complexity</h3>
      <p className="text-green-400 font-mono">Best: O(n)</p>
      <p className="text-yellow-400 font-mono">Avg/Worst: O(n log n)</p>
      <p className="text-xs text-slate-500">Stable &amp; Adaptive.</p>
    </div>
  </div>
);

// --- HELPER FUNCTIONS ---
const generateRandomArray = (len = ARRAY_SIZE) =>
  Array.from({ length: len }, () => Math.floor(Math.random() * (MAX_VALUE - MIN_VALUE) + MIN_VALUE));
const generateSortedArray = (len = ARRAY_SIZE) => {
  const step = Math.floor((MAX_VALUE - MIN_VALUE) / len);
  return Array.from({ length: len }, (_, i) => MIN_VALUE + i * step);
};
const generateReverseSortedArray = (len = ARRAY_SIZE) => generateSortedArray(len).reverse();
const generateNearlySortedArray = (len = ARRAY_SIZE) => {
  const arr = generateSortedArray(len);
  for (let i = 0; i < 3; i++) {
    const i1 = Math.floor(Math.random() * len);
    const i2 = Math.floor(Math.random() * len);
    [arr[i1], arr[i2]] = [arr[i2], arr[i1]];
  }
  return arr;
};

export default function TimSortPage() {
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);
  if (!isClient) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        Loading...
      </div>
    );
  }
  return (
    <Suspense fallback={<div className="text-white text-center p-10">Loading...</div>}>
      <TimSortVisualizer />
    </Suspense>
  );
}

function TimSortVisualizer() {
  const searchParams = useSearchParams();
  const [initialArray, setInitialArray] = useState<number[]>(() => {
    const urlArr = searchParams.get("arr");
    const parsed = urlArr ? parseSafeIntegerArray(urlArr, INPUT_OPTIONS) : [];
    return parsed.length > 0 ? parsed : generateRandomArray();
  });
  const [timeline, setTimeline] = useState<AnimationStep[]>(() =>
    generateTimSortTimeline(initialArray)
  );
  const [userInput, setUserInput] = useState(() => initialArray.join(", "));
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(100);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [selectedLanguage, setSelectedLanguage] = useState<Language>("Pseudo");
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isPracticeMode, setIsPracticeMode] = useState(false);
  const [practiceScore, setPracticeScore] = useState(0);
  const [practiceFeedback, setPracticeFeedback] = useState<{
    type: "success" | "error";
    msg: string;
  } | null>(null);

  const startTimeRef = useRef<number | null>(null);
  const elapsedTimeRef = useRef(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const feedbackTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearPracticeFeedback = () => {
    if (feedbackTimeoutRef.current) {
      clearTimeout(feedbackTimeoutRef.current);
      feedbackTimeoutRef.current = null;
    }
    setPracticeFeedback(null);
  };

  const showPracticeFeedback = (
    feedback: { type: "success" | "error"; msg: string },
    durationMs = 800
  ) => {
    if (feedbackTimeoutRef.current) clearTimeout(feedbackTimeoutRef.current);
    setPracticeFeedback(feedback);
    feedbackTimeoutRef.current = setTimeout(() => {
      setPracticeFeedback(null);
      feedbackTimeoutRef.current = null;
    }, durationMs);
  };

  const loadNewArray = (newArr: number[]) => {
    const steps = generateTimSortTimeline(newArr);
    setInitialArray(newArr);
    setTimeline(steps);
    setCurrentStep(0);
    setIsPlaying(false);
    setElapsedTime(0);
    elapsedTimeRef.current = 0;
    startTimeRef.current = null;
    setUserInput(newArr.join(", "));
    setPracticeScore(0);
    clearPracticeFeedback();
  };

  useEffect(() => {
    const newUrl = `${window.location.pathname}?arr=${initialArray.join(",")}`;
    window.history.replaceState({ path: newUrl }, "", newUrl);
  }, [initialArray]);

  useEffect(() => {
    return () => {
      if (feedbackTimeoutRef.current) clearTimeout(feedbackTimeoutRef.current);
      stopAllSounds();
    };
  }, []);

  useEffect(() => {
    if (isMuted || currentStep === 0) return;
    const stepData = timeline[currentStep];
    if (!stepData) return;
    if (stepData.type === "COMPARE") {
      playCompareSound(stepData.variables.compareVal1 ?? 0);
    } else if (stepData.type === "SWAP" || stepData.type === "SHIFT") {
      playSwapSound();
    } else if (stepData.type === "OVERWRITE" || stepData.type === "INSERT") {
      playNote(600, "square", 0.05);
    } else if (stepData.type === "TIM_RUN_START" || stepData.type === "TIM_MERGE_START") {
      playNote(300, "triangle", 0.1);
    } else if (stepData.type === "SORTED" && currentStep === timeline.length - 1) {
      playSuccessSound();
    }
  }, [currentStep, isMuted, timeline]);

  useEffect(() => {
    let animationFrameId = 0;
    if (isPlaying && !isPracticeMode) {
      if (currentStep < timeline.length - 1) {
        timeoutRef.current = setTimeout(() => {
          const nextStep = currentStep + 1;
          setCurrentStep(nextStep);
          if (nextStep >= timeline.length - 1) {
            setIsPlaying(false);
          }
        }, speed);
        if (!startTimeRef.current) {
          startTimeRef.current = Date.now() - elapsedTimeRef.current * 1000;
        }
        const updateTimer = () => {
          if (startTimeRef.current) {
            const nextElapsed = (Date.now() - startTimeRef.current) / 1000;
            elapsedTimeRef.current = nextElapsed;
            setElapsedTime(nextElapsed);
            animationFrameId = requestAnimationFrame(updateTimer);
          }
        };
        animationFrameId = requestAnimationFrame(updateTimer);
      } else {
        timeoutRef.current = setTimeout(() => {
          setIsPlaying(false);
        }, 0);
      }
    } else {
      startTimeRef.current = null;
    }
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [isPlaying, speed, timeline.length, currentStep, isPracticeMode]);

  const handleRandomize = () => loadNewArray(generateRandomArray());
  const handleSorted = () => loadNewArray(generateSortedArray());
  const handleReverse = () => loadNewArray(generateReverseSortedArray());
  const handleNearlySorted = () => loadNewArray(generateNearlySortedArray());
  const handleUserSubmit = () => {
    const arr = parseSafeIntegerArray(userInput, INPUT_OPTIONS);
    if (arr.length > 0) loadNewArray(arr);
    else alert("Invalid input! Please enter comma-separated integers (-999 to 999).");
  };
  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (timeline.length <= 1) return;
    if (currentStep >= timeline.length - 1) {
      setCurrentStep(0);
      setElapsedTime(0);
      elapsedTimeRef.current = 0;
      startTimeRef.current = null;
    }
    setIsPlaying(true);
  };
  const handleStepForward = () => {
    setIsPlaying(false);
    if (currentStep < timeline.length - 1) setCurrentStep((c) => c + 1);
  };
  const handleStepBackward = () => {
    setIsPlaying(false);
    if (currentStep > 0) setCurrentStep((c) => c - 1);
  };
  const handleSkipStart = () => {
    setIsPlaying(false);
    setCurrentStep(0);
    setElapsedTime(0);
    elapsedTimeRef.current = 0;
    startTimeRef.current = null;
  };
  const handleSkipEnd = () => {
    setIsPlaying(false);
    setCurrentStep(Math.max(0, timeline.length - 1));
  };
  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    setIsPlaying(false);
    setCurrentStep(Number(e.target.value));
  };
  const handleShare = () => {
    copyToClipboardSafe(window.location.href).then((ok) =>
      alert(ok ? "Copied URL to clipboard!" : "Could not copy URL automatically.")
    );
  };
  const handlePracticeModeToggle = () => {
    setIsPracticeMode(!isPracticeMode);
    setIsPlaying(false);
    clearPracticeFeedback();
  };

  // --- PRACTICE LOGIC ---
  const handlePracticeDecision = (decision: "SHIFT" | "INSERT" | "LEFT" | "RIGHT") => {
    if (currentStep >= timeline.length - 1) {
      showPracticeFeedback({ type: "success", msg: "Finished!" });
      return;
    }

    const step = timeline[currentStep];
    if (
      step.type !== "COMPARE" ||
      step.variables.compareVal1 === undefined ||
      step.variables.compareVal2 === undefined
    ) {
      handleStepForward();
      return;
    }

    const isStepInsertion = step.variables.phase === "INSERTION";
    let isCorrect = false;

    if (isStepInsertion) {
      const valJ = step.variables.compareVal1;
      const key = step.variables.keyVal ?? step.variables.compareVal2;
      const shouldShift = valJ > key;
      if (decision === "SHIFT" && shouldShift) isCorrect = true;
      else if (decision === "INSERT" && !shouldShift) isCorrect = true;
    } else {
      const leftVal = step.variables.compareVal1;
      const rightVal = step.variables.compareVal2;
      if (decision === "LEFT" && leftVal <= rightVal) isCorrect = true;
      else if (decision === "RIGHT" && rightVal < leftVal) isCorrect = true;
    }

    if (isCorrect) {
      setPracticeScore((s) => s + 10);
      showPracticeFeedback({ type: "success", msg: "Correct!" });
      if (!isMuted) playSuccessSound();

      if (isStepInsertion) {
        const valJ = step.variables.compareVal1;
        const key = step.variables.keyVal ?? step.variables.compareVal2;
        if (
          valJ > key &&
          timeline[currentStep + 1]?.type === "SHIFT" &&
          currentStep + 2 < timeline.length
        ) {
          setCurrentStep((c) => c + 2);
        } else {
          handleStepForward();
        }
      } else {
        if (
          timeline[currentStep + 1]?.type === "OVERWRITE" &&
          currentStep + 2 < timeline.length
        ) {
          setCurrentStep((c) => c + 2);
        } else {
          handleStepForward();
        }
      }
    } else {
      setPracticeScore((s) => Math.max(0, s - 5));
      showPracticeFeedback({ type: "error", msg: "Wrong logic." });
      if (!isMuted) playErrorSound();
    }
  };

  const currentData = timeline[currentStep] || {
    arrayState: initialArray,
    indices: [],
    sortedIndices: [],
    type: null,
    message: "Ready...",
    variables: {},
    counts: { comparisons: 0, swaps: 0 },
  };
  const isFinished = timeline.length > 0 && currentStep >= timeline.length - 1;
  const phase = currentData.variables.phase;
  const isInsertionPhase = phase === "INSERTION";
  const isMergePhase = phase === "MERGE";
  const isCompareQuiz =
    currentData.type === "COMPARE" &&
    currentData.variables.compareVal1 !== undefined &&
    currentData.variables.compareVal2 !== undefined;

  // --- RENDER ---
  const getBarColor = (index: number) => {
    if (!timeline.length) return "bg-cyan-500";
    const { type, indices, variables, sortedIndices } = currentData;

    if (type === "SORTED" || sortedIndices.includes(index)) {
      return "bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.5)]";
    }
    if (variables.runStart !== undefined && variables.runEnd !== undefined) {
      if (index < variables.runStart || index > variables.runEnd) {
        return "bg-slate-800 opacity-30";
      }
    }
    if (variables.left !== undefined && variables.right !== undefined) {
      if (index < variables.left || index > variables.right) {
        return "bg-slate-800 opacity-30";
      }
    }

    if (indices.includes(index)) {
      if (type === "COMPARE") return "bg-yellow-400 shadow-[0_0_15px_rgba(250,204,21,0.6)]";
      if (type === "SHIFT" || type === "SWAP")
        return "bg-orange-500 shadow-[0_0_15px_rgba(249,115,22,0.6)]";
      if (type === "OVERWRITE" || type === "INSERT")
        return "bg-green-500 shadow-[0_0_15px_rgba(34,197,94,0.6)]";
    }
    return "bg-cyan-600";
  };

  const getActiveLine = () => {
    const snippet = timSortCode[selectedLanguage];
    if (!currentData.type || currentData.type === "INIT" || currentData.type === "SORTED") {
      return -1;
    }

    if (
      phase === "MERGE" ||
      currentData.type === "TIM_MERGE_START" ||
      currentData.type === "MERGE" ||
      currentData.type === "OVERWRITE"
    ) {
      if (currentData.type === "OVERWRITE") {
        return snippet.highlight.OVERWRITE ?? snippet.highlight.MERGE ?? -1;
      }
      return snippet.highlight.MERGE ?? -1;
    }

    if (phase === "INSERTION" || currentData.type === "TIM_RUN_START") {
      if (currentData.type === "INSERT") {
        return snippet.highlight.INSERT ?? snippet.highlight.COMPARE ?? -1;
      }
      if (currentData.type === "SHIFT") {
        return snippet.highlight.SHIFT ?? snippet.highlight.COMPARE ?? -1;
      }
      return snippet.highlight.COMPARE ?? -1;
    }

    if (currentData.type === "COMPARE") return snippet.highlight.COMPARE ?? -1;
    if (currentData.type === "SHIFT") return snippet.highlight.SHIFT ?? -1;
    if (currentData.type === "INSERT")
      return snippet.highlight.INSERT ?? snippet.highlight.COMPARE ?? -1;
    return -1;
  };

  const phaseLabel = isInsertionPhase ? "INSERTION" : isMergePhase ? "MERGE" : "-";
  const rangeLabel = isInsertionPhase
    ? `[${currentData.variables.runStart ?? "-"} - ${currentData.variables.runEnd ?? "-"}]`
    : isMergePhase
    ? `[${currentData.variables.left ?? "-"} - ${currentData.variables.right ?? "-"}]`
    : "-";

  return (
    <main className="flex min-h-screen flex-col items-center bg-slate-950 text-white p-4 md:p-8 relative">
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
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              className="bg-slate-900 border border-slate-700 w-full max-w-2xl max-h-[80vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center p-6 border-b border-slate-800 bg-slate-950">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                  <BookOpen className="text-purple-400" /> Theory: Tim Sort
                </h2>
                <button onClick={() => setIsTheoryOpen(false)}>
                  <X size={24} />
                </button>
              </div>
              <div className="p-6 overflow-y-auto custom-scrollbar">
                <TimSortTheory />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="w-full max-w-7xl mb-6 flex flex-col md:flex-row justify-between items-center gap-4">
        <Link href="/" className="flex items-center text-slate-400 hover:text-white gap-2">
          <ArrowLeft size={20} /> Dashboard
        </Link>
        <div className="flex items-center gap-3">
          <button onClick={() => setIsMuted(!isMuted)} className="p-2 bg-slate-800 rounded-full">
            {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
          </button>
          <button onClick={handleShare} className="p-2 bg-slate-800 rounded-full">
            <Share2 size={20} />
          </button>
          <button
            onClick={handlePracticeModeToggle}
            className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold transition-all ${
              isPracticeMode ? "bg-purple-600 text-white" : "bg-slate-800 text-slate-300"
            }`}
          >
            <Gamepad2 size={20} /> {isPracticeMode ? "Practice ON" : "Practice"}
          </button>
        </div>
      </div>

      <div className="flex justify-between items-center w-full max-w-7xl mb-6">
        <button
          onClick={() => setIsTheoryOpen(true)}
          className="group flex items-center gap-3 text-3xl font-bold bg-linear-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent"
        >
          Tim Sort Visualization{" "}
          <BookOpen className="text-slate-500 group-hover:text-purple-400" size={24} />
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 w-full max-w-7xl">
        <div className="xl:col-span-2 space-y-6">
          <div className="flex flex-col gap-4">
            {/* 1. BAR CHART */}
            <div className="flex items-end justify-center gap-2 h-64 w-full bg-slate-900/50 p-8 rounded-xl border border-slate-800 relative">
              <AnimatePresence>
                {practiceFeedback && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className={`absolute top-10 left-1/2 -translate-x-1/2 px-6 py-2 rounded-full font-bold shadow-xl z-20 ${
                      practiceFeedback.type === "success" ? "bg-green-500" : "bg-red-500"
                    }`}
                  >
                    {practiceFeedback.type === "success" ? (
                      <CheckCircle2 className="inline mr-2" />
                    ) : (
                      <ThumbsDown className="inline mr-2" />
                    )}
                    {practiceFeedback.msg}
                  </motion.div>
                )}
              </AnimatePresence>
              {currentData.arrayState.length > 0 ? (
                currentData.arrayState.map((value, index) => (
                  <div key={index} className="flex-1 max-w-10 flex flex-col items-center gap-2">
                    <motion.div
                      layout
                      transition={{ type: "spring", stiffness: 300, damping: 25 }}
                      style={{
                        height: `${computeNormalizedBarHeight(
                          value,
                          currentData.arrayState,
                          136,
                          16
                        )}px`,
                      }}
                      className={`w-full rounded-t-md relative ${getBarColor(index)}`}
                    >
                      <span className="absolute -top-7 left-1/2 -translate-x-1/2 text-[10px] font-bold text-white shadow-sm">
                        {value}
                      </span>
                    </motion.div>
                    <span className="text-[10px] text-slate-500 font-mono font-semibold">
                      {index}
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-slate-500">Initializing...</div>
              )}
            </div>

            {/* 2. TIM SORT TILES */}
            <div className="h-40 w-full">
              <TimSortTiles data={currentData} array={currentData.arrayState} />
            </div>
          </div>

          {/* CONTROL PANEL */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-6 relative overflow-hidden">
            {isPracticeMode ? (
              <div className="flex flex-col items-center justify-center space-y-4 py-2">
                {isFinished ? (
                  <div className="text-center">
                    <h3 className="text-2xl font-bold text-green-400">🎉 Finished!</h3>
                    <button
                      onClick={handleRandomize}
                      className="px-6 py-2 bg-slate-700 hover:bg-slate-600 mt-2 rounded"
                    >
                      Retry
                    </button>
                  </div>
                ) : (
                  <>
                    {isCompareQuiz ? (
                      isInsertionPhase ? (
                        <>
                          <div className="flex items-center gap-4 mb-2">
                            <span className="text-purple-400 font-bold uppercase text-sm">
                              Phase: Insertion
                            </span>
                            <span className="text-white">
                              Is{" "}
                              <span className="text-yellow-400 font-bold">
                                {currentData.variables.compareVal1}
                              </span>{" "}
                              &gt; Key (
                              <span className="text-purple-400 font-bold">
                                {currentData.variables.keyVal ?? currentData.variables.compareVal2}
                              </span>
                              )?
                            </span>
                          </div>
                          <div className="flex gap-4">
                            <button
                              onClick={() => handlePracticeDecision("SHIFT")}
                              className="px-6 py-4 bg-orange-600 hover:bg-orange-500 rounded-xl font-bold flex gap-2"
                            >
                              <ArrowRight /> YES (Shift)
                            </button>
                            <button
                              onClick={() => handlePracticeDecision("INSERT")}
                              className="px-6 py-4 bg-green-600 hover:bg-green-500 rounded-xl font-bold flex gap-2"
                            >
                              <ArrowDown /> NO (Insert)
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="flex items-center gap-4 mb-2">
                            <span className="text-blue-400 font-bold uppercase text-sm">
                              Phase: Merge
                            </span>
                            <span className="text-white">Compare Left vs Right. Smaller?</span>
                          </div>
                          <div className="flex gap-4">
                            <button
                              onClick={() => handlePracticeDecision("LEFT")}
                              className="px-6 py-4 bg-blue-600 hover:bg-blue-500 rounded-xl font-bold flex gap-2"
                            >
                              <ArrowLeft /> Left: {currentData.variables.compareVal1}
                            </button>
                            <button
                              onClick={() => handlePracticeDecision("RIGHT")}
                              className="px-6 py-4 bg-orange-600 hover:bg-orange-500 rounded-xl font-bold flex gap-2"
                            >
                              Right: {currentData.variables.compareVal2} <ArrowRight />
                            </button>
                          </div>
                        </>
                      )
                    ) : (
                      <div className="text-center">
                        <p className="text-slate-400 italic mb-2">{currentData.message}</p>
                        <button
                          onClick={handleStepForward}
                          className="px-4 py-2 bg-slate-700 rounded text-sm hover:bg-slate-600"
                        >
                          Next Step
                        </button>
                      </div>
                    )}
                  </>
                )}
                <div className="absolute top-4 right-6 flex items-center gap-2 bg-slate-950 px-4 py-2 rounded-full border border-purple-500/30">
                  <Trophy className="text-yellow-500" size={18} />
                  <span className="font-bold text-white">Score: {practiceScore}</span>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-col md:flex-row gap-4 justify-between border-b border-slate-800 pb-6">
                  <div className="flex gap-2 flex-wrap">
                    <button
                      onClick={handleRandomize}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded text-xs text-slate-300 flex items-center gap-2"
                    >
                      <ListRestart size={14} /> Random
                    </button>
                    <button
                      onClick={handleSorted}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded text-xs text-slate-300"
                    >
                      Sorted
                    </button>
                    <button
                      onClick={handleReverse}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded text-xs text-slate-300"
                    >
                      Reverse
                    </button>
                    <button
                      onClick={handleNearlySorted}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded text-xs text-slate-300"
                    >
                      Nearly Sorted
                    </button>
                  </div>
                  <div className="flex gap-2 w-full md:w-auto">
                    <input
                      type="text"
                      value={userInput}
                      onChange={(e) => setUserInput(e.target.value)}
                      className="flex-1 bg-slate-950 border border-slate-700 rounded px-3 py-1.5 text-xs"
                    />
                    <button
                      onClick={handleUserSubmit}
                      className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded text-xs font-bold"
                    >
                      Load
                    </button>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono uppercase">
                    <span>Step {currentStep}</span>
                    <span>Total {Math.max(0, timeline.length - 1)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max={Math.max(0, timeline.length - 1)}
                    value={currentStep}
                    onChange={handleScrub}
                    className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={handleSkipStart}
                        disabled={currentStep === 0}
                        className="p-2 text-slate-400 hover:text-white disabled:opacity-30"
                      >
                        <SkipBack size={20} />
                      </button>
                      <button
                        onClick={handleStepBackward}
                        disabled={currentStep === 0}
                        className="p-2 text-slate-400 hover:text-white disabled:opacity-30"
                      >
                        <StepBack size={20} />
                      </button>
                      <button
                        onClick={handleTogglePlay}
                        className={`w-10 h-10 flex items-center justify-center rounded-full shadow-lg ${
                          isPlaying ? "bg-yellow-500 text-black" : "bg-cyan-500 text-black"
                        }`}
                      >
                        {isPlaying ? <Pause size={18} /> : <Play size={18} />}
                      </button>
                      <button
                        onClick={handleStepForward}
                        disabled={currentStep >= timeline.length - 1}
                        className="p-2 text-slate-400 hover:text-white disabled:opacity-30"
                      >
                        <StepForward size={20} />
                      </button>
                      <button
                        onClick={handleSkipEnd}
                        disabled={currentStep >= timeline.length - 1}
                        className="p-2 text-slate-400 hover:text-white disabled:opacity-30"
                      >
                        <SkipForward size={20} />
                      </button>
                    </div>
                    <div className="flex items-center gap-3 bg-slate-950 px-3 py-2 rounded-lg border border-slate-800">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Speed</span>
                      <input
                        type="range"
                        min={ANIMATION_SPEED_MIN}
                        max={ANIMATION_SPEED_MAX}
                        value={ANIMATION_SPEED_MAX - speed + ANIMATION_SPEED_MIN}
                        onChange={(e) =>
                          setSpeed(
                            ANIMATION_SPEED_MAX - Number(e.target.value) + ANIMATION_SPEED_MIN
                          )
                        }
                        className="w-20 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-yellow-500"
                      />
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* STATUS LOG */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl flex flex-col md:flex-row gap-6">
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2 text-cyan-400 text-sm font-bold uppercase tracking-wider">
                <Activity size={16} /> Status Log
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 h-24 flex items-center overflow-y-auto">
                <p className="text-slate-300 text-sm font-mono leading-relaxed">
                  {currentData.message}
                </p>
              </div>
            </div>
            <div className="w-full md:w-64 space-y-2">
              <div className="flex items-center gap-2 text-purple-400 text-sm font-bold uppercase tracking-wider">
                Variables
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-slate-950 border border-slate-800 p-2 rounded flex justify-between items-center">
                  <span className="text-slate-500 font-mono text-xs">Phase</span>
                  <span className="text-white font-mono font-bold text-[10px]">{phaseLabel}</span>
                </div>
                <div className="bg-slate-950 border border-slate-800 p-2 rounded flex justify-between items-center">
                  <span className="text-slate-500 font-mono text-xs">Run/Range</span>
                  <span className="text-white font-mono font-bold text-[10px]">{rangeLabel}</span>
                </div>
                <div className="bg-slate-950 border border-slate-800 p-2 rounded flex justify-between items-center">
                  <span className="text-slate-500 font-mono text-xs">Val 1</span>
                  <span className="text-blue-400 font-mono font-bold">
                    {currentData.variables.compareVal1 ?? "-"}
                  </span>
                </div>
                <div className="bg-slate-950 border border-slate-800 p-2 rounded flex justify-between items-center">
                  <span className="text-slate-500 font-mono text-xs">Val 2</span>
                  <span className="text-orange-400 font-mono font-bold">
                    {currentData.variables.compareVal2 ?? "-"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="xl:col-span-1 flex flex-col gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl p-4 space-y-4">
            <div className="flex items-center gap-2 text-slate-200 font-bold pb-2 border-b border-slate-800">
              <Zap size={18} className="text-yellow-500" />
              <span>Statistics</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 bg-slate-950 border border-slate-800 p-3 rounded-lg flex items-center justify-between">
                <span className="text-slate-500 text-xs font-bold uppercase">Complexity</span>
                <span className="text-green-400 font-mono font-bold">O(n log n)</span>
              </div>
              <div className="bg-slate-950 border border-slate-800 p-3 rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <Hash size={14} className="text-blue-400" />
                  <span className="text-slate-500 text-[10px] font-bold uppercase">
                    Comparisons
                  </span>
                </div>
                <span className="text-2xl font-mono text-white">
                  {currentData.counts.comparisons}
                </span>
              </div>
              <div className="bg-slate-950 border border-slate-800 p-3 rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <ArrowRightLeft size={14} className="text-pink-400" />
                  <span className="text-slate-500 text-[10px] font-bold uppercase">Writes</span>
                </div>
                <span className="text-2xl font-mono text-white">{currentData.counts.swaps}</span>
              </div>
              <div className="col-span-2 bg-slate-950 border border-slate-800 p-3 rounded-lg flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock size={14} className="text-green-400" />
                  <span className="text-slate-500 text-[10px] font-bold uppercase">
                    Time Elapsed
                  </span>
                </div>
                <span className="text-green-400 font-mono font-bold">
                  {elapsedTime.toFixed(2)}s
                </span>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl flex flex-col flex-1 min-h-125">
            <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-950/50">
              <div className="flex items-center gap-2 text-slate-200 font-bold">
                <Code2 size={18} className="text-purple-400" />
                <span>Code Trace</span>
              </div>
              <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value as Language)}
                className="bg-slate-800 text-slate-200 text-xs rounded px-2 py-1 border border-slate-700 focus:outline-none focus:border-purple-500"
              >
                {Object.keys(timSortCode).map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1 p-4 overflow-auto bg-[#1e1e1e] font-mono text-xs md:text-sm relative">
              <table className="w-full border-collapse">
                <tbody>
                  {timSortCode[selectedLanguage].code.split("\n").map((line, i) => (
                    <tr
                      key={i}
                      className={`relative ${getActiveLine() === i ? "bg-yellow-500/20" : ""}`}
                    >
                      <td className="w-8 text-right pr-4 text-slate-600 select-none border-r border-slate-700/50 align-top">
                        {i + 1}
                      </td>
                      <td
                        className={`pl-4 align-top whitespace-pre-wrap ${
                          getActiveLine() === i ? "text-yellow-100 font-bold" : "text-slate-300"
                        }`}
                      >
                        {line}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
