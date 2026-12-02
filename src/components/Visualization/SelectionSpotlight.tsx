"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AnimationStep } from "@/lib/algorithms/types";
import { Search } from "lucide-react";

interface SelectionSpotlightProps {
  data: AnimationStep;
  array: number[];
}

export default function SelectionSpotlight({ data, array }: SelectionSpotlightProps) {
  const { indices, sortedIndices, type, variables } = data;
  const minIdx = variables.minIdx;
  const currentIdx = variables.j;

  // Cấu hình kích thước thẻ
  const cardSize = 60;

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900/30 rounded-xl border border-slate-800 p-8 relative overflow-hidden">
      {/* Label giải thích */}
      <div className="absolute top-4 left-4 flex gap-4 text-xs font-mono">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-purple-600 rounded"></div> Current Min
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-yellow-500 rounded"></div> Scanning
        </div>
      </div>

      {array.length === 0 ? (
        <div className="text-slate-500 text-sm font-mono relative z-10">No elements to visualize</div>
      ) : (
        <div className="flex gap-x-3 gap-y-12 items-center justify-center relative z-10 flex-wrap pt-8">
          {array.map((value, index) => {
            const isSorted = sortedIndices.includes(index);
            const isMin = index === minIdx && type !== 'SORTED';
            const isScanning = type === 'COMPARE' && index === currentIdx;
            const isSwap = type === 'SWAP' && indices.includes(index);

            // Màu sắc mặc định (áp dụng hoàn toàn qua className, không truyền Tailwind class vào animate)
            let bgColor = "bg-slate-800";
            let borderColor = "border-slate-600";
            let scale = 1;
            let shadow = "";

            if (isSorted) {
              bgColor = "bg-green-500/20";
              borderColor = "border-green-500";
            } else if (isSwap) {
              bgColor = "bg-orange-500/30";
              borderColor = "border-orange-500";
              scale = 1.1;
            } else if (isMin) {
              bgColor = "bg-purple-600/40";
              borderColor = "border-purple-500";
              shadow = "shadow-[0_0_20px_rgba(147,51,234,0.6)]";
              scale = 1.1;
            } else if (isScanning) {
              bgColor = "bg-yellow-500/15";
              borderColor = "border-yellow-400";
              shadow = "shadow-[0_0_15px_rgba(250,204,21,0.4)]";
            }

            const valueText = String(value);
            const textSizeClass =
              valueText.length >= 5
                ? "text-xs"
                : valueText.length === 4
                  ? "text-sm"
                  : valueText.length === 3
                    ? "text-base"
                    : "text-xl";

            return (
              <div key={index} className="relative flex flex-col items-center">
                {/* SCANNER ICON (Kính lúp) - Chỉ hiện khi đang quét index này */}
                <AnimatePresence>
                  {isScanning && !isSorted && (
                    <motion.div
                      initial={{ y: -20, opacity: 0 }}
                      animate={{ y: -42, opacity: 1 }}
                      exit={{ y: -20, opacity: 0 }}
                      className="absolute z-20 text-yellow-400 pointer-events-none"
                    >
                      <Search size={22} strokeWidth={3} />
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* MIN LABEL - Chỉ hiện trên đầu minIdx */}
                <AnimatePresence>
                  {isMin && !isSorted && !isSwap && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      className="absolute -top-8 z-20 bg-purple-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full pointer-events-none"
                    >
                      MIN
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* CARD CHÍNH */}
                <motion.div
                  layout
                  transition={{ type: "spring", stiffness: 300, damping: 25 }}
                  className={`
                    relative flex items-center justify-center rounded-xl border-2 transition-colors duration-200
                    ${bgColor} ${borderColor} ${shadow} text-white font-bold font-mono ${textSizeClass}
                  `}
                  style={{ width: cardSize, height: cardSize }}
                  animate={{ scale }}
                  title={valueText}
                >
                  <span className="truncate px-1 max-w-full">{value}</span>
                </motion.div>

                {/* Index */}
                <span className="mt-2 text-[10px] text-slate-500 font-mono">{index}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
