"use client";

import { motion } from "framer-motion";
import { AnimationStep } from "@/lib/algorithms/types";

interface HeapTreeProps {
  data: AnimationStep;
  array: number[];
}

export default function HeapTree({ data, array }: HeapTreeProps) {
  if (array.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-900/30 rounded-xl border border-slate-800 text-slate-500 text-sm font-mono">
        No elements to visualize
      </div>
    );
  }

  // Cấu hình kích thước SVG thích ứng với tối đa 20+ phần tử (5 tầng)
  const isDense = array.length > 15;
  const maxLevel = Math.floor(Math.log2(array.length));
  const width = isDense ? 960 : 800;
  const nodeRadius = isDense ? 14 : 20;
  const verticalSpacing = isDense ? 76 : 80;
  const topPadding = 36;
  const height = Math.max(400, maxLevel * verticalSpacing + topPadding + nodeRadius + 36);

  // Hàm tính toạ độ (x, y) cho node tại index i
  const getPosition = (index: number) => {
    const level = Math.floor(Math.log2(index + 1));
    const maxNodesInLevel = Math.pow(2, level);
    const positionInLevel = index - (maxNodesInLevel - 1);

    const sectionWidth = width / maxNodesInLevel;
    const x = sectionWidth * positionInLevel + sectionWidth / 2;
    const y = level * verticalSpacing + topPadding;

    return { x, y };
  };

  // Hàm lấy màu sắc (COMPARE và SWAP được ưu tiên trước parent/child fallback)
  const getNodeColor = (index: number) => {
    const { type, indices, variables, sortedIndices } = data;
    const heapSize = variables.heapSize ?? 0;
    const isCompare = type === 'COMPARE' && indices.includes(index);
    const isSwap = type === 'SWAP' && indices.includes(index);

    // 1. Sorted (Màu xanh lá)
    if (sortedIndices.includes(index)) return "#22c55e"; // green-500

    // 2. Active Actions (Swap / Compare) ưu tiên trước parent/child
    if (isSwap) return "#f97316"; // orange-500
    if (isCompare) return "#facc15"; // yellow-400

    // 3. Parent & Child fallback (Màu Tím & Hồng)
    if (index === variables.parent) return "#9333ea"; // purple-600
    if (index === variables.child) return "#ec4899"; // pink-500

    // 4. Heap Area (Màu xanh mặc định) vs Out of Heap (Màu xám)
    if (index < heapSize) return "#0891b2"; // cyan-600

    return "#334155"; // slate-700
  };

  return (
    <div className="w-full h-full flex items-center justify-center overflow-hidden bg-slate-900/30 rounded-xl border border-slate-800">
      <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet">
        {/* VẼ ĐƯỜNG NỐI (EDGES) */}
        {array.map((_, index) => {
          if (index === 0) return null; // Gốc không có cha
          const parentIndex = Math.floor((index - 1) / 2);
          const start = getPosition(parentIndex);
          const end = getPosition(index);

          const heapSize = data.variables.heapSize ?? 0;
          const isActiveEdge = index < heapSize;

          return (
            <motion.line
              key={`line-${index}`}
              x1={start.x}
              y1={start.y}
              x2={end.x}
              y2={end.y}
              stroke={isActiveEdge ? "#475569" : "#1e293b"}
              strokeWidth="2"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
            />
          );
        })}

        {/* VẼ NODE (CIRCLES) */}
        {array.map((value, index) => {
          const pos = getPosition(index);
          const color = getNodeColor(index);
          const isSorted = data.sortedIndices.includes(index);
          const valueText = String(value);
          const baseFontSize = isDense ? 10 : 12;
          const fontSize =
            valueText.length >= 4
              ? Math.max(8, baseFontSize - 3)
              : valueText.length === 3
                ? Math.max(9, baseFontSize - 1)
                : baseFontSize;
          const textFill = color === "#facc15" ? "#0f172a" : "#ffffff";

          return (
            <g key={`node-${index}`}>
              <motion.circle
                cx={pos.x}
                cy={pos.y}
                r={nodeRadius}
                fill={color}
                stroke="#0f172a"
                strokeWidth="2"
                animate={{ fill: color, r: isSorted ? nodeRadius * 0.85 : nodeRadius }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
              />
              <text
                x={pos.x}
                y={pos.y}
                dy=".35em"
                textAnchor="middle"
                className="font-bold font-mono"
                fill={textFill}
                style={{ fontSize: `${fontSize}px`, pointerEvents: "none" }}
              >
                {value}
              </text>
              {/* Chỉ số index nằm ngay dưới node (trong khoảng trống giữa 2 cạnh con) để không đè node kế bên */}
              <text
                x={pos.x}
                y={pos.y + nodeRadius + 11}
                textAnchor="middle"
                fill="#64748b"
                fontSize={isDense ? "9" : "10"}
                fontFamily="monospace"
                style={{ pointerEvents: "none" }}
              >
                {index}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
