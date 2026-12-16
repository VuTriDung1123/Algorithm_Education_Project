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
  PlusCircle,
  Sigma,
  Brackets,
  Shuffle,
  Binary,
  ArrowUpRight,
  ArrowDownLeft,
} from "lucide-react";
import Link from "next/link";
import { HankoSeal } from "@/components/JapaneseDecor";
import {
  ArrayNode,
  DSAnimationStep,
  MemoryState,
} from "@/lib/data-structures/types";
import {
  BitwiseInspectorState,
  DEFAULT_FENWICK_ARRAY,
  FENWICK_MAX_LEN,
  FENWICK_MAX_VAL,
  FENWICK_MIN_LEN,
  FENWICK_MIN_VAL,
  FenwickRangePhase,
  buildBitwiseInspector,
  createInitialFenwickState,
  generateFenwickBuild,
  generateFenwickPointAdd,
  generateFenwickPrefixSum,
  generateFenwickRangeSum,
  getResponsibilityRange,
  isValidFenwickValue,
  lowbit,
  parseFenwickArrayInput,
  validateFenwickIndex,
  validateFenwickRange,
} from "@/lib/data-structures/fenwickLogic";
import {
  FenwickCodeKey,
  fenwickSnippets,
} from "@/lib/data-structures/fenwickCode";

const MAX_STEPS = 500;

const isFenwickCodeKey = (value: unknown): value is FenwickCodeKey =>
  value === "BUILD" ||
  value === "UPDATE" ||
  value === "PREFIX_SUM" ||
  value === "RANGE_SUM";

const isRangePhase = (value: unknown): value is FenwickRangePhase =>
  value === "SUM_R" || value === "SUM_L_MINUS_1" || value === "SUBTRACT";

function isBitwiseInspector(value: unknown): value is BitwiseInspectorState {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.currentI === "number" &&
    typeof candidate.lsb === "number" &&
    typeof candidate.nextI === "number" &&
    (candidate.direction === "UP" || candidate.direction === "DOWN") &&
    typeof candidate.currentBinary === "string" &&
    typeof candidate.negBinary === "string" &&
    typeof candidate.lsbBinary === "string" &&
    typeof candidate.nextBinary === "string" &&
    typeof candidate.lsbBitPosFromRight === "number" &&
    typeof candidate.formula === "string" &&
    typeof candidate.outOfBoundsNext === "boolean"
  );
}

function parseStrictInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function getOriginalCellStyle(state: MemoryState, isPreviewTarget: boolean): string {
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
    return "bg-rose-900/60 border-rose-400/70 text-rose-200";
  }
  if (isPreviewTarget) {
    return "bg-slate-800 border-amber-400/70 text-amber-200";
  }
  return "bg-slate-800/90 border-slate-700 text-slate-100";
}

function getBitCellStyle(state: MemoryState, isActive: boolean): string {
  if (state === "FOUND") {
    return "bg-blue-600/90 border-blue-300 text-white ring-2 ring-blue-400/40";
  }
  if (state === "SHIFTING") {
    return "bg-purple-600/90 border-purple-300 text-white ring-2 ring-purple-400/40";
  }
  if (state === "SELECTED") {
    return "bg-amber-500 border-amber-300 text-slate-950 ring-2 ring-amber-400/50";
  }
  if (state === "ACCESS") {
    return "bg-emerald-700/80 border-emerald-400 text-emerald-50";
  }
  if (state === "DELETED") {
    return "bg-rose-900/50 border-rose-500 text-rose-200";
  }
  if (isActive) {
    return "bg-slate-800 border-amber-400 text-amber-200";
  }
  return "bg-slate-900/90 border-slate-700/90 text-slate-200";
}

function getSpanBarStyle(state: MemoryState, isActive: boolean): string {
  if (state === "FOUND") {
    return "bg-blue-600/85 border-blue-300 text-white shadow-md shadow-blue-500/25";
  }
  if (state === "SHIFTING") {
    return "bg-purple-600/85 border-purple-300 text-white shadow-md shadow-purple-500/25";
  }
  if (state === "SELECTED") {
    return "bg-amber-500/90 border-amber-200 text-slate-950 font-bold shadow-md shadow-amber-500/30";
  }
  if (state === "ACCESS") {
    return "bg-emerald-600/75 border-emerald-300/80 text-emerald-50";
  }
  if (isActive) {
    return "bg-amber-500/25 border-amber-400 text-amber-200";
  }
  return "bg-slate-800/75 border-slate-700/80 text-slate-300";
}

