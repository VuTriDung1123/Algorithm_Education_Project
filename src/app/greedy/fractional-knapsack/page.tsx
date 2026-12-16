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
  Plus,
  Trash2,
  Scale,
  Coins,
  Scissors,
  Sparkles,
  CheckCircle2,
  Ban,
  Package,
} from "lucide-react";
import { HankoSeal, KintsugiDivider } from "@/components/JapaneseDecor";
import {
  FRACTIONAL_KNAPSACK_LIMITS,
  FRACTIONAL_KNAPSACK_PRESETS,
  FractionalKnapsackItemState,
  FractionalKnapsackPhase,
  FractionalKnapsackPreset,
  FractionalKnapsackStep,
  KnapsackItemInput,
  createInitialFractionalKnapsackStep,
  formatDecimal,
  formatPercent,
  generateFractionalKnapsackSteps,
  validateFractionalKnapsackInput,
} from "@/lib/greedy/fractionalKnapsackLogic";
import { FRACTIONAL_KNAPSACK_CODE_LINES } from "@/lib/greedy/fractionalKnapsackCode";

interface EditableItemRow {
  id: string;
  name: string;
  weight: string;
  value: string;
  colorIndex: number;
}

interface PaletteStyle {
  solidBg: string;
  segmentBg: string;
  border: string;
  swatch: string;
  text: string;
  stripeHex: string;
  stripeAccent: string;
}

// Traditional Japanese mineral pigment palette (Urushi / Kintsugi compatible)
const ITEM_PALETTE: readonly PaletteStyle[] = [
  {
    solidBg: "bg-[#c93b32]/20",
    segmentBg: "bg-[#c93b32]",
    border: "border-[#e05246]/60",
    swatch: "bg-[#c93b32]",
    text: "text-[#f8b4ae]",
    stripeHex: "#c93b32",
    stripeAccent: "#f59e0b",
  },
  {
    solidBg: "bg-[#d4a359]/20",
    segmentBg: "bg-[#c9923d]",
    border: "border-[#e9c987]/60",
    swatch: "bg-[#d4a359]",
    text: "text-[#f3d9a4]",
    stripeHex: "#c9923d",
    stripeAccent: "#fef08a",
  },
  {
    solidBg: "bg-[#4b73a1]/25",
    segmentBg: "bg-[#4b73a1]",
    border: "border-[#7aa5d2]/60",
    swatch: "bg-[#4b73a1]",
    text: "text-[#b6d4f5]",
    stripeHex: "#4b73a1",
    stripeAccent: "#93c5fd",
  },
  {
    solidBg: "bg-[#5d8f6b]/25",
    segmentBg: "bg-[#4e825d]",
    border: "border-[#7bb386]/60",
    swatch: "bg-[#5d8f6b]",
    text: "text-[#bce0c4]",
    stripeHex: "#4e825d",
    stripeAccent: "#86efac",
  },
  {
    solidBg: "bg-[#9c5a7e]/25",
    segmentBg: "bg-[#9c5a7e]",
    border: "border-[#d48ab2]/60",
    swatch: "bg-[#9c5a7e]",
    text: "text-[#f0c2dc]",
    stripeHex: "#9c5a7e",
    stripeAccent: "#f9a8d4",
  },
  {
    solidBg: "bg-[#3f8a8c]/25",
    segmentBg: "bg-[#3b8082]",
    border: "border-[#6fc2c4]/60",
    swatch: "bg-[#3f8a8c]",
    text: "text-[#b6e8e9]",
    stripeHex: "#3b8082",
    stripeAccent: "#67e8f9",
  },
  {
    solidBg: "bg-[#b86b35]/25",
    segmentBg: "bg-[#b86b35]",
    border: "border-[#e29c64]/60",
    swatch: "bg-[#b86b35]",
    text: "text-[#f7cca5]",
    stripeHex: "#b86b35",
    stripeAccent: "#fdba74",
  },
  {
    solidBg: "bg-[#6c60a8]/25",
    segmentBg: "bg-[#6c60a8]",
    border: "border-[#a599e0]/60",
    swatch: "bg-[#6c60a8]",
    text: "text-[#d5cef7]",
    stripeHex: "#6c60a8",
    stripeAccent: "#c4b5fd",
  },
];

const DEFAULT_PRESET = FRACTIONAL_KNAPSACK_PRESETS[0];

