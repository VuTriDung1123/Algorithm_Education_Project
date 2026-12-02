"use client";

import { motion, AnimatePresence } from "framer-motion";
import { AnimationStep } from "@/lib/algorithms/types";

interface RadixBucketsProps {
  data: AnimationStep;
  isPracticeMode?: boolean;
  onBucketClick?: (index: number) => void;
}

export default function RadixBuckets({ data, isPracticeMode, onBucketClick }: RadixBucketsProps) {
  const { variables, type } = data;
  const buckets = variables.buckets || Array.from({ length: 10 }, () => []);
  const activeBucket = variables.activeBucket;
  const digitPlace = variables.digitPlace || 1;

  // Format digit place (1 -> "1s", 10 -> "10s", 100 -> "100s")
  const placeLabel =
    digitPlace === 1 ? "1s" : digitPlace === 10 ? "10s" : digitPlace === 100 ? "100s" : `${digitPlace}s`;

  // Anti-spoiler: Ẩn highlight & phần tử vừa push khi đang ở chế độ Practice (GET_DIGIT / BUCKET_PUSH)
  const hideSpoiler = Boolean(isPracticeMode && (type === 'GET_DIGIT' || type === 'BUCKET_PUSH'));
  const isClickable = Boolean(isPracticeMode && onBucketClick);

  return (
    <div className="w-full h-full flex flex-col bg-slate-900/30 rounded-xl border border-slate-800 p-4">
      <div className="flex justify-between items-center mb-3 shrink-0">
        <span className="text-xs text-slate-500 font-mono">LSD Buckets (0-9)</span>
        <span className="text-xs font-bold text-yellow-400 bg-yellow-400/10 px-2 py-1 rounded">
          Current Place: {placeLabel}
        </span>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-10 gap-1.5 sm:gap-2">
        {buckets.map((bucket, idx) => {
          const isActive = idx === activeBucket && !hideSpoiler;

          const displayBucket = [...bucket];
          if (isPracticeMode && idx === activeBucket && type === 'BUCKET_PUSH') {
            displayBucket.pop();
          }

          const isCompact = displayBucket.length > 6;

          return (
            <button
              key={idx}
              type="button"
              disabled={!isClickable}
              onClick={() => isClickable && onBucketClick && onBucketClick(idx)}
              className={`flex flex-col items-center h-full min-h-0 rounded-lg border transition-colors focus:outline-none ${
                isActive ? 'border-yellow-500 bg-yellow-500/10' : 'border-slate-700 bg-slate-800/50'
              } ${isClickable ? 'cursor-pointer hover:border-slate-400 hover:bg-slate-700/50' : 'cursor-default'}`}
            >
              {/* Bucket Label */}
              <div
                className={`shrink-0 w-full text-center py-1 text-xs font-bold border-b ${
                  isActive ? 'border-yellow-500 text-yellow-400' : 'border-slate-700 text-slate-400'
                }`}
              >
                {idx}
              </div>

              {/* Bucket Content (Stacked from bottom, scrollable when > 6 items) */}
              <div className="flex-1 min-h-0 w-full overflow-y-auto custom-scrollbar p-1">
                <div className="min-h-full w-full flex flex-col-reverse justify-start items-center gap-1">
                  <AnimatePresence>
                    {displayBucket.map((val, vIdx) => (
                      <motion.div
                        key={`${idx}-${vIdx}-${val}`}
                        initial={{ opacity: 0, scale: 0.5, y: -20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.5, y: 20 }}
                        title={String(val)}
                        className={`w-full text-center font-mono bg-cyan-600 text-white rounded shadow-sm truncate px-0.5 ${
                          isCompact ? 'text-[9px] py-0.5 leading-tight' : 'text-[10px] md:text-xs py-1'
                        }`}
                      >
                        {val}
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
