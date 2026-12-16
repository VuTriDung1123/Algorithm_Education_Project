"use client";

import { useState, useEffect, useCallback } from "react";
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
  RotateCcw,
  SkipBack,
  SkipForward,
  Waves,
  Layers,
  GitBranch,
  Scissors,
  Zap,
} from "lucide-react";
import GraphView from "@/components/Visualization/Graph/GraphView";
import { HankoSeal } from "@/components/JapaneseDecor";
import {
  DSAnimationStep,
  DSAuxiliary,
  GraphStateData,
} from "@/lib/data-structures/types";
import {
  BlockingPushRecord,
  DINIC_PRESETS,
  DinicPresetId,
  DinicStage,
  createDinicGraph,
  generateDinic,
} from "@/lib/search/dinicLogic";
import { dinicSnippets } from "@/lib/search/dinicCode";

const MAX_STEPS = 2000;

interface ParsedDinicAux {
  stage: DinicStage;
  phase: number;
  maxFlow: number;
  phaseFlow: number;
  currentPushed: number | null;
  levels: Record<string, number>;
  pointers: Record<string, number>;
  bfsQueue: string[];
  dfsStack: string[];
  activePathText: string | null;
  usedBackwardEdge: boolean;
  pushHistory: BlockingPushRecord[];
  minCutSourceSide: string[];
  minCutSinkSide: string[];
  minCutEdges: string[];
  minCutCapacity: number | null;
  isComplete: boolean;
}

function isDinicStage(value: unknown): value is DinicStage {
  return (
    value === "INIT" ||
    value === "BFS_LEVEL" ||
    value === "DFS_BLOCKING" ||
    value === "PHASE_DONE" ||
    value === "COMPLETE"
  );
}

function isBlockingPushRecord(value: unknown): value is BlockingPushRecord {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.phase === "number" &&
    typeof candidate.pushIndex === "number" &&
    Array.isArray(candidate.pathNodes) &&
    typeof candidate.pathText === "string" &&
    typeof candidate.pushed === "number" &&
    typeof candidate.cumulativeFlow === "number" &&
    typeof candidate.usedBackwardEdge === "boolean"
  );
}

function parseNumberRecord(value: unknown): Record<string, number> {
  if (!value || typeof value !== "object") return {};
  const result: Record<string, number> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (typeof v === "number") {
      result[k] = v;
    }
  }
  return result;
}

function parseDinicAux(aux: DSAuxiliary): ParsedDinicAux {
  const stage: DinicStage = isDinicStage(aux.stage) ? aux.stage : "INIT";
  const phase = typeof aux.phase === "number" ? aux.phase : 0;
  const maxFlow = typeof aux.maxFlow === "number" ? aux.maxFlow : 0;
  const phaseFlow = typeof aux.phaseFlow === "number" ? aux.phaseFlow : 0;
  const currentPushed =
    typeof aux.currentPushed === "number" ? aux.currentPushed : null;
  const levels = parseNumberRecord(aux.levels);
  const pointers = parseNumberRecord(aux.pointers);
  const bfsQueue = Array.isArray(aux.bfsQueue)
    ? aux.bfsQueue.filter((item): item is string => typeof item === "string")
    : [];
  const dfsStack = Array.isArray(aux.dfsStack)
    ? aux.dfsStack.filter((item): item is string => typeof item === "string")
    : [];
  const activePathText =
    typeof aux.activePathText === "string" ? aux.activePathText : null;
  const usedBackwardEdge = aux.usedBackwardEdge === true;
  const pushHistory = Array.isArray(aux.pushHistory)
    ? aux.pushHistory.filter(isBlockingPushRecord)
    : [];
  const minCutSourceSide = Array.isArray(aux.minCutSourceSide)
    ? aux.minCutSourceSide.filter((item): item is string => typeof item === "string")
    : [];
  const minCutSinkSide = Array.isArray(aux.minCutSinkSide)
    ? aux.minCutSinkSide.filter((item): item is string => typeof item === "string")
    : [];
  const minCutEdges = Array.isArray(aux.minCutEdges)
    ? aux.minCutEdges.filter((item): item is string => typeof item === "string")
    : [];
  const minCutCapacity =
    typeof aux.minCutCapacity === "number" ? aux.minCutCapacity : null;
  const isComplete = aux.isComplete === true;

  return {
    stage,
    phase,
    maxFlow,
    phaseFlow,
    currentPushed,
    levels,
    pointers,
    bfsQueue,
    dfsStack,
    activePathText,
    usedBackwardEdge,
    pushHistory,
    minCutSourceSide,
    minCutSinkSide,
    minCutEdges,
    minCutCapacity,
    isComplete,
  };
}

