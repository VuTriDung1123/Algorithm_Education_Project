"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  BookOpen,
  Code2,
  Activity,
  Play,
  Pause,
  RotateCcw,
  StepBack,
  StepForward,
  X,
  Gauge,
  Grid,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { HankoSeal, KintsugiDivider } from "@/components/JapaneseDecor";
import {
  GCD_MAX_STEPS,
  GCD_MAX_VAL,
  GCD_MIN_VAL,
  GCD_PRESETS,
  GcdPresetKey,
  GcdStep,
  generateGcdSteps,
  validateGcdInput,
} from "@/lib/math/gcdLogic";
import { gcdSnippets } from "@/lib/math/gcdCode";

const TILE_PALETTE = [
  { fill: "rgba(212, 163, 89, 0.28)", stroke: "#d4a359", text: "#f4ece0" },
  { fill: "rgba(75, 115, 161, 0.32)", stroke: "#60a5fa", text: "#e0f2fe" },
  { fill: "rgba(93, 143, 107, 0.34)", stroke: "#5d8f6b", text: "#dcfce7" },
  { fill: "rgba(201, 59, 50, 0.30)", stroke: "#e05246", text: "#fee2e2" },
  { fill: "rgba(168, 85, 247, 0.28)", stroke: "#c084fc", text: "#f3e8ff" },
];

const GcdTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong className="text-[#e9c987]">Thuật toán Euclid (Euclidean Algorithm)</strong> là một trong những thuật toán cổ điển lâu đời nhất trong lịch sử toán học, dùng để tìm{" "}
      <strong className="text-white">Ước chung lớn nhất (GCD)</strong> của hai số nguyên không âm <code>a</code> và <code>b</code>.
    </p>
    <div className="p-3.5 rounded-xl bg-slate-950/90 border border-[#d4a359]/30 font-mono text-xs text-[#e9c987] space-y-1">
      <div>GCD(a, b) = GCD(b, a mod b) &nbsp; với b &gt; 0</div>
      <div>GCD(a, 0) = a</div>
      <div>LCM(a, b) = (a / GCD(a, b)) × b</div>
    </div>
    <ul className="list-disc pl-5 space-y-1.5">
      <li>
        <strong className="text-[#f4ece0]">Ý nghĩa hình học:</strong> Tìm hình vuông có cạnh lớn nhất có thể lát kín hoàn toàn một hình chữ nhật kích thước <code>a × b</code>.
      </li>
      <li>
        <strong className="text-[#f4ece0]">Độ phức tạp thời gian:</strong>{" "}
        <span className="text-emerald-400 font-mono">O(log(min(a, b)))</span> — theo Định lý Lamé, trường hợp xấu nhất xảy ra với hai số Fibonacci liên tiếp.
      </li>
      <li>
        <strong className="text-[#f4ece0]">Bộ nhớ:</strong>{" "}
        <span className="text-sky-400 font-mono">O(1)</span> với cài đặt vòng lặp.
      </li>
    </ul>
  </div>
);

function buildTimeline(a: number, b: number): GcdStep[] {
  const steps: GcdStep[] = [];
  for (const step of generateGcdSteps(a, b)) {
    steps.push(step);
    if (steps.length >= GCD_MAX_STEPS) break;
  }
  return steps;
}