const DEFAULT_NAMES = [
  "Vàng thỏi",
  "Ngọc bích",
  "Lụa tơ tằm",
  "Gốm sứ cổ",
  "Trầm hương",
  "Trà đạo",
  "Gấm vóc",
  "Bạc nén",
];

function getPalette(colorIndex: number): PaletteStyle {
  const safeIndex =
    ((colorIndex % ITEM_PALETTE.length) + ITEM_PALETTE.length) %
    ITEM_PALETTE.length;
  return ITEM_PALETTE[safeIndex];
}

function presetToEditableRows(
  preset: FractionalKnapsackPreset
): EditableItemRow[] {
  return preset.items.map((item, idx) => ({
    id: item.id,
    name: item.name,
    weight: String(item.weight),
    value: String(item.value),
    colorIndex: item.colorIndex ?? idx % ITEM_PALETTE.length,
  }));
}

function parseStrictInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  const num = Number(trimmed);
  return Number.isSafeInteger(num) ? num : null;
}

function phaseLabel(phase: FractionalKnapsackPhase): string {
  switch (phase) {
    case "INIT":
      return "Khởi tạo";
    case "COMPUTE_RATIO":
      return "Tính tỉ lệ v/w";
    case "SORT":
      return "Sắp xếp v/w ↓";
    case "PACKING":
      return "Đóng gói tham lam";
    case "DONE":
      return "Hoàn tất tối ưu";
  }
}

const FractionalKnapsackTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong>Fractional Knapsack (Cái túi phân số)</strong> là bài toán kinh điển minh họa cho
      chiến lược <strong>Tham lam (Greedy Algorithm)</strong>: cho một chiếc túi có sức chứa tối đa{" "}
      <code className="text-[#e9c987]">W</code> và tập <code className="text-[#e9c987]">n</code>{" "}
      vật phẩm có khối lượng <code className="text-[#e9c987]">wᵢ</code>, giá trị{" "}
      <code className="text-[#e9c987]">vᵢ</code>. Khác với bài toán 0/1 Knapsack, ta được phép{" "}
      <strong>chia nhỏ (cắt phân số)</strong> một vật phẩm để lấy tỷ lệ{" "}
      <code className="text-[#e9c987]">0 ≤ fᵢ ≤ 1</code>.
    </p>
    <ul className="list-disc pl-5 space-y-2">
      <li>
        <strong>Tiêu chí tham lam (Greedy Choice Property):</strong> Mật độ giá trị trên mỗi đơn vị
        khối lượng <code className="text-[#e9c987]">rᵢ = vᵢ / wᵢ</code> cho biết độ &ldquo;đáng
        giá&rdquo; của vật phẩm. Luôn chọn vật phẩm có tỉ lệ <code>v/w</code> cao nhất trước sẽ
        luôn dẫn tới nghiệm tối ưu toàn cục (chứng minh bằng <em>lập luận hoán đổi — Exchange
        Argument</em>).
      </li>
      <li>
        <strong>Quy trình 3 bước:</strong>
        <ol className="list-decimal pl-5 mt-1 space-y-1">
          <li>Tính tỉ lệ <code>ratio = value / weight</code> cho mọi vật phẩm.</li>
          <li>Sắp xếp danh sách vật phẩm theo thứ tự <code>ratio</code> giảm dần.</li>
          <li>
            Lần lượt lấy trọn (<code>100%</code>) các vật phẩm còn vừa sức chứa; khi gặp vật phẩm
            đầu tiên lớn hơn phần sức chứa còn lại <code>remaining</code>, cắt lấy đúng tỷ lệ{" "}
            <code>remaining / weight</code> cho đến khi túi đầy.
          </li>
        </ol>
      </li>
      <li>
        <strong>So sánh với 0/1 Knapsack:</strong> Bài toán 0/1 không cho phép cắt vật phẩm nên tham
        lam theo <code>v/w</code> có thể thất bại và cần Quy hoạch động{" "}
        <code className="text-amber-300">O(n · W)</code>. Ngược lại, Fractional Knapsack cho phép
        giải chính xác chỉ trong <span className="text-emerald-400 font-semibold">O(n log n)</span>{" "}
        (do bước sắp xếp) với bộ nhớ <span className="text-amber-300 font-semibold">O(n)</span>.
      </li>
      <li>
        <strong>Ứng dụng thực tế:</strong> Phân bổ băng thông mạng, nạp hàng hóa dạng rời (ngũ cốc,
        nhiên liệu, kim loại quý), tối ưu danh mục đầu tư có thể chia nhỏ cổ phần.
      </li>
    </ul>
  </div>
);

