"use client";

import { motion } from "framer-motion";
import { AnimationStep } from "@/lib/algorithms/types";

interface CountingBoardProps {
  data: AnimationStep;
  onBucketClick?: (index: number) => void;
  isPracticeMode?: boolean;
}

export default function CountingBoard({ data, onBucketClick, isPracticeMode }: CountingBoardProps) {
  const { variables, type } = data;
  const countArr = variables.countArr || [];
  const activeIndex = variables.countIndex;

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900/30 rounded-xl border border-slate-800 p-4">
      <div className="text-xs text-slate-500 font-mono mb-3 w-full text-left shrink-0">
        Frequency / Count Array
      </div>

      {countArr.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-slate-500 text-sm font-mono">
          No frequency counts available
        </div>
      ) : (
        <div className="w-full overflow-x-auto custom-scrollbar py-2">
          <div className="flex gap-2 items-end justify-center min-w-max mx-auto px-2">
            {countArr.map((val, idx) => {
              let bgColor = "bg-slate-800";
              let textColor = "text-slate-400";
              let scale = 1;

              // Anti-spoiler: Ẩn highlight & lùi giá trị 1 bước khi đang Practice
              const shouldHighlight = idx === activeIndex && !isPracticeMode;

              let displayVal = val;
              if (isPracticeMode && idx === activeIndex) {
                if (type === 'COUNT') displayVal = Math.max(0, val - 1);
                if (type === 'PLACE') displayVal = val + 1;
              }

              if (shouldHighlight) {
                scale = 1.1;
                if (type === 'COUNT') {
                  bgColor = "bg-yellow-500";
                  textColor = "text-slate-950";
                } else if (type === 'ACCUMULATE') {
                  bgColor = "bg-purple-500";
                  textColor = "text-white";
                } else if (type === 'PLACE') {
                  bgColor = "bg-green-500";
                  textColor = "text-white";
                }
              }

              const isInteractive = Boolean(isPracticeMode && onBucketClick);
              const valText = String(displayVal);
              const textSizeClass = valText.length >= 3 ? "text-sm" : "text-lg";

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => isInteractive && onBucketClick && onBucketClick(idx)}
                  disabled={!isInteractive}
                  className={`flex flex-col items-center gap-1 transition-all focus:outline-none ${
                    isInteractive ? "cursor-pointer group" : "cursor-default"
                  }`}
                >
                  <motion.div
                    className={`w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-lg border border-slate-700 shadow-lg font-bold transition-colors duration-200 ${textSizeClass} ${bgColor} ${textColor} ${
                      isInteractive ? "group-hover:ring-2 group-hover:ring-white" : ""
                    }`}
                    animate={{ scale }}
                    title={valText}
                  >
                    <span className="truncate px-1 max-w-full">{displayVal}</span>
                  </motion.div>

                  <span className="text-[10px] md:text-xs font-mono text-slate-500">{idx}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-3 flex gap-4 text-[10px] text-slate-400 uppercase tracking-widest shrink-0">
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 bg-yellow-500 rounded"></div> Counting
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 bg-purple-500 rounded"></div> Accumulate
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 bg-green-500 rounded"></div> Decrement
        </div>
      </div>
    </div>
  );
}
