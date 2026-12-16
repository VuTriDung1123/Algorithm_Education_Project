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
  RefreshCw,
  ArrowRight,
} from "lucide-react";
import GraphView from "@/components/Visualization/Graph/GraphView";
import { HankoSeal, KintsugiDivider } from "@/components/JapaneseDecor";
import { GraphStateData } from "@/lib/data-structures/types";
import {
  KOSARAJU_PRESETS,
  KosarajuPhase,
  KosarajuPresetId,
  KosarajuStep,
  createKosarajuGraph,
  generateKosarajuSCC,
} from "@/lib/search/kosarajuLogic";
import { kosarajuSnippets } from "@/lib/search/kosarajuCode";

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

interface PhaseMeta {
  id: Exclude<KosarajuPhase, "DONE">;
  stepNum: number;
  title: string;
  subtitle: string;
}

const PHASES: readonly PhaseMeta[] = [
  {
    id: "PASS1",
    stepNum: 1,
    title: "Pha 1: DFS trên G",
    subtitle: "Ghi thứ tự kết thúc #1..#N",
  },
  {
    id: "TRANSPOSE",
    stepNum: 2,
    title: "Pha 2: Chuyển vị Gᵀ",
    subtitle: "Đảo ngược mọi cạnh u → v",
  },
  {
    id: "PASS2",
    stepNum: 3,
    title: "Pha 3: DFS trên Gᵀ",
    subtitle: "Pop Stack & gom từng SCC",
  },
];

const phaseRank = (phase: KosarajuPhase | undefined): number => {
  if (phase === "PASS1") return 1;
  if (phase === "TRANSPOSE") return 2;
  if (phase === "PASS2") return 3;
  if (phase === "DONE") return 4;
  return 0;
};

const KosarajuTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong className="text-[#e9c987]">
        Thuật toán Kosaraju (Kosaraju&apos;s SCC · コサラジュ法)
      </strong>{" "}
      tìm toàn bộ{" "}
      <strong>Thành phần liên thông mạnh (Strongly Connected Components — SCC)</strong>{" "}
      bằng <strong>2 lượt DFS</strong> kết hợp bước{" "}
      <strong>đảo ngược đồ thị (Graph Transpose Gᵀ)</strong> với độ phức tạp{" "}
      <code className="text-[#e9c987] font-mono">O(V + E)</code>.
    </p>

    <div className="rounded-xl bg-slate-950/75 border border-[#d4a359]/25 p-4 space-y-2">
      <h3 className="font-bold text-[#e9c987]">3 Pha kinh điển của Kosaraju</h3>
      <ol className="list-decimal pl-5 space-y-1.5">
        <li>
          <strong className="text-sky-300">Pha 1 — Pass 1 DFS trên G:</strong> Duyệt DFS
          toàn bộ đồ thị gốc. Mỗi khi một đỉnh <code>u</code> kết thúc duyệt hết nhánh
          con (post-order), đẩy <code>u</code> vào <strong>Finish Stack</strong> (gắn
          nhãn <code>#1, #2, ..., #N</code>). Đỉnh nằm trên cùng Stack chắc chắn thuộc
          một <em>SCC nguồn (Source SCC)</em> của đồ thị cô đọng.
        </li>
        <li>
          <strong className="text-purple-300">Pha 2 — Chuyển vị đồ thị G → Gᵀ:</strong>{" "}
          Đảo chiều mọi cạnh có hướng <code>u → v</code> thành <code>v → u</code>. Phép
          chuyển vị <strong>giữ nguyên 100% tập SCC</strong> (vì tính đi tới lẫn nhau
          mang tính đối xứng), nhưng đảo ngược các cạnh nối giữa các SCC: SCC nguồn của G
          biến thành <em>SCC đích (Sink SCC)</em> trên Gᵀ!
        </li>
        <li>
          <strong className="text-emerald-300">Pha 3 — Pass 2 DFS trên Gᵀ:</strong>{" "}
          Lần lượt <code>pop()</code> từng đỉnh từ Finish Stack (thứ tự kết thúc lớn nhất
          trước). Vì các cầu nối đã bị đảo chiều, mỗi lượt <code>dfs2(u)</code> trên Gᵀ
          bị &ldquo;nhốt chặt&rdquo; đúng trong SCC của <code>u</code> và không thể tràn
          sang SCC khác!
        </li>
      </ol>
    </div>

    <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-4">
      <h3 className="font-bold text-[#e9c987] mb-2.5">
        So sánh Kosaraju vs. Tarjan (Cùng độ phức tạp O(V + E))
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse font-mono">
          <thead>
            <tr className="border-b border-slate-700 text-slate-400 text-left">
              <th className="py-1.5 pr-3">Tiêu chí</th>
              <th className="py-1.5 pr-3 text-purple-300">Kosaraju</th>
              <th className="py-1.5 text-[#e9c987]">Tarjan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80 font-sans text-slate-300">
            <tr>
              <td className="py-1.5 pr-3 font-semibold text-slate-200">Số lượt DFS</td>
              <td className="py-1.5 pr-3">2 lượt DFS (trên G và Gᵀ)</td>
              <td className="py-1.5">1 lượt DFS duy nhất</td>
            </tr>
            <tr>
              <td className="py-1.5 pr-3 font-semibold text-slate-200">Thời gian</td>
              <td className="py-1.5 pr-3 font-mono text-emerald-400">O(V + E)</td>
              <td className="py-1.5 font-mono text-emerald-400">O(V + E)</td>
            </tr>
            <tr>
              <td className="py-1.5 pr-3 font-semibold text-slate-200">Bộ nhớ phụ</td>
              <td className="py-1.5 pr-3">O(V + E) (cần lưu Gᵀ)</td>
              <td className="py-1.5">O(V) (disc, low, stack)</td>
            </tr>
            <tr>
              <td className="py-1.5 pr-3 font-semibold text-slate-200">Thứ tự SCC</td>
              <td className="py-1.5 pr-3">Thứ tự Topo thuận (Source → Sink)</td>
              <td className="py-1.5">Thứ tự Topo ngược (Sink → Source)</td>
            </tr>
            <tr>
              <td className="py-1.5 pr-3 font-semibold text-slate-200">Ưu điểm</td>
              <td className="py-1.5 pr-3">Trực quan, dễ cài &amp; dễ chứng minh</td>
              <td className="py-1.5">Hằng số nhỏ hơn, tối ưu cache</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
);

