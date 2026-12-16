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
  Layers,
  GitBranch,
} from "lucide-react";
import GraphView from "@/components/Visualization/Graph/GraphView";
import { HankoSeal, KintsugiDivider } from "@/components/JapaneseDecor";
import { GraphStateData } from "@/lib/data-structures/types";
import {
  TARJAN_PRESETS,
  TarjanPresetId,
  TarjanStep,
  createTarjanGraph,
  generateTarjanSCC,
} from "@/lib/search/tarjanLogic";
import { tarjanSnippets } from "@/lib/search/tarjanCode";

const MAX_STEPS = 2000;

const SCC_CHIP_STYLES = [
  "bg-emerald-700/25 border-emerald-400/75 text-emerald-200",
  "bg-amber-700/25 border-amber-400/75 text-amber-200",
  "bg-rose-700/25 border-rose-400/75 text-rose-200",
  "bg-sky-700/25 border-sky-400/75 text-sky-200",
  "bg-violet-700/25 border-violet-400/75 text-violet-200",
] as const;

const SCC_DOT_STYLES = [
  "bg-emerald-400",
  "bg-amber-400",
  "bg-rose-400",
  "bg-sky-400",
  "bg-violet-400",
] as const;

const EDGE_KIND_META = {
  TREE: {
    label: "Tree Edge",
    className: "bg-sky-500/20 border-sky-400/60 text-sky-200",
  },
  BACK: {
    label: "Back-Edge (onStack)",
    className: "bg-purple-500/20 border-purple-400/60 text-purple-200",
  },
  CROSS: {
    label: "Cross-Edge (Bỏ qua)",
    className: "bg-red-500/20 border-red-400/60 text-red-200",
  },
} as const;

const TarjanTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong className="text-[#e9c987]">
        Thuật toán Tarjan (Tarjan&apos;s SCC · タージャン法)
      </strong>{" "}
      tìm toàn bộ{" "}
      <strong>Thành phần liên thông mạnh (Strongly Connected Components — SCC)</strong>{" "}
      của đồ thị có hướng chỉ trong{" "}
      <span className="text-emerald-400 font-semibold">duy nhất 1 lượt duyệt DFS</span>{" "}
      với độ phức tạp thời gian{" "}
      <code className="text-[#e9c987] font-mono">O(V + E)</code> và bộ nhớ{" "}
      <code className="text-[#e9c987] font-mono">O(V)</code>.
    </p>

    <div className="rounded-xl bg-slate-950/75 border border-[#d4a359]/25 p-4 space-y-2">
      <h3 className="font-bold text-[#e9c987]">Hai chỉ số cốt lõi trên mỗi đỉnh u</h3>
      <ul className="list-disc pl-5 space-y-1.5">
        <li>
          <code className="text-amber-300 font-mono">disc[u]</code> (Discovery Time):
          Thời điểm lần đầu tiên DFS chạm tới đỉnh <code>u</code> (tăng dần từ 0).
        </li>
        <li>
          <code className="text-sky-300 font-mono">low[u]</code> (Low-Link Value):
          Chỉ số <code>disc</code> nhỏ nhất có thể đi tới được từ cây con DFS gốc{" "}
          <code>u</code> thông qua tối đa một cạnh ngược trỏ vào đỉnh{" "}
          <strong>đang nằm trên Tarjan Stack</strong>.
        </li>
      </ul>
    </div>

    <div className="space-y-2">
      <h3 className="font-bold text-[#e9c987]">
        Phân loại 3 loại cạnh khi duyệt cạnh u → v
      </h3>
      <ul className="list-disc pl-5 space-y-1.5">
        <li>
          <strong className="text-sky-300">Tree Edge (disc[v] === -1):</strong> Đỉnh{" "}
          <code>v</code> chưa thăm → gọi đệ quy <code>dfs(v)</code>, sau khi quay lui
          cập nhật{" "}
          <code className="font-mono text-[#e9c987]">
            low[u] = min(low[u], low[v])
          </code>
          .
        </li>
        <li>
          <strong className="text-purple-300">Back-Edge (onStack[v] === true):</strong>{" "}
          Đỉnh <code>v</code> đang nằm trên Stack (thuộc cùng SCC đang mở) → cập nhật{" "}
          <code className="font-mono text-[#e9c987]">
            low[u] = min(low[u], disc[v])
          </code>
          .
        </li>
        <li>
          <strong className="text-red-300">
            Cross-Edge (disc[v] ≠ -1 và onStack[v] === false):
          </strong>{" "}
          Đỉnh <code>v</code> đã chốt vào một SCC trước đó →{" "}
          <strong>BẮT BUỘC BỎ QUA</strong>! Nếu không kiểm tra{" "}
          <code>onStack[v]</code>, <code>low[u]</code> sẽ bị hạ sai về chỉ số của SCC
          khác.
        </li>
      </ul>
    </div>

    <div className="rounded-xl bg-slate-950/75 border border-emerald-500/30 p-4 space-y-1.5">
      <h3 className="font-bold text-emerald-300">
        Điều kiện chốt gốc SCC: low[u] === disc[u]
      </h3>
      <p>
        Sau khi duyệt hết các cạnh ra của <code>u</code>, nếu{" "}
        <code className="font-mono text-emerald-300">low[u] === disc[u]</code> thì không
        có đường nào từ cây con của <code>u</code> vòng lên tổ tiên phía trên{" "}
        <code>u</code>. Lúc này <code>u</code> chính là{" "}
        <strong>gốc (SCC Root)</strong>: ta liên tục <code>pop()</code> các đỉnh khỏi
        Stack (và đặt <code>onStack[w] = false</code>) cho đến khi lấy ra chính{" "}
        <code>u</code> để hoàn thiện một SCC!
      </p>
    </div>

    <p className="text-xs text-slate-400 border-t border-slate-800 pt-3">
      <strong>Độ phức tạp:</strong> Thời gian{" "}
      <span className="text-emerald-400 font-mono font-semibold">O(V + E)</span> (mỗi
      đỉnh push/pop đúng 1 lần, mỗi cạnh xét đúng 1 lần), không cần dựng đồ thị chuyển
      vị Gᵀ như Kosaraju. Các SCC được phát hiện theo{" "}
      <em>thứ tự Topo ngược</em> của đồ thị cô đọng (Condensation DAG).
    </p>
  </div>
);

