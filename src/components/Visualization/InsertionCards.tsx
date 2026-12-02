"use client";

import { motion } from "framer-motion";
import { AnimationStep } from "@/lib/algorithms/types";

interface InsertionCardsProps {
  data: AnimationStep;
  array: number[];
}

export default function InsertionCards({ data, array }: InsertionCardsProps) {
  const { indices, sortedIndices, type, variables } = data;
  const keyVal = variables.keyVal;
  const compareIdx = variables.j; // Index đang so sánh với Key

  // Cấu hình kích thước thẻ
  const cardWidth = 54;
  const cardHeight = 74;

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900/30 rounded-xl border border-slate-800 p-8 relative overflow-hidden">
      {/* Nền bàn chơi bài (Felt green/blue hint) */}
      <div className="absolute inset-0 bg-emerald-900/10 pointer-events-none"></div>

      {array.length === 0 ? (
        <div className="text-slate-500 text-sm font-mono relative z-10">No elements to visualize</div>
      ) : (
        <div className="flex gap-x-3 gap-y-14 items-end justify-center relative z-10 flex-wrap min-h-[120px] pt-14">
          {array.map((value, index) => {
            // Xác định thẻ Key bằng keyIdx (tránh sai khi có số trùng hoặc kẹt số 0 sau khi SORTED)
            const isActiveKey =
              variables.keyIdx !== undefined &&
              index === variables.keyIdx &&
              type !== 'SORTED' &&
              !(type === 'INIT' && indices.length === 0);
            const isComparing = type === 'COMPARE' && index === compareIdx;
            const isSorted = sortedIndices.includes(index);
            const isShifted = type === 'SHIFT' && indices.includes(index);

            const displayValue = isActiveKey && keyVal !== undefined ? keyVal : value;
            const valueText = String(displayValue);
            const textSizeClass =
              valueText.length >= 5
                ? "text-[11px]"
                : valueText.length === 4
                  ? "text-xs"
                  : valueText.length === 3
                    ? "text-sm"
                    : "text-xl";

            // Styles
            let bgColor = "bg-slate-200";
            let textColor = "text-slate-900";
            let border = "border-slate-300";
            let yOffset = 0;
            let shadow = "shadow-md";
            let scale = 1;

            if (isSorted) {
              // Bài đã xếp xong: Màu tối hơn chút
              bgColor = "bg-slate-300";
              border = "border-slate-400";
            }

            if (isActiveKey) {
              // LÁ BÀI KEY: Nhấc lên cao khi đang tìm chỗ chèn, đặt xuống khi INSERT
              yOffset = type === 'INSERT' ? -12 : -36;
              bgColor = type === 'INSERT' ? "bg-emerald-600" : "bg-indigo-600";
              textColor = "text-white";
              border = type === 'INSERT' ? "border-emerald-300" : "border-indigo-400";
              shadow = type === 'INSERT' ? "shadow-2xl shadow-emerald-500/40" : "shadow-2xl shadow-indigo-500/50";
              scale = 1.1;
            } else if (isComparing) {
              // LÁ ĐANG BỊ SO SÁNH: Viền vàng
              border = "border-yellow-500 border-4";
              bgColor = "bg-yellow-100";
            } else if (isShifted) {
              // LÁ ĐANG TRƯỢT: Màu cam
              bgColor = "bg-orange-200";
              border = "border-orange-400";
            }

            return (
              <div key={index} className="relative flex flex-col items-center group">
                <motion.div
                  layout
                  transition={{ type: "spring", stiffness: 300, damping: 25 }}
                  className={`
                    relative flex items-center justify-center rounded-lg border-2 transition-colors duration-200
                    ${bgColor} ${textColor} ${border} ${shadow} font-bold font-mono ${textSizeClass} select-none
                  `}
                  style={{ width: cardWidth, height: cardHeight }}
                  animate={{ y: yOffset, scale }}
                  title={valueText}
                >
                  {/* Label trên đầu thẻ Key (di chuyển cùng thẻ) */}
                  {isActiveKey && (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className={`absolute -top-6 text-[10px] font-bold font-mono uppercase tracking-wider pointer-events-none ${
                        type === 'INSERT' ? 'text-emerald-400' : 'text-indigo-400'
                      }`}
                    >
                      Key
                    </motion.span>
                  )}

                  {/* Trang trí lá bài */}
                  <div className="absolute top-1 left-1 text-[8px] opacity-50 max-w-[80%] truncate">
                    {displayValue}
                  </div>
                  <div className="absolute bottom-1 right-1 text-[8px] opacity-50 rotate-180 max-w-[80%] truncate">
                    {displayValue}
                  </div>

                  <span className="truncate px-1 max-w-full">{displayValue}</span>
                </motion.div>

                <span className="mt-4 text-[10px] text-slate-600 font-mono group-hover:text-slate-400 transition-colors">
                  {index}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Chú thích */}
      <div className="absolute bottom-4 right-4 flex gap-4 text-[10px] text-slate-500">
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 bg-indigo-600 rounded-full"></div> Key (Insert)
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 bg-yellow-500 rounded-full"></div> Compare
        </div>
      </div>
    </div>
  );
}
