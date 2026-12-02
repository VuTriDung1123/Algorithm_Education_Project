"use client";

import { motion } from "framer-motion";
import { AnimationStep } from "@/lib/algorithms/types";
import { useMemo } from "react";

interface MergeTreeProps {
  data: AnimationStep;
  array: number[];
}

// Định nghĩa kiểu dữ liệu cho một Node trên cây Merge
interface TreeNode {
  left: number;
  right: number;
  x: number;
  y: number;
  level: number;
  children: TreeNode[];
}

export default function MergeTree({ data, array }: MergeTreeProps) {
  const width = 1000;
  const paddingX = 30;
  const topPadding = 40;
  const levelHeight = 70;
  const leafRadius = array.length > 12 ? 13 : 20;
  const internalRadius = array.length > 12 ? 8 : 10;

  // Tính cấu trúc cây & độ sâu tối đa (chia đều toạ độ X theo từng lá để không bao giờ chồng chéo)
  const { root: treeStructure, maxDepth } = useMemo(() => {
    const n = array.length;
    if (n === 0) {
      return { root: null as TreeNode | null, maxDepth: 0 };
    }

    const usableWidth = width - paddingX * 2;
    const leafSlotWidth = usableWidth / n;
    let deepest = 0;

    const buildTree = (l: number, r: number, level: number): TreeNode => {
      if (level > deepest) deepest = level;
      const y = topPadding + level * levelHeight;

      if (l === r) {
        const x = paddingX + (l + 0.5) * leafSlotWidth;
        return { left: l, right: r, x, y, level, children: [] };
      }

      const mid = Math.floor((l + r) / 2);
      const leftChild = buildTree(l, mid, level + 1);
      const rightChild = buildTree(mid + 1, r, level + 1);
      const x = (leftChild.x + rightChild.x) / 2;

      return {
        left: l,
        right: r,
        x,
        y,
        level,
        children: [leftChild, rightChild],
      };
    };

    return { root: buildTree(0, n - 1, 0), maxDepth: deepest };
  }, [array.length]);

  const height = Math.max(400, (maxDepth + 1) * levelHeight + 60);

  if (!treeStructure) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-900/30 rounded-xl border border-slate-800 relative">
        <div className="absolute top-2 left-4 text-xs text-slate-500 font-mono">Recursion Tree View</div>
        <span className="text-slate-500 text-sm font-mono">No elements to visualize</span>
      </div>
    );
  }

  // Hàm render đệ quy để vẽ các đường nối (Edges)
  const renderEdges = (node: TreeNode) => {
    return (
      <g key={`edges-${node.left}-${node.right}`}>
        {node.children.map((child) => (
          <g key={`edge-${node.left}-${node.right}-to-${child.left}-${child.right}`}>
            <motion.line
              x1={node.x}
              y1={node.y}
              x2={child.x}
              y2={child.y}
              stroke="#334155"
              strokeWidth="2"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
            />
            {renderEdges(child)}
          </g>
        ))}
      </g>
    );
  };

  // Hàm render đệ quy để vẽ các Node
  const renderNodes = (node: TreeNode) => {
    const { variables, indices, type, sortedIndices } = data;
    const currentLeft = variables.left ?? -1;
    const currentRight = variables.right ?? -1;
    const hasRange = currentLeft >= 0 && currentRight >= 0;

    // Kiểm tra xem Node này có nằm trong vùng đang xử lý không
    const isActiveRange = hasRange && node.left >= currentLeft && node.right <= currentRight;
    const isExactMatch = hasRange && node.left === currentLeft && node.right === currentRight;

    // Màu mặc định
    let fillColor = "#1e293b"; // slate-800
    let strokeColor = "#475569"; // slate-600
    let scale = 1;

    // 1. Highlight Node đang được gọi đệ quy (Chính xác range hiện tại)
    if (isExactMatch) {
      fillColor = "#9333ea"; // purple-600 (Focus Range)
      strokeColor = "#d8b4fe";
      scale = 1.2;
    }
    // 2. Highlight vùng con đang được merge/xử lý
    else if (isActiveRange) {
      fillColor = "#0f172a"; // slate-900
      strokeColor = "#9333ea"; // viền tím
    }

    // 3. Highlight lá (Leaf Nodes) - Hiển thị giá trị mảng
    const isLeaf = node.left === node.right;
    const leafValue = isLeaf ? array[node.left] : undefined;
    const label = isLeaf && leafValue !== undefined ? String(leafValue) : "";

    if (isLeaf && sortedIndices.includes(node.left)) {
      fillColor = "#15803d"; // green-700
      strokeColor = "#4ade80"; // green-400
    }

    // Nếu là lá và đang được so sánh/ghi đè
    if (isLeaf && indices.includes(node.left)) {
      if (type === 'COMPARE') {
        fillColor = "#facc15"; // yellow
        strokeColor = "#fef08a";
      } else if (type === 'OVERWRITE') {
        fillColor = "#22c55e"; // green
        strokeColor = "#86efac";
      }
    }

    const baseRadius = isLeaf ? leafRadius : internalRadius;
    const baseFontSize = array.length > 12 ? 10 : 12;
    const fontSize =
      label.length >= 4
        ? Math.max(8, baseFontSize - 3)
        : label.length === 3
          ? Math.max(9, baseFontSize - 1)
          : baseFontSize;
    const textFill = fillColor === "#facc15" ? "#0f172a" : "#ffffff";

    return (
      <g key={`node-${node.left}-${node.right}`}>
        <motion.circle
          cx={node.x}
          cy={node.y}
          r={baseRadius}
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth="2"
          animate={{ r: baseRadius * scale, fill: fillColor, stroke: strokeColor }}
          transition={{ duration: 0.2 }}
        />

        {/* Hiển thị giá trị (chỉ cho Leaf Node) */}
        {isLeaf && (
          <text
            x={node.x}
            y={node.y}
            dy=".35em"
            textAnchor="middle"
            fill={textFill}
            fontSize={fontSize}
            fontWeight="bold"
            fontFamily="monospace"
            style={{ pointerEvents: "none" }}
          >
            {label}
          </text>
        )}

        {/* Hiển thị range nhỏ bên cạnh (cho Internal Node) để dễ theo dõi */}
        {!isLeaf && isExactMatch && (
          <text
            x={node.x + baseRadius * scale + 6}
            y={node.y + 3}
            fill="#c084fc"
            fontSize="11"
            fontFamily="monospace"
            style={{ pointerEvents: "none" }}
          >
            [{node.left}-{node.right}]
          </text>
        )}

        {node.children.map(renderNodes)}
      </g>
    );
  };

  return (
    <div className="w-full h-full flex items-center justify-center overflow-hidden bg-slate-900/30 rounded-xl border border-slate-800 relative">
      <div className="absolute top-2 left-4 text-xs text-slate-500 font-mono">Recursion Tree View</div>
      <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet">
        {renderEdges(treeStructure)}
        {renderNodes(treeStructure)}
      </svg>
    </div>
  );
}
