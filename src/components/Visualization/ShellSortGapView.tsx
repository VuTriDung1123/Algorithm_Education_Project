"use client";

import { motion } from "framer-motion";
import { AnimationStep } from "@/lib/algorithms/types";

interface ShellSortGapViewProps {
  data: AnimationStep;
  array: number[];
}

export default function ShellSortGapView({ data, array }: ShellSortGapViewProps) {
  const { indices, sortedIndices, type, variables } = data;

  const gap = variables.gap || 0;
  const hasActivePass = variables.i !== undefined && variables.i >= 0;
  const currentIdx = hasActivePass && variables.j !== undefined && variables.j >= 0 ? variables.j : undefined;
  const isComparingOrShifting = type === 'COMPARE' || type === 'SHIFT';
  const compareIdx =
    isComparingOrShifting && currentIdx !== undefined && gap > 0 && currentIdx - gap >= 0
      ? currentIdx - gap
      : undefined;
  const tempVal = variables.tempVal;

  // Kích thước Tile
  const tileSize = 48;

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900/30 rounded-xl border border-slate-800 p-4 relative overflow-hidden">
      {/* Label Gap */}
      <div className="absolute top-4 left-4 flex gap-4 text-xs font-mono font-bold uppercase tracking-widest z-20">
        <span className="text-blue-400 bg-blue-400/10 px-2 py-1 rounded">Current Gap: {gap}</span>
        {tempVal !== undefined && (
          <span className="text-purple-400 bg-purple-400/10 px-2 py-1 rounded">Holding: {tempVal}</span>
        )}
      </div>

      {array.length === 0 ? (
        <div className="text-slate-500 text-sm font-mono">No elements to visualize</div>
      ) : (
        /* CONTAINER CHÍNH: Cuộn ngang nếu mảng dài */
        <div className="w-full overflow-x-auto custom-scrollbar flex items-end pb-8 pt-12">
          <div className="flex gap-2 items-end min-w-max mx-auto px-4">
            {array.map((value, index) => {
              const isSorted = sortedIndices.includes(index);
              const isCurrent = currentIdx !== undefined && index === currentIdx;
              const isCompare = compareIdx !== undefined && index === compareIdx;

              // Nếu chưa bắt đầu pass (Step 0 / New Gap Size), giữ nguyên độ sáng thay vì làm mờ tất cả
              let bgColor = "bg-slate-800";
              let borderColor = hasActivePass ? "border-slate-700" : "border-slate-600";
              let textColor = hasActivePass ? "text-slate-500" : "text-slate-200";
              let opacity = hasActivePass ? 0.4 : 1;
              let scale = 1;
              let label: string | null = null;

              if (isSorted) {
                bgColor = "bg-green-500/20";
                borderColor = "border-green-500";
                textColor = "text-green-300";
                opacity = 1;
              } else if (isCurrent || isCompare) {
                opacity = 1;
                scale = 1.1;

                if (isCurrent) {
                  bgColor = "bg-purple-600";
                  borderColor = "border-purple-400";
                  textColor = "text-white";
                  label = "CURR";
                } else if (isCompare) {
                  bgColor = "bg-yellow-600";
                  borderColor = "border-yellow-400";
                  textColor = "text-white";
                  label = `-${gap}`;
                }
              } else if (hasActivePass && currentIdx !== undefined && gap > 0 && index % gap === currentIdx % gap) {
                // Highlight các phần tử cùng nhóm Gap
                opacity = 0.75;
                bgColor = "bg-slate-700";
                borderColor = "border-blue-500/40";
                textColor = "text-slate-200";
              }

              // Action specific colors
              if (indices.includes(index)) {
                if (type === 'SHIFT') {
                  opacity = 1;
                  bgColor = "bg-orange-500";
                  borderColor = "border-orange-300";
                  textColor = "text-white";
                } else if (type === 'INSERT') {
                  opacity = 1;
                  bgColor = "bg-green-500";
                  borderColor = "border-green-300";
                  textColor = "text-white";
                }
              }

              const valueText = String(value);
              const textSizeClass =
                valueText.length >= 5
                  ? "text-[10px]"
                  : valueText.length === 4
                    ? "text-xs"
                    : valueText.length === 3
                      ? "text-sm"
                      : "text-lg";

              return (
                <div key={index} className="relative flex flex-col items-center">
                  {label && (
                    <motion.span
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="absolute -top-7 text-[10px] font-bold text-white font-mono bg-slate-900/80 px-1 rounded pointer-events-none"
                    >
                      {label}
                    </motion.span>
                  )}

                  {/* Visual Line nối Gap (Chỉ hiện trong COMPARE / SHIFT) */}
                  {isCompare && (
                    <div className="absolute top-1/2 -right-3 w-4 h-0.5 bg-yellow-500/50 z-0 hidden md:block"></div>
                  )}

                  <motion.div
                    layout
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    className={`
                      relative flex items-center justify-center rounded-md border-2 transition-colors duration-200
                      ${bgColor} ${borderColor} ${textColor} font-bold font-mono ${textSizeClass} shadow-lg z-10
                    `}
                    style={{ width: tileSize, height: tileSize }}
                    animate={{ scale, opacity }}
                    title={valueText}
                  >
                    <span className="truncate px-0.5 max-w-full">{value}</span>
                  </motion.div>

                  <span className={`mt-2 text-[10px] font-mono ${opacity === 1 ? 'text-slate-400' : 'text-slate-600'}`}>
                    {index}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
