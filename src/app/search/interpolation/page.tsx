"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Play, Pause, RotateCcw } from "lucide-react";
import SearchView from "@/components/Visualization/Search/SearchView";
import { interpolationSearchLogic } from "@/lib/search/interpolationSearchLogic";
import { interpolationSearchSnippets } from "@/lib/search/interpolationSearchCode";
import { DSAnimationStep, SearchStateData } from "@/lib/data-structures/types";

const INITIAL_ARRAY = [
  12, 18, 24, 31, 37, 43, 50, 56, 62, 68, 74, 81, 87, 92, 97,
];
const INITIAL_TARGET = 56;
const TARGET_REGEX = /^-?\d+$/;
const MIN_TARGET = -9999;
const MAX_TARGET = 9999;
const MIN_DELAY = 100;
const MAX_DELAY = 1500;

function parseValidTarget(raw: string): number | null {
  const trimmed = raw.trim();
  if (!TARGET_REGEX.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (
    !Number.isSafeInteger(parsed) ||
    parsed < MIN_TARGET ||
    parsed > MAX_TARGET
  ) {
    return null;
  }
  return parsed;
}

export default function InterpolationSearchPage() {
  const [array, setArray] = useState<number[]>(INITIAL_ARRAY);
  const [targetInput, setTargetInput] = useState<string>(
    String(INITIAL_TARGET)
  );
  const [targetError, setTargetError] = useState<string | null>(null);
  const [searchState, setSearchState] = useState<SearchStateData>({
    array: INITIAL_ARRAY,
    target: INITIAL_TARGET,
    left: 0,
    right: INITIAL_ARRAY.length - 1,
  });
  const [message, setMessage] = useState(
    "Chọn giá trị Target và nhấn Play để bắt đầu"
  );
  const [activeLine, setActiveLine] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [speed, setSpeed] = useState(500);

  const generatorRef = useRef<Generator<DSAnimationStep> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speedRef = useRef<number>(speed);

  const clearTimer = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, []);

  const parsedTarget = parseValidTarget(targetInput);
  const isTargetValid = parsedTarget !== null;

  const resetArray = () => {
    clearTimer();
    generatorRef.current = null;
    const newArr = Array.from(
      { length: 15 },
      () => Math.floor(Math.random() * 90) + 10
    ).sort((a, b) => a - b);
    const initialTarget = newArr[Math.floor(Math.random() * newArr.length)];
    setArray(newArr);
    setTargetInput(String(initialTarget));
    setTargetError(null);
    setSearchState({
      array: newArr,
      target: initialTarget,
      left: 0,
      right: newArr.length - 1,
    });
    setMessage("Chọn giá trị Target và nhấn Play để bắt đầu");
    setActiveLine(0);
    setIsPlaying(false);
    setIsPaused(false);
  };

  const handleTargetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setTargetInput(raw);
    clearTimer();
    generatorRef.current = null;
    setIsPaused(false);
    setActiveLine(0);

    const parsed = parseValidTarget(raw);
    if (parsed === null) {
      setTargetError("Nhập số nguyên từ -9999 đến 9999");
      return;
    }

    setTargetError(null);
    setSearchState({
      array,
      target: parsed,
      left: 0,
      right: array.length - 1,
    });
    setMessage("Chọn giá trị Target và nhấn Play để bắt đầu");
  };

  const executeNextStep = () => {
    timeoutRef.current = null;
    if (!generatorRef.current) {
      setIsPlaying(false);
      setIsPaused(false);
      return;
    }

    const result = generatorRef.current.next();
    if (result.done) {
      generatorRef.current = null;
      setIsPlaying(false);
      setIsPaused(false);
      return;
    }

    const step = result.value;
    if (step.searchState) setSearchState(step.searchState);
    if (step.message) setMessage(step.message);
    if (step.codeLine !== undefined) setActiveLine(step.codeLine);

    if (step.searchState?.found !== undefined) {
      generatorRef.current = null;
      setIsPlaying(false);
      setIsPaused(false);
      return;
    }

    timeoutRef.current = setTimeout(executeNextStep, speedRef.current);
  };

  const startSearch = () => {
    if (isPlaying || parsedTarget === null) return;
    clearTimer();
    if (!generatorRef.current) {
      setActiveLine(0);
      generatorRef.current = interpolationSearchLogic(array, parsedTarget);
    }
    setIsPlaying(true);
    setIsPaused(false);
    executeNextStep();
  };

  const pauseSearch = () => {
    clearTimer();
    setIsPlaying(false);
    if (generatorRef.current) {
      setIsPaused(true);
    }
  };

  const handleSpeedChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const sliderVal = Number(e.target.value);
    const nextDelay = MIN_DELAY + MAX_DELAY - sliderVal;
    speedRef.current = nextDelay;
    setSpeed(nextDelay);
  };

  return (
    <main className="flex min-h-screen flex-col items-center bg-slate-950 text-white p-4 font-sans">
      {/* Header */}
      <div className="w-full max-w-7xl flex items-center justify-between mb-6">
        <Link
          href="/"
          className="flex items-center text-slate-400 hover:text-white gap-2"
        >
          <ArrowLeft size={20} /> Dashboard
        </Link>
        <h1 className="text-3xl font-bold">Interpolation Search</h1>
        <div className="w-24"></div>
      </div>

      {/* Control Panel */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl flex flex-wrap gap-6 items-center w-full max-w-7xl shadow-xl z-20">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-3">
            <label htmlFor="target-input" className="text-slate-400">
              Target:
            </label>
            <input
              id="target-input"
              type="text"
              inputMode="numeric"
              value={targetInput}
              onChange={handleTargetChange}
              disabled={isPlaying}
              aria-invalid={!isTargetValid}
              className={`w-24 bg-slate-800 border rounded px-3 py-2 text-white font-mono focus:outline-none ${
                targetError
                  ? "border-red-500 focus:border-red-400"
                  : "border-slate-700 focus:border-blue-500"
              }`}
            />
          </div>
          {targetError && (
            <span className="text-xs text-red-400">{targetError}</span>
          )}
        </div>

        <div className="h-8 w-px bg-slate-700 mx-2"></div>

        <div className="flex gap-3">
          <button
            onClick={startSearch}
            disabled={isPlaying || !isTargetValid}
            className="flex items-center gap-2 bg-green-600 hover:bg-green-500 disabled:bg-slate-700 disabled:text-slate-400 px-6 py-2 rounded-lg font-bold"
          >
            <Play size={18} /> {isPaused ? "Resume" : "Play"}
          </button>
          <button
            onClick={pauseSearch}
            disabled={!isPlaying}
            className="flex items-center gap-2 bg-amber-600 hover:bg-amber-500 disabled:bg-slate-700 disabled:text-slate-400 px-4 py-2 rounded-lg font-bold"
          >
            <Pause size={18} /> Pause
          </button>
          <button
            onClick={resetArray}
            className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 px-4 py-2 rounded-lg font-bold"
          >
            <RotateCcw size={18} /> Reset
          </button>
        </div>

        <div className="ml-auto flex items-center gap-3">
          <label htmlFor="speed-slider" className="text-slate-400">
            Speed:
          </label>
          <input
            id="speed-slider"
            type="range"
            min={MIN_DELAY}
            max={MAX_DELAY}
            step={100}
            value={MIN_DELAY + MAX_DELAY - speed}
            onChange={handleSpeedChange}
            aria-label="Playback speed"
            className="accent-blue-500"
          />
          <span className="text-xs font-mono text-slate-300 w-14 text-right">
            {speed}ms
          </span>
        </div>
      </div>

      <div className="w-full max-w-7xl mt-6 px-6 py-4 bg-blue-900/30 border border-blue-500/30 rounded-xl text-center">
        <p className="text-xl font-medium text-blue-200">{message}</p>
      </div>

      <SearchView searchState={searchState} />

      {/* Code View */}
      <div className="w-full max-w-7xl mt-12 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="bg-slate-800 px-4 py-2 border-b border-slate-700 font-mono text-sm text-slate-300">
          Pseudocode
        </div>
        <div className="p-4 font-mono text-sm overflow-x-auto">
          {interpolationSearchSnippets.javascript
            .split("\n")
            .map((line: string, i: number) => (
              <div
                key={i}
                className={`px-2 py-1 rounded whitespace-pre ${
                  activeLine === i + 1
                    ? "bg-yellow-500/20 text-yellow-300 border-l-2 border-yellow-500"
                    : "text-slate-400"
                }`}
              >
                {line}
              </div>
            ))}
        </div>
      </div>
    </main>
  );
}
