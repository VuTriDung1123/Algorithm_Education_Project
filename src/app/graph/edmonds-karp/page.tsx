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
  GitBranch,
  Scissors,
  Gauge,
  ListOrdered,
} from "lucide-react";
import GraphView from "@/components/Visualization/Graph/GraphView";
import { HankoSeal } from "@/components/JapaneseDecor";
import {
  DSAnimationStep,
  DSAuxiliary,
  GraphStateData,
} from "@/lib/data-structures/types";
import {
  AugmentingPathRecord,
  EDMONDS_KARP_PRESETS,
  EdmondsKarpPresetId,
  createEdmondsKarpGraph,
  generateEdmondsKarp,
} from "@/lib/search/edmondsKarpLogic";
import { edmondsKarpSnippets } from "@/lib/search/edmondsKarpCode";

const MAX_STEPS = 2000;

interface ParsedEdmondsKarpAux {
  maxFlow: number;
  currentBottleneck: number | null;
  bfsQueue: string[];
  bfsIteration: number;
  activePathText: string | null;
  usedBackwardEdge: boolean;
  pathHistory: AugmentingPathRecord[];
  minCutSourceSide: string[];
  minCutSinkSide: string[];
  minCutEdges: string[];
  minCutCapacity: number | null;
  isComplete: boolean;
}

function isAugmentingPathRecord(value: unknown): value is AugmentingPathRecord {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.iteration === "number" &&
    Array.isArray(candidate.pathNodes) &&
    typeof candidate.pathText === "string" &&
    typeof candidate.bottleneck === "number" &&
    typeof candidate.cumulativeFlow === "number" &&
    typeof candidate.usedBackwardEdge === "boolean"
  );
}

function parseEdmondsKarpAux(aux: DSAuxiliary): ParsedEdmondsKarpAux {
  const maxFlow = typeof aux.maxFlow === "number" ? aux.maxFlow : 0;
  const currentBottleneck =
    typeof aux.currentBottleneck === "number" ? aux.currentBottleneck : null;
  const bfsQueue = Array.isArray(aux.bfsQueue)
    ? aux.bfsQueue.filter((item): item is string => typeof item === "string")
    : [];
  const bfsIteration =
    typeof aux.bfsIteration === "number" ? aux.bfsIteration : 0;
  const activePathText =
    typeof aux.activePathText === "string" ? aux.activePathText : null;
  const usedBackwardEdge = aux.usedBackwardEdge === true;
  const pathHistory = Array.isArray(aux.pathHistory)
    ? aux.pathHistory.filter(isAugmentingPathRecord)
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
    maxFlow,
    currentBottleneck,
    bfsQueue,
    bfsIteration,
    activePathText,
    usedBackwardEdge,
    pathHistory,
    minCutSourceSide,
    minCutSinkSide,
    minCutEdges,
    minCutCapacity,
    isComplete,
  };
}

const EdmondsKarpTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong>Edmonds–Karp</strong> là hiện thực hóa kinh điển của phương pháp{" "}
      <strong>Ford–Fulkerson</strong> cho bài toán{" "}
      <strong className="text-[#e9c987]">Luồng cực đại (Maximum Flow)</strong>, trong đó
      mỗi lượt tìm đường tăng luồng (augmenting path) từ nguồn <code>S</code> đến đích{" "}
      <code>T</code> đều dùng <strong>BFS</strong> trên{" "}
      <strong>đồ thị thặng dư (Residual Graph)</strong> để luôn chọn đường đi có{" "}
      <em>số cạnh ít nhất</em>.
    </p>
    <ul className="list-disc pl-5 space-y-2">
      <li>
        <strong>Đồ thị thặng dư (Residual Network):</strong> Với mỗi cạnh có hướng{" "}
        <code>u → v</code> có luồng <code>f</code> và sức chứa <code>c</code>:
        <ul className="list-disc pl-5 mt-1 space-y-1 text-slate-400">
          <li>
            <strong>Cạnh xuôi</strong> <code>u → v</code> còn dung lượng dư{" "}
            <code className="text-sky-300">c - f &gt; 0</code> (có thể đẩy thêm luồng).
          </li>
          <li>
            <strong>Cạnh ngược dư</strong> <code>v ↩ u</code> có dung lượng dư{" "}
            <code className="text-purple-300">f &gt; 0</code> — cho phép{" "}
            <em>hủy / hoàn trả</em> một phần luồng đã đẩy sai hướng trước đó để tái phân phối
            tối ưu!
          </li>
        </ul>
      </li>
      <li>
        <strong>Nút cổ chai (Bottleneck Δ):</strong> Sau khi BFS tìm được đường ngắn nhất{" "}
        <code>P</code> từ <code>S</code> đến <code>T</code>, lượng luồng tối đa có thể tăng là{" "}
        <code className="text-amber-300">Δ = min(residualCap(e))</code> với mọi cạnh{" "}
        <code>e ∈ P</code>. Ta cộng <code>Δ</code> trên cạnh xuôi và trừ <code>Δ</code> trên
        cạnh ngược dư.
      </li>
      <li>
        <strong>Định lý Max-Flow Min-Cut (Luồng cực đại = Lát cắt cực tiểu):</strong> Thuật
        toán dừng khi BFS không thể tới <code>T</code>. Gọi <code>S-Cut</code> là tập các đỉnh
        vẫn tới được từ <code>S</code> trên đồ thị thặng dư cuối cùng và{" "}
        <code>T-Cut = V \ S-Cut</code>. Mọi cạnh đi từ <code>S-Cut</code> sang{" "}
        <code>T-Cut</code> đều đã bão hòa (<code>flow = cap</code>), và tổng sức chứa của
        chúng bằng chính xác <strong>Max Flow</strong>!
      </li>
      <li>
        <strong>Độ phức tạp thời gian — <span className="text-emerald-400 font-semibold">O(V · E²)</span>:</strong>{" "}
        Nhờ chọn đường đi ít cạnh nhất bằng BFS, khoảng cách từ <code>S</code> đến mọi đỉnh
        không bao giờ giảm qua các lượt tăng luồng. Mỗi cạnh chỉ trở thành cạnh bão hòa nút
        cổ chai tối đa <code>O(V)</code> lần, dẫn tới tổng số lượt BFS tối đa là{" "}
        <code>O(V · E)</code>, mỗi lượt BFS mất <code>O(E)</code> → tổng{" "}
        <span className="text-emerald-400 font-semibold">O(V · E²)</span> (không phụ thuộc
        vào giá trị sức chứa như Ford–Fulkerson dùng DFS!).
      </li>
    </ul>
  </div>
);

