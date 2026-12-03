"use client";

import { motion } from "framer-motion";
import { SearchStateData } from "@/lib/data-structures/types";

interface SearchViewProps {
  searchState: SearchStateData;
}

export default function SearchView({ searchState }: SearchViewProps) {
  const {
    array,
    target,
    left,
    right,
    mid,
    mid1,
    mid2,
    current,
    found,
    foundIndex,
  } = searchState;

  return (
    <div className="flex flex-col items-center justify-center w-full mt-8 overflow-x-auto pb-12 pt-8">
      {array.length === 0 ? (
        <div className="px-6 py-4 bg-slate-900 border border-slate-700 rounded-xl text-slate-400 italic">
          Mảng rỗng
        </div>
      ) : (
        <div className="flex gap-2 relative min-w-max px-8">
          {array.map((val, idx) => {
            let bgColor = "bg-slate-800";
            let borderColor = "border-slate-700";
            let scale = 1;

            // L, R bounds styling
            if (
              left !== undefined &&
              right !== undefined &&
              idx >= left &&
              idx <= right
            ) {
              bgColor = "bg-slate-700";
              borderColor = "border-slate-500";
            }

            // Currently examining
            const isExamining =
              current === idx || mid === idx || mid1 === idx || mid2 === idx;
            if (isExamining) {
              bgColor = "bg-yellow-600";
              borderColor = "border-yellow-400";
              scale = 1.1;
            }

            // Found styling
            if (found && foundIndex === idx) {
              bgColor = "bg-green-600";
              borderColor = "border-green-400";
              scale = 1.15;
            }

            // Deduplicated pointer labels
            const showLeft = left === idx;
            const showMid1 = mid1 === idx;
            const showMid2 = mid2 === idx;
            const showMid = mid === idx && !showMid1 && !showMid2;
            const showCurrent =
              current === idx && !showMid && !showMid1 && !showMid2;
            const showRight = right === idx;

            const valStr = String(val);
            const valTextClass =
              valStr.length >= 5
                ? "text-xs sm:text-sm"
                : valStr.length >= 4
                  ? "text-sm sm:text-base"
                  : "text-base sm:text-xl";

            return (
              <div key={idx} className="flex flex-col items-center">
                {/* Pointers above */}
                <div className="h-6 flex items-end justify-center gap-0.5 mb-1 text-[10px] leading-none font-bold font-mono whitespace-nowrap">
                  {showLeft && <span className="text-blue-400">L</span>}
                  {showMid1 && <span className="text-yellow-400">M1</span>}
                  {showMid2 && <span className="text-orange-400">M2</span>}
                  {showMid && <span className="text-yellow-400">M</span>}
                  {showCurrent && <span className="text-yellow-400">C</span>}
                  {showRight && <span className="text-blue-400">R</span>}
                </div>

                <motion.div
                  layout
                  animate={{ scale }}
                  transition={{ type: "spring", stiffness: 400, damping: 25 }}
                  className={`
                    min-w-12 sm:min-w-16 h-14 sm:h-16 px-2 pb-2 flex items-center justify-center rounded-lg border-2
                    font-bold font-mono shadow-lg relative text-white
                    ${valTextClass} ${bgColor} ${borderColor}
                  `}
                >
                  <span>{val}</span>
                  <span className="absolute bottom-0.5 right-1 text-[9px] leading-none opacity-60 font-sans">
                    {idx}
                  </span>
                </motion.div>
              </div>
            );
          })}
        </div>
      )}

      {/* Target Status */}
      <div className="mt-8 px-6 py-3 bg-slate-900 border border-slate-700 rounded-xl flex items-center gap-4 text-lg">
        <span className="text-slate-400">Đang tìm Target:</span>
        <span className="font-mono font-bold text-yellow-400 text-2xl">
          {target}
        </span>
        {found !== undefined && (
          <span
            className={`ml-4 font-bold ${
              found ? "text-green-400" : "text-red-400"
            }`}
          >
            {found
              ? `✓ Tìm thấy tại index ${foundIndex}`
              : "✗ Không tìm thấy!"}
          </span>
        )}
      </div>
    </div>
  );
}

