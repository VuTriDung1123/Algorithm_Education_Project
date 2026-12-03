"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Code2,
  Activity,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
} from "lucide-react";
import DPTableView from "@/components/Visualization/DP/DPTableView";
import { DSAnimationStep } from "@/lib/data-structures/types";
import { generateKnapsack } from "@/lib/search/knapsackLogic";
import { knapsackSnippets } from "@/lib/search/knapsackCode";

const MAX_STEPS = 2500;
const CODE_LINES = knapsackSnippets.javascript.split("\n");

function parseIntList(raw: string): number[] | null {
  const trimmed = raw.trim();
  if (trimmed === "") return [];
  const parts = trimmed.split(",").map((s) => s.trim());
  const result: number[] = [];
  for (const part of parts) {
    if (!/^-?\d+$/.test(part)) return null;
    const num = Number(part);
    if (!Number.isSafeInteger(num)) return null;
    result.push(num);
  }
  return result;
}

export default function Page() {
  const [weightsInput, setWeightsInput] = useState("2, 3, 4, 5");
  const [valuesInput, setValuesInput] = useState("3, 4, 5, 6");
  const [capacityInput, setCapacityInput] = useState("5");
  const [inputError, setInputError] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<DSAnimationStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speed, setSpeed] = useState(600);

  const reset = useCallback(() => {
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
    setInputError(null);
  }, []);

  const runAnimation = useCallback((generator: Generator<DSAnimationStep>) => {
    try {
      const steps: DSAnimationStep[] = [];
      for (const step of generator) {
        steps.push(step);
        if (steps.length >= MAX_STEPS) {
          steps.push({
            arrayState: [],
            dpTableState: step.dpTableState,
            message: `Đã đạt giới hạn hiển thị (${MAX_STEPS} bước).`,
          });
          break;
        }
      }
      if (steps.length === 0) return;
      setTimeline(steps);
      setCurrentStep(0);
      setIsAnimating(true);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Đã xảy ra lỗi không xác định.";
      setTimeline([{ arrayState: [], message: `Lỗi: ${msg}` }]);
      setCurrentStep(0);
      setIsAnimating(false);
    }
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (isAnimating && timeline.length > 0) {
      if (currentStep < timeline.length - 1) {
        timer = setTimeout(() => {
          setCurrentStep((prev) => prev + 1);
        }, speed);
      } else {
        timer = setTimeout(() => {
          setIsAnimating(false);
        }, speed);
      }
    }
    return () => {
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [isAnimating, currentStep, timeline.length, speed]);

  const currentMainDp = timeline[currentStep]?.dpTableState ?? null;
  const currentMessage = timeline[currentStep]?.message ?? "Sẵn sàng.";

  const handleRun = () => {
    const weights = parseIntList(weightsInput);
    const values = parseIntList(valuesInput);
    const capTrim = capacityInput.trim();

    if (!weights || !values) {
      setInputError("Khối lượng và giá trị phải là danh sách số nguyên cách nhau bằng dấu phẩy.");
      return;
    }
    if (weights.length !== values.length) {
      setInputError("Số lượng khối lượng và giá trị phải bằng nhau.");
      return;
    }
    if (weights.length < 1 || weights.length > 8) {
      setInputError("Số lượng vật phẩm phải trong khoảng [1, 8].");
      return;
    }
    if (weights.some((w) => w < 0 || w > 999)) {
      setInputError("Mỗi khối lượng phải là số nguyên không âm trong khoảng [0, 999].");
      return;
    }
    if (values.some((v) => v < -999 || v > 999)) {
      setInputError("Mỗi giá trị phải nằm trong khoảng [-999, 999].");
      return;
    }
    if (!/^-?\d+$/.test(capTrim)) {
      setInputError("Sức chứa túi phải là số nguyên trong khoảng [0, 15].");
      return;
    }
    const capacity = Number(capTrim);
    if (!Number.isSafeInteger(capacity) || capacity < 0 || capacity > 15) {
      setInputError("Sức chứa túi phải nằm trong khoảng [0, 15].");
      return;
    }

    setInputError(null);
    runAnimation(generateKnapsack(weights, values, capacity));
  };

  const handleTogglePlay = () => {
    if (timeline.length === 0) {
      handleRun();
      return;
    }
    if (isAnimating) {
      setIsAnimating(false);
    } else {
      if (currentStep >= timeline.length - 1) {
        setCurrentStep(0);
      }
      setIsAnimating(true);
    }
  };

  const handleStepBack = () => {
    if (timeline.length === 0 || currentStep <= 0) return;
    setIsAnimating(false);
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  const handleStepForward = () => {
    if (timeline.length === 0 || currentStep >= timeline.length - 1) return;
    setIsAnimating(false);
    setCurrentStep((prev) => Math.min(timeline.length - 1, prev + 1));
  };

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

      <h1 className="text-3xl font-extrabold mb-2 bg-linear-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent">
        Knapsack Problem (0/1)
      </h1>

      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 relative overflow-hidden flex flex-col items-center shadow-xl min-h-[380px]">
            {currentMainDp ? (
              <DPTableView dpState={currentMainDp} />
            ) : (
              <div className="flex-1 flex items-center justify-center text-slate-500 italic">
                Nhấn &ldquo;Bắt đầu&rdquo; để tạo Bảng phương án
              </div>
            )}
            <div className="w-full mt-auto pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-yellow-500 inline-block" /> Đang tính
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-blue-500 inline-block" /> Phụ thuộc
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-500 inline-block" /> Đường truy vết tối ưu
              </span>
            </div>
          </div>

          <div className="bg-slate-900 border-l-4 border-indigo-500 p-4 rounded-r-xl shadow-lg flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Activity size={18} className="text-indigo-400 shrink-0" />
              <p className="font-mono text-slate-200 text-sm break-words">
                {currentMessage}
              </p>
            </div>
            {timeline.length > 0 && (
              <span className="text-xs font-mono text-slate-400 shrink-0">
                Bước {currentStep + 1} / {timeline.length}
              </span>
            )}
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl p-5 flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
              <label className="flex flex-col gap-1 text-xs text-slate-400">
                <span>Khối lượng (1–8 mục, ≥ 0)</span>
                <input
                  type="text"
                  value={weightsInput}
                  onChange={(e) => setWeightsInput(e.target.value)}
                  disabled={isAnimating}
                  placeholder="2, 3, 4, 5"
                  className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white font-mono focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-slate-400">
                <span>Giá trị (-999 – 999)</span>
                <input
                  type="text"
                  value={valuesInput}
                  onChange={(e) => setValuesInput(e.target.value)}
                  disabled={isAnimating}
                  placeholder="3, 4, 5, 6"
                  className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white font-mono focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-slate-400">
                <span>Sức chứa W (0 – 15)</span>
                <input
                  type="number"
                  min={0}
                  max={15}
                  value={capacityInput}
                  onChange={(e) => setCapacityInput(e.target.value)}
                  disabled={isAnimating}
                  className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white font-mono focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                />
              </label>
              <button
                onClick={handleRun}
                disabled={isAnimating}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Play size={16} /> Bắt đầu
              </button>
            </div>

            {inputError && (
              <p className="text-xs font-mono text-red-400">{inputError}</p>
            )}

            <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleTogglePlay}
                  disabled={timeline.length === 0}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-sm font-medium flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isAnimating ? <Pause size={15} /> : <Play size={15} />}
                  {isAnimating ? "Tạm dừng" : "Tiếp tục"}
                </button>
                <button
                  onClick={handleStepBack}
                  disabled={timeline.length === 0 || currentStep <= 0}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-sm flex items-center gap-1 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Lùi 1 bước"
                >
                  <SkipBack size={15} /> Lùi
                </button>
                <button
                  onClick={handleStepForward}
                  disabled={
                    timeline.length === 0 || currentStep >= timeline.length - 1
                  }
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-sm flex items-center gap-1 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Tiến 1 bước"
                >
                  Tiến <SkipForward size={15} />
                </button>
                <button
                  onClick={reset}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-sm flex items-center gap-1.5 transition-colors"
                >
                  <RotateCcw size={15} /> Reset
                </button>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-400">
                <span>Tốc độ:</span>
                <input
                  type="range"
                  min={150}
                  max={1200}
                  step={50}
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="w-28 accent-indigo-500"
                />
                <span className="font-mono text-slate-300 w-14 text-right">
                  {speed}ms
                </span>
              </label>
            </div>
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl sticky top-6">
            <div className="flex items-center gap-2 p-4 border-b border-slate-800 bg-slate-950">
              <Code2 size={18} className="text-indigo-400" />
              <span className="font-bold text-slate-200">Pseudocode</span>
            </div>
            <div className="p-4 bg-[#1e1e1e] overflow-x-auto min-h-[380px]">
              <table className="w-full border-collapse font-mono text-xs md:text-sm">
                <tbody>
                  {CODE_LINES.map((line, i) => {
                    const isActive =
                      isAnimating && timeline[currentStep]?.codeLine === i + 1;
                    return (
                      <tr
                        key={i}
                        className={`${isActive ? "bg-yellow-500/20" : ""} transition-colors`}
                      >
                        <td className="w-6 text-right pr-3 text-slate-600 border-r border-slate-700/50 select-none">
                          {i + 1}
                        </td>
                        <td
                          className={`pl-3 whitespace-pre-wrap ${isActive ? "text-yellow-100 font-bold" : "text-indigo-200"}`}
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
