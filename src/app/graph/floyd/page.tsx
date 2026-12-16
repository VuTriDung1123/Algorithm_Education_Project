"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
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
  AlertTriangle,
  Route,
  ArrowRight,
  Table2,
} from "lucide-react";
import GraphView from "@/components/Visualization/Graph/GraphView";
import DPTableView from "@/components/Visualization/DP/DPTableView";
import { HankoSeal } from "@/components/JapaneseDecor";
import { DPTableCell, DPTableState } from "@/lib/data-structures/types";
import {
  FLOYD_VERTICES,
  FloydAnimationStep,
  createFloydGraph,
  createInitialFloydDPTable,
  generateFloydWarshall,
  highlightFloydPathOnGraph,
  reconstructFloydPath,
} from "@/lib/search/floydLogic";
import { floydSnippets } from "@/lib/search/floydCode";

const MAX_STEPS = 2000;

function formatDistanceValue(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  if (value === Infinity) return "∞";
  if (value === -Infinity) return "-∞";
  return String(value);
}

const FloydTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong>Thuật toán Floyd–Warshall</strong> là thuật toán{" "}
      <strong>Quy hoạch động (Dynamic Programming)</strong> tìm{" "}
      <strong>đường đi ngắn nhất giữa mọi cặp đỉnh (All-Pairs Shortest Path)</strong>{" "}
      trên đồ thị có hướng (hoặc vô hướng) có trọng số, kể cả{" "}
      <span className="text-[#e9c987] font-semibold">cạnh mang trọng số âm</span>.
    </p>

    <div className="bg-slate-950/90 border border-[#d4a359]/30 rounded-xl p-3.5 font-mono text-xs md:text-sm text-[#e9c987]">
      dist[i][j] = min(dist[i][j], dist[i][k] + dist[k][j])
    </div>

    <ul className="list-disc pl-5 space-y-2">
      <li>
        <strong>Ý tưởng cốt lõi:</strong> Gọi <code>dist[i][j]</code> là độ dài đường đi ngắn nhất
        từ đỉnh <code>i</code> đến đỉnh <code>j</code> chỉ được phép đi qua các đỉnh trung gian
        thuộc tập <code>{"{0, 1, ..., k}"}</code>. Ở mỗi bước tăng <code>k</code>, ta thử xem việc đi
        vòng qua <code>k</code> (<code>i → k → j</code>) có ngắn hơn đường tốt nhất hiện tại không.
      </li>
      <li>
        <strong>Thứ tự 3 vòng lặp bắt buộc <code>k → i → j</code>:</strong> Vòng lặp{" "}
        <code className="text-amber-300">k</code> phải nằm ngoài cùng để khi xét đỉnh trung gian{" "}
        <code>k</code>, mọi khoảng cách chỉ dùng đỉnh trung gian <code>&lt; k</code> đã hội tụ chính
        xác.
      </li>
      <li>
        <strong>Phát hiện Chu trình âm (Negative Cycle):</strong> Ban đầu mọi phần tử đường chéo
        chính <code>dist[i][i] = 0</code>. Sau khi chạy xong, nếu tồn tại bất kỳ đỉnh{" "}
        <code>i</code> nào có{" "}
        <code className="text-red-400 font-semibold">dist[i][i] &lt; 0</code>, nghĩa là tồn tại
        đường đi từ <code>i</code> quay lại chính <code>i</code> với tổng trọng số âm — đồ thị có{" "}
        <strong>chu trình âm</strong>!
      </li>
      <li>
        <strong>Truy vết đường đi với ma trận <code>next[i][j]</code>:</strong> Khởi tạo{" "}
        <code>next[i][j] = j</code> cho mỗi cạnh trực tiếp <code>(i, j)</code>. Khi giãn qua{" "}
        <code>k</code> thành công, cập nhật <code>next[i][j] = next[i][k]</code>. Để khôi phục đường
        đi ngắn nhất từ <code>u</code> đến <code>v</code>, chỉ cần nhảy liên tiếp{" "}
        <code>curr = next[curr][v]</code> cho đến khi tới <code>v</code>.
      </li>
      <li>
        <strong>Độ phức tạp:</strong> Thời gian{" "}
        <span className="text-emerald-400 font-semibold">O(V³)</span>, bộ nhớ{" "}
        <span className="text-emerald-400 font-semibold">O(V²)</span>. Phù hợp nhất cho đồ thị dày
        (dense graph) hoặc kích thước vừa (<code>V ≤ 400–500</code>).
      </li>
    </ul>
  </div>
);

