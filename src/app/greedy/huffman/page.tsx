"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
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
  Binary,
  GitMerge,
  Layers,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  ArrowDownWideNarrow,
} from "lucide-react";
import TreeView from "@/components/Visualization/Tree/TreeView";
import { HankoSeal, KintsugiDivider } from "@/components/JapaneseDecor";
import {
  HUFFMAN_MAX_DISTINCT,
  HUFFMAN_MAX_LENGTH,
  HUFFMAN_PRESETS,
  HuffmanPhase,
  HuffmanStep,
  generateHuffmanSteps,
  isPrefixFree,
  validateHuffmanInput,
} from "@/lib/greedy/huffmanLogic";
import { HUFFMAN_CODE_LINES } from "@/lib/greedy/huffmanCode";

const DEFAULT_TEXT = HUFFMAN_PRESETS[0];

const TOKEN_COLORS = [
  "bg-[#c93b32]/20 border-[#e05246]/50 text-[#f8b4ae]",
  "bg-[#d4a359]/20 border-[#e9c987]/50 text-[#fde68a]",
  "bg-[#4b73a1]/25 border-[#7aa5d2]/50 text-[#b6d4f5]",
  "bg-[#5d8f6b]/25 border-[#7bb386]/50 text-[#bce0c4]",
  "bg-[#9c5a7e]/25 border-[#d48ab2]/50 text-[#f0c2dc]",
  "bg-[#3f8a8c]/25 border-[#6fc2c4]/50 text-[#b6e8e9]",
  "bg-[#b86b35]/25 border-[#e29c64]/50 text-[#f7cca5]",
  "bg-[#6c60a8]/25 border-[#a599e0]/50 text-[#d5cef7]",
  "bg-emerald-900/35 border-emerald-500/45 text-emerald-200",
  "bg-amber-900/35 border-amber-500/45 text-amber-200",
] as const;

function phaseMeta(phase: HuffmanPhase): { label: string; stepTag: string } {
  switch (phase) {
    case "COUNT_FREQ":
      return { label: "Đếm tần suất ký tự", stepTag: "Pha 1/3" };
    case "BUILD_HEAP":
      return { label: "Khởi tạo Min-Heap", stepTag: "Pha 1/3" };
    case "EXTRACT_MIN":
      return { label: "Rút 2 nút nhỏ nhất", stepTag: "Pha 2/3" };
    case "MERGE":
      return { label: "Gộp nút vào cây Huffman", stepTag: "Pha 2/3" };
    case "GENERATE_CODES":
      return { label: "Sinh mã tiền tố (0/1)", stepTag: "Pha 3/3" };
    case "ENCODE":
      return { label: "Mã hóa chuỗi bit", stepTag: "Pha 3/3" };
    case "DONE":
      return { label: "Hoàn tất nén tối ưu", stepTag: "Hoàn tất" };
  }
}

const HuffmanTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong>Huffman Coding (Mã hóa Huffman)</strong> là thuật toán{" "}
      <strong>nén dữ liệu không mất tin (Lossless Compression)</strong> kinh điển dựa trên chiến
      lược <strong>Tham lam (Greedy)</strong> do David A. Huffman đề xuất năm 1952. Ý tưởng cốt lõi:
      gán <strong>mã nhị phân ngắn</strong> cho các ký tự xuất hiện nhiều và{" "}
      <strong>mã dài hơn</strong> cho các ký tự ít xuất hiện.
    </p>
    <ul className="list-disc pl-5 space-y-2">
      <li>
        <strong>Tính chất mã tiền tố (Prefix-Free Property):</strong> Không có mã nhị phân của bất
        kỳ ký tự nào là tiền tố (prefix) của mã ký tự khác, bởi vì mọi ký tự chỉ nằm ở{" "}
        <strong>nút lá</strong> của cây nhị phân Huffman. Nhờ vậy, luồng bit nén có thể giải mã
        duy nhất và tức thì mà không cần ký tự phân cách.
      </li>
      <li>
        <strong>3 giai đoạn hoạt động:</strong>
        <ol className="list-decimal pl-5 mt-1 space-y-1">
          <li>
            <strong>Đếm tần suất &amp; tạo Min-Heap:</strong> Mỗi ký tự phân biệt trở thành một nút
            lá với trọng số bằng tần suất xuất hiện.
          </li>
          <li>
            <strong>Gộp tham lam (Bottom-Up):</strong> Lặp lại việc rút 2 nút có tần suất nhỏ nhất
            từ Min-Heap, gộp thành nút cha có tần suất bằng tổng hai con (nhánh trái gắn{" "}
            <code className="text-[#e9c987]">0</code>, nhánh phải gắn{" "}
            <code className="text-[#e9c987]">1</code>), rồi đẩy lại vào Min-Heap cho tới khi còn 1
            cây duy nhất.
          </li>
          <li>
            <strong>Sinh bảng mã &amp; nén:</strong> Duyệt từ gốc tới từng nút lá để đọc chuỗi bit{" "}
            <code>0/1</code>. (Trường hợp đặc biệt chỉ có 1 ký tự duy nhất: gán mã{" "}
            <code className="text-[#e9c987]">&ldquo;0&rdquo;</code>).
          </li>
        </ol>
      </li>
      <li>
        <strong>Độ dài đường đi có trọng số (Weighted Path Length):</strong> Tổng số bit sau nén đúng
        bằng <code className="text-[#e9c987]">Σ f(c) × depth(c)</code> — và thuật toán Huffman đảm
        bảo giá trị này là <strong>nhỏ nhất có thể</strong> trong mọi bộ mã tiền tố nhị phân.
      </li>
      <li>
        <strong>Độ phức tạp:</strong> Thời gian{" "}
        <span className="text-emerald-400 font-semibold">O(n + k log k)</span> (với <code>n</code>{" "}
        là độ dài văn bản, <code>k</code> là số ký tự phân biệt), bộ nhớ{" "}
        <span className="text-amber-300 font-semibold">O(k)</span>.
      </li>
      <li>
        <strong>Ứng dụng thực tế:</strong> Chuẩn nén DEFLATE (ZIP, GZIP, PNG), nén entropy trong
        JPEG và MP3.
      </li>
    </ul>
  </div>
);

export default function HuffmanCodingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center">
          Đang tải mô phỏng Huffman Coding...
        </div>
      }
    >
      <HuffmanVisualizer />
    </Suspense>
  );
}