export default function GcdPage() {
  const [inputA, setInputA] = useState<string>(String(GCD_PRESETS.classic.a));
  const [inputB, setInputB] = useState<string>(String(GCD_PRESETS.classic.b));
  const [activePreset, setActivePreset] = useState<GcdPresetKey | null>("classic");
  const [inputError, setInputError] = useState<string | null>(null);

  const [timeline, setTimeline] = useState<GcdStep[]>(() =>
    buildTimeline(GCD_PRESETS.classic.a, GCD_PRESETS.classic.b)
  );
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(750);
  const [isTheoryOpen, setIsTheoryOpen] = useState<boolean>(false);

  const activeStep = timeline[currentStep] ?? timeline[0];
  const codeLines = useMemo(() => gcdSnippets.javascript.split("\n"), []);

  useEffect(() => {
    if (!isAnimating) return;
    if (currentStep >= timeline.length - 1) {
      const finishTimer = setTimeout(() => setIsAnimating(false), 0);
      return () => clearTimeout(finishTimer);
    }
    const timer = setTimeout(() => {
      setCurrentStep((prev) => Math.min(prev + 1, timeline.length - 1));
    }, speed);
    return () => clearTimeout(timer);
  }, [isAnimating, currentStep, timeline.length, speed]);

  const applyInputs = useCallback((rawA: string, rawB: string, autoPlay: boolean) => {
    const check = validateGcdInput(rawA, rawB);
    if (!check.valid || check.a === undefined || check.b === undefined) {
      setInputError(check.error ?? "Dữ liệu không hợp lệ.");
      return;
    }
    setInputError(null);
    const steps = buildTimeline(check.a, check.b);
    setTimeline(steps);
    setCurrentStep(0);
    setIsAnimating(autoPlay && steps.length > 1);
  }, []);

  const handleSelectPreset = (key: GcdPresetKey) => {
    const preset = GCD_PRESETS[key];
    setActivePreset(key);
    setInputA(String(preset.a));
    setInputB(String(preset.b));
    setInputError(null);
    const steps = buildTimeline(preset.a, preset.b);
    setTimeline(steps);
    setCurrentStep(0);
    setIsAnimating(false);
  };

  const handlePlayPause = () => {
    if (isAnimating) {
      setIsAnimating(false);
      return;
    }
    const check = validateGcdInput(inputA, inputB);
    if (!check.valid || check.a === undefined || check.b === undefined) {
      setInputError(check.error ?? "Dữ liệu không hợp lệ.");
      return;
    }
    setInputError(null);
    if (
      activeStep &&
      activeStep.inputA === check.a &&
      activeStep.inputB === check.b &&
      timeline.length > 0
    ) {
      if (currentStep >= timeline.length - 1) {
        setCurrentStep(0);
      }
      setIsAnimating(true);
    } else {
      applyInputs(inputA, inputB, true);
    }
  };

  const handleReset = () => {
    setIsAnimating(false);
    setCurrentStep(0);
  };

  const svgViewWidth = 420;
  const svgViewHeight = useMemo(() => {
    if (!activeStep || activeStep.rectWidth <= 0 || activeStep.rectHeight <= 0) {
      return 220;
    }
    const ratio = activeStep.rectHeight / activeStep.rectWidth;
    return Math.max(120, Math.min(260, Math.round(svgViewWidth * ratio)));
  }, [activeStep]);

  const scaleX =
    activeStep && activeStep.rectWidth > 0 ? svgViewWidth / activeStep.rectWidth : 1;
  const scaleY =
    activeStep && activeStep.rectHeight > 0 ? svgViewHeight / activeStep.rectHeight : 1;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8 font-sans">
      {isTheoryOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setIsTheoryOpen(false)}
        >
          <div
            className="jp-shoji-panel rounded-2xl p-6 max-w-2xl w-full relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <HankoSeal kanji="約" size="sm" />
                <h2 className="text-xl font-bold text-[#f4ece0]">
                  Lý thuyết: Thuật toán Euclid (GCD)
                </h2>
              </div>
              <button
                onClick={() => setIsTheoryOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                aria-label="Đóng lý thuyết"
              >
                <X size={18} />
              </button>
            </div>
            <KintsugiDivider className="mb-4" />
            <GcdTheory />
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900 border border-[#3e312c] text-slate-300 hover:text-[#e9c987] hover:border-[#d4a359]/60 transition-all text-sm"
          >
            <ArrowLeft size={16} /> Dashboard
          </Link>

          <div className="text-center">
            <div className="inline-flex items-center gap-2 mb-1">
              <HankoSeal kanji="約" size="sm" title="Ước chung lớn nhất" />
              <span className="text-xs font-serif tracking-[0.2em] uppercase text-[#d4a359]">
                数理 · Euclidean Algorithm
              </span>
            </div>
            <h1 className="text-2xl md:text-4xl font-bold bg-linear-to-r from-[#faf5ec] via-[#e9c987] to-[#d4a359] bg-clip-text text-transparent">
              Euclidean Algorithm (GCD &amp; LCM)
            </h1>
          </div>

          <button
            onClick={() => setIsTheoryOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900 border border-[#d4a359]/35 text-[#e9c987] hover:bg-slate-800 transition-all text-sm"
          >
            <BookOpen size={16} /> Lý thuyết
          </button>
        </div>

        {/* Controls Panel */}
        <div className="jp-shoji-panel rounded-2xl p-4 md:p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono uppercase tracking-wider text-slate-400 mr-1">
              Bộ mẫu:
            </span>
            {(Object.keys(GCD_PRESETS) as GcdPresetKey[]).map((key) => {
              const p = GCD_PRESETS[key];
              const selected = activePreset === key;
              return (
                <button
                  key={key}
                  onClick={() => handleSelectPreset(key)}
                  disabled={isAnimating}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                    selected
                      ? "bg-[#c93b32]/20 border-[#d4a359] text-[#e9c987]"
                      : "bg-slate-950/70 border-[#3e312c] text-slate-300 hover:border-[#d4a359]/50"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4 pt-2 border-t border-slate-800">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1 font-mono">
                  a ({GCD_MIN_VAL}..{GCD_MAX_VAL})
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={inputA}
                  disabled={isAnimating}
                  onChange={(e) => {
                    setInputA(e.target.value);
                    setActivePreset(null);
                  }}
                  className="w-28 px-3 py-2 rounded-lg bg-slate-950 border border-[#3e312c] focus:border-[#d4a359] focus:outline-none font-mono text-sm text-[#f4ece0] disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1 font-mono">
                  b ({GCD_MIN_VAL}..{GCD_MAX_VAL})
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={inputB}
                  disabled={isAnimating}
                  onChange={(e) => {
                    setInputB(e.target.value);
                    setActivePreset(null);
                  }}
                  className="w-28 px-3 py-2 rounded-lg bg-slate-950 border border-[#3e312c] focus:border-[#d4a359] focus:outline-none font-mono text-sm text-[#f4ece0] disabled:opacity-50"
                />
              </div>
              <button
                onClick={() => applyInputs(inputA, inputB, false)}
                disabled={isAnimating}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-[#d4a359]/35 text-[#e9c987] text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Áp dụng
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handlePlayPause}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#c93b32] hover:bg-[#e05246] text-white font-semibold text-sm transition-all shadow"
              >
                {isAnimating ? <Pause size={16} /> : <Play size={16} />}
                <span>{isAnimating ? "Tạm dừng" : "Chạy"}</span>
              </button>
              <button
                onClick={() => {
                  setIsAnimating(false);
                  setCurrentStep((p) => Math.max(0, p - 1));
                }}
                disabled={isAnimating || currentStep <= 0}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-[#3e312c] text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed"
                title="Bước trước"
              >
                <StepBack size={16} />
              </button>
              <button
                onClick={() => {
                  setIsAnimating(false);
                  setCurrentStep((p) => Math.min(timeline.length - 1, p + 1));
                }}
                disabled={isAnimating || currentStep >= timeline.length - 1}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-[#3e312c] text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed"
                title="Bước tiếp"
              >
                <StepForward size={16} />
              </button>
              <button
                onClick={handleReset}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-[#3e312c] text-slate-200"
                title="Về bước đầu"
              >
                <RotateCcw size={16} />
              </button>

              <div className="flex items-center gap-2 ml-2 px-3 py-1.5 rounded-lg bg-slate-950 border border-[#3e312c]">
                <Gauge size={14} className="text-[#d4a359]" />
                <input
                  type="range"
                  min={200}
                  max={1500}
                  step={50}
                  value={1700 - speed}
                  onChange={(e) => setSpeed(1700 - Number(e.target.value))}
                  className="w-20 accent-[#d4a359]"
                />
                <span className="text-[11px] font-mono text-slate-400 w-12 text-right">
                  {speed}ms
                </span>
              </div>
            </div>
          </div>

          {inputError && (
            <div className="flex items-center gap-2 text-xs text-red-400 bg-red-950/40 border border-red-700/50 rounded-lg px-3 py-2">
              <AlertCircle size={14} /> {inputError}
            </div>
          )}
        </div>

        {/* Status Banner */}
        <div className="jp-shoji-panel border-l-4 border-l-[#d4a359] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Activity size={18} className="text-[#d4a359] shrink-0" />
            <p className="font-mono text-sm text-[#f4ece0]">{activeStep?.message}</p>
          </div>
          <span className="text-xs font-mono text-slate-400">
            Bước {currentStep + 1} / {timeline.length}
          </span>
        </div>

        {/* Main 3-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Live Register Cards (a, b, q, r) + Result Banner */}
            <div className="jp-shoji-panel rounded-2xl p-5 space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <motion.div
                  layout
                  className={`p-3 rounded-xl border text-center ${
                    activeStep?.isShifting
                      ? "bg-[#d4a359]/20 border-[#d4a359]"
                      : "bg-slate-950/80 border-[#3e312c]"
                  }`}
                >
                  <div className="text-[11px] font-mono text-slate-400">a</div>
                  <div className="text-xl font-bold font-mono text-[#f4ece0]">
                    {activeStep?.currentA ?? 0}
                  </div>
                </motion.div>
                <motion.div
                  layout
                  className={`p-3 rounded-xl border text-center ${
                    activeStep?.isShifting
                      ? "bg-[#c93b32]/20 border-[#e05246]"
                      : "bg-slate-950/80 border-[#3e312c]"
                  }`}
                >
                  <div className="text-[11px] font-mono text-slate-400">b</div>
                  <div className="text-xl font-bold font-mono text-[#e9c987]">
                    {activeStep?.currentB ?? 0}
                  </div>
                </motion.div>
                <div className="p-3 rounded-xl border bg-slate-950/80 border-[#3e312c] text-center">
                  <div className="text-[11px] font-mono text-slate-400">q = ⌊a/b⌋</div>
                  <div className="text-xl font-bold font-mono text-sky-300">
                    {activeStep?.currentQ !== null && activeStep?.currentQ !== undefined
                      ? activeStep.currentQ
                      : "—"}
                  </div>
                </div>
                <div className="p-3 rounded-xl border bg-slate-950/80 border-[#3e312c] text-center">
                  <div className="text-[11px] font-mono text-slate-400">r = a mod b</div>
                  <div className="text-xl font-bold font-mono text-emerald-400">
                    {activeStep?.currentR !== null && activeStep?.currentR !== undefined
                      ? activeStep.currentR
                      : "—"}
                  </div>
                </div>
              </div>

              {activeStep?.gcdResult !== null && activeStep?.gcdResult !== undefined && (
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-emerald-950/35 border border-emerald-500/40">
                  <div className="flex items-center gap-2.5 text-emerald-300 font-semibold">
                    <CheckCircle2 size={20} />
                    <span>
                      GCD({activeStep.inputA}, {activeStep.inputB}) ={" "}
                      <span className="font-mono text-lg text-white">
                        {activeStep.gcdResult.toLocaleString("en-US")}
                      </span>
                    </span>
                  </div>
                  {activeStep.lcmResult !== null && (
                    <div className="text-sm font-mono text-[#e9c987]">
                      LCM({activeStep.inputA}, {activeStep.inputB}) ={" "}
                      <span className="font-bold text-white">
                        {activeStep.lcmResult.toLocaleString("en-US")}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Geometric Rectangle Tiling SVG */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#d4a359]">
                    <Grid size={14} /> Minh họa lát hình vuông hình học ({activeStep?.rectWidth} ×{" "}
                    {activeStep?.rectHeight})
                  </span>
                </div>
                {activeStep && activeStep.rectWidth > 0 && activeStep.rectHeight > 0 ? (
                  <div className="w-full overflow-x-auto rounded-xl bg-slate-950/90 border border-[#3e312c] p-4 flex justify-center">
                    <svg
                      viewBox={`-4 -4 ${svgViewWidth + 8} ${svgViewHeight + 8}`}
                      className="w-full max-w-[460px] h-auto"
                    >
                      <rect
                        x={0}
                        y={0}
                        width={svgViewWidth}
                        height={svgViewHeight}
                        fill="#141012"
                        stroke="#5c4b43"
                        strokeWidth={1.5}
                        strokeDasharray="4 3"
                      />
                      {activeStep.tiles.map((tile) => {
                        const palette =
                          TILE_PALETTE[
                            Math.abs(tile.colorIndex) % TILE_PALETTE.length
                          ];
                        const isActive = activeStep.activeStepTilesNo === tile.stepNo;
                        const rx = tile.x * scaleX;
                        const ry = tile.y * scaleY;
                        const rw = Math.max(1.5, tile.width * scaleX);
                        const rh = Math.max(1.5, tile.height * scaleY);
                        const showLabel = rw >= 28 && rh >= 22;

                        return (
                          <g key={tile.id}>
                            <rect
                              x={rx}
                              y={ry}
                              width={rw}
                              height={rh}
                              fill={palette.fill}
                              stroke={isActive ? "#facc15" : palette.stroke}
                              strokeWidth={isActive ? 2.2 : 1.2}
                            />
                            {showLabel && (
                              <text
                                x={rx + rw / 2}
                                y={ry + rh / 2}
                                textAnchor="middle"
                                dominantBaseline="central"
                                fill={palette.text}
                                fontSize={Math.min(12, Math.max(8, Math.min(rw, rh) * 0.28))}
                                className="font-mono font-bold select-none"
                              >
                                {tile.isGrouped
                                  ? `${tile.count}×(${tile.side})`
                                  : `${tile.side}`}
                              </text>
                            )}
                          </g>
                        );
                      })}
                      {activeStep.remainingRect && (
                        <rect
                          x={activeStep.remainingRect.x * scaleX}
                          y={activeStep.remainingRect.y * scaleY}
                          width={Math.max(1.5, activeStep.remainingRect.width * scaleX)}
                          height={Math.max(1.5, activeStep.remainingRect.height * scaleY)}
                          fill="rgba(255,255,255,0.03)"
                          stroke="#e9c987"
                          strokeWidth={1.5}
                          strokeDasharray="5 3"
                        />
                      )}
                    </svg>
                  </div>
                ) : (
                  <div className="rounded-xl bg-slate-950/70 border border-[#3e312c] p-4 text-center text-xs font-mono text-slate-400">
                    Hình chữ nhật suy biến (có tham số bằng 0) — không lát hình học.
                  </div>
                )}
              </div>
            </div>

            {/* Division Steps Table */}
            <div className="jp-shoji-panel rounded-2xl p-5">
              <h2 className="text-base font-bold text-[#e9c987] mb-3">
                Bảng từng bước chia Euclid (a = b · q + r)
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-xs md:text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-[#3e312c] text-slate-400">
                      <th className="py-2 px-3">Bước</th>
                      <th className="py-2 px-3">a</th>
                      <th className="py-2 px-3">b</th>
                      <th className="py-2 px-3">q = ⌊a/b⌋</th>
                      <th className="py-2 px-3">r = a mod b</th>
                      <th className="py-2 px-3">Phương trình</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeStep && activeStep.rows.length > 0 ? (
                      activeStep.rows.map((row, idx) => {
                        const isRowActive = idx === activeStep.activeRowIndex;
                        return (
                          <tr
                            key={row.stepNo}
                            className={`border-b border-slate-800/70 transition-colors ${
                              isRowActive
                                ? "bg-[#d4a359]/15 text-[#f4ece0]"
                                : "text-slate-300"
                            }`}
                          >
                            <td className="py-2 px-3 text-slate-400">#{row.stepNo}</td>
                            <td className="py-2 px-3 font-semibold">{row.a}</td>
                            <td className="py-2 px-3 text-[#e9c987] font-semibold">
                              {row.b}
                            </td>
                            <td className="py-2 px-3 text-sky-300">{row.q}</td>
                            <td
                              className={`py-2 px-3 font-bold ${
                                row.isTerminalZero ? "text-emerald-400" : "text-amber-300"
                              }`}
                            >
                              {row.r}
                            </td>
                            <td className="py-2 px-3 text-slate-200">{row.equation}</td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td
                          colSpan={6}
                          className="py-6 text-center text-slate-500 text-xs"
                        >
                          Nhấn Chạy hoặc Bước tiếp để theo dõi bảng chia Euclid.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right: Synchronized Pseudocode */}
          <div className="lg:col-span-1">
            <div className="jp-shoji-panel rounded-2xl overflow-hidden sticky top-6">
              <div className="flex items-center gap-2 p-4 border-b border-slate-800 bg-slate-950/80">
                <Code2 size={18} className="text-[#d4a359]" />
                <span className="font-bold text-[#f4ece0] text-sm">
                  Pseudocode (JavaScript)
                </span>
              </div>
              <div className="p-4 bg-[#141012] overflow-x-auto">
                <table className="w-full border-collapse font-mono text-xs md:text-sm">
                  <tbody>
                    {codeLines.map((line, i) => {
                      const isActive =
                        isAnimating && activeStep?.codeLine === i + 1;
                      return (
                        <tr
                          key={i}
                          className={`${
                            isActive ? "bg-[#d4a359]/20" : ""
                          } transition-colors`}
                        >
                          <td className="w-7 text-right pr-3 text-slate-600 border-r border-slate-800 select-none">
                            {i + 1}
                          </td>
                          <td
                            className={`pl-3 py-0.5 whitespace-pre ${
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
      </div>
    </main>
  );
}