function getStageLabel(stage: DinicStage): { text: string; className: string } {
  switch (stage) {
    case "BFS_LEVEL":
      return {
        text: "Pha 1 · BFS Đồ thị phân tầng",
        className: "bg-sky-500/20 border-sky-400/50 text-sky-200",
      };
    case "DFS_BLOCKING":
      return {
        text: "Pha 2 · DFS Đẩy luồng chặn",
        className: "bg-amber-500/20 border-amber-400/50 text-amber-200",
      };
    case "PHASE_DONE":
      return {
        text: "Đạt Luồng chặn (Blocking Flow)",
        className: "bg-purple-500/20 border-purple-400/50 text-purple-200",
      };
    case "COMPLETE":
      return {
        text: "Hoàn thành · Max Flow = Min-Cut",
        className: "bg-emerald-500/20 border-emerald-400/50 text-emerald-200",
      };
    case "INIT":
    default:
      return {
        text: "Sẵn sàng",
        className: "bg-slate-800 border-slate-700 text-slate-300",
      };
  }
}

const DinicTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong>Thuật toán Dinic</strong> (Yefim Dinitz, 1970) là thuật toán{" "}
      <strong className="text-[#e9c987]">Luồng cực đại (Maximum Flow)</strong> mạnh mẽ vượt
      trội so với Edmonds–Karp nhờ tách mỗi vòng lặp thành đúng{" "}
      <strong>2 pha phối hợp chặt chẽ</strong>: dựng{" "}
      <strong>Đồ thị phân tầng (Level Graph)</strong> bằng BFS và đẩy{" "}
      <strong>Luồng chặn (Blocking Flow)</strong> bằng DFS kèm tối ưu{" "}
      <em>con trỏ cạnh hiện tại (Current-Arc Pointer)</em>.
    </p>
    <ul className="list-disc pl-5 space-y-2">
      <li>
        <strong>Pha 1 — Đồ thị phân tầng (Level Graph via BFS):</strong> Chạy BFS từ{" "}
        <code>S</code> trên đồ thị thặng dư (cả cạnh xuôi <code>cap - flow &gt; 0</code> lẫn
        cạnh ngược dư <code>flow &gt; 0</code>) để gán tầng{" "}
        <code className="text-amber-300">level[S] = 0</code>,{" "}
        <code className="text-amber-300">level[v] = level[u] + 1</code>. Chỉ giữ lại các cạnh
        thặng dư đi đúng 1 tầng tiến tới (<code>level[v] == level[u] + 1</code>). Nếu{" "}
        <code>level[T] == -1</code> thì dừng — đã đạt <strong>Max Flow</strong> và{" "}
        <strong>Min-Cut</strong>!
      </li>
      <li>
        <strong>Pha 2 — Luồng chặn (Blocking Flow via DFS + Current-Arc Pointer):</strong>{" "}
        Trên cùng một đồ thị phân tầng, gọi lặp <code>dfs(S, ∞)</code> chỉ đi theo các cạnh
        tăng tầng <code>level[v] == level[u] + 1</code> để đẩy <em>nhiều đường tăng luồng</em>{" "}
        liên tiếp cho đến khi không còn đường nào tới <code>T</code> trong đồ thị phân tầng đó
        (mọi đường từ <code>S</code> tới <code>T</code> đều có ít nhất 1 cạnh bão hòa — gọi là{" "}
        <strong>Blocking Flow</strong>). Con trỏ <code className="text-sky-300">ptr[u]</code>{" "}
        ghi nhớ cạnh kế tiếp tại đỉnh <code>u</code> để cắt tỉa vĩnh viễn các nhánh cụt trong
        pha hiện tại!
      </li>
      <li>
        <strong>Tại sao Dinic vượt trội Edmonds–Karp?</strong>
        <ul className="list-disc pl-5 mt-1 space-y-1 text-slate-400">
          <li>
            <strong>Edmonds–Karp — O(V · E²):</strong> Mỗi lần chạy BFS chỉ tìm và đẩy đúng{" "}
            <em>1 đường tăng luồng</em> rồi phải BFS lại từ đầu (tối đa <code>O(V · E)</code>{" "}
            lần BFS).
          </li>
          <li>
            <strong>Dinic — <span className="text-emerald-400 font-semibold">O(V² · E)</span> tổng quát:</strong>{" "}
            Sau mỗi pha Blocking Flow, khoảng cách <code>level[T]</code> <em>tăng nghiêm ngặt</em>{" "}
            ít nhất 1 đơn vị → tối đa chỉ có <code className="text-amber-300">V - 1</code> pha!
            Nhờ con trỏ <code>ptr[u]</code>, mỗi pha Blocking Flow tốn <code>O(V · E)</code> →
            tổng <span className="text-emerald-400 font-semibold">O(V² · E)</span> (nhanh hơn rõ
            rệt trên đồ thị dày <code>E ≈ V²</code>: <code>O(V⁴)</code> so với{" "}
            <code>O(V⁵)</code>).
          </li>
          <li>
            <strong>Mạng đơn vị / Ghép cặp đồ thị hai phía (Unit Networks):</strong> Dinic chỉ
            tốn <span className="text-emerald-400 font-semibold">O(E · √V)</span> (tương đương
            Hopcroft–Karp!), khiến Dinic trở thành lựa chọn số 1 trong lập trình thi đấu và bài
            toán tối ưu mạng thực tế.
          </li>
        </ul>
      </li>
    </ul>
  </div>
);