export default function KosarajuPage() {
  const [preset, setPreset] = useState<KosarajuPresetId>("classic");
  const [baseGraph, setBaseGraph] = useState<GraphStateData>(() =>
    createKosarajuGraph("classic")
  );
  const [timeline, setTimeline] = useState<KosarajuStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speed, setSpeed] = useState(750);
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);

  const collectSteps = useCallback((selectedPreset: KosarajuPresetId): KosarajuStep[] => {
    const steps: KosarajuStep[] = [];
    for (const step of generateKosarajuSCC(selectedPreset)) {
      steps.push(step);
      if (steps.length >= MAX_STEPS) break;
    }
    return steps;
  }, []);

  const reset = useCallback(() => {
    setIsAnimating(false);
    setBaseGraph(createKosarajuGraph(preset));
    setTimeline([]);
    setCurrentStep(0);
  }, [preset]);

  const handlePresetChange = (nextPreset: KosarajuPresetId) => {
    if (nextPreset === preset || isAnimating) return;
    setPreset(nextPreset);
    setBaseGraph(createKosarajuGraph(nextPreset));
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
    "Sẵn sàng. Nhấn Bắt đầu hoặc Tiến từng bước để theo dõi 3 pha Kosaraju: DFS(G) → Đảo cạnh Gᵀ → DFS(Gᵀ).";

  const activePhase = activeStep?.auxiliary.phase;
  const isTransposed = Boolean(activeStep?.auxiliary.isTransposed);
  const finishStack = activeStep?.auxiliary.finishStack ?? [];
  const finishOrder = activeStep?.auxiliary.finishOrder ?? {};
  const discoveredSccs = activeStep?.auxiliary.sccs ?? [];
  const currentPhaseRank = phaseRank(activePhase);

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
    KOSARAJU_PRESETS.find((item) => item.id === preset) ?? KOSARAJU_PRESETS[0];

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
                  <HankoSeal kanji="転" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0]">
                    Lý thuyết Kosaraju &amp; So sánh với Tarjan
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
              <KosarajuTheory />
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
          <span>Lý thuyết &amp; So sánh Tarjan</span>
        </button>
      </div>

      {/* HEADER */}
      <div className="flex flex-col items-center text-center mb-5">
        <div className="flex items-center gap-2.5 mb-2">
          <HankoSeal kanji="転" title="Graph Transpose & 2-Pass DFS" size="sm" />
          <span className="text-xs uppercase tracking-[0.22em] text-[#d4a359] font-mono">
            2-Pass DFS + Transpose Gᵀ · コサラジュ法
          </span>
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold mb-1.5 bg-linear-to-r from-[#f4ece0] via-[#e9c987] to-[#d4a359] bg-clip-text text-transparent">
          Kosaraju&apos;s Algorithm (SCC)
        </h1>
        <p className="text-slate-400 text-sm max-w-2xl">
          {activePresetMeta.description}
        </p>
        <KintsugiDivider className="w-44 mt-3" />
      </div>

      {/* PRESET SELECTOR */}
      <div className="flex flex-wrap items-center justify-center gap-2 jp-shoji-panel p-1.5 rounded-xl mb-6">
        {KOSARAJU_PRESETS.map((item) => {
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
        {/* LEFT 2 COLS: PHASE INDICATOR + CANVAS + STACK/SCC + CONTROLS */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          <div className="jp-shoji-panel rounded-2xl p-4 md:p-5 relative overflow-hidden flex flex-col gap-4">
            {/* LIVE 3-PHASE INDICATOR */}
            <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {PHASES.map((p, idx) => {
                const isActive = activePhase === p.id;
                const isDone = currentPhaseRank > p.stepNum;
                return (
                  <div
                    key={p.id}
                    className={`relative rounded-xl border px-3 py-2.5 transition-all ${
                      isActive
                        ? p.id === "TRANSPOSE"
                          ? "bg-purple-950/60 border-purple-400/80 shadow-lg"
                          : "bg-[#d4a359]/15 border-[#d4a359]/80 shadow-lg"
                        : isDone
                          ? "bg-emerald-950/35 border-emerald-500/50"
                          : "bg-slate-950/70 border-slate-800"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-mono font-bold ${
                          isActive
                            ? p.id === "TRANSPOSE"
                              ? "text-purple-200"
                              : "text-[#e9c987]"
                            : isDone
                              ? "text-emerald-300"
                              : "text-slate-400"
                        }`}
                      >
                        {p.title}
                      </span>
                      {idx < PHASES.length - 1 && (
                        <ArrowRight
                          size={13}
                          className="text-slate-600 hidden sm:block shrink-0"
                        />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">{p.subtitle}</p>
                  </div>
                );
              })}
            </div>

            {/* GRAPH ORIENTATION BANNER & LEGEND */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-y border-slate-800/90 py-2.5 text-[11px] font-mono">
              <div className="flex flex-wrap items-center gap-3 text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-yellow-600 border border-yellow-400" />
                  Đang thăm
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-purple-600 border border-purple-300" />
                  Đã đẩy Finish Stack
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-emerald-700 border border-emerald-300" />
                  SCC trên Gᵀ
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#e9c987]">
                  <span className="px-1 py-0.5 rounded bg-slate-950 border border-[#d4a359]/60 text-[9px]">
                    #k
                  </span>
                  Thứ tự kết thúc
                </span>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold transition-colors ${
                  isTransposed
                    ? "bg-purple-500/20 border-purple-400/70 text-purple-200"
                    : "bg-slate-900 border-slate-700 text-slate-300"
                }`}
              >
                <RefreshCw
                  size={12}
                  className={activePhase === "TRANSPOSE" ? "animate-spin" : ""}
                />
                {isTransposed
                  ? "Đồ thị chuyển vị Gᵀ (Cạnh đảo v → u)"
                  : "Đồ thị gốc G (Cạnh thuận u → v)"}
              </span>
            </div>

            {/* GRAPH CANVAS */}
            <GraphView graph={currentGraph} containerHeight={350} />

            {/* LIVE FINISH-ORDER STACK & DISCOVERED SCC GROUPS */}
            <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* FINISH-ORDER STACK */}
              <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs text-[#d4a359] uppercase tracking-wider font-semibold font-mono flex items-center gap-1.5">
                    <Layers size={14} /> Finish-Order Stack (LIFO)
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {finishStack.length} đỉnh còn lại
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 min-h-[38px]">
                  {finishStack.length > 0 ? (
                    finishStack.map((nodeId, idx) => {
                      const isTop = idx === finishStack.length - 1;
                      const rank = finishOrder[nodeId];
                      return (
                        <div
                          key={`fstack-${nodeId}-${idx}`}
                          className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs font-bold flex items-center gap-1.5 ${
                            isTop
                              ? "border-amber-400 bg-amber-500/20 text-amber-200 shadow"
                              : "border-purple-500/60 bg-purple-500/15 text-purple-200"
                          }`}
                        >
                          <span>{nodeId}</span>
                          {rank !== undefined && (
                            <span className="text-[10px] opacity-80">#{rank}</span>
                          )}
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
                      {activePhase === "DONE"
                        ? "Đã pop hết Finish Stack"
                        : "Finish Stack đang trống"}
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
                        key={`kscc-${idx}`}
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
                      Chưa chốt SCC nào (đợi Pha 3 trên Gᵀ)
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* STATUS BAR */}
          <div
            className={`jp-shoji-panel border-l-4 ${
              activePhase === "TRANSPOSE"
                ? "border-l-purple-400"
                : "border-l-[#d4a359]"
            } p-4 rounded-r-xl flex items-center justify-between gap-3`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <Activity
                size={18}
                className={
                  activePhase === "TRANSPOSE"
                    ? "text-purple-300 shrink-0"
                    : "text-[#e9c987] shrink-0"
                }
              />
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
                aria-label="Tốc độ mô phỏng Kosaraju"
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
                  Mã giả Kosaraju đồng bộ
                </span>
              </div>
              <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-[#d4a359]/20 border border-[#d4a359]/50 text-[#e9c987]">
                O(V + E)
              </span>
            </div>
            <div className="p-3.5 bg-[#141012] overflow-x-auto min-h-[460px]">
              <table className="w-full border-collapse font-mono text-xs leading-relaxed">
                <tbody>
                  {kosarajuSnippets.javascript.split("\n").map((line, i) => {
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