export default function TarjanPage() {
  const [preset, setPreset] = useState<TarjanPresetId>("classic");
  const [baseGraph, setBaseGraph] = useState<GraphStateData>(() =>
    createTarjanGraph("classic")
  );
  const [timeline, setTimeline] = useState<TarjanStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speed, setSpeed] = useState(750);
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);

  const collectSteps = useCallback((selectedPreset: TarjanPresetId): TarjanStep[] => {
    const steps: TarjanStep[] = [];
    for (const step of generateTarjanSCC(selectedPreset)) {
      steps.push(step);
      if (steps.length >= MAX_STEPS) break;
    }
    return steps;
  }, []);

  const reset = useCallback(() => {
    setIsAnimating(false);
    setBaseGraph(createTarjanGraph(preset));
    setTimeline([]);
    setCurrentStep(0);
  }, [preset]);

  const handlePresetChange = (nextPreset: TarjanPresetId) => {
    if (nextPreset === preset || isAnimating) return;
    setPreset(nextPreset);
    setBaseGraph(createTarjanGraph(nextPreset));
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
      if (timer) clearTimeout(timer);
    };
  }, [isAnimating, currentStep, timeline.length, speed]);

  const activeStep = timeline[currentStep];
  const currentGraph = activeStep?.graphState ?? baseGraph;
  const currentMessage =
    activeStep?.message ??
    "Sẵn sàng. Nhấn Bắt đầu hoặc Tiến từng bước để quan sát Tarjan tìm SCC trong 1 lượt DFS.";

  const discMap = activeStep?.auxiliary.disc ?? {};
  const lowMap = activeStep?.auxiliary.low ?? {};
  const onStackMap = activeStep?.auxiliary.onStack ?? {};
  const tarjanStack = activeStep?.auxiliary.stack ?? [];
  const discoveredSccs = activeStep?.auxiliary.sccs ?? [];
  const activeEdge = activeStep?.auxiliary.activeEdge;
  const activeCurrentNode = activeStep?.auxiliary.currentNode;
  const poppingRoot = activeStep?.auxiliary.poppingRoot;

  const handlePlayPause = () => {
    if (isAnimating) {
      setIsAnimating(false);
      return;
    }
    if (timeline.length === 0) {
      const steps = collectSteps(preset);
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
    if (timeline.length === 0 || currentStep <= 0) return;
    setIsAnimating(false);
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  const handleStepForward = () => {
    setIsAnimating(false);
    if (timeline.length === 0) {
      const steps = collectSteps(preset);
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

  const activePresetMeta =
    TARJAN_PRESETS.find((item) => item.id === preset) ?? TARJAN_PRESETS[0];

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
              className="jp-shoji-panel p-6 rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto custom-scrollbar"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2.5">
                  <HankoSeal kanji="強" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0]">
                    Lý thuyết Tarjan&apos;s SCC — 1 lượt DFS O(V + E)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsTheoryOpen(false)}
                  className="text-slate-400 hover:text-white transition-colors"
                  aria-label="Đóng lý thuyết"
                >
                  <X size={20} />
                </button>
              </div>
              <TarjanTheory />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TOP BAR */}
      <div className="w-full max-w-7xl mb-5 flex justify-between items-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900/90 border border-[#d4a359]/25 text-slate-300 hover:text-[#e9c987] hover:border-[#d4a359]/60 transition-all text-sm"
        >
          <ArrowLeft size={16} />
          <span>Trở về Đạo Quán</span>
        </Link>

        <button
          type="button"
          onClick={() => setIsTheoryOpen(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900/90 border border-[#d4a359]/30 text-[#e9c987] hover:border-[#d4a359]/70 hover:bg-slate-800/80 transition-all text-sm font-medium"
        >
          <BookOpen size={16} />
          <span>Lý thuyết O(V + E)</span>
        </button>
      </div>

      {/* HEADER */}
      <div className="flex flex-col items-center text-center mb-5">
        <div className="flex items-center gap-2.5 mb-2">
          <HankoSeal kanji="強" title="Strongly Connected Components" size="sm" />
          <span className="text-xs uppercase tracking-[0.22em] text-[#d4a359] font-mono">
            Single-Pass DFS SCC · タージャン法
          </span>
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold mb-1.5 bg-linear-to-r from-[#f4ece0] via-[#e9c987] to-[#d4a359] bg-clip-text text-transparent">
          Tarjan&apos;s Algorithm (SCC)
        </h1>
        <p className="text-slate-400 text-sm max-w-2xl">
          {activePresetMeta.description}
        </p>
        <KintsugiDivider className="w-44 mt-3" />
      </div>

      {/* PRESET SELECTOR */}
      <div className="flex flex-wrap items-center justify-center gap-2 jp-shoji-panel p-1.5 rounded-xl mb-6">
        {TARJAN_PRESETS.map((item) => {
          const isSelected = preset === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handlePresetChange(item.id)}
              disabled={isAnimating}
              className={`px-4 py-2 rounded-lg text-xs md:text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                isSelected
                  ? "bg-[#d4a359] text-slate-950 shadow"
                  : "text-slate-300 hover:text-[#e9c987] hover:bg-slate-800/70"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* MAIN GRID */}
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT 2 COLS: VISUALIZATION + PANELS + CONTROLS */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          <div className="jp-shoji-panel rounded-2xl p-4 md:p-5 relative overflow-hidden flex flex-col gap-4">
            {/* TOP LEGEND & ACTIVE EDGE INDICATOR */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 pb-3 text-[11px] font-mono">
              <div className="flex flex-wrap items-center gap-3 text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-yellow-600 border border-yellow-400" />
                  Đang xét (u)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-purple-600 border border-purple-300" />
                  Đang trên Stack
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-emerald-700 border border-emerald-300" />
                  SCC đã chốt
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#e9c987]">
                  <span className="px-1 py-0.5 rounded bg-slate-950 border border-[#d4a359]/60 text-[9px]">
                    d/l
                  </span>
                  disc / low
                </span>
              </div>

              <div className="flex items-center gap-2">
                {activeEdge && (
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${
                      EDGE_KIND_META[activeEdge.kind].className
                    }`}
                  >
                    <GitBranch size={12} />
                    {activeEdge.source}→{activeEdge.target}:{" "}
                    {EDGE_KIND_META[activeEdge.kind].label}
                  </span>
                )}
                {poppingRoot && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-emerald-400/60 bg-emerald-500/20 text-emerald-200 text-[11px] font-semibold">
                    Root SCC: {poppingRoot}
                  </span>
                )}
              </div>
            </div>

            {/* GRAPH CANVAS */}
            <GraphView graph={currentGraph} containerHeight={350} />

            {/* LIVE DISC / LOW TABLE */}
            <div className="w-full bg-slate-950/75 border border-slate-800 rounded-xl p-3">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs text-[#d4a359] uppercase tracking-wider font-semibold font-mono">
                  Bảng chỉ số disc[u] / low[u] &amp; Trạng thái
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  timer ={" "}
                  <strong className="text-[#e9c987]">
                    {activeStep?.auxiliary.timer ?? 0}
                  </strong>
                </span>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-7 md:grid-cols-8 gap-2">
                {currentGraph.nodes.map((node) => {
                  const d = discMap[node.id];
                  const l = lowMap[node.id];
                  const isVisited = d !== undefined && d !== -1;
                  const isOnStack = Boolean(onStackMap[node.id]);
                  const sccIdx =
                    typeof node.auxiliary?.sccIndex === "number"
                      ? node.auxiliary.sccIndex
                      : undefined;
                  const isCurrent = activeCurrentNode === node.id;
                  const isRootMatch = isVisited && l === d && (isOnStack || poppingRoot === node.id);

                  return (
                    <div
                      key={node.id}
                      className={`rounded-lg border px-2 py-1.5 text-center transition-colors ${
                        isCurrent
                          ? "bg-yellow-500/15 border-yellow-400/70"
                          : sccIdx !== undefined
                            ? SCC_CHIP_STYLES[sccIdx % SCC_CHIP_STYLES.length]
                            : isOnStack
                              ? "bg-purple-950/50 border-purple-500/60"
                              : "bg-slate-900/70 border-slate-800"
                      }`}
                    >
                      <div className="flex items-center justify-center gap-1 mb-0.5">
                        <span className="font-mono font-bold text-xs text-slate-100">
                          {node.id}
                        </span>
                        {isRootMatch && (
                          <span
                            title="low[u] === disc[u]"
                            className="w-1.5 h-1.5 rounded-full bg-emerald-400"
                          />
                        )}
                      </div>
                      <div className="font-mono text-xs font-bold text-[#e9c987]">
                        {isVisited ? `${d}/${l}` : "—/—"}
                      </div>
                      <div className="text-[10px] font-mono mt-0.5 truncate text-slate-300/90">
                        {sccIdx !== undefined
                          ? `SCC #${sccIdx + 1}`
                          : isOnStack
                            ? "onStack"
                            : "chưa thăm"}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* LIVE TARJAN STACK & DISCOVERED SCC GROUPS */}
            <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* TARJAN STACK */}
              <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs text-[#d4a359] uppercase tracking-wider font-semibold font-mono flex items-center gap-1.5">
                    <Layers size={14} /> Tarjan Stack (LIFO)
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {tarjanStack.length} đỉnh
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 min-h-[38px]">
                  {tarjanStack.length > 0 ? (
                    tarjanStack.map((nodeId, idx) => {
                      const isTop = idx === tarjanStack.length - 1;
                      return (
                        <div
                          key={`stack-${nodeId}-${idx}`}
                          className={`relative px-2.5 py-1.5 rounded-lg border font-mono text-xs font-bold flex items-center gap-1.5 ${
                            isTop
                              ? "border-amber-400 bg-amber-500/20 text-amber-200 shadow"
                              : "border-purple-500/60 bg-purple-500/15 text-purple-200"
                          }`}
                        >
                          <span>{nodeId}</span>
                          <span className="text-[10px] opacity-80">
                            {discMap[nodeId]}/{lowMap[nodeId]}
                          </span>
                          {isTop && (
                            <span className="text-[9px] uppercase px-1 rounded bg-amber-400 text-slate-950 font-extrabold">
                              TOP
                            </span>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <span className="text-slate-500 italic text-xs">
                      Stack đang trống
                    </span>
                  )}
                </div>
              </div>

              {/* DISCOVERED SCC GROUPS */}
              <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs text-[#d4a359] uppercase tracking-wider font-semibold font-mono">
                    Các SCC đã phát hiện
                  </span>
                  <span className="text-[11px] font-mono text-emerald-400 font-semibold">
                    {discoveredSccs.length} nhóm
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 min-h-[38px] items-center">
                  {discoveredSccs.length > 0 ? (
                    discoveredSccs.map((group, idx) => (
                      <div
                        key={`scc-${idx}`}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-mono text-xs font-bold ${
                          SCC_CHIP_STYLES[idx % SCC_CHIP_STYLES.length]
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            SCC_DOT_STYLES[idx % SCC_DOT_STYLES.length]
                          }`}
                        />
                        <span>SCC #{idx + 1}:</span>
                        <span>{"{" + group.join(", ") + "}"}</span>
                      </div>
                    ))
                  ) : (
                    <span className="text-slate-500 italic text-xs">
                      Chưa chốt SCC nào
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* STATUS BAR */}
          <div className="jp-shoji-panel border-l-4 border-l-[#d4a359] p-4 rounded-r-xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Activity size={18} className="text-[#e9c987] shrink-0" />
              <p className="font-mono text-slate-200 text-sm leading-relaxed">
                {currentMessage}
              </p>
            </div>
            {timeline.length > 0 && (
              <span className="text-xs font-mono text-slate-400 shrink-0">
                Bước{" "}
                <strong className="text-[#e9c987]">{currentStep + 1}</strong> /{" "}
                {timeline.length}
              </span>
            )}
          </div>

          {/* PLAYBACK CONTROLS */}
          <div className="jp-shoji-panel rounded-2xl p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handlePlayPause}
                className="px-5 py-2 bg-[#d4a359] hover:bg-[#e9c987] text-slate-950 rounded-lg font-bold text-sm flex items-center gap-2 transition-colors"
              >
                {isAnimating ? <Pause size={17} /> : <Play size={17} />}
                <span>{playLabel}</span>
              </button>

              <button
                type="button"
                onClick={handleStepBackward}
                disabled={timeline.length === 0 || currentStep <= 0}
                className="px-3.5 py-2 bg-slate-900 border border-slate-700 hover:border-[#d4a359]/60 text-slate-200 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <SkipBack size={16} /> Lùi
              </button>

              <button
                type="button"
                onClick={handleStepForward}
                disabled={timeline.length > 0 && currentStep >= timeline.length - 1}
                className="px-3.5 py-2 bg-slate-900 border border-slate-700 hover:border-[#d4a359]/60 text-slate-200 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Tiến <SkipForward size={16} />
              </button>

              <div className="h-7 w-px bg-slate-700/80 mx-1 hidden sm:block" />

              <button
                type="button"
                onClick={reset}
                className="px-3.5 py-2 bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw size={16} /> Reset
              </button>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2.5 border-t border-slate-800/90">
              <span className="text-xs text-slate-400">Nhanh</span>
              <input
                type="range"
                min={200}
                max={1500}
                step={50}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                aria-label="Tốc độ mô phỏng Tarjan"
                className="w-48 accent-[#d4a359] cursor-pointer"
              />
              <span className="text-xs text-slate-400">Chậm</span>
              <span className="text-xs font-mono text-[#e9c987] bg-slate-950 border border-slate-800 px-2 py-0.5 rounded">
                {speed}ms
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT COL: SYNCHRONIZED PSEUDOCODE */}
        <div className="lg:col-span-1">
          <div className="jp-shoji-panel rounded-2xl overflow-hidden sticky top-6">
            <div className="flex items-center justify-between gap-2 p-4 border-b border-slate-800 bg-slate-950/80">
              <div className="flex items-center gap-2">
                <Code2 size={18} className="text-[#e9c987]" />
                <span className="font-bold text-slate-100 text-sm">
                  Mã giả Tarjan đồng bộ
                </span>
              </div>
              <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-[#d4a359]/20 border border-[#d4a359]/50 text-[#e9c987]">
                O(V + E)
              </span>
            </div>
            <div className="p-3.5 bg-[#141012] overflow-x-auto min-h-[460px]">
              <table className="w-full border-collapse font-mono text-xs leading-relaxed">
                <tbody>
                  {tarjanSnippets.javascript.split("\n").map((line, i) => {
                    const isActive =
                      timeline.length > 0 && activeStep?.codeLine === i + 1;
                    return (
                      <tr
                        key={i}
                        className={`${
                          isActive ? "bg-[#d4a359]/25" : ""
                        } transition-colors`}
                      >
                        <td className="w-6 text-right pr-2.5 text-slate-600 border-r border-slate-800 select-none">
                          {i + 1}
                        </td>
                        <td
                          className={`pl-2.5 whitespace-pre-wrap ${
                            isActive
                              ? "text-[#faf5ec] font-bold"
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