function HighlightedBinary({
  bits,
  highlightFromRight,
  accentClass = "bg-amber-400 text-slate-950 font-extrabold",
}: {
  bits: string;
  highlightFromRight: number;
  accentClass?: string;
}) {
  const len = bits.length;
  return (
    <span className="inline-flex items-center gap-0.5 font-mono">
      {bits.split("").map((bit, idx) => {
        const posFromRight = len - 1 - idx;
        const isHighlighted = highlightFromRight >= 0 && posFromRight === highlightFromRight;
        return (
          <span
            key={idx}
            className={`px-1 py-0.5 rounded text-[11px] leading-none ${
              isHighlighted
                ? accentClass
                : bit === "1"
                  ? "bg-slate-800 text-slate-100"
                  : "bg-slate-950/80 text-slate-500"
            }`}
          >
            {bit}
          </span>
        );
      })}
      <sub className="text-[9px] text-slate-500 ml-0.5">2</sub>
    </span>
  );
}

const FenwickTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong>Fenwick Tree</strong> hay <strong>Binary Indexed Tree (BIT)</strong> là cấu trúc dữ
      liệu đánh chỉ số từ <strong>1</strong> (<code className="text-amber-300">1..n</code>) cho
      phép tính <strong>tổng tiền tố (Prefix Sum)</strong>,{" "}
      <strong>tổng đoạn [L, R]</strong> và <strong>cập nhật điểm (Point Add)</strong> chỉ với{" "}
      <span className="text-emerald-400 font-semibold">O(n)</span> bộ nhớ và vài dòng code thao tác
      bit.
    </p>
    <ul className="list-disc pl-5 space-y-2">
      <li>
        <strong>Phép toán thần kỳ <code>i &amp; -i</code> (Least Significant Bit — LSB):</strong>{" "}
        Trong biểu diễn <strong>bù hai (Two&apos;s Complement)</strong>,{" "}
        <code className="text-amber-300">-i = ~i + 1</code> giữ nguyên bit <code>1</code> thấp nhất
        của <code>i</code> và đảo mọi bit cao hơn. Do đó{" "}
        <code className="text-amber-300">i &amp; -i</code> tách chính xác giá trị lũy thừa của 2
        ứng với bit <code>1</code> thấp nhất.
        <br />
        <span className="text-xs font-mono text-slate-400">
          Ví dụ: i = 6 (0110₂) → -6 = 1010₂ → 6 &amp; -6 = 0010₂ = 2.
        </span>
      </li>
      <li>
        <strong>Phạm vi phụ trách của mỗi ô <code>BIT[i]</code>:</strong> Mỗi phần tử{" "}
        <code>BIT[i]</code> lưu tổng của đúng <code>LSB(i) = i &amp; -i</code> phần tử kết thúc tại{" "}
        <code>i</code>, tức là đoạn{" "}
        <code className="text-amber-300">[i - (i &amp; -i) + 1 .. i]</code>. (Đó cũng là lý do BIT
        phải dùng chỉ số <strong>1-indexed</strong>: nếu <code>i = 0</code> thì{" "}
        <code>0 &amp; -0 = 0</code> gây lặp vô hạn).
      </li>
      <li>
        <strong>Point Add (<code>i += i &amp; -i</code>) — O(log n):</strong> Khi cộng{" "}
        <code>delta</code> vào <code>A[idx]</code>, ta nhảy lên lần lượt qua các nút cha phụ trách{" "}
        <code>idx</code> bằng <code>i += i &amp; -i</code> cho đến khi <code>i &gt; n</code>.
      </li>
      <li>
        <strong>Prefix Sum (<code>i -= i &amp; -i</code>) — O(log n):</strong> Cộng dồn{" "}
        <code>BIT[i]</code> rồi tắt bit <code>1</code> thấp nhất bằng <code>i -= i &amp; -i</code>{" "}
        để nhảy sang đoạn liền trước, cho tới khi <code>i == 0</code>.
      </li>
      <li>
        <strong>Range Sum [L, R] — O(log n):</strong> Vì phép cộng có tính nghịch đảo,{" "}
        <code className="text-amber-300">rangeSum(L, R) = prefixSum(R) - prefixSum(L - 1)</code>.
      </li>
      <li>
        <strong>Độ phức tạp:</strong> Bộ nhớ{" "}
        <span className="text-emerald-400 font-semibold">O(n)</span> (nhẹ hơn 4× so với Segment
        Tree), Build tuyến tính{" "}
        <span className="text-emerald-400 font-semibold">O(n)</span>, Update / Prefix Sum / Range
        Sum đều <span className="text-emerald-400 font-semibold">O(log n)</span>.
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
    className={`flex-1 min-w-[120px] px-3 py-3 font-bold text-xs sm:text-sm transition-all border-b-2 flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed ${
      isActive
        ? "border-amber-500 text-amber-400 bg-slate-900/60"
        : "border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-900/20"
    }`}
  >
    {icon}
    <span>{name}</span>
  </button>
);

export default function FenwickTreePage() {
  return (
    <Suspense fallback={<div className="text-white text-center p-10">Đang tải...</div>}>
      <FenwickVisualizer />
    </Suspense>
  );
}