export default function EdmondsKarpPage() {
  const [presetId, setPresetId] = useState<EdmondsKarpPresetId>("clrs");
  const [baseGraph, setBaseGraph] = useState<GraphStateData>(() =>
    createEdmondsKarpGraph("clrs")
  );
  const [timeline, setTimeline] = useState<DSAnimationStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speed, setSpeed] = useState(750);
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);

  const activePreset =
    EDMONDS_KARP_PRESETS.find((p) => p.id === presetId) ?? EDMONDS_KARP_PRESETS[0];

  const collectSteps = useCallback((id: EdmondsKarpPresetId): DSAnimationStep[] => {
    const steps: DSAnimationStep[] = [];
    for (const step of generateEdmondsKarp(id)) {
      steps.push(step);
      if (steps.length >= MAX_STEPS) break;
    }
    return steps;
  }, []);

  const reset = useCallback(() => {
    setBaseGraph(createEdmondsKarpGraph(presetId));
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
  }, [presetId]);

  const handlePresetChange = (nextPreset: EdmondsKarpPresetId) => {
    if (nextPreset === presetId) return;
    setPresetId(nextPreset);
    setBaseGraph(createEdmondsKarpGraph(nextPreset));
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
    `Sẵn sàng chạy Edmonds–Karp trên ${activePreset.label}. Nhấn "Bắt đầu" hoặc "Tiến" để quan sát từng bước BFS trên đồ thị thặng dư.`;
  const parsedAux = parseEdmondsKarpAux(activeStep?.auxiliary ?? {});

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

  const codeLines = edmondsKarpSnippets.javascript.split("\n");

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
                  <HankoSeal kanji="流" title="Edmonds–Karp" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0]">
                    Lý thuyết Edmonds–Karp &amp; Định lý Max-Flow Min-Cut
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
              <EdmondsKarpTheory />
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
          aria-label="Mở lý thuyết Edmonds–Karp"
        >
          <BookOpen size={18} />
          <span>Lý thuyết</span>
        </button>
      </div>

      {/* HEADER */}
      <div className="flex items-center gap-3 mb-1.5">
        <HankoSeal kanji="流" title="エドモンズ・カープ" size="md" />
        <h1 className="text-3xl md:text-4xl font-extrabold bg-linear-to-r from-[#f4ece0] via-[#e9c987] to-amber-500 bg-clip-text text-transparent">
          Edmonds–Karp (Max Flow)
        </h1>
      </div>
      <p className="text-slate-400 text-sm mb-4 text-center max-w-2xl">
        Ford–Fulkerson bằng BFS tìm đường tăng luồng ngắn nhất trên đồ thị thặng dư (エドモンズ・カープ · O(V·E²))
      </p>

      {/* PRESET SELECTOR */}
      <div className="flex flex-wrap items-center justify-center gap-2 bg-slate-900 border border-[#d4a359]/25 p-1.5 rounded-xl mb-1">
        {EDMONDS_KARP_PRESETS.map((preset) => (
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
        {/* LEFT COLUMN: VISUALIZATION + TELEMETRY + CONTROLS */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          {/* GRAPH & METRICS CARD */}
          <div className="jp-shoji-panel rounded-xl p-4 md:p-5 flex flex-col gap-4">
            {/* LIVE METRICS ROW */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                    Nút cổ chai (Bottleneck Δ)
                  </span>
                  <div className="text-2xl font-mono font-extrabold text-amber-400">
                    {parsedAux.currentBottleneck !== null
                      ? `+${parsedAux.currentBottleneck}`
                      : "—"}
                  </div>
                </div>
                <Gauge size={22} className="text-amber-400/80 shrink-0" />
              </div>

              <div className="bg-slate-950/85 border border-slate-800 rounded-lg p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    Hàng đợi BFS {parsedAux.bfsIteration > 0 ? `(#${parsedAux.bfsIteration})` : ""}
                  </span>
                  <ListOrdered size={14} className="text-sky-400" />
                </div>
                <div className="flex flex-wrap items-center gap-1.5 min-h-[28px]">
                  {parsedAux.bfsQueue.length > 0 ? (
                    parsedAux.bfsQueue.map((nodeId, idx) => (
                      <span
                        key={`${nodeId}-${idx}`}
                        className={`px-2 py-0.5 rounded font-mono text-xs font-bold border ${
                          idx === 0
                            ? "bg-amber-500/20 border-amber-400/60 text-amber-200"
                            : "bg-sky-500/15 border-sky-400/40 text-sky-200"
                        }`}
                      >
                        {nodeId}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs font-mono text-slate-500">Trống</span>
                  )}
                </div>
              </div>
            </div>

            {/* ACTIVE AUGMENTING PATH OR MIN-CUT BANNER */}
            {parsedAux.isComplete && parsedAux.minCutCapacity !== null ? (
              <div className="rounded-lg bg-rose-950/40 border border-rose-500/45 p-3 flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-300">
                    <Scissors size={14} /> Định lý Max-Flow Min-Cut đã xác thực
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
                    Đường tăng luồng: {parsedAux.activePathText}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-950/80 border border-slate-700 font-bold">
                    Δ = +{parsedAux.currentBottleneck ?? 0}
                    {parsedAux.usedBackwardEdge ? " · Có đẩy ngược dư ↩" : ""}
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
                <span className="w-3 h-0.5 bg-sky-400 inline-block" />
                BFS duyệt cạnh dư
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-yellow-400 inline-block" />
                Đường tăng luồng
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-blue-500 inline-block" />
                Đã tăng luồng / S-Cut
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-purple-400 inline-block" />
                Đẩy ngược dư (↩)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 border-t-2 border-dashed border-rose-500 inline-block" />
                Bão hòa (flow=cap) / Min-Cut
              </span>
            </div>
          </div>

          {/* LIVE MESSAGE BAR */}
          <div
            className={`bg-slate-900 border-l-4 ${
              parsedAux.isComplete
                ? "border-emerald-400"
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

          {/* AUGMENTING PATH HISTORY PANEL */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl">
            <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-[#e9c987]">
                <GitBranch size={15} className="text-amber-400" />
                <span>Lịch sử các đường tăng luồng (Augmenting Paths)</span>
              </div>
              <span className="text-xs font-mono text-slate-500">
                {parsedAux.pathHistory.length} lượt tăng
              </span>
            </div>
            {parsedAux.pathHistory.length === 0 ? (
              <p className="text-xs font-mono text-slate-500 py-2">
                Chưa có đường tăng luồng nào được ghi nhận. Chạy mô phỏng để theo dõi từng lần
                BFS tăng luồng.
              </p>
            ) : (
              <div className="space-y-2">
                {parsedAux.pathHistory.map((item) => (
                  <div
                    key={item.iteration}
                    className={`rounded-lg px-3 py-2 border flex flex-wrap items-center justify-between gap-2 text-xs font-mono ${
                      item.usedBackwardEdge
                        ? "bg-purple-950/30 border-purple-500/40"
                        : "bg-slate-950/80 border-slate-800"
                    }`}
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-bold">
                        BFS #{item.iteration}
                      </span>
                      <span className="text-slate-100 font-semibold">{item.pathText}</span>
                      {item.usedBackwardEdge && (
                        <span className="px-1.5 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 text-purple-200 text-[10px]">
                          Đẩy ngược dư ↩
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-amber-300 font-bold">Δ = +{item.bottleneck}</span>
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
                O(V·E²)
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