export default function FractionalKnapsackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center">
          Đang tải mô phỏng Cái túi phân số...
        </div>
      }
    >
      <FractionalKnapsackVisualizer />
    </Suspense>
  );
}

function FractionalKnapsackVisualizer() {
  const [activePresetId, setActivePresetId] = useState<string>(DEFAULT_PRESET.id);
  const [capacityInput, setCapacityInput] = useState<string>(
    String(DEFAULT_PRESET.capacity)
  );
  const [editableItems, setEditableItems] = useState<EditableItemRow[]>(() =>
    presetToEditableRows(DEFAULT_PRESET)
  );
  const [nextItemCounter, setNextItemCounter] = useState<number>(10);

  const [previewStep, setPreviewStep] = useState<FractionalKnapsackStep>(() =>
    createInitialFractionalKnapsackStep(
      DEFAULT_PRESET.items,
      DEFAULT_PRESET.capacity
    )
  );
  const [timeline, setTimeline] = useState<FractionalKnapsackStep[]>([]);
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(650);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isTheoryOpen, setIsTheoryOpen] = useState<boolean>(false);

  const parseAndValidate = useCallback((): {
    items: KnapsackItemInput[];
    capacity: number;
  } | null => {
    const cap = parseStrictInt(capacityInput);
    if (cap === null) {
      setValidationError(
        `Sức chứa W phải là số nguyên trong đoạn [${FRACTIONAL_KNAPSACK_LIMITS.MIN_CAPACITY}, ${FRACTIONAL_KNAPSACK_LIMITS.MAX_CAPACITY}].`
      );
      return null;
    }

    const parsedItems: KnapsackItemInput[] = [];
    for (let i = 0; i < editableItems.length; i++) {
      const row = editableItems[i];
      const name = row.name.trim() || `Vật phẩm ${i + 1}`;
      const w = parseStrictInt(row.weight);
      const v = parseStrictInt(row.value);
      if (w === null) {
        setValidationError(
          `Khối lượng của "${name}" phải là số nguyên hợp lệ (${FRACTIONAL_KNAPSACK_LIMITS.MIN_WEIGHT}–${FRACTIONAL_KNAPSACK_LIMITS.MAX_WEIGHT}).`
        );
        return null;
      }
      if (v === null) {
        setValidationError(
          `Giá trị của "${name}" phải là số nguyên hợp lệ (${FRACTIONAL_KNAPSACK_LIMITS.MIN_VALUE}–${FRACTIONAL_KNAPSACK_LIMITS.MAX_VALUE}).`
        );
        return null;
      }
      parsedItems.push({
        id: row.id,
        name,
        weight: w,
        value: v,
        colorIndex: row.colorIndex,
      });
    }

    const err = validateFractionalKnapsackInput(parsedItems, cap);
    if (err) {
      setValidationError(err);
      return null;
    }

    setValidationError(null);
    return { items: parsedItems, capacity: cap };
  }, [capacityInput, editableItems]);

  const runSimulation = useCallback(
    (
      items: readonly KnapsackItemInput[],
      capacity: number,
      autoPlay: boolean
    ) => {
      const steps = Array.from(generateFractionalKnapsackSteps(items, capacity));
      if (steps.length === 0) return;
      setPreviewStep(steps[0]);
      setTimeline(steps);
      setCurrentStep(0);
      setIsAnimating(autoPlay);
      setValidationError(null);
    },
    []
  );

  const handleRun = useCallback(
    (autoPlay = true) => {
      const valid = parseAndValidate();
      if (!valid) return;
      runSimulation(valid.items, valid.capacity, autoPlay);
    },
    [parseAndValidate, runSimulation]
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
      }, Math.min(speed, 400));
    }

    return () => {
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [isAnimating, currentStep, timeline.length, speed]);

  const handleSelectPreset = (preset: FractionalKnapsackPreset) => {
    setIsAnimating(false);
    setActivePresetId(preset.id);
    setCapacityInput(String(preset.capacity));
    setEditableItems(presetToEditableRows(preset));
    setValidationError(null);
    setTimeline([]);
    setCurrentStep(0);
    setPreviewStep(
      createInitialFractionalKnapsackStep(preset.items, preset.capacity)
    );
  };

  const handleReset = useCallback(() => {
    setIsAnimating(false);
    setTimeline([]);
    setCurrentStep(0);
    setValidationError(null);
    const parsed = parseAndValidate();
    if (parsed) {
      setPreviewStep(
        createInitialFractionalKnapsackStep(parsed.items, parsed.capacity)
      );
    } else {
      setActivePresetId(DEFAULT_PRESET.id);
      setCapacityInput(String(DEFAULT_PRESET.capacity));
      setEditableItems(presetToEditableRows(DEFAULT_PRESET));
      setPreviewStep(
        createInitialFractionalKnapsackStep(
          DEFAULT_PRESET.items,
          DEFAULT_PRESET.capacity
        )
      );
    }
  }, [parseAndValidate]);

  const handlePlayPause = () => {
    if (isAnimating) {
      setIsAnimating(false);
      return;
    }
    if (timeline.length === 0) {
      handleRun(true);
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
      handleRun(false);
      return;
    }
    if (currentStep < timeline.length - 1) {
      setCurrentStep((prev) => Math.min(timeline.length - 1, prev + 1));
    }
  };

  const handleUpdateRow = (
    id: string,
    field: "name" | "weight" | "value",
    newValue: string
  ) => {
    setActivePresetId("custom");
    setValidationError(null);
    setEditableItems((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: newValue } : row))
    );
  };

  const handleAddItem = () => {
    if (editableItems.length >= FRACTIONAL_KNAPSACK_LIMITS.MAX_ITEMS) return;
    const idx = editableItems.length;
    const newId = `custom-${nextItemCounter}`;
    setNextItemCounter((prev) => prev + 1);
    setActivePresetId("custom");
    setValidationError(null);
    setEditableItems((prev) => [
      ...prev,
      {
        id: newId,
        name: DEFAULT_NAMES[idx % DEFAULT_NAMES.length],
        weight: String(10 + ((idx * 5) % 25)),
        value: String(40 + ((idx * 20) % 90)),
        colorIndex: idx % ITEM_PALETTE.length,
      },
    ]);
  };

  const handleRemoveItem = (id: string) => {
    if (editableItems.length <= FRACTIONAL_KNAPSACK_LIMITS.MIN_ITEMS) return;
    setActivePresetId("custom");
    setValidationError(null);
    setEditableItems((prev) => prev.filter((row) => row.id !== id));
  };

  const activeStep: FractionalKnapsackStep =
    timeline.length > 0 ? timeline[currentStep] : previewStep;

  const fillPercent =
    activeStep.capacity > 0
      ? Math.min(100, (activeStep.usedWeight / activeStep.capacity) * 100)
      : 0;

  const isCompleted =
    timeline.length > 0 && currentStep >= timeline.length - 1;
  const playLabel = isAnimating
    ? "Tạm dừng"
    : timeline.length === 0
      ? "Chạy"
      : isCompleted
        ? "Phát lại"
        : "Tiếp tục";

  const renderStatusBadge = (item: FractionalKnapsackItemState) => {
    if (item.status === "FULL") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-emerald-500/20 border border-emerald-400/50 text-emerald-300">
          <CheckCircle2 size={12} />
          100% Taken
        </span>
      );
    }
    if (item.status === "PARTIAL") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-amber-500/25 border border-[#e9c987]/70 text-[#fde68a]">
          <Scissors size={12} />
          Partial {formatPercent(item.fraction)} Taken
        </span>
      );
    }
    if (item.status === "SKIPPED") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-red-950/70 border border-red-500/40 text-red-300">
          <Ban size={12} />
          Skipped
        </span>
      );
    }
    if (item.status === "EVALUATING") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-[#d4a359]/25 border border-[#e9c987] text-[#fef08a] animate-pulse">
          <Sparkles size={12} />
          Đang xét
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono bg-slate-950/70 border border-slate-700 text-slate-400">
        Chờ xét
      </span>
    );
  };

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
                  <HankoSeal kanji="貪" title="Thuật toán Tham lam" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0]">
                    Lý thuyết Fractional Knapsack (Cái túi phân số)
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
              <FractionalKnapsackTheory />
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
          <HankoSeal kanji="貪" title="貪欲法 · Greedy" size="md" />
          <h1 className="text-3xl md:text-4xl font-bold bg-linear-to-r from-[#faf5ec] via-[#e9c987] to-[#d4a359] bg-clip-text text-transparent">
            Fractional Knapsack
          </h1>
        </div>
        <p className="text-slate-400 text-sm">
          Cái túi phân số (分数ナップサック) · Tham lam theo tỉ lệ Giá trị / Khối lượng{" "}
          <span className="font-mono text-[#e9c987]">O(n log n)</span>
        </p>
        <KintsugiDivider className="w-48 mt-3" />
      </div>

      {/* MAIN LAYOUT */}
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          {/* KNAPSACK VISUAL FILL TANK / METER BAR */}
          <section className="jp-shoji-panel rounded-2xl p-5 flex flex-col gap-4 relative overflow-hidden">
            <span
              aria-hidden="true"
              className="absolute top-2.5 left-2.5 w-3.5 h-3.5 border-t border-l border-[#d4a359]/50"
            />
            <span
              aria-hidden="true"
              className="absolute top-2.5 right-2.5 w-3.5 h-3.5 border-t border-r border-[#d4a359]/50"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Package size={18} className="text-[#e9c987]" />
                <div>
                  <h2 className="text-base font-bold text-[#f4ece0]">
                    Bình chứa Cái túi (Knapsack Fill Meter)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Mỗi phân đoạn biểu diễn khối lượng thực tế đã xếp vào túi (phần gạch chéo là lát cắt phân số)
                  </p>
                </div>
              </div>

              <span className="px-2.5 py-1 rounded-full bg-slate-950/90 border border-[#d4a359]/35 text-xs font-mono text-[#e9c987]">
                {phaseLabel(activeStep.phase)}
              </span>
            </div>

            {/* LIVE METRICS ROW */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl bg-slate-950/85 border border-slate-800 px-3.5 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Scale size={15} className="text-[#7aa5d2]" />
                  <span>Đã dùng / Sức chứa</span>
                </div>
                <span className="font-mono font-bold text-sm text-[#f4ece0]">
                  {formatDecimal(activeStep.usedWeight)}{" "}
                  <span className="text-slate-500">/ {activeStep.capacity}</span>
                </span>
              </div>

              <div className="rounded-xl bg-slate-950/85 border border-slate-800 px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-xs text-slate-400">Còn trống</span>
                <span className="font-mono font-bold text-sm text-emerald-300">
                  {formatDecimal(activeStep.remainingCapacity)} đv (
                  {formatDecimal(100 - fillPercent, 1)}%)
                </span>
              </div>

              <div className="rounded-xl bg-[#d4a359]/12 border border-[#d4a359]/50 px-3.5 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-[#e9c987] font-semibold">
                  <Coins size={15} className="text-[#e9c987]" />
                  <span>Tổng giá trị</span>
                </div>
                <span className="font-mono font-extrabold text-base text-[#fef08a]">
                  {formatDecimal(activeStep.totalValue)}
                </span>
              </div>
            </div>

            {/* FILL TANK BAR */}
            <div className="flex flex-col gap-1.5">
              <div className="relative h-16 w-full rounded-xl bg-slate-950 border-2 border-[#d4a359]/35 overflow-hidden flex shadow-inner">
                {activeStep.packedSegments.map((seg) => {
                  const palette = getPalette(seg.colorIndex);
                  const widthPct =
                    activeStep.capacity > 0
                      ? (seg.takenWeight / activeStep.capacity) * 100
                      : 0;
                  const stripeStyle = seg.isPartial
                    ? {
                        backgroundImage: `repeating-linear-gradient(135deg, ${palette.stripeHex} 0px, ${palette.stripeHex} 10px, ${palette.stripeAccent} 10px, ${palette.stripeAccent} 16px)`,
                      }
                    : undefined;

                  return (
                    <motion.div
                      key={seg.itemId}
                      initial={{ width: 0, opacity: 0.4 }}
                      animate={{ width: `${widthPct}%`, opacity: 1 }}
                      transition={{ duration: 0.45, ease: "easeOut" }}
                      style={stripeStyle}
                      className={`h-full relative flex flex-col items-center justify-center overflow-hidden border-r border-slate-950/70 ${
                        seg.isPartial
                          ? "ring-2 ring-inset ring-[#fef08a]/85"
                          : palette.segmentBg
                      }`}
                      title={`${seg.name}: ${formatDecimal(seg.takenWeight)}/${seg.originalWeight} đv (${formatPercent(seg.fraction)}) → +${formatDecimal(seg.takenValue)}`}
                    >
                      <div className="px-1.5 py-0.5 rounded bg-slate-950/70 backdrop-blur-[1px] text-center max-w-[94%]">
                        <div className="text-[11px] font-bold text-white truncate leading-tight">
                          {seg.name}
                          {seg.isPartial ? ` (${formatPercent(seg.fraction)})` : ""}
                        </div>
                        <div className="text-[10px] font-mono text-[#fde68a] leading-tight truncate">
                          w:{formatDecimal(seg.takenWeight)} · v:+
                          {formatDecimal(seg.takenValue)}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}

                {activeStep.remainingCapacity > 0 && (
                  <div className="flex-1 h-full flex items-center justify-center text-xs font-mono text-slate-500/80 px-2 select-none">
                    {activeStep.packedSegments.length === 0
                      ? `Túi trống (W = ${activeStep.capacity})`
                      : `Trống ${formatDecimal(activeStep.remainingCapacity)}`}
                  </div>
                )}
              </div>

              {/* SCALE TICKS */}
              <div className="flex justify-between text-[10px] font-mono text-slate-500 px-0.5">
                <span>0</span>
                <span>{formatDecimal(activeStep.capacity * 0.25, 1)}</span>
                <span>{formatDecimal(activeStep.capacity * 0.5, 1)}</span>
                <span>{formatDecimal(activeStep.capacity * 0.75, 1)}</span>
                <span>W = {activeStep.capacity}</span>
              </div>
            </div>

            {/* PACKED ITEMS SUMMARY CHIPS */}
            {activeStep.packedSegments.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80 text-xs font-mono">
                <span className="text-slate-400">Đã xếp vào túi:</span>
                {activeStep.packedSegments.map((seg) => {
                  const palette = getPalette(seg.colorIndex);
                  return (
                    <span
                      key={`chip-${seg.itemId}`}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border ${palette.solidBg} ${palette.border} ${palette.text}`}
                    >
                      <span className={`w-2.5 h-2.5 rounded-xs ${palette.swatch}`} />
                      <span className="font-semibold text-white">{seg.name}</span>
                      <span>
                        {seg.isPartial
                          ? `${formatPercent(seg.fraction)} (${formatDecimal(seg.takenWeight)}/${seg.originalWeight})`
                          : `100% (${seg.takenWeight})`}
                      </span>
                      <span className="text-[#fde68a] font-bold">
                        +{formatDecimal(seg.takenValue)}
                      </span>
                    </span>
                  );
                })}
              </div>
            )}
          </section>

          {/* ITEM CARDS GRID */}
          <section className="jp-shoji-panel rounded-2xl p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#f4ece0]">
                Danh sách Vật phẩm ({activeStep.items.length})
              </h2>
              <div className="flex items-center gap-2 text-xs font-mono">
                {activeStep.ratiosComputed && (
                  <span className="px-2 py-0.5 rounded bg-[#d4a359]/15 border border-[#d4a359]/40 text-[#e9c987]">
                    Đã tính v/w
                  </span>
                )}
                {activeStep.isSorted && (
                  <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 text-emerald-300">
                    Đã sắp xếp v/w ↓
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeStep.items.map((item, rank) => {
                const palette = getPalette(item.colorIndex);
                const isActive = activeStep.activeItemId === item.id;
                const pct = Math.round(item.fraction * 100);

                return (
                  <motion.div
                    key={item.id}
                    layout
                    transition={{ type: "spring", stiffness: 320, damping: 28 }}
                    className={`rounded-xl p-3.5 border transition-all flex flex-col gap-2.5 ${
                      isActive
                        ? "bg-slate-900 border-[#e9c987] ring-2 ring-[#d4a359]/40 shadow-lg"
                        : item.status === "SKIPPED"
                          ? "bg-slate-950/60 border-slate-800/80 opacity-65"
                          : item.status === "FULL" || item.status === "PARTIAL"
                            ? `bg-slate-900/90 ${palette.border}`
                            : "bg-slate-950/80 border-slate-800"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-3 h-3 rounded-xs shrink-0 ${palette.swatch}`}
                        />
                        <span className="text-xs font-mono text-slate-500 shrink-0">
                          #{rank + 1}
                        </span>
                        <span className="font-bold text-sm text-[#f4ece0] truncate">
                          {item.name}
                        </span>
                      </div>
                      {renderStatusBadge(item)}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                      <div className="flex items-center gap-3 text-slate-300">
                        <span>
                          w = <strong className="text-white">{item.weight}</strong>
                        </span>
                        <span>
                          v = <strong className="text-white">{item.value}</strong>
                        </span>
                      </div>

                      {/* VALUE / WEIGHT RATIO BADGE */}
                      <span
                        className={`px-2 py-0.5 rounded-md border font-bold transition-colors ${
                          activeStep.ratiosComputed
                            ? "bg-[#d4a359]/20 border-[#e9c987]/60 text-[#fde68a]"
                            : "bg-slate-900 border-slate-800 text-slate-500"
                        }`}
                      >
                        v/w = {activeStep.ratiosComputed ? formatDecimal(item.ratio) : "?"}
                      </span>
                    </div>

                    {/* ITEM PORTION BAR */}
                    <div className="flex flex-col gap-1">
                      <div className="h-2 w-full rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                        <motion.div
                          initial={false}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.35 }}
                          style={
                            item.status === "PARTIAL"
                              ? {
                                  backgroundImage: `repeating-linear-gradient(135deg, ${palette.stripeHex} 0px, ${palette.stripeHex} 6px, ${palette.stripeAccent} 6px, ${palette.stripeAccent} 10px)`,
                                }
                              : undefined
                          }
                          className={`h-full ${
                            item.status === "PARTIAL" ? "" : palette.segmentBg
                          }`}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] font-mono text-slate-400">
                        <span>
                          Đã lấy: {formatDecimal(item.takenWeight)} / {item.weight} (
                          {formatPercent(item.fraction)})
                        </span>
                        <span
                          className={
                            item.takenValue > 0
                              ? "text-[#e9c987] font-bold"
                              : "text-slate-500"
                          }
                        >
                          +{formatDecimal(item.takenValue)}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </section>

          {/* STATUS BAR */}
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

          {/* CONFIGURATION & PRESETS */}
          <section className="jp-shoji-panel rounded-2xl p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
                  Bộ mẫu nhanh:
                </span>
                {FRACTIONAL_KNAPSACK_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      activePresetId === preset.id
                        ? "bg-[#d4a359]/20 border-[#e9c987] text-[#fef08a]"
                        : "bg-slate-950/80 border-slate-800 text-slate-300 hover:border-[#d4a359]/50"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2.5">
                <label className="flex items-center gap-2 text-xs font-mono text-slate-300">
                  <span>Sức chứa W ({FRACTIONAL_KNAPSACK_LIMITS.MIN_CAPACITY}–{FRACTIONAL_KNAPSACK_LIMITS.MAX_CAPACITY}):</span>
                  <input
                    type="number"
                    min={FRACTIONAL_KNAPSACK_LIMITS.MIN_CAPACITY}
                    max={FRACTIONAL_KNAPSACK_LIMITS.MAX_CAPACITY}
                    value={capacityInput}
                    onChange={(e) => {
                      setCapacityInput(e.target.value);
                      setActivePresetId("custom");
                      setValidationError(null);
                    }}
                    className="w-20 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-center font-mono text-sm text-white focus:outline-none focus:border-[#d4a359]"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => handleRun(true)}
                  className="px-4 py-1.5 rounded-lg bg-[#d4a359] hover:bg-[#e9c987] text-slate-950 font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-colors"
                >
                  <Play size={14} />
                  <span>Mô phỏng</span>
                </button>
              </div>
            </div>

            {/* EDITABLE ITEMS LIST */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-slate-400">
                  Vật phẩm tùy chỉnh ({editableItems.length} /{" "}
                  {FRACTIONAL_KNAPSACK_LIMITS.MAX_ITEMS}) — w ∈ [1..100], v ∈ [1..999]
                </span>
                <button
                  type="button"
                  onClick={handleAddItem}
                  disabled={
                    editableItems.length >= FRACTIONAL_KNAPSACK_LIMITS.MAX_ITEMS
                  }
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-mono text-[#e9c987] inline-flex items-center gap-1 transition-colors"
                >
                  <Plus size={14} />
                  <span>Thêm vật phẩm</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {editableItems.map((row, idx) => {
                  const palette = getPalette(row.colorIndex);
                  const wNum = parseStrictInt(row.weight);
                  const vNum = parseStrictInt(row.value);
                  const previewRatio =
                    wNum !== null && wNum > 0 && vNum !== null && vNum > 0
                      ? formatDecimal(vNum / wNum)
                      : "—";

                  return (
                    <div
                      key={row.id}
                      className="grid grid-cols-12 gap-2 items-center bg-slate-950/75 border border-slate-800/90 rounded-lg px-2.5 py-2"
                    >
                      <div className="col-span-5 sm:col-span-5 flex items-center gap-2">
                        <span
                          className={`w-2.5 h-2.5 rounded-xs shrink-0 ${palette.swatch}`}
                        />
                        <input
                          type="text"
                          maxLength={22}
                          value={row.name}
                          onChange={(e) =>
                            handleUpdateRow(row.id, "name", e.target.value)
                          }
                          aria-label={`Tên vật phẩm ${idx + 1}`}
                          placeholder={`Vật phẩm ${idx + 1}`}
                          className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700/80 text-xs text-white focus:outline-none focus:border-[#d4a359]"
                        />
                      </div>
                      <label className="col-span-3 sm:col-span-2 flex items-center gap-1 text-[11px] font-mono text-slate-400">
                        <span>w:</span>
                        <input
                          type="number"
                          min={FRACTIONAL_KNAPSACK_LIMITS.MIN_WEIGHT}
                          max={FRACTIONAL_KNAPSACK_LIMITS.MAX_WEIGHT}
                          value={row.weight}
                          onChange={(e) =>
                            handleUpdateRow(row.id, "weight", e.target.value)
                          }
                          aria-label={`Khối lượng vật phẩm ${idx + 1}`}
                          className="w-full px-1.5 py-1 rounded bg-slate-900 border border-slate-700/80 text-xs text-white font-mono text-center focus:outline-none focus:border-[#d4a359]"
                        />
                      </label>
                      <label className="col-span-3 sm:col-span-2 flex items-center gap-1 text-[11px] font-mono text-slate-400">
                        <span>v:</span>
                        <input
                          type="number"
                          min={FRACTIONAL_KNAPSACK_LIMITS.MIN_VALUE}
                          max={FRACTIONAL_KNAPSACK_LIMITS.MAX_VALUE}
                          value={row.value}
                          onChange={(e) =>
                            handleUpdateRow(row.id, "value", e.target.value)
                          }
                          aria-label={`Giá trị vật phẩm ${idx + 1}`}
                          className="w-full px-1.5 py-1 rounded bg-slate-900 border border-slate-700/80 text-xs text-white font-mono text-center focus:outline-none focus:border-[#d4a359]"
                        />
                      </label>
                      <div className="hidden sm:block sm:col-span-2 text-right font-mono text-[11px] text-[#e9c987]">
                        v/w: {previewRatio}
                      </div>
                      <div className="col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(row.id)}
                          disabled={
                            editableItems.length <=
                            FRACTIONAL_KNAPSACK_LIMITS.MIN_ITEMS
                          }
                          className="p-1 rounded text-slate-500 hover:text-red-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                          title="Xóa vật phẩm"
                          aria-label={`Xóa vật phẩm ${idx + 1}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: PSEUDOCODE + COMPLEXITY */}
        <aside className="lg:col-span-1 flex flex-col gap-5">
          <div className="jp-shoji-panel rounded-2xl overflow-hidden sticky top-6">
            <div className="flex items-center justify-between p-4 border-b border-[#d4a359]/20 bg-slate-950/90">
              <div className="flex items-center gap-2">
                <Code2 size={18} className="text-[#e9c987]" />
                <span className="font-bold text-[#f4ece0]">Mã giả đồng bộ</span>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#d4a359]/15 border border-[#d4a359]/40 text-[#e9c987]">
                Greedy
              </span>
            </div>

            <div className="p-4 bg-[#141012] overflow-x-auto">
              <table className="w-full border-collapse font-mono text-xs md:text-[13px]">
                <tbody>
                  {FRACTIONAL_KNAPSACK_CODE_LINES.map((line, i) => {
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
                <span className="text-emerald-300 font-bold">O(n log n)</span>
              </div>
              <div className="flex justify-between font-mono">
                <span className="text-slate-400">Bộ nhớ (Space):</span>
                <span className="text-[#e9c987] font-bold">O(n)</span>
              </div>
              <p className="text-[11px] text-slate-400 pt-1 leading-relaxed border-t border-slate-800/80">
                Vì được cắt nhỏ vật phẩm cuối cùng, tổng khối lượng luôn đạt{" "}
                <code className="text-[#e9c987]">min(W, Σwᵢ)</code> và giá trị thu
                được luôn tối ưu toàn cục.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