function HuffmanVisualizer() {
  const [textInput, setTextInput] = useState<string>(DEFAULT_TEXT);
  const [timeline, setTimeline] = useState<HuffmanStep[]>(() =>
    Array.from(generateHuffmanSteps(DEFAULT_TEXT))
  );
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(750);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isTheoryOpen, setIsTheoryOpen] = useState<boolean>(false);

  const buildTimelineForText = useCallback(
    (raw: string, autoPlay: boolean): boolean => {
      const { sanitized, error } = validateHuffmanInput(raw);
      if (error) {
        setValidationError(error);
        return false;
      }
      const steps = Array.from(generateHuffmanSteps(sanitized));
      if (steps.length === 0) return false;
      setValidationError(null);
      setTimeline(steps);
      setCurrentStep(0);
      setIsAnimating(autoPlay);
      return true;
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

  const handleRun = () => {
    buildTimelineForText(textInput, true);
  };

  const handleSelectPreset = (preset: string) => {
    setTextInput(preset);
    buildTimelineForText(preset, true);
  };

  const handleReset = () => {
    setIsAnimating(false);
    setValidationError(null);
    const { sanitized, error } = validateHuffmanInput(textInput);
    if (!error && sanitized.length > 0) {
      const steps = Array.from(generateHuffmanSteps(sanitized));
      setTimeline(steps);
      setCurrentStep(0);
    } else {
      setTextInput(DEFAULT_TEXT);
      setTimeline(Array.from(generateHuffmanSteps(DEFAULT_TEXT)));
      setCurrentStep(0);
    }
  };

  const handlePlayPause = () => {
    if (isAnimating) {
      setIsAnimating(false);
      return;
    }
    if (timeline.length === 0) {
      buildTimelineForText(textInput, true);
      return;
    }
    if (currentStep >= timeline.length - 1) {
      setCurrentStep(0);
    }
    setIsAnimating(true);
  };

  const handleStepBack = () => {
    if (timeline.length === 0 || currentStep <= 0) return;
    setIsAnimating(false);
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  const handleStepForward = () => {
    setIsAnimating(false);
    if (timeline.length === 0) {
      buildTimelineForText(textInput, false);
      return;
    }
    if (currentStep < timeline.length - 1) {
      setCurrentStep((prev) => Math.min(timeline.length - 1, prev + 1));
    }
  };

  const activeStep = timeline[currentStep] ?? timeline[0];
  const currentPhaseInfo = phaseMeta(activeStep.phase);

  // Compute live input metrics for validation feedback
  const trimmedInputChars = Array.from(textInput.trim());
  const distinctInputCount = new Set(trimmedInputChars).size;

  // Map each distinct char in current step to a consistent color index
  const charColorMap = new Map<string, string>();
  activeStep.frequencies.forEach((item, idx) => {
    charColorMap.set(item.char, TOKEN_COLORS[idx % TOKEN_COLORS.length]);
  });

  const codeStrings = activeStep.codeTable.map((entry) => entry.code);
  const allCodesPrefixFree =
    codeStrings.length > 0 && isPrefixFree(codeStrings);

  const isCompleted =
    timeline.length > 0 && currentStep >= timeline.length - 1;
  const playLabel = isAnimating
    ? "Tạm dừng"
    : isCompleted
      ? "Phát lại"
      : currentStep === 0
        ? "Chạy"
        : "Tiếp tục";

  const huffmanBarPercent =
    activeStep.originalBits > 0 && activeStep.huffmanBits > 0
      ? Math.max(
          4,
          Math.min(100, (activeStep.huffmanBits / activeStep.originalBits) * 100)
        )
      : 0;

  return (
    <main className="flex min-h-screen flex-col items-center bg-slate-950 text-slate-100 p-4 md:p-8 relative font-sans">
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
              className="jp-shoji-panel p-6 rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-4 border-b border-[#d4a359]/25 pb-3">
                <div className="flex items-center gap-2.5">
                  <HankoSeal kanji="符" title="Mã hóa Huffman" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0]">
                    Lý thuyết Huffman Coding (Nén tiền tố không mất tin)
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
              <HuffmanTheory />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TOP BAR */}
      <div className="w-full max-w-7xl mb-5 flex justify-between items-center">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900/90 border border-[#d4a359]/25 text-slate-300 hover:text-[#e9c987] hover:border-[#d4a359]/60 transition-colors text-sm"
        >
          <ArrowLeft size={17} />
          <span>Dashboard</span>
        </Link>
        <button
          type="button"
          onClick={() => setIsTheoryOpen(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900 border border-[#d4a359]/35 text-[#e9c987] hover:bg-slate-800 transition-colors text-sm font-medium"
        >
          <BookOpen size={17} />
          <span>Lý thuyết</span>
        </button>
      </div>

      {/* HEADER */}
      <div className="flex flex-col items-center text-center max-w-3xl mb-6">
        <div className="flex items-center gap-3 mb-1.5">
          <HankoSeal kanji="符" title="ハフマン符号" size="md" />
          <h1 className="text-3xl md:text-4xl font-bold bg-linear-to-r from-[#faf5ec] via-[#e9c987] to-[#d4a359] bg-clip-text text-transparent">
            Huffman Coding
          </h1>
        </div>
        <p className="text-slate-400 text-sm">
          Nén dữ liệu tiền tố không mất tin (ハフマン符号化) · Min-Heap Priority Queue &amp; Cây
          nhị phân tối ưu <span className="font-mono text-[#e9c987]">O(n + k log k)</span>
        </p>
        <KintsugiDivider className="w-48 mt-3" />
      </div>

      {/* MAIN GRID */}
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          {/* MIN-HEAP PRIORITY QUEUE + HUFFMAN TREE CANVAS */}
          <section className="jp-shoji-panel rounded-2xl p-4 md:p-5 flex flex-col gap-4 relative overflow-hidden">
            <span
              aria-hidden="true"
              className="absolute top-2.5 left-2.5 w-3.5 h-3.5 border-t border-l border-[#d4a359]/50"
            />
            <span
              aria-hidden="true"
              className="absolute top-2.5 right-2.5 w-3.5 h-3.5 border-t border-r border-[#d4a359]/50"
            />

            {/* PHASE HEADER */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GitMerge size={18} className="text-[#e9c987]" />
                <h2 className="text-base font-bold text-[#f4ece0]">
                  Min-Heap &amp; Cây Huffman trực quan
                </h2>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono">
                <span className="px-2.5 py-1 rounded-full bg-[#c93b32]/20 border border-[#e05246]/50 text-[#f8b4ae] font-bold">
                  {currentPhaseInfo.stepTag}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-slate-950/90 border border-[#d4a359]/35 text-[#e9c987]">
                  {currentPhaseInfo.label}
                </span>
              </div>
            </div>

            {/* LIVE MIN-HEAP PRIORITY QUEUE STRIP */}
            <div className="rounded-xl bg-slate-950/85 border border-slate-800 p-3 flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <span className="inline-flex items-center gap-1.5 text-slate-400 font-semibold uppercase tracking-wider">
                  <ArrowDownWideNarrow size={14} className="text-[#d4a359]" />
                  {activeStep.priorityQueue.length > 0
                    ? `Min-Heap Priority Queue (${activeStep.priorityQueue.length} gốc rừng sắp tăng dần)`
                    : activeStep.phase === "COUNT_FREQ"
                      ? `Bảng tần suất ký tự (${activeStep.frequencies.length} ký tự phân biệt)`
                      : "Min-Heap đã rút hết — Cây Huffman hoàn chỉnh"}
                </span>
                {activeStep.activePathBits.length > 0 && activeStep.activeChar !== null && (
                  <span className="px-2.5 py-0.5 rounded bg-blue-500/20 border border-blue-400/50 text-blue-200 font-bold">
                    Đường dẫn &lsquo;{activeStep.frequencies.find((f) => f.char === activeStep.activeChar)?.displayChar ?? activeStep.activeChar}&rsquo; → {activeStep.activePathBits}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 min-h-[42px]">
                {activeStep.priorityQueue.length > 0 ? (
                  activeStep.priorityQueue.map((item, idx) => {
                    const cardStyle =
                      item.state === "SELECTED"
                        ? "bg-amber-500/25 border-[#fde68a] text-[#fef08a] ring-2 ring-amber-400/50 scale-105"
                        : item.state === "MERGED"
                          ? "bg-blue-600/30 border-blue-400 text-blue-100 ring-2 ring-blue-400/40"
                          : item.isLeaf
                            ? "bg-slate-900 border-slate-700 text-slate-100"
                            : "bg-slate-900/90 border-[#d4a359]/40 text-[#e9c987]";

                    return (
                      <motion.div
                        key={item.id}
                        layout
                        transition={{ type: "spring", stiffness: 320, damping: 24 }}
                        className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs flex items-center gap-2 transition-colors ${cardStyle}`}
                      >
                        <span className="text-[10px] text-slate-400">#{idx + 1}</span>
                        <span className="font-bold">{item.label}</span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-950/90 text-[11px] font-bold text-[#e9c987]">
                          f:{item.freq}
                        </span>
                      </motion.div>
                    );
                  })
                ) : activeStep.phase === "COUNT_FREQ" ? (
                  activeStep.frequencies.map((freqItem) => (
                    <span
                      key={freqItem.char}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-[#d4a359]/30 font-mono text-xs flex items-center gap-2 text-slate-100"
                    >
                      <span className="font-bold text-[#e9c987]">
                        &lsquo;{freqItem.displayChar}&rsquo;
                      </span>
                      <span className="text-slate-400">×</span>
                      <span className="font-bold text-white">{freqItem.freq}</span>
                    </span>
                  ))
                ) : (
                  <span className="text-xs font-mono text-emerald-300 inline-flex items-center gap-1.5">
                    <CheckCircle2 size={14} />
                    Đã hoàn tất xây dựng cây từ Min-Heap · Đang duyệt mã tiền tố 0/1
                  </span>
                )}
              </div>
            </div>

            {/* LIVE TREEVIEW */}
            <div className="w-full rounded-xl bg-slate-950/60 border border-slate-800/90 px-2 pt-2 min-h-[380px] flex flex-col justify-center">
              {activeStep.treeNodes.length > 0 ? (
                <TreeView nodes={activeStep.treeNodes} containerHeight={390} />
              ) : (
                <div className="flex flex-col items-center justify-center text-center p-8 gap-3 min-h-[360px]">
                  <Sparkles size={28} className="text-[#d4a359]" />
                  <p className="text-sm text-slate-300 max-w-md">
                    Đã thống kê tần suất cho chuỗi{" "}
                    <code className="text-[#e9c987] font-bold">
                      &ldquo;{activeStep.inputText}&rdquo;
                    </code>
                    . Nhấn <strong>Chạy</strong> hoặc <strong>Tiến</strong> để đưa các nút lá vào
                    Min-Heap và gộp thành Cây Huffman.
                  </p>
                </div>
              )}
            </div>

            {/* TREE LEGEND */}
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] font-mono text-slate-400 pt-1 border-t border-slate-800/80">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-yellow-600 border border-yellow-400 inline-block" />
                Đang rút Min-Heap / Đường duyệt
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-blue-600 border border-blue-400 inline-block" />
                Nút cha vừa gộp / Lá sinh mã
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-purple-600 border border-purple-300 inline-block" />
                Con gắn nhánh 0 / 1
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-green-600 border border-green-400 inline-block" />
                Nút lá sẵn sàng / Hoàn tất
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded bg-slate-950 border border-[#d4a359]/50 text-[9px] text-[#e9c987] font-bold">
                  0 / 1
                </span>
                Nhãn cạnh bit
              </span>
            </div>
          </section>

          {/* PREFIX CODE TABLE & BITSTREAM COMPARISON CARD */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* PREFIX CODE TABLE */}
            <section className="jp-shoji-panel rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Binary size={17} className="text-[#e9c987]" />
                  <h2 className="text-sm font-bold text-[#f4ece0]">
                    Bảng mã tiền tố (Prefix Code Table)
                  </h2>
                </div>
                {allCodesPrefixFree && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/45 text-[10px] font-mono font-bold text-emerald-300">
                    <ShieldCheck size={12} />
                    Prefix-Free
                  </span>
                )}
              </div>

              {activeStep.codeTable.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs font-mono border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 text-left">
                        <th className="py-1.5 pr-2">Ký tự</th>
                        <th className="py-1.5 px-2 text-right">f</th>
                        <th className="py-1.5 px-2">Mã nhị phân</th>
                        <th className="py-1.5 pl-2 text-right">f × len</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeStep.codeTable.map((entry) => (
                        <tr
                          key={entry.char}
                          className={`border-b border-slate-800/60 transition-colors ${
                            entry.isActive
                              ? "bg-[#d4a359]/20 text-[#fef08a] font-bold"
                              : "text-slate-200"
                          }`}
                        >
                          <td className="py-1.5 pr-2">
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded bg-slate-950 border border-slate-700 font-bold text-[#e9c987]">
                              {entry.displayChar}
                            </span>
                          </td>
                          <td className="py-1.5 px-2 text-right text-slate-300">
                            {entry.freq}
                          </td>
                          <td className="py-1.5 px-2">
                            <span className="px-2 py-0.5 rounded bg-slate-950 border border-[#d4a359]/40 text-[#fde68a] tracking-wider">
                              {entry.code}
                            </span>
                          </td>
                          <td className="py-1.5 pl-2 text-right text-emerald-300">
                            {entry.totalBits}b
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="text-[#e9c987] font-bold">
                        <td className="pt-2" colSpan={3}>
                          Tổng độ dài trọng số (Σ f·l)
                        </td>
                        <td className="pt-2 text-right">
                          {activeStep.weightedPathLength}b
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center text-xs font-mono text-slate-500 italic py-6 text-center">
                  Bảng mã nhị phân sẽ xuất hiện ở Giai đoạn 3 sau khi gộp xong Cây Huffman.
                </div>
              )}
            </section>

            {/* BITSTREAM & COMPRESSION COMPARISON CARD */}
            <section className="jp-shoji-panel rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers size={17} className="text-[#e9c987]" />
                  <h2 className="text-sm font-bold text-[#f4ece0]">
                    Hiệu quả nén (ASCII vs Huffman)
                  </h2>
                </div>
                {activeStep.huffmanBits > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#d4a359]/20 border border-[#e9c987]/60 text-xs font-mono font-bold text-[#fef08a]">
                    -{activeStep.compressionRatio.toFixed(1)}%
                  </span>
                )}
              </div>

              {/* COMPARISON BARS */}
              <div className="space-y-2.5 text-xs font-mono">
                <div className="space-y-1">
                  <div className="flex justify-between text-slate-300">
                    <span>ASCII 8-bit cố định</span>
                    <span className="font-bold text-slate-100">
                      {activeStep.originalBits} bits
                    </span>
                  </div>
                  <div className="h-3.5 w-full rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                    <div className="h-full w-full bg-slate-600/80 rounded-full" />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-slate-300">
                    <span>Huffman nén không mất tin</span>
                    <span className="font-bold text-emerald-300">
                      {activeStep.huffmanBits > 0
                        ? `${activeStep.huffmanBits} bits`
                        : "Đang tính..."}
                    </span>
                  </div>
                  <div className="h-3.5 w-full rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                    <motion.div
                      initial={false}
                      animate={{ width: `${huffmanBarPercent}%` }}
                      transition={{ duration: 0.45, ease: "easeOut" }}
                      className="h-full bg-linear-to-r from-[#c93b32] via-[#d4a359] to-emerald-400 rounded-full"
                    />
                  </div>
                </div>
              </div>

              {/* ENCODED BITSTREAM TOKENS */}
              {activeStep.encodedTokens.length > 0 ? (
                <div className="flex flex-col gap-2 pt-2 border-t border-slate-800/80">
                  <span className="text-[11px] font-mono text-slate-400">
                    Chuỗi bit đã mã hóa ({activeStep.huffmanBits} bits):
                  </span>
                  <div className="flex flex-wrap gap-1 max-h-28 overflow-y-auto custom-scrollbar pr-1">
                    {activeStep.encodedTokens.map((tok) => {
                      const cls =
                        charColorMap.get(tok.char) ?? TOKEN_COLORS[0];
                      return (
                        <span
                          key={tok.index}
                          className={`inline-flex flex-col items-center px-1.5 py-0.5 rounded border font-mono leading-tight ${cls}`}
                        >
                          <span className="text-[10px] font-bold text-white">
                            {tok.displayChar}
                          </span>
                          <span className="text-[10px]">{tok.code}</span>
                        </span>
                      );
                    })}
                  </div>

                  <div className="rounded-lg bg-slate-950 border border-slate-800 p-2 font-mono text-[11px] text-[#e9c987] break-all max-h-16 overflow-y-auto custom-scrollbar">
                    {activeStep.encodedBits}
                  </div>

                  {activeStep.decodedText.length > 0 && (
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/35 text-emerald-300">
                      <span className="truncate">
                        Giải mã kiểm chứng: &ldquo;{activeStep.decodedText}&rdquo;
                      </span>
                      <span className="shrink-0 font-bold">
                        {activeStep.decodedText === activeStep.inputText
                          ? "✓ Khớp 100%"
                          : "✗ Sai lệch"}
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center text-xs font-mono text-slate-500 italic py-4 text-center border-t border-slate-800/70">
                  Luồng bit nén và kết quả giải mã kiểm chứng sẽ hiển thị sau khi sinh đủ bảng mã.
                </div>
              )}
            </section>
          </div>

          {/* STATUS MESSAGE */}
          <div
            className={`jp-shoji-panel border-l-4 p-4 rounded-r-xl flex items-center justify-between gap-3 ${
              validationError ? "border-l-[#e05246]" : "border-l-[#d4a359]"
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <Activity
                size={18}
                className={
                  validationError
                    ? "text-[#e05246] shrink-0"
                    : "text-[#e9c987] shrink-0"
                }
              />
              <p className="font-mono text-slate-200 text-sm break-words">
                {validationError ?? activeStep.message}
              </p>
            </div>
            <span className="text-xs font-mono text-slate-400 shrink-0 px-2.5 py-1 rounded bg-slate-950/90 border border-slate-800">
              Bước {timeline.length > 0 ? currentStep + 1 : 0} / {timeline.length}
            </span>
          </div>

          {/* PLAYBACK CONTROLS */}
          <div className="jp-shoji-panel rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePlayPause}
                className="px-4 py-2 rounded-lg bg-[#c93b32] hover:bg-[#e05246] text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-colors shadow"
              >
                {isAnimating ? <Pause size={15} /> : <Play size={15} />}
                <span>{playLabel}</span>
              </button>
              <button
                type="button"
                onClick={handleStepBack}
                disabled={timeline.length === 0 || currentStep <= 0}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                title="Lùi 1 bước"
              >
                <SkipBack size={15} />
                <span>Lùi</span>
              </button>
              <button
                type="button"
                onClick={handleStepForward}
                disabled={
                  timeline.length > 0 && currentStep >= timeline.length - 1
                }
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                title="Tiến 1 bước"
              >
                <span>Tiến</span>
                <SkipForward size={15} />
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs sm:text-sm inline-flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw size={15} />
                <span>Reset</span>
              </button>
            </div>

            <label className="flex items-center gap-2 text-xs font-mono text-slate-400">
              <span>Tốc độ:</span>
              <input
                type="range"
                min={150}
                max={1400}
                step={50}
                value={1550 - speed}
                onChange={(e) => setSpeed(1550 - Number(e.target.value))}
                className="w-24 accent-[#d4a359] cursor-pointer"
                aria-label="Tốc độ mô phỏng"
              />
              <span className="text-[#e9c987] w-14 text-right">{speed}ms</span>
            </label>
          </div>

          {/* INPUT & PRESETS */}
          <section className="jp-shoji-panel rounded-2xl p-5 flex flex-col gap-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleRun();
              }}
              className="flex flex-col gap-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <label
                  htmlFor="huffman-text-input"
                  className="text-slate-300 font-semibold"
                >
                  Chuỗi đầu vào (tối đa {HUFFMAN_MAX_LENGTH} ký tự, ≤{" "}
                  {HUFFMAN_MAX_DISTINCT} ký tự phân biệt)
                </label>
                <span
                  className={
                    distinctInputCount > HUFFMAN_MAX_DISTINCT
                      ? "text-[#e05246] font-bold"
                      : "text-slate-400"
                  }
                >
                  Độ dài: {trimmedInputChars.length}/{HUFFMAN_MAX_LENGTH} · Phân biệt:{" "}
                  {distinctInputCount}/{HUFFMAN_MAX_DISTINCT}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  id="huffman-text-input"
                  type="text"
                  maxLength={HUFFMAN_MAX_LENGTH}
                  value={textInput}
                  onChange={(e) => {
                    setTextInput(e.target.value);
                    setValidationError(null);
                  }}
                  placeholder="Nhập chuỗi (vd: ABRACADABRA hoặc AAAA)"
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-sm tracking-wide focus:outline-none focus:border-[#d4a359]"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#d4a359] hover:bg-[#e9c987] text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors shrink-0"
                >
                  <Play size={15} />
                  <span>Nén Huffman</span>
                </button>
              </div>
            </form>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/90">
              <span className="text-xs font-mono text-slate-400">
                Chuỗi mẫu nhanh:
              </span>
              {HUFFMAN_PRESETS.map((preset) => {
                const isSelected = activeStep.inputText === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                      isSelected
                        ? "bg-[#d4a359]/20 border-[#e9c987] text-[#fef08a] font-bold"
                        : "bg-slate-950/80 border-slate-800 text-slate-300 hover:border-[#d4a359]/50"
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => handleSelectPreset("AAAA")}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                  activeStep.inputText === "AAAA"
                    ? "bg-[#d4a359]/20 border-[#e9c987] text-[#fef08a] font-bold"
                    : "bg-slate-950/80 border-slate-800 text-slate-400 hover:border-[#d4a359]/50"
                }`}
                title="Kiểm thử biên 1 ký tự duy nhất"
              >
                AAAA (1 ký tự)
              </button>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: PSEUDOCODE */}
        <aside className="lg:col-span-1">
          <div className="jp-shoji-panel rounded-2xl overflow-hidden sticky top-6">
            <div className="flex items-center justify-between p-4 border-b border-[#d4a359]/20 bg-slate-950/90">
              <div className="flex items-center gap-2">
                <Code2 size={18} className="text-[#e9c987]" />
                <span className="font-bold text-[#f4ece0]">Mã giả đồng bộ</span>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#d4a359]/15 border border-[#d4a359]/40 text-[#e9c987]">
                Huffman
              </span>
            </div>

            <div className="p-4 bg-[#141012] overflow-x-auto">
              <table className="w-full border-collapse font-mono text-xs md:text-[13px]">
                <tbody>
                  {HUFFMAN_CODE_LINES.map((line, i) => {
                    const isActive =
                      timeline.length > 0 && activeStep.codeLine === i + 1;
                    return (
                      <tr
                        key={i}
                        className={`${
                          isActive ? "bg-[#d4a359]/20" : ""
                        } transition-colors`}
                      >
                        <td className="w-6 text-right pr-3 py-0.5 text-slate-600 border-r border-slate-800 select-none">
                          {i + 1}
                        </td>
                        <td
                          className={`pl-3 py-0.5 whitespace-pre ${
                            isActive
                              ? "text-[#fef08a] font-bold"
                              : "text-emerald-300/90"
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

            <div className="p-4 border-t border-[#d4a359]/20 bg-slate-950/75 text-xs space-y-2 text-slate-300">
              <div className="flex justify-between font-mono">
                <span className="text-slate-400">Thời gian (Time):</span>
                <span className="text-emerald-300 font-bold">O(n + k log k)</span>
              </div>
              <div className="flex justify-between font-mono">
                <span className="text-slate-400">Bộ nhớ (Space):</span>
                <span className="text-[#e9c987] font-bold">O(k)</span>
              </div>
              <p className="text-[11px] text-slate-400 pt-1 leading-relaxed border-t border-slate-800/80">
                Mọi ký tự chỉ nằm ở <strong>nút lá</strong> nên bộ mã luôn thỏa{" "}
                <code className="text-[#e9c987]">Prefix-Free</code> và đạt số bit nén
                nhỏ nhất có thể.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
