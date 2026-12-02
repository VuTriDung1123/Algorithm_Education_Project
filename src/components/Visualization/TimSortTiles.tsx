"use client";

import { motion } from "framer-motion";
import { AnimationStep } from "@/lib/algorithms/types";

interface TimSortTilesProps {
  data: AnimationStep;
  array: number[];
}

export default function TimSortTiles({ data, array }: TimSortTilesProps) {
  const { indices, sortedIndices, type, variables } = data;

  const isInsertionPhase =
    variables.phase === 'INSERTION' ||
    type === 'TIM_RUN_START' ||
    (variables.runStart !== undefined && variables.mid === undefined);
  const isMergePhase =
    variables.phase === 'MERGE' ||
    type === 'TIM_MERGE_START' ||
    variables.mid !== undefined;

  const runStart = variables.runStart ?? -1;
  const runEnd = variables.runEnd ?? -1;

  const leftStart = variables.left ?? -1;
  const mid = variables.mid ?? -1;
  const rightEnd = variables.right ?? -1;

  const progressStart = isInsertionPhase ? runStart : leftStart;
  const progressEnd = isInsertionPhase ? runEnd : rightEnd;
  const hasValidProgress =
    array.length > 0 && progressStart >= 0 && progressEnd >= progressStart;

  const tileSize = 44;

  const statusLabel =
    type === 'INIT'
      ? 'Ready'
      : type === 'SORTED'
        ? 'Completed'
        : type;

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900/30 rounded-xl border border-slate-800 p-4 relative overflow-hidden">
      {/* Label Phase */}
      <div className="absolute top-4 left-4 flex gap-3 items-center text-xs font-mono font-bold uppercase tracking-widest z-20">
        {isInsertionPhase && (
          <span className="text-purple-400 bg-purple-400/10 px-2 py-1 rounded">
            Phase: Insertion Run
            {runStart >= 0 && runEnd >= 0 ? ` [${runStart}–${runEnd}]` : ''}
            {type === 'TIM_RUN_START' ? ' (Start)' : ''}
          </span>
        )}
        {isMergePhase && (
          <span className="text-blue-400 bg-blue-400/10 px-2 py-1 rounded">
            Phase: Merge Runs
            {leftStart >= 0 && rightEnd >= 0 ? ` [${leftStart}–${rightEnd}]` : ''}
          </span>
        )}
        {!isInsertionPhase && !isMergePhase && (
          <span className="text-slate-400 bg-slate-800/70 px-2 py-1 rounded">
            Status: {statusLabel}
          </span>
        )}
      </div>

      {array.length === 0 ? (
        <div className="text-slate-500 text-sm font-mono">No elements to visualize</div>
      ) : (
        /* CONTAINER CHÍNH: Cuộn ngang nếu mảng dài */
        <div className="w-full overflow-x-auto custom-scrollbar flex items-end pb-8 pt-12">
          <div className="flex gap-2 items-end min-w-max mx-auto px-4">
            {array.map((value, index) => {
              let bgColor = "bg-slate-800";
              let borderColor = "border-slate-700";
              let textColor = "text-slate-500";
              let opacity = 0.4;
              let scale = 1;
              let label: string | null = null;

              const isKey =
                isInsertionPhase &&
                variables.keyIdx !== undefined &&
                index === variables.keyIdx &&
                type !== 'SORTED' &&
                !(type === 'INIT' && indices.length === 0);

              if (isInsertionPhase) {
                if (index >= runStart && index <= runEnd) {
                  opacity = 1;
                  bgColor = "bg-slate-700";
                  borderColor = "border-slate-500";
                  textColor = "text-slate-200";
                  if (isKey) {
                    bgColor = type === 'INSERT' ? "bg-green-600" : "bg-purple-600";
                    borderColor = type === 'INSERT' ? "border-green-400" : "border-purple-400";
                    textColor = "text-white";
                    label = "KEY";
                    scale = 1.1;
                  } else if (indices.includes(index) && type === 'COMPARE') {
                    bgColor = "bg-yellow-500/20";
                    borderColor = "border-yellow-500";
                    textColor = "text-yellow-300";
                  } else if (indices.includes(index) && (type === 'SHIFT' || type === 'INSERT')) {
                    bgColor = "bg-pink-500";
                    borderColor = "border-pink-300";
                    textColor = "text-white";
                  }
                }
              } else if (isMergePhase) {
                if (index >= leftStart && index <= rightEnd) {
                  opacity = 1;
                  if (index <= mid) {
                    bgColor = "bg-blue-900/40";
                    borderColor = "border-blue-600";
                    textColor = "text-blue-300";
                  } else {
                    bgColor = "bg-orange-900/40";
                    borderColor = "border-orange-600";
                    textColor = "text-orange-300";
                  }
                  if (indices.includes(index) && type === 'COMPARE') {
                    bgColor = "bg-yellow-500";
                    borderColor = "border-yellow-300";
                    textColor = "text-slate-950";
                    scale = 1.1;
                  }
                  if (indices.includes(index) && type === 'OVERWRITE') {
                    bgColor = "bg-green-600";
                    borderColor = "border-green-400";
                    textColor = "text-white";
                  }
                }
              } else if (type === 'SORTED' || sortedIndices.includes(index)) {
                opacity = 1;
                bgColor = "bg-green-500/20";
                borderColor = "border-green-500";
                textColor = "text-green-400";
              } else if (type === 'INIT') {
                opacity = 1;
                bgColor = "bg-slate-800";
                borderColor = "border-slate-600";
                textColor = "text-slate-200";
              }

              const displayValue = isKey && variables.keyVal !== undefined ? variables.keyVal : value;
              const valueText = String(displayValue);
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
                      className="absolute -top-6 text-[10px] font-bold text-purple-400 font-mono pointer-events-none"
                    >
                      {label}
                    </motion.span>
                  )}

                  <motion.div
                    layout
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    className={`
                      relative flex items-center justify-center rounded-md border-2 transition-colors duration-200
                      ${bgColor} ${borderColor} ${textColor} font-bold font-mono ${textSizeClass} shadow-sm
                    `}
                    style={{ width: tileSize, height: tileSize }}
                    animate={{ scale, opacity }}
                    title={valueText}
                  >
                    <span className="truncate px-0.5 max-w-full">{displayValue}</span>
                  </motion.div>

                  <span className={`mt-2 text-[10px] font-mono ${opacity === 1 ? 'text-slate-500' : 'text-slate-700'}`}>
                    {index}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Thanh Progress */}
      {(isInsertionPhase || isMergePhase) && hasValidProgress && (
        <div className="absolute bottom-2 left-0 right-0 px-8 flex justify-center">
          <div className="h-1 bg-slate-800 rounded-full w-full max-w-md relative overflow-hidden">
            <motion.div
              className={`absolute h-full ${isInsertionPhase ? 'bg-purple-500' : 'bg-blue-500'}`}
              initial={false}
              animate={{
                left: `${(progressStart / array.length) * 100}%`,
                width: `${((progressEnd - progressStart + 1) / array.length) * 100}%`,
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
