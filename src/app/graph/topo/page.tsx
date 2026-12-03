"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Code2,
  Activity,
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  AlertTriangle,
} from "lucide-react";
import GraphView from "@/components/Visualization/Graph/GraphView";
import {
  GraphStateData,
  DSAnimationStep,
  DSAuxiliary,
} from "@/lib/data-structures/types";
import { createTopoGraph, generateTopoSort } from "@/lib/search/topoLogic";
import { topoSortSnippets } from "@/lib/search/topoCode";

const MAX_STEPS = 2000;

export default function Page() {
  const [includeCycle, setIncludeCycle] = useState(false);
  const [baseGraph, setBaseGraph] = useState<GraphStateData>(() =>
    createTopoGraph(false)
  );
  const [timeline, setTimeline] = useState<DSAnimationStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speed, setSpeed] = useState(800);

  const collectSteps = useCallback((withCycle: boolean): DSAnimationStep[] => {
    const steps: DSAnimationStep[] = [];
    for (const step of generateTopoSort(withCycle)) {
      steps.push(step);
      if (steps.length >= MAX_STEPS) break;
    }
    return steps;
  }, []);

  const reset = useCallback(() => {
    setBaseGraph(createTopoGraph(includeCycle));
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
  }, [includeCycle]);

  const handlePresetChange = (withCycle: boolean) => {
    if (withCycle === includeCycle) return;
    setIncludeCycle(withCycle);
    setBaseGraph(createTopoGraph(withCycle));
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
  };

  const runAnimation = useCallback((generator: Generator<DSAnimationStep>) => {
    const steps: DSAnimationStep[] = [];
    for (const step of generator) {
      steps.push(step);
      if (steps.length >= MAX_STEPS) break;
    }
    if (steps.length === 0) return;
    setTimeline(steps);
    setCurrentStep(0);
    setIsAnimating(true);
  }, []);

  useEffect(() => {
    if (!isAnimating || timeline.length === 0) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (currentStep < timeline.length - 1) {
      timer = setTimeout(() => setCurrentStep((prev) => prev + 1), speed);
    } else {
      timer = setTimeout(() => setIsAnimating(false), Math.min(speed, 500));
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [isAnimating, currentStep, timeline.length, speed]);

  const activeStep = timeline[currentStep];
  const currentMainGraph = activeStep?.graphState ?? baseGraph;
  const currentMessage = activeStep?.message ?? "Sẵn sàng.";
  const currentAux: DSAuxiliary = activeStep?.auxiliary ?? {};

  const activeQueue = currentAux.queue ?? [];
  const topoResult = currentAux.result ?? [];
  const hasCycle = Boolean(currentAux.hasCycle);

  const handlePlayPause = () => {
    if (isAnimating) {
      setIsAnimating(false);
      return;
    }
    if (timeline.length === 0) {
      runAnimation(generateTopoSort(includeCycle));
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
      const steps = collectSteps(includeCycle);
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

  return (
    <main className="flex min-h-screen flex-col items-center bg-slate-950 text-white p-4 md:p-8 relative font-sans">
      <div className="w-full max-w-7xl mb-6 flex justify-between items-center">
        <Link
          href="/"
          className="flex items-center text-slate-400 hover:text-white gap-2"
        >
          <ArrowLeft size={20} /> Dashboard
        </Link>
      </div>

      <h1 className="text-3xl font-extrabold mb-2 bg-linear-to-r from-pink-400 to-purple-500 bg-clip-text text-transparent">
        Topological Sort (Kahn&apos;s Algorithm)
      </h1>
      <p className="text-slate-500 text-sm mb-4">
        Sắp xếp thứ tự Topo trên đồ thị có hướng &amp; phát hiện chu trình (Cycle Detection)
      </p>

      {/* Preset Toggle */}
      <div className="flex flex-wrap items-center justify-center gap-2 bg-slate-900 border border-slate-800 p-1.5 rounded-xl">
        <button
          type="button"
          onClick={() => handlePresetChange(false)}
          disabled={isAnimating}
          className={`px-4 py-2 rounded-lg text-xs md:text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
            !includeCycle
              ? "bg-pink-600 text-white shadow"
              : "text-slate-400 hover:text-white"
          }`}
        >
          Đồ thị DAG hợp lệ
        </button>
        <button
          type="button"
          onClick={() => handlePresetChange(true)}
          disabled={isAnimating}
          className={`px-4 py-2 rounded-lg text-xs md:text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
            includeCycle
              ? "bg-red-600 text-white shadow"
              : "text-slate-400 hover:text-white"
          }`}
        >
          Đồ thị có Chu trình (Cycle)
        </button>
      </div>

      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 relative overflow-hidden flex flex-col items-center shadow-xl min-h-[420px]">
            {/* In-Degree Strip */}
            <div className="w-full mb-4 bg-slate-950/70 border border-slate-800 rounded-lg p-3">
              <span className="text-xs text-slate-500 uppercase tracking-wider font-semibold block mb-2">
                In-Degree (Bậc vào của từng đỉnh)
              </span>
              <div className="grid grid-cols-6 gap-2">
                {currentMainGraph.nodes.map((node) => {
                  const deg = currentAux.inDegree?.[node.id];
                  const degText = deg === undefined ? "—" : String(deg);
                  const degColor =
                    deg === 0 ? "text-emerald-400" : "text-yellow-400";
                  return (
                    <div
                      key={node.id}
                      className="text-center bg-slate-900/80 border border-slate-800 rounded-md py-1.5 px-2"
                    >
                      <span className="text-xs text-slate-500 block">
                        In({node.id})
                      </span>
                      <div className={`text-sm font-mono font-bold ${degColor}`}>
                        {degText}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <GraphView graph={currentMainGraph} containerHeight={320} />

            {/* Cycle Detected Banner */}
            {hasCycle && (
              <div className="w-full mt-4 p-3.5 bg-red-950/60 border border-red-500/60 rounded-lg flex items-center gap-3 text-red-300">
                <AlertTriangle size={20} className="text-red-400 shrink-0" />
                <div className="text-sm font-semibold">
                  Phát hiện chu trình! Đồ thị không phải DAG — không thể sắp xếp Topo hoàn chỉnh.
                </div>
              </div>
            )}

            {/* Active Queue + Topo Order Result */}
            <div className="w-full mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-slate-950 rounded-lg border border-slate-800">
                <span className="text-xs text-slate-500 uppercase tracking-wider block mb-2">
                  Active Queue (In-Degree = 0)
                </span>
                <div className="flex flex-wrap gap-2">
                  {activeQueue.length > 0 ? (
                    activeQueue.map((nodeId, idx) => (
                      <span
                        key={`queue-${nodeId}-${idx}`}
                        className="w-8 h-8 rounded-md border-2 border-amber-500/80 bg-amber-500/15 text-amber-300 flex items-center justify-center font-mono font-bold text-sm"
                      >
                        {nodeId}
                      </span>
                    ))
                  ) : (
                    <span className="text-slate-600 italic text-xs">Trống</span>
                  )}
                </div>
              </div>

              <div className="p-4 bg-slate-950 rounded-lg border border-slate-800">
                <span className="text-xs text-slate-500 uppercase tracking-wider block mb-2">
                  Topo Order Result
                </span>
                <div className="text-base font-mono font-bold text-emerald-400 tracking-wider">
                  {topoResult.length > 0 ? (
                    topoResult.join(" → ")
                  ) : (
                    <span className="text-slate-600 italic font-sans font-normal text-xs tracking-normal">
                      Chưa có kết quả
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div
            className={`bg-slate-900 border-l-4 ${
              hasCycle ? "border-red-500" : "border-pink-500"
            } p-4 rounded-r-xl shadow-lg flex items-center justify-between gap-3`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <Activity
                size={18}
                className={
                  hasCycle
                    ? "text-red-400 shrink-0"
                    : "text-pink-400 shrink-0"
                }
              />
              <p className="font-mono text-slate-200 text-sm">
                {currentMessage}
              </p>
            </div>
            {timeline.length > 0 && (
              <span className="text-xs font-mono text-slate-500 shrink-0">
                Bước {currentStep + 1} / {timeline.length}
              </span>
            )}
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handlePlayPause}
                className="px-5 py-2 bg-pink-600 hover:bg-pink-500 text-white rounded-lg font-bold flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
                className="px-3.5 py-2 bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
                className="w-48 accent-pink-500 cursor-pointer"
              />
              <span className="text-xs text-slate-400">Chậm</span>
              <span className="text-xs font-mono text-pink-400 bg-slate-950 border border-slate-800 px-2 py-0.5 rounded">
                {speed}ms
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl sticky top-6">
            <div className="flex items-center gap-2 p-4 border-b border-slate-800 bg-slate-950">
              <Code2 size={18} className="text-pink-400" />
              <span className="font-bold text-slate-200">Pseudocode</span>
            </div>
            <div className="p-4 bg-[#1e1e1e] overflow-x-auto min-h-[400px]">
              <table className="w-full border-collapse font-mono text-xs md:text-sm">
                <tbody>
                  {topoSortSnippets.javascript
                    .split("\n")
                    .map((line: string, i: number) => {
                      const isActive =
                        isAnimating && activeStep?.codeLine === i + 1;
                      return (
                        <tr
                          key={i}
                          className={`${isActive ? "bg-yellow-500/20" : ""} transition-colors`}
                        >
                          <td className="w-6 text-right pr-3 text-slate-600 border-r border-slate-700/50">
                            {i + 1}
                          </td>
                          <td
                            className={`pl-3 whitespace-pre-wrap ${
                              isActive
                                ? "text-yellow-100 font-bold"
                                : "text-pink-200"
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