function FenwickVisualizer() {
  const [baseArray, setBaseArray] = useState<number[]>(() => [...DEFAULT_FENWICK_ARRAY]);
  const [committedSnapshot, setCommittedSnapshot] = useState<{
    arrayState: ArrayNode[];
    secondArrayState: ArrayNode[];
    bitArray: number[];
  }>(() => createInitialFenwickState(DEFAULT_FENWICK_ARRAY));

  const [timeline, setTimeline] = useState<DSAnimationStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speed, setSpeed] = useState(750);

  const [activeTab, setActiveTab] = useState<FenwickCodeKey>("PREFIX_SUM");
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Inputs (all 1-indexed)
  const [arrayInput, setArrayInput] = useState(() => DEFAULT_FENWICK_ARRAY.join(", "));
  const [addIdxInput, setAddIdxInput] = useState("3");
  const [addDeltaInput, setAddDeltaInput] = useState("4");
  const [prefixIdxInput, setPrefixIdxInput] = useState("7");
  const [rangeLInput, setRangeLInput] = useState("3");
  const [rangeRInput, setRangeRInput] = useState("7");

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
    const defaultArr = [...DEFAULT_FENWICK_ARRAY];
    setBaseArray(defaultArr);
    setCommittedSnapshot(createInitialFenwickState(defaultArr));
    setArrayInput(defaultArr.join(", "));
    setAddIdxInput("3");
    setAddDeltaInput("4");
    setPrefixIdxInput("7");
    setRangeLInput("3");
    setRangeRInput("7");
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
    setValidationError(null);
  }, []);

  const handleTabChange = (tab: FenwickCodeKey) => {
    if (isAnimating) return;
    setActiveTab(tab);
    setTimeline([]);
    setCurrentStep(0);
    setValidationError(null);
  };

  const handleBuild = (autoPlay = true) => {
    if (isAnimating) return;
    const { values, error } = parseFenwickArrayInput(arrayInput);
    if (error || !values) {
      setValidationError(error ?? "Mảng không hợp lệ.");
      return;
    }
    setActiveTab("BUILD");
    setBaseArray(values);
    setCommittedSnapshot(createInitialFenwickState(values));

    const n = values.length;
    const curAdd = parseStrictInt(addIdxInput);
    if (curAdd === null || curAdd < 1 || curAdd > n) setAddIdxInput("1");
    const curPre = parseStrictInt(prefixIdxInput);
    if (curPre === null || curPre < 1 || curPre > n) setPrefixIdxInput(String(n));
    const curL = parseStrictInt(rangeLInput);
    const curR = parseStrictInt(rangeRInput);
    if (curL === null || curL < 1 || curL > n) setRangeLInput("1");
    if (curR === null || curR < 1 || curR > n) setRangeRInput(String(n));

    collectSteps(generateFenwickBuild(values), autoPlay);
  };

  const handleRandomArray = () => {
    if (isAnimating) return;
    const len = 8;
    const rand = Array.from({ length: len }, () => Math.floor(Math.random() * 17) - 5);
    setArrayInput(rand.join(", "));
    setValidationError(null);
  };

  const handleDefaultArray = () => {
    if (isAnimating) return;
    setArrayInput(DEFAULT_FENWICK_ARRAY.join(", "));
    setValidationError(null);
  };

  const handlePointAdd = (autoPlay = true) => {
    if (isAnimating) return;
    const idx = parseStrictInt(addIdxInput);
    const delta = parseStrictInt(addDeltaInput);
    if (idx === null) {
      setValidationError("Chỉ số idx phải là số nguyên hợp lệ.");
      return;
    }
    const idxErr = validateFenwickIndex(idx, baseArray.length);
    if (idxErr) {
      setValidationError(idxErr);
      return;
    }
    if (delta === null || !isValidFenwickValue(delta)) {
      setValidationError(
        `Giá trị delta phải là số nguyên trong đoạn [${FENWICK_MIN_VAL}, ${FENWICK_MAX_VAL}].`
      );
      return;
    }
    setActiveTab("UPDATE");
    const steps = collectSteps(generateFenwickPointAdd(baseArray, idx, delta), autoPlay);
    if (steps.length > 0 && !steps[steps.length - 1]?.auxiliary?.error) {
      const nextArr = [...baseArray];
      nextArr[idx - 1] += delta;
      setBaseArray(nextArr);
      setArrayInput(nextArr.join(", "));
      setCommittedSnapshot(createInitialFenwickState(nextArr));
    }
  };

  const handlePrefixSum = (autoPlay = true) => {
    if (isAnimating) return;
    const idx = parseStrictInt(prefixIdxInput);
    if (idx === null) {
      setValidationError("Chỉ số idx phải là số nguyên hợp lệ.");
      return;
    }
    const idxErr = validateFenwickIndex(idx, baseArray.length);
    if (idxErr) {
      setValidationError(idxErr);
      return;
    }
    setActiveTab("PREFIX_SUM");
    collectSteps(generateFenwickPrefixSum(baseArray, idx), autoPlay);
  };

  const handleRangeSum = (autoPlay = true) => {
    if (isAnimating) return;
    const ql = parseStrictInt(rangeLInput);
    const qr = parseStrictInt(rangeRInput);
    if (ql === null || qr === null) {
      setValidationError("L và R phải là số nguyên hợp lệ.");
      return;
    }
    const rangeErr = validateFenwickRange(ql, qr, baseArray.length);
    if (rangeErr) {
      setValidationError(rangeErr);
      return;
    }
    setActiveTab("RANGE_SUM");
    collectSteps(generateFenwickRangeSum(baseArray, ql, qr), autoPlay);
  };

  const triggerActiveOperation = (autoPlay: boolean) => {
    if (activeTab === "BUILD") handleBuild(autoPlay);
    else if (activeTab === "UPDATE") handlePointAdd(autoPlay);
    else if (activeTab === "PREFIX_SUM") handlePrefixSum(autoPlay);
    else handleRangeSum(autoPlay);
  };

  const handlePlayPause = () => {
    if (isAnimating) {
      setIsAnimating(false);
      return;
    }
    if (timeline.length === 0) {
      triggerActiveOperation(true);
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
      triggerActiveOperation(false);
      return;
    }
    if (currentStep < timeline.length - 1) {
      setCurrentStep((prev) => Math.min(timeline.length - 1, prev + 1));
    }
  };

  const activeStep = timeline.length > 0 ? timeline[currentStep] : undefined;
  const displayedA = activeStep?.arrayState ?? committedSnapshot.arrayState;
  const displayedBit = activeStep?.secondArrayState ?? committedSnapshot.secondArrayState;
  const n = displayedA.length;

  const currentMessage =
    validationError ??
    activeStep?.message ??
    "Sẵn sàng. Chọn Build, Point Add, Prefix Sum hoặc Range Sum [L, R] để quan sát phép toán bit i & -i.";

  const stepAux = activeStep?.auxiliary;
  const activeCodeKey: FenwickCodeKey = isFenwickCodeKey(stepAux?.code)
    ? stepAux.code
    : activeTab;
  const activeCodeSnippet = fenwickSnippets[activeCodeKey];

  const stepInspector = isBitwiseInspector(stepAux?.inspector)
    ? stepAux.inspector
    : null;

  // Build an interactive preview inspector when idle so learners immediately see i & -i in action
  const previewInspector: BitwiseInspectorState = (() => {
    if (stepInspector) return stepInspector;
    if (activeTab === "UPDATE") {
      const idx = parseStrictInt(addIdxInput);
      const validI = idx !== null && idx >= 1 && idx <= n ? idx : Math.min(3, n);
      return buildBitwiseInspector(validI, n, "UP");
    }
    if (activeTab === "PREFIX_SUM") {
      const idx = parseStrictInt(prefixIdxInput);
      const validI = idx !== null && idx >= 1 && idx <= n ? idx : Math.min(6, n);
      return buildBitwiseInspector(validI, n, "DOWN");
    }
    if (activeTab === "RANGE_SUM") {
      const qr = parseStrictInt(rangeRInput);
      const validI = qr !== null && qr >= 1 && qr <= n ? qr : Math.min(6, n);
      return buildBitwiseInspector(validI, n, "DOWN");
    }
    return buildBitwiseInspector(Math.min(6, n), n, "UP");
  })();

  const activeBitIndex =
    typeof stepAux?.activeBitIndex === "number" ? stepAux.activeBitIndex : null;
  const runningSum =
    typeof stepAux?.runningSum === "number" ? stepAux.runningSum : null;
  const finalResult =
    typeof stepAux?.finalResult === "number" ? stepAux.finalResult : null;
  const sumR = typeof stepAux?.sumR === "number" ? stepAux.sumR : null;
  const sumLMinus1 =
    typeof stepAux?.sumLMinus1 === "number" ? stepAux.sumLMinus1 : null;
  const rangePhase = isRangePhase(stepAux?.rangePhase) ? stepAux.rangePhase : null;
  const rawBounds = stepAux?.rangeBounds;
  const activeRangeBounds: [number, number] | null =
    Array.isArray(rawBounds) &&
    rawBounds.length === 2 &&
    typeof rawBounds[0] === "number" &&
    typeof rawBounds[1] === "number"
      ? [rawBounds[0], rawBounds[1]]
      : null;

  const visitedBitIndices = Array.isArray(stepAux?.visitedBitIndices)
    ? stepAux.visitedBitIndices.filter((x): x is number => typeof x === "number")
    : [];
  const visitedRIndices = Array.isArray(stepAux?.visitedRIndices)
    ? stepAux.visitedRIndices.filter((x): x is number => typeof x === "number")
    : [];
  const visitedLIndices = Array.isArray(stepAux?.visitedLIndices)
    ? stepAux.visitedLIndices.filter((x): x is number => typeof x === "number")
    : [];

  // Group responsibility spans by LSB power-of-2 layers (1, 2, 4, 8)
  const lsbLevels: number[] = [];
  for (let power = 1; power <= n; power *= 2) {
    lsbLevels.push(power);
  }

  const previewAddIdx = parseStrictInt(addIdxInput);
  const previewPrefixIdx = parseStrictInt(prefixIdxInput);
  const previewRangeL = parseStrictInt(rangeLInput);
  const previewRangeR = parseStrictInt(rangeRInput);

  const isCompleted = timeline.length > 0 && currentStep >= timeline.length - 1;
  const playButtonLabel = isAnimating
    ? "Tạm dừng"
    : timeline.length === 0
      ? "Chạy"
      : isCompleted
        ? "Phát lại"
        : "Tiếp tục";

  const gridMinWidth = Math.max(540, n * 70);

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
              className="bg-slate-900 border border-[#d4a359]/40 p-6 rounded-2xl w-full max-w-2xl shadow-2xl max-h-[85vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-4 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <HankoSeal kanji="指" title="Fenwick Tree" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0]">
                    Lý thuyết Fenwick Tree (Binary Indexed Tree)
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
              <FenwickTheory />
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
          aria-label="Mở lý thuyết Fenwick Tree"
        >
          <BookOpen size={18} />
          <span>Lý thuyết</span>
        </button>
      </div>

      {/* TITLE */}
      <div className="flex items-center gap-3 mb-1.5">
        <HankoSeal kanji="指" title="フェニック木" size="md" />
        <h1 className="text-3xl md:text-4xl font-extrabold bg-linear-to-r from-[#f4ece0] via-[#e9c987] to-amber-500 bg-clip-text text-transparent">
          Fenwick Tree (BIT)
        </h1>
      </div>
      <p className="text-slate-400 mb-6 text-sm text-center">
        Cây chỉ số nhị phân (フェニック木 · 1-indexed) — Bộ nhớ O(n) · Point Add, Prefix Sum &amp; Range Sum O(log n)
      </p>

      {/* MAIN GRID */}
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          {/* MAIN FENWICK VISUALIZATION CARD */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 md:p-5 flex flex-col gap-4 shadow-xl">
            {/* LIVE BITWISE MATH INSPECTOR PANEL */}
            <div className="w-full rounded-xl bg-slate-950/90 border border-[#d4a359]/30 p-4 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#e9c987] uppercase tracking-wider">
                  <Binary size={15} className="text-amber-400" />
                  <span>
                    Bitwise Inspector (i &amp; -i)
                    {stepInspector ? "" : " · Xem trước"}
                  </span>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border ${
                    previewInspector.direction === "UP"
                      ? "bg-purple-500/15 border-purple-400/50 text-purple-200"
                      : "bg-blue-500/15 border-blue-400/50 text-blue-200"
                  }`}
                >
                  {previewInspector.direction === "UP" ? (
                    <>
                      <ArrowUpRight size={13} />
                      Nhảy lên cha: i += i &amp; -i
                    </>
                  ) : (
                    <>
                      <ArrowDownLeft size={13} />
                      Nhảy về trước: i -= i &amp; -i
                    </>
                  )}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-xs">
                {/* BINARY BREAKDOWN */}
                <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">
                      i = <strong className="text-white">{previewInspector.currentI}</strong>
                    </span>
                    <HighlightedBinary
                      bits={previewInspector.currentBinary}
                      highlightFromRight={previewInspector.lsbBitPosFromRight}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">
                      -i <span className="text-[10px] text-slate-500">(bù hai)</span>
                    </span>
                    <HighlightedBinary
                      bits={previewInspector.negBinary}
                      highlightFromRight={previewInspector.lsbBitPosFromRight}
                      accentClass="bg-rose-500 text-white font-extrabold"
                    />
                  </div>
                  <div className="border-t border-slate-800 pt-1.5 flex items-center justify-between">
                    <span className="text-amber-300 font-bold">
                      LSB = i &amp; -i = {previewInspector.lsb}
                    </span>
                    <HighlightedBinary
                      bits={previewInspector.lsbBinary}
                      highlightFromRight={previewInspector.lsbBitPosFromRight}
                      accentClass="bg-emerald-500 text-slate-950 font-extrabold"
                    />
                  </div>
                </div>

                {/* JUMP FORMULA & LIVE READOUT */}
                <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-3 flex flex-col justify-between gap-2">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">
                      Công thức bước nhảy
                    </div>
                    <div className="text-sm font-bold text-amber-300">
                      {previewInspector.formula}
                    </div>
                    <div className="flex items-center justify-between mt-1.5 text-[11px] text-slate-400">
                      <span>
                        Tiếp theo:{" "}
                        <strong className="text-white">
                          {previewInspector.nextI} ({previewInspector.nextBinary}₂)
                        </strong>
                      </span>
                      {previewInspector.outOfBoundsNext && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px]">
                          {previewInspector.direction === "UP" ? `> n (${n}) · Dừng` : "= 0 · Dừng"}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* LIVE SUM / RANGE SUM READOUT */}
                  <div className="border-t border-slate-800 pt-2 flex flex-wrap items-center justify-between gap-2">
                    {activeRangeBounds ? (
                      <div className="w-full flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                        <span className="text-blue-300">
                          sum(1..{activeRangeBounds[1]}) ={" "}
                          <strong>{sumR ?? "..."}</strong>
                        </span>
                        <span className="text-purple-300">
                          sum(1..{activeRangeBounds[0] - 1}) ={" "}
                          <strong>{sumLMinus1 ?? "..."}</strong>
                        </span>
                        {finalResult !== null && (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 font-bold">
                            [{activeRangeBounds[0]}..{activeRangeBounds[1]}] = {finalResult}
                          </span>
                        )}
                      </div>
                    ) : runningSum !== null ? (
                      <div className="w-full flex flex-wrap items-center justify-between gap-2">
                        <span className="text-slate-400 text-[11px]">
                          Đã cộng:{" "}
                          {visitedBitIndices.length > 0
                            ? visitedBitIndices.map((k) => `BIT[${k}]`).join(" + ")
                            : "—"}
                        </span>
                        <span className="px-2.5 py-0.5 rounded bg-blue-500/20 border border-blue-400/50 text-blue-200 font-bold">
                          {finalResult !== null ? `Kết quả = ${finalResult}` : `Tổng tạm = ${runningSum}`}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[11px] text-slate-400">
                        Đoạn phụ trách của BIT[{previewInspector.currentI}]:{" "}
                        <strong className="text-amber-300">
                          [{getResponsibilityRange(previewInspector.currentI)[0]}..
                          {getResponsibilityRange(previewInspector.currentI)[1]}]
                        </strong>{" "}
                        (độ dài {previewInspector.lsb})
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* RANGE SUM BREAKDOWN CHIPS */}
              {activeRangeBounds && (visitedRIndices.length > 0 || visitedLIndices.length > 0) && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono pt-1 border-t border-slate-800/80">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-blue-300">
                      + prefixSum({activeRangeBounds[1]}):
                    </span>
                    {visitedRIndices.map((idx) => (
                      <span
                        key={`r-${idx}`}
                        className="px-1.5 py-0.5 rounded bg-blue-950 border border-blue-500/40 text-blue-200"
                      >
                        BIT[{idx}]
                      </span>
                    ))}
                  </div>
                  {activeRangeBounds[0] > 1 && visitedLIndices.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-purple-300">
                        − prefixSum({activeRangeBounds[0] - 1}):
                      </span>
                      {visitedLIndices.map((idx) => (
                        <span
                          key={`l-${idx}`}
                          className="px-1.5 py-0.5 rounded bg-purple-950 border border-purple-500/40 text-purple-200"
                        >
                          BIT[{idx}]
                        </span>
                      ))}
                    </div>
                  )}
                  {rangePhase && (
                    <span className="text-slate-500">
                      Pha:{" "}
                      <strong className="text-amber-300">
                        {rangePhase === "SUM_R"
                          ? `Tính prefixSum(${activeRangeBounds[1]})`
                          : rangePhase === "SUM_L_MINUS_1"
                            ? `Tính prefixSum(${activeRangeBounds[0] - 1})`
                            : "Lấy hiệu sumR − sum(L−1)"}
                      </strong>
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* ALIGNED 1-INDEXED GRID: A[1..n] + BIT[1..n] + RESPONSIBILITY SPAN BARS */}
            <div className="w-full overflow-x-auto pb-1">
              <div
                className="flex flex-col gap-4"
                style={{ minWidth: `${gridMinWidth}px` }}
              >
                {/* 1. ORIGINAL ARRAY A[1..n] */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold">
                      1. Mảng gốc A[1..{n}] (1-indexed)
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      Tổng toàn mảng = {displayedA.reduce((acc, item) => acc + (item.value ?? 0), 0)}
                    </span>
                  </div>
                  <div
                    className="grid gap-1.5"
                    style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
                  >
                    {displayedA.map((cell) => {
                      const isPreviewTarget =
                        timeline.length === 0 &&
                        ((activeTab === "UPDATE" && previewAddIdx === cell.index) ||
                          (activeTab === "PREFIX_SUM" &&
                            previewPrefixIdx !== null &&
                            cell.index <= previewPrefixIdx) ||
                          (activeTab === "RANGE_SUM" &&
                            previewRangeL !== null &&
                            previewRangeR !== null &&
                            previewRangeL <= previewRangeR &&
                            cell.index >= previewRangeL &&
                            cell.index <= previewRangeR));

                      return (
                        <motion.div
                          key={cell.id}
                          layout
                          className={`rounded-lg border-2 py-2 px-1 flex flex-col items-center justify-center shadow transition-colors ${getOriginalCellStyle(
                            cell.state,
                            isPreviewTarget
                          )}`}
                        >
                          <span className="text-[10px] font-mono opacity-70">
                            A[{cell.index}]
                          </span>
                          <span className="font-mono font-extrabold text-base leading-tight mt-0.5">
                            {cell.value}
                          </span>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>

                {/* 2. FENWICK TREE ARRAY BIT[1..n] */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-[#e9c987] font-bold">
                      2. Mảng Fenwick Tree BIT[1..{n}] (Nhị phân · LSB · Đoạn phụ trách)
                    </span>
                  </div>
                  <div
                    className="grid gap-1.5"
                    style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
                  >
                    {displayedBit.map((node) => {
                      const idx = node.index;
                      const lsbVal = lowbit(idx);
                      const [spanStart, spanEnd] = getResponsibilityRange(idx);
                      const binStr =
                        typeof node.auxiliary?.binary === "string"
                          ? node.auxiliary.binary
                          : idx.toString(2).padStart(4, "0");
                      const lsbPos =
                        typeof node.auxiliary?.lsbBitPosFromRight === "number"
                          ? node.auxiliary.lsbBitPosFromRight
                          : 0;
                      const isActive =
                        activeBitIndex === idx ||
                        (timeline.length === 0 && previewInspector.currentI === idx);

                      return (
                        <motion.div
                          key={node.id}
                          layout
                          className={`rounded-lg border-2 py-2 px-1 flex flex-col items-center gap-1 shadow transition-all ${getBitCellStyle(
                            node.state,
                            isActive
                          )}`}
                        >
                          <span className="text-[10px] font-mono opacity-75">
                            BIT[{idx}]
                          </span>
                          <span className="font-mono font-extrabold text-base leading-none">
                            {node.value}
                          </span>
                          <div className="scale-90 origin-center">
                            <HighlightedBinary
                              bits={binStr}
                              highlightFromRight={lsbPos}
                              accentClass={
                                node.state === "SELECTED"
                                  ? "bg-slate-950 text-amber-300 font-extrabold"
                                  : "bg-amber-400 text-slate-950 font-extrabold"
                              }
                            />
                          </div>
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-black/30 leading-none">
                            LSB={lsbVal} · [{spanStart}..{spanEnd}]
                          </span>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>

                {/* 3. VISUALLY ALIGNED RESPONSIBILITY SPAN BARS */}
                <div className="bg-slate-950/60 border border-slate-800/90 rounded-xl p-3">
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold">
                      3. Phạm vi phụ trách [i − (i &amp; -i) + 1 .. i] theo tầng LSB
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      Căn thẳng hàng trực tiếp với cột 1..{n}
                    </span>
                  </div>

                  <div className="flex flex-col gap-2">
                    {lsbLevels.map((level) => {
                      const nodesAtLevel = displayedBit.filter(
                        (node) => lowbit(node.index) === level
                      );
                      if (nodesAtLevel.length === 0) return null;

                      return (
                        <div key={`level-${level}`} className="flex flex-col gap-1">
                          <div
                            className="grid gap-1.5 items-center"
                            style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
                          >
                            {nodesAtLevel.map((node) => {
                              const idx = node.index;
                              const [spanStart, spanEnd] = getResponsibilityRange(idx);
                              const isActive =
                                activeBitIndex === idx ||
                                (timeline.length === 0 && previewInspector.currentI === idx);

                              return (
                                <motion.div
                                  key={`span-${idx}`}
                                  layout
                                  style={{
                                    gridColumn: `${spanStart} / ${spanEnd + 1}`,
                                  }}
                                  className={`h-8 rounded-md border px-2 flex items-center justify-between font-mono text-[11px] transition-all overflow-hidden ${getSpanBarStyle(
                                    node.state,
                                    isActive
                                  )}`}
                                  title={`BIT[${idx}] = ${node.value} phụ trách [${spanStart}..${spanEnd}] (LSB = ${level})`}
                                >
                                  <span className="truncate font-semibold">
                                    {level === 1 ? `[${idx}]` : `BIT[${idx}] [${spanStart}..${spanEnd}]`}
                                  </span>
                                  <span className="font-extrabold ml-1 shrink-0">
                                    {node.value}
                                  </span>
                                </motion.div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* LEGEND */}
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] font-mono text-slate-400 pt-1 border-t border-slate-800/80">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-blue-600 border border-blue-300 inline-block" />
                Đang cộng / Kết quả
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-purple-600 border border-purple-300 inline-block" />
                Đẩy cha / Trừ prefix(L−1)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-amber-500 border border-amber-300 inline-block" />
                Đang xét hiện tại
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-600 border border-emerald-300 inline-block" />
                Đã đi qua
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-rose-900 border border-rose-400 inline-block" />
                Phần bị trừ (1..L−1)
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
                name="Build"
                icon={<Hammer size={14} />}
                isActive={activeTab === "BUILD"}
                disabled={isAnimating}
                onClick={() => handleTabChange("BUILD")}
              />
              <TabBtn
                name="Point Add"
                icon={<PlusCircle size={14} />}
                isActive={activeTab === "UPDATE"}
                disabled={isAnimating}
                onClick={() => handleTabChange("UPDATE")}
              />
              <TabBtn
                name="Prefix Sum"
                icon={<Sigma size={14} />}
                isActive={activeTab === "PREFIX_SUM"}
                disabled={isAnimating}
                onClick={() => handleTabChange("PREFIX_SUM")}
              />
              <TabBtn
                name="Range Sum [L, R]"
                icon={<Brackets size={14} />}
                isActive={activeTab === "RANGE_SUM"}
                disabled={isAnimating}
                onClick={() => handleTabChange("RANGE_SUM")}
              />
            </div>

            <div className="p-5 bg-slate-900/50">
              {activeTab === "BUILD" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleBuild(true);
                  }}
                  className="flex flex-col gap-3"
                >
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <label className="flex items-center gap-2 text-xs font-mono text-slate-400">
                      <span className="font-bold text-slate-300 uppercase">
                        A[1..n] ({FENWICK_MIN_LEN}..{FENWICK_MAX_LEN})
                      </span>
                      <input
                        type="text"
                        value={arrayInput}
                        disabled={isAnimating}
                        onChange={(e) => {
                          setArrayInput(e.target.value);
                          setValidationError(null);
                        }}
                        placeholder="3, 2, -1, 6, 5, 4, -3, 3"
                        className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 w-64 sm:w-80 text-white font-mono text-sm disabled:opacity-50"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={isAnimating}
                      className="px-5 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-bold text-sm inline-flex items-center gap-2"
                    >
                      <Hammer size={15} />
                      <span>Build BIT</span>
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
                    Nhập {FENWICK_MIN_LEN}–{FENWICK_MAX_LEN} số nguyên trong đoạn [{FENWICK_MIN_VAL}, {FENWICK_MAX_VAL}], cách nhau bằng dấu phẩy.
                  </p>
                </form>
              )}

              {activeTab === "UPDATE" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handlePointAdd(true);
                  }}
                  className="flex flex-wrap items-center justify-center gap-4"
                >
                  <label className="flex items-center gap-2 text-xs font-mono">
                    <span className="text-slate-400 font-bold">idx (1..{n})</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={addIdxInput}
                      disabled={isAnimating}
                      onChange={(e) => {
                        setAddIdxInput(e.target.value);
                        setValidationError(null);
                      }}
                      className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 w-20 text-center text-white font-mono disabled:opacity-50"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs font-mono">
                    <span className="text-slate-400 font-bold">delta (±)</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={addDeltaInput}
                      disabled={isAnimating}
                      onChange={(e) => {
                        setAddDeltaInput(e.target.value);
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
                    <PlusCircle size={16} />
                    <span>Point Add (A[idx] += delta)</span>
                  </button>
                </form>
              )}

              {activeTab === "PREFIX_SUM" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handlePrefixSum(true);
                  }}
                  className="flex flex-wrap items-center justify-center gap-4"
                >
                  <label className="flex items-center gap-2 text-xs font-mono">
                    <span className="text-slate-400 font-bold">idx (1..{n})</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={prefixIdxInput}
                      disabled={isAnimating}
                      onChange={(e) => {
                        setPrefixIdxInput(e.target.value);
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
                    <Sigma size={16} />
                    <span>Tính Prefix Sum (1..idx)</span>
                  </button>
                </form>
              )}

              {activeTab === "RANGE_SUM" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleRangeSum(true);
                  }}
                  className="flex flex-wrap items-center justify-center gap-4"
                >
                  <label className="flex items-center gap-2 text-xs font-mono">
                    <span className="text-slate-400 font-bold">L (1..{n})</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={rangeLInput}
                      disabled={isAnimating}
                      onChange={(e) => {
                        setRangeLInput(e.target.value);
                        setValidationError(null);
                      }}
                      className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 w-20 text-center text-white font-mono disabled:opacity-50"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs font-mono">
                    <span className="text-slate-400 font-bold">R (1..{n})</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={rangeRInput}
                      disabled={isAnimating}
                      onChange={(e) => {
                        setRangeRInput(e.target.value);
                        setValidationError(null);
                      }}
                      className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 w-20 text-center text-white font-mono disabled:opacity-50"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={isAnimating}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-bold text-sm inline-flex items-center gap-2"
                  >
                    <Brackets size={16} />
                    <span>Tính Range Sum [L, R]</span>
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