export default function DinicPage() {
  const [presetId, setPresetId] = useState<DinicPresetId>("clrs");
  const [baseGraph, setBaseGraph] = useState<GraphStateData>(() =>
    createDinicGraph("clrs")
  );
  const [timeline, setTimeline] = useState<DSAnimationStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speed, setSpeed] = useState(750);
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);

  const activePreset =
    DINIC_PRESETS.find((p) => p.id === presetId) ?? DINIC_PRESETS[0];

  const collectSteps = useCallback((id: DinicPresetId): DSAnimationStep[] => {
    const steps: DSAnimationStep[] = [];
    for (const step of generateDinic(id)) {
      steps.push(step);
      if (steps.length >= MAX_STEPS) break;
    }
    return steps;
  }, []);

  const reset = useCallback(() => {
    setBaseGraph(createDinicGraph(presetId));
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
  }, [presetId]);

  const handlePresetChange = (nextPreset: DinicPresetId) => {
    if (nextPreset === presetId) return;
    setPresetId(nextPreset);
    setBaseGraph(createDinicGraph(nextPreset));
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
  };

  useEffect(() => {
    if (!isAnimating || timeline.length === 0) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (currentStep < timeline.length - 1) {
      timer = setTimeout(() => setCurrentStep((prev) => prev + 1), speed);
    } else {
      timer = setTimeout(() => setIsAnimating(false), Math.min(speed, 450));
    }
    return () => {
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [isAnimating, currentStep, timeline.length, speed]);

  const activeStep = timeline[currentStep];
  const currentMainGraph = activeStep?.graphState ?? baseGraph;
  const currentMessage =
    activeStep?.message ??
    `Sẵn sàng chạy Dinic trên ${activePreset.label}. Nhấn "Bắt đầu" hoặc "Tiến" để quan sát vòng lặp 2 pha: BFS phân tầng (L0, L1, ...) → DFS đẩy luồng chặn.`;
  const parsedAux = parseDinicAux(activeStep?.auxiliary ?? {});
  const stageBadge = getStageLabel(parsedAux.stage);

  const handlePlayPause = () => {
    if (isAnimating) {
      setIsAnimating(false);
      return;
    }
    if (timeline.length === 0) {
      const steps = collectSteps(presetId);
      if (steps.length === 0) return;
      setTimeline(steps);
      setCurrentStep(0);
      setIsAnimating(true);
      return;
    }
    if (currentStep >= timeline.length - 1) {
      setCurrentStep(0);
    }
    setIsAnimating(true);
  };

  const handleStepBackward = () => {
    if (isAnimating || timeline.length === 0 || currentStep <= 0) return;
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  const handleStepForward = () => {
    if (isAnimating) return;
    if (timeline.length === 0) {
      const steps = collectSteps(presetId);
      if (steps.length === 0) return;
      setTimeline(steps);
      setCurrentStep(0);
      return;
    }
    if (currentStep < timeline.length - 1) {
      setCurrentStep((prev) => Math.min(timeline.length - 1, prev + 1));
    }
  };

  const isCompleted = timeline.length > 0 && currentStep >= timeline.length - 1;
  const playLabel = isAnimating
    ? "Tạm dừng"
    : timeline.length === 0
      ? "Bắt đầu"
      : isCompleted
        ? "Chạy lại"
        : "Tiếp tục";

  const codeLines = dinicSnippets.javascript.split("\n");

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
                  <HankoSeal kanji="層" title="Dinic" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0]">
                    Lý thuyết Thuật toán Dinic (Level Graph &amp; Blocking Flow)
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
              <DinicTheory />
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
          aria-label="Mở lý thuyết Dinic"
        >
          <BookOpen size={18} />
          <span>Lý thuyết</span>
        </button>
      </div>

      {/* HEADER */}
      <div className="flex items-center gap-3 mb-1.5">
        <HankoSeal kanji="層" title="ディニッツ法" size="md" />
        <h1 className="text-3xl md:text-4xl font-extrabold bg-linear-to-r from-[#f4ece0] via-[#e9c987] to-amber-500 bg-clip-text text-transparent">
          Dinic&apos;s Algorithm (Max Flow)
        </h1>
      </div>
      <p className="text-slate-400 text-sm mb-4 text-center max-w-2xl">
        Đồ thị phân tầng BFS (Level Graph) + Luồng chặn DFS kèm Current-Arc Pointer (ディニッツ法 · O(V²·E))
      </p>

      {/* PRESET SELECTOR */}
      <div className="flex flex-wrap items-center justify-center gap-2 bg-slate-900 border border-[#d4a359]/25 p-1.5 rounded-xl mb-1">
        {DINIC_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => handlePresetChange(preset.id)}
            disabled={isAnimating}
            className={`px-4 py-2 rounded-lg text-xs md:text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              presetId === preset.id
                ? "bg-amber-600 text-slate-950 shadow"
                : "text-slate-300 hover:text-white hover:bg-slate-800/80"
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>
      <p className="text-xs text-slate-500 mb-6 text-center">{activePreset.subtitle}</p>

      {/* MAIN GRID */}
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          {/* GRAPH & 2-PHASE TELEMETRY CARD */}
          <div className="jp-shoji-panel rounded-xl p-4 md:p-5 flex flex-col gap-4">
            {/* TOP METRICS: PHASE COUNTER + MAX FLOW + BLOCKING FLOW PUSH */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-slate-950/85 border border-slate-800 rounded-lg p-3 flex flex-col justify-between gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    Bộ đếm Pha (Phase)
                  </span>
                  <Layers size={15} className="text-sky-400" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-2xl font-mono font-extrabold text-sky-300">
                    {parsedAux.phase > 0 ? `#${parsedAux.phase}` : "—"}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border truncate ${stageBadge.className}`}
                  >
                    {stageBadge.text}
                  </span>
                </div>
              </div>

              <div className="bg-slate-950/85 border border-[#d4a359]/30 rounded-lg p-3 flex items-center justify-between">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">
                    Tổng luồng (Max Flow)
                  </span>
                  <div className="text-2xl font-mono font-extrabold text-[#e9c987]">
                    {parsedAux.maxFlow}
                  </div>
                </div>
                <Waves size={22} className="text-[#d4a359]/80 shrink-0" />
              </div>

              <div className="bg-slate-950/85 border border-slate-800 rounded-lg p-3 flex items-center justify-between">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">
                    Luồng pha / Nhánh đẩy
                  </span>
                  <div className="flex items-baseline gap-2 font-mono">
                    <span className="text-2xl font-extrabold text-amber-400">
                      +{parsedAux.phaseFlow}
                    </span>
                    {parsedAux.currentPushed !== null && (
                      <span className="text-xs text-slate-400">
                        (đẩy: {parsedAux.currentPushed})
                      </span>
                    )}
                  </div>
                </div>
                <Zap size={20} className="text-amber-400/80 shrink-0" />
              </div>
            </div>

            {/* LIVE LEVEL TABLE (L0, L1, L2, ...) + CURRENT-ARC POINTERS */}
            <div className="w-full bg-slate-950/80 border border-slate-800 rounded-lg p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold flex items-center gap-1.5">
                  <Layers size={13} className="text-[#e9c987]" />
                  Bảng Phân tầng (Level Graph) &amp; Con trỏ cạnh (ptr)
                </span>
                {parsedAux.stage === "BFS_LEVEL" && parsedAux.bfsQueue.length > 0 && (
                  <span className="text-[11px] font-mono text-sky-300">
                    BFS Queue: [{parsedAux.bfsQueue.join(", ")}]
                  </span>
                )}
                {parsedAux.stage === "DFS_BLOCKING" && parsedAux.dfsStack.length > 0 && (
                  <span className="text-[11px] font-mono text-amber-300">
                    DFS Path: {parsedAux.dfsStack.join(" → ")}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {currentMainGraph.nodes.map((node) => {
                  const hasLevels = Object.keys(parsedAux.levels).length > 0;
                  const lv = hasLevels ? parsedAux.levels[node.id] : undefined;
                  const ptr = parsedAux.pointers[node.id];
                  const isReachable = typeof lv === "number" && lv >= 0;
                  const displayLevel =
                    lv === undefined ? "—" : lv >= 0 ? `L${lv}` : "L∞";

                  return (
                    <div
                      key={node.id}
                      className={`text-center rounded-md py-1.5 px-2 border transition-colors ${
                        isReachable
                          ? "bg-slate-900/90 border-[#d4a359]/40"
                          : lv === -1
                            ? "bg-rose-950/30 border-rose-500/35"
                            : "bg-slate-900/70 border-slate-800"
                      }`}
                    >
                      <span className="text-[11px] text-slate-400 font-mono block">
                        Đỉnh {node.id}
                      </span>
                      <div
                        className={`text-sm font-mono font-extrabold ${
                          isReachable
                            ? "text-[#e9c987]"
                            : lv === -1
                              ? "text-rose-400"
                              : "text-slate-500"
                        }`}
                      >
                        {displayLevel}
                      </div>
                      {parsedAux.stage === "DFS_BLOCKING" &&
                        node.id !== "T" &&
                        typeof ptr === "number" && (
                          <span className="text-[10px] font-mono text-slate-500 block">
                            ptr={ptr}
                          </span>
                        )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ACTIVE DFS PATH OR MIN-CUT BANNER */}
            {parsedAux.isComplete && parsedAux.minCutCapacity !== null ? (
              <div className="rounded-lg bg-rose-950/40 border border-rose-500/45 p-3 flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-300">
                    <Scissors size={14} /> Không thể phân tầng tới T — Đạt Max-Flow &amp; Min-Cut
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 font-mono text-xs font-bold">
                    Max Flow = {parsedAux.maxFlow} = Min-Cut ({parsedAux.minCutCapacity})
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs font-mono text-slate-300">
                  <span>
                    <strong className="text-blue-300">S-Cut:</strong>{" "}
                    {`{${parsedAux.minCutSourceSide.join(", ")}}`}
                  </span>
                  <span>
                    <strong className="text-rose-300">T-Cut:</strong>{" "}
                    {`{${parsedAux.minCutSinkSide.join(", ")}}`}
                  </span>
                  <span>
                    <strong className="text-amber-300">Cạnh cắt:</strong>{" "}
                    {parsedAux.minCutEdges.join(" · ")}
                  </span>
                </div>
              </div>
            ) : (
              parsedAux.activePathText && (
                <div
                  className={`rounded-lg p-2.5 border flex flex-wrap items-center justify-between gap-2 text-xs font-mono ${
                    parsedAux.usedBackwardEdge
                      ? "bg-purple-950/40 border-purple-400/50 text-purple-100"
                      : "bg-amber-950/35 border-amber-400/45 text-amber-100"
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 font-bold">
                    <GitBranch size={14} />
                    Nhánh DFS phân tầng: {parsedAux.activePathText}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-950/80 border border-slate-700 font-bold">
                    pushed = {parsedAux.currentPushed ?? 0}
                    {parsedAux.usedBackwardEdge ? " · Cạnh dư ngược ↩" : ""}
                  </span>
                </div>
              )
            )}

            {/* GRAPH CANVAS */}
            <div className="w-full rounded-xl bg-slate-950/60 border border-slate-800/80 p-2">
              <GraphView graph={currentMainGraph} containerHeight={350} />
            </div>

            {/* LEGEND */}
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] font-mono text-slate-400 border-t border-slate-800/80 pt-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="px-1 py-0.2 rounded bg-slate-950 border border-[#d4a359]/60 text-[#e9c987] text-[9px]">
                  L0..Lk
                </span>
                Tầng BFS trên đỉnh
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-sky-400 inline-block" />
                Cạnh phân tầng (L[v]=L[u]+1)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-yellow-400 inline-block" />
                DFS đang duyệt
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-blue-500 inline-block" />
                Đã đẩy luồng / S-Cut
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-purple-400 inline-block" />
                Cạnh dư ngược (↩)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 border-t-2 border-dashed border-rose-500 inline-block" />
                Bão hòa / Min-Cut
              </span>
            </div>
          </div>

          {/* LIVE MESSAGE BAR */}
          <div
            className={`bg-slate-900 border-l-4 ${
              parsedAux.isComplete
                ? "border-emerald-400"
                : parsedAux.stage === "BFS_LEVEL"
                  ? "border-sky-400"
                  : parsedAux.usedBackwardEdge
                    ? "border-purple-400"
                    : "border-[#d4a359]"
            } p-4 rounded-r-xl shadow-lg flex items-center justify-between gap-3`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <Activity
                size={18}
                className={
                  parsedAux.isComplete
                    ? "text-emerald-400 shrink-0"
                    : parsedAux.stage === "BFS_LEVEL"
                      ? "text-sky-400 shrink-0"
                      : parsedAux.usedBackwardEdge
                        ? "text-purple-400 shrink-0"
                        : "text-[#e9c987] shrink-0"
                }
              />
              <p className="font-mono text-slate-200 text-sm">{currentMessage}</p>
            </div>
            {timeline.length > 0 && (
              <span className="text-xs font-mono text-slate-400 shrink-0 bg-slate-950 border border-slate-800 px-2.5 py-1 rounded">
                Bước {currentStep + 1} / {timeline.length}
              </span>
            )}
          </div>

          {/* PLAYBACK CONTROLS */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handlePlayPause}
                className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-slate-950 rounded-lg font-bold flex items-center gap-2 transition-colors"
              >
                {isAnimating ? <Pause size={18} /> : <Play size={18} />}
                {playLabel}
              </button>

              <button
                type="button"
                onClick={handleStepBackward}
                disabled={isAnimating || timeline.length === 0 || currentStep <= 0}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <SkipBack size={16} /> Lùi
              </button>

              <button
                type="button"
                onClick={handleStepForward}
                disabled={
                  isAnimating ||
                  (timeline.length > 0 && currentStep >= timeline.length - 1)
                }
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Tiến <SkipForward size={16} />
              </button>

              <div className="h-7 w-px bg-slate-700 mx-1 hidden sm:block" />

              <button
                type="button"
                onClick={reset}
                className="px-3.5 py-2 bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw size={16} /> Reset
              </button>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2 border-t border-slate-800">
              <span className="text-xs text-slate-400">Nhanh</span>
              <input
                type="range"
                min={200}
                max={1500}
                step={50}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                aria-label="Tốc độ mô phỏng"
                className="w-48 accent-amber-500 cursor-pointer"
              />
              <span className="text-xs text-slate-400">Chậm</span>
              <span className="text-xs font-mono text-[#e9c987] bg-slate-950 border border-slate-800 px-2 py-0.5 rounded">
                {speed}ms
              </span>
            </div>
          </div>

          {/* BLOCKING FLOW PUSHES HISTORY PANEL */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl">
            <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-[#e9c987]">
                <Zap size={15} className="text-amber-400" />
                <span>Lịch sử đẩy Luồng chặn (Blocking Flow Pushes)</span>
              </div>
              <span className="text-xs font-mono text-slate-500">
                {parsedAux.pushHistory.length} nhánh đẩy
              </span>
            </div>
            {parsedAux.pushHistory.length === 0 ? (
              <p className="text-xs font-mono text-slate-500 py-2">
                Chưa có nhánh luồng chặn nào được đẩy. Chạy mô phỏng để quan sát Dinic đẩy
                nhiều nhánh trong cùng một pha phân tầng.
              </p>
            ) : (
              <div className="space-y-2">
                {parsedAux.pushHistory.map((item) => (
                  <div
                    key={item.pushIndex}
                    className={`rounded-lg px-3 py-2 border flex flex-wrap items-center justify-between gap-2 text-xs font-mono ${
                      item.usedBackwardEdge
                        ? "bg-purple-950/30 border-purple-500/40"
                        : "bg-slate-950/80 border-slate-800"
                    }`}
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-sky-200 font-bold">
                        Pha {item.phase}
                      </span>
                      <span className="text-slate-400">#{item.pushIndex}</span>
                      <span className="text-slate-100 font-semibold">{item.pathText}</span>
                      {item.usedBackwardEdge && (
                        <span className="px-1.5 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 text-purple-200 text-[10px]">
                          Đẩy ngược dư ↩
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-amber-300 font-bold">+{item.pushed}</span>
                      <span className="text-slate-500">→</span>
                      <span className="text-emerald-300 font-bold">
                        Tổng = {item.cumulativeFlow}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: PSEUDOCODE */}
        <div className="lg:col-span-1">
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl sticky top-6">
            <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-950">
              <div className="flex items-center gap-2">
                <Code2 size={18} className="text-[#e9c987]" />
                <span className="font-bold text-slate-200">Pseudocode</span>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300">
                O(V²·E)
              </span>
            </div>
            <div className="p-4 bg-[#161214] overflow-x-auto min-h-[420px]">
              <table className="w-full border-collapse font-mono text-xs md:text-[13px]">
                <tbody>
                  {codeLines.map((line, i) => {
                    const isActive =
                      timeline.length > 0 && activeStep?.codeLine === i + 1;
                    return (
                      <tr
                        key={i}
                        className={`${
                          isActive ? "bg-amber-500/20" : ""
                        } transition-colors`}
                      >
                        <td className="w-7 text-right pr-3 py-0.5 text-slate-600 border-r border-slate-700/50 select-none">
                          {i + 1}
                        </td>
                        <td
                          className={`pl-3 py-0.5 whitespace-pre-wrap ${
                            isActive
                              ? "text-amber-100 font-bold"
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
          </div>
        </div>
      </div>
    </main>
  );
}