export default function FloydWarshallPage() {
  const [includeNegativeCycle, setIncludeNegativeCycle] = useState(false);
  const [baseGraph, setBaseGraph] = useState(() => createFloydGraph(false));
  const [baseTable, setBaseTable] = useState(() => createInitialFloydDPTable(false));
  const [timeline, setTimeline] = useState<FloydAnimationStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speed, setSpeed] = useState(700);
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);

  // Path reconstruction inspector controls (available when simulation completes without negative cycle)
  const [inspectStart, setInspectStart] = useState<string>("A");
  const [inspectEnd, setInspectEnd] = useState<string>("D");
  const [showNextMatrix, setShowNextMatrix] = useState(false);

  const collectSteps = useCallback((withNegCycle: boolean): FloydAnimationStep[] => {
    const steps: FloydAnimationStep[] = [];
    for (const step of generateFloydWarshall(withNegCycle)) {
      steps.push(step);
      if (steps.length >= MAX_STEPS) break;
    }
    return steps;
  }, []);

  const reset = useCallback(() => {
    setBaseGraph(createFloydGraph(includeNegativeCycle));
    setBaseTable(createInitialFloydDPTable(includeNegativeCycle));
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
  }, [includeNegativeCycle]);

  const handlePresetChange = (withNegCycle: boolean) => {
    if (withNegCycle === includeNegativeCycle) return;
    setIncludeNegativeCycle(withNegCycle);
    setBaseGraph(createFloydGraph(withNegCycle));
    setBaseTable(createInitialFloydDPTable(withNegCycle));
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

  const activeStep = timeline.length > 0 ? timeline[currentStep] : undefined;
  const isCompleted = timeline.length > 0 && currentStep >= timeline.length - 1;
  const floydMeta = activeStep?.floyd;
  const hasNegativeCycle = Boolean(floydMeta?.hasNegativeCycle);

  const canInspectPath =
    isCompleted && !hasNegativeCycle && floydMeta?.phase === "DONE";

  const inspectedPath = useMemo(() => {
    if (!canInspectPath || !floydMeta) return null;
    return reconstructFloydPath(
      inspectStart,
      inspectEnd,
      floydMeta.nextMatrix,
      floydMeta.vertices
    );
  }, [canInspectPath, floydMeta, inspectStart, inspectEnd]);

  const inspectedDistance = useMemo(() => {
    if (!canInspectPath || !floydMeta) return null;
    const sIdx = floydMeta.vertices.indexOf(inspectStart);
    const eIdx = floydMeta.vertices.indexOf(inspectEnd);
    if (sIdx === -1 || eIdx === -1) return null;
    return floydMeta.distMatrix[sIdx]?.[eIdx] ?? null;
  }, [canInspectPath, floydMeta, inspectStart, inspectEnd]);

  // Highlight reconstructed shortest path on GraphView & inspected cell on DPTableView upon completion
  const displayedGraph = useMemo(() => {
    if (canInspectPath && inspectedPath) {
      return highlightFloydPathOnGraph(baseGraph, inspectedPath);
    }
    return activeStep?.graphState ?? baseGraph;
  }, [canInspectPath, inspectedPath, baseGraph, activeStep]);

  const displayedDPTable: DPTableState = useMemo(() => {
    const rawTable = activeStep?.dpTableState ?? baseTable;
    if (!canInspectPath || !floydMeta) return rawTable;

    const sIdx = floydMeta.vertices.indexOf(inspectStart);
    const eIdx = floydMeta.vertices.indexOf(inspectEnd);
    if (sIdx === -1 || eIdx === -1) return rawTable;

    const clonedTable: DPTableCell[][] = rawTable.table.map((row, r) =>
      row.map((cell, c) => ({
        value: cell.value,
        state:
          r === sIdx && c === eIdx
            ? "FOUND"
            : r === c
              ? "DEFAULT"
              : "DEFAULT",
      }))
    );

    return {
      rowLabels: rawTable.rowLabels ? [...rawTable.rowLabels] : undefined,
      colLabels: rawTable.colLabels ? [...rawTable.colLabels] : undefined,
      table: clonedTable,
    };
  }, [activeStep, baseTable, canInspectPath, floydMeta, inspectStart, inspectEnd]);

  const currentMessage =
    activeStep?.message ??
    "Sẵn sàng. Nhấn Bắt đầu hoặc Tiến để quan sát Floyd–Warshall cập nhật ma trận khoảng cách mọi cặp đỉnh.";

  const handlePlayPause = () => {
    if (isAnimating) {
      setIsAnimating(false);
      return;
    }
    if (timeline.length === 0) {
      const steps = collectSteps(includeNegativeCycle);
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
      const steps = collectSteps(includeNegativeCycle);
      if (steps.length === 0) return;
      setTimeline(steps);
      setCurrentStep(0);
      return;
    }
    if (currentStep < timeline.length - 1) {
      setCurrentStep((prev) => Math.min(timeline.length - 1, prev + 1));
    }
  };

  const playLabel = isAnimating
    ? "Tạm dừng"
    : timeline.length === 0
      ? "Bắt đầu"
      : isCompleted
        ? "Chạy lại"
        : "Tiếp tục";

  const codeLines = useMemo(() => floydSnippets.javascript.split("\n"), []);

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
                  <HankoSeal kanji="全" title="Floyd–Warshall" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0]">
                    Lý thuyết Floyd–Warshall (All-Pairs Shortest Path)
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
              <FloydTheory />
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
          aria-label="Mở lý thuyết Floyd–Warshall"
        >
          <BookOpen size={18} />
          <span>Lý thuyết</span>
        </button>
      </div>

      {/* TITLE */}
      <div className="flex items-center gap-3 mb-1.5">
        <HankoSeal kanji="全" title="フロイド・ワーシャル" size="md" />
        <h1 className="text-3xl md:text-4xl font-extrabold bg-linear-to-r from-[#f4ece0] via-[#e9c987] to-amber-500 bg-clip-text text-transparent">
          Floyd–Warshall
        </h1>
      </div>
      <p className="text-slate-400 text-sm mb-4 text-center">
        Đường đi ngắn nhất giữa mọi cặp đỉnh (フロイド・ワーシャル) — Quy hoạch động O(V³) · Ma trận khoảng cách O(V²)
      </p>

      {/* PRESET TOGGLE */}
      <div className="flex flex-wrap items-center justify-center gap-2 bg-slate-900 border border-[#d4a359]/25 p-1.5 rounded-xl shadow-lg">
        <button
          type="button"
          onClick={() => handlePresetChange(false)}
          disabled={isAnimating}
          className={`px-4 py-2 rounded-lg text-xs md:text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
            !includeNegativeCycle
              ? "bg-amber-600 text-slate-950 font-bold shadow"
              : "text-slate-400 hover:text-[#f4ece0]"
          }`}
        >
          Đồ thị chuẩn (4 đỉnh A–D · Có cạnh âm)
        </button>
        <button
          type="button"
          onClick={() => handlePresetChange(true)}
          disabled={isAnimating}
          className={`px-4 py-2 rounded-lg text-xs md:text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
            includeNegativeCycle
              ? "bg-[#c93b32] text-white font-bold shadow"
              : "text-slate-400 hover:text-[#f4ece0]"
          }`}
        >
          Đồ thị có Chu trình âm (Negative Cycle)
        </button>
      </div>

      {/* MAIN LAYOUT */}
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        {/* LEFT 2 COLUMNS: GRAPH + DP MATRIX + PATH RECONSTRUCTION + CONTROLS */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 md:p-5 shadow-xl flex flex-col gap-4">
            {/* LIVE STEP HEADER STRIP */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/80 border border-[#d4a359]/25 rounded-lg px-3.5 py-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                <span className="px-2 py-1 rounded bg-amber-500/15 border border-amber-400/40 text-amber-300 font-bold">
                  k = {floydMeta?.currentK ?? "—"}
                </span>
                <span className="px-2 py-1 rounded bg-blue-500/15 border border-blue-400/40 text-blue-300 font-bold">
                  i = {floydMeta?.currentI ?? "—"}
                </span>
                <span className="px-2 py-1 rounded bg-sky-500/15 border border-sky-400/40 text-sky-300 font-bold">
                  j = {floydMeta?.currentJ ?? "—"}
                </span>
              </div>

              {floydMeta?.currentI &&
                floydMeta?.currentK &&
                floydMeta?.currentJ &&
                floydMeta.candidateDist !== null && (
                  <div className="text-xs font-mono flex items-center gap-1.5 text-slate-200">
                    <span className="text-blue-300">
                      dist[{floydMeta.currentI}][{floydMeta.currentK}] + dist[
                      {floydMeta.currentK}][{floydMeta.currentJ}]
                    </span>
                    <span className="text-slate-500">=</span>
                    <span
                      className={`font-bold ${
                        floydMeta.improved ? "text-emerald-400" : "text-amber-300"
                      }`}
                    >
                      {formatDistanceValue(floydMeta.candidateDist)}
                    </span>
                    <span className="text-slate-500">vs</span>
                    <span className="text-slate-300">
                      {formatDistanceValue(floydMeta.oldDist)}
                    </span>
                  </div>
                )}

              {hasNegativeCycle && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-500/20 text-red-400 border border-red-500/40">
                  <AlertTriangle size={12} /> Negative Cycle (dist[i][i] &lt; 0)
                </span>
              )}
            </div>

            {/* DUAL VISUALIZATION: GRAPH VIEW + 4x4 DP TABLE VIEW */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              {/* GRAPH VIEW */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 flex flex-col">
                <div className="flex items-center justify-between mb-1 px-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Đồ thị có hướng (A–D)
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">
                    V = 4 · E = 7
                  </span>
                </div>
                <GraphView graph={displayedGraph} containerHeight={260} />
                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-yellow-500 inline-block" />
                    Trung gian k
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" />
                    Cặp (i, j)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block" />
                    Cạnh đang xét
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" />
                    Chu trình âm
                  </span>
                </div>
              </div>

              {/* 4x4 DP TABLE VIEW */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 flex flex-col">
                <div className="flex items-center justify-between mb-1 px-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Ma trận khoảng cách dist[i][j]
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowNextMatrix((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[#e9c987] hover:border-[#d4a359]/60 transition-colors"
                  >
                    <Table2 size={12} />
                    {showNextMatrix ? "Ẩn next[][]" : "Xem next[][]"}
                  </button>
                </div>

                <DPTableView dpState={displayedDPTable} />

                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded bg-blue-500 inline-block" />
                    dist[i][k], dist[k][j]
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded bg-yellow-500 inline-block" />
                    Ô dist[i][j]
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded bg-emerald-500 inline-block" />
                    Cải thiện
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded bg-red-600 inline-block" />
                    dist[i][i] &lt; 0
                  </span>
                </div>
              </div>
            </div>

            {/* OPTIONAL COMPACT NEXT MATRIX */}
            {showNextMatrix && floydMeta && (
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#e9c987]">
                    Ma trận truy vết next[i][j] (Đỉnh kế tiếp trên đường ngắn nhất)
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">
                    next[i][j] = next[i][k] khi cập nhật
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="mx-auto border-collapse font-mono text-xs">
                    <thead>
                      <tr>
                        <th className="px-2 py-1 text-slate-500">i \ j</th>
                        {floydMeta.vertices.map((v) => (
                          <th key={`nh-${v}`} className="px-3 py-1 text-amber-300">
                            {v}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {floydMeta.nextMatrix.map((row, r) => (
                        <tr key={`nr-${r}`}>
                          <th className="px-2 py-1 text-amber-300">
                            {floydMeta.vertices[r]}
                          </th>
                          {row.map((val, c) => (
                            <td
                              key={`nc-${r}-${c}`}
                              className="px-3 py-1.5 text-center border border-slate-800 bg-slate-900/80 text-slate-200"
                            >
                              {val === null ? "∅" : floydMeta.vertices[val] ?? "∅"}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* NEGATIVE CYCLE ALERT OR SHORTEST PATH RECONSTRUCTION INSPECTOR */}
            {hasNegativeCycle ? (
              <div className="p-4 bg-red-950/60 border border-red-500/50 rounded-xl flex items-start gap-3 text-red-200">
                <AlertTriangle size={20} className="text-red-400 shrink-0 mt-0.5" />
                <div className="text-sm space-y-1">
                  <p className="font-bold text-red-300">
                    Phát hiện Chu trình âm trên đường chéo chính!
                  </p>
                  <p className="text-xs text-red-200/90 leading-relaxed">
                    Vì tồn tại <code>dist[i][i] &lt; 0</code> tại các đỉnh{" "}
                    <span className="font-mono font-bold">
                      {floydMeta?.negativeCycleVertices.join(", ")}
                    </span>
                    , độ dài đường đi ngắn nhất có thể giảm về <code>-∞</code> nên không thể truy
                    vết đường đi ngắn nhất hữu hạn.
                  </p>
                </div>
              </div>
            ) : (
              <div
                className={`rounded-xl border p-4 transition-colors ${
                  canInspectPath
                    ? "bg-slate-950/85 border-[#d4a359]/40"
                    : "bg-slate-950/45 border-slate-800/80"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#e9c987]">
                    <Route size={15} className="text-amber-400" />
                    <span>Truy vết Đường đi ngắn nhất (Shortest Path Reconstruction)</span>
                  </div>
                  {!canInspectPath && (
                    <span className="text-[11px] font-mono text-slate-500">
                      Chạy đến bước cuối để tra cứu mọi cặp (Start, End)
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 text-xs font-mono text-slate-300">
                    <span>Start:</span>
                    <select
                      value={inspectStart}
                      disabled={!canInspectPath}
                      onChange={(e) => setInspectStart(e.target.value)}
                      className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-sm font-bold text-[#f4ece0] disabled:opacity-50 cursor-pointer"
                    >
                      {FLOYD_VERTICES.map((v) => (
                        <option key={`start-${v}`} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>

                  <ArrowRight size={16} className="text-slate-500" />

                  <label className="flex items-center gap-2 text-xs font-mono text-slate-300">
                    <span>End:</span>
                    <select
                      value={inspectEnd}
                      disabled={!canInspectPath}
                      onChange={(e) => setInspectEnd(e.target.value)}
                      className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-sm font-bold text-[#f4ece0] disabled:opacity-50 cursor-pointer"
                    >
                      {FLOYD_VERTICES.map((v) => (
                        <option key={`end-${v}`} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="flex-1 min-w-[200px] bg-slate-900/90 border border-slate-800 rounded-lg px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
                    {canInspectPath ? (
                      inspectedPath ? (
                        <>
                          <span className="font-mono text-sm font-bold text-emerald-400">
                            {inspectedPath.join(" → ")}
                          </span>
                          <span className="font-mono text-xs px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 font-bold">
                            dist[{inspectStart}][{inspectEnd}] ={" "}
                            {formatDistanceValue(inspectedDistance)}
                          </span>
                        </>
                      ) : (
                        <span className="font-mono text-xs text-slate-400">
                          Không có đường đi từ {inspectStart} đến {inspectEnd} (∞)
                        </span>
                      )
                    ) : (
                      <span className="text-xs text-slate-500 italic">
                        Hoàn tất mô phỏng để xem đường đi ngắn nhất &amp; khoảng cách chính xác.
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* STATUS MESSAGE BAR */}
          <div
            className={`bg-slate-900 border-l-4 ${
              hasNegativeCycle ? "border-red-500" : "border-[#d4a359]"
            } p-4 rounded-r-xl shadow-lg flex items-center justify-between gap-3`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <Activity
                size={18}
                className={
                  hasNegativeCycle
                    ? "text-red-400 shrink-0"
                    : "text-[#e9c987] shrink-0"
                }
              />
              <p className="font-mono text-slate-200 text-sm">{currentMessage}</p>
            </div>
            {timeline.length > 0 && (
              <span className="text-xs font-mono text-slate-400 shrink-0">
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
                className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-slate-950 rounded-lg font-bold flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
                min={150}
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
                O(V³)
              </span>
            </div>
            <div className="p-4 bg-[#161214] overflow-x-auto min-h-[420px]">
              <table className="w-full border-collapse font-mono text-xs md:text-sm">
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
                        <td className="w-6 text-right pr-3 py-0.5 text-slate-600 border-r border-slate-700/50 select-none">
                          {i + 1}
                        </td>
                        <td
                          className={`pl-3 py-0.5 whitespace-pre-wrap ${
                            isActive
                              ? "text-amber-100 font-bold"
                              : "text-emerald-400"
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
