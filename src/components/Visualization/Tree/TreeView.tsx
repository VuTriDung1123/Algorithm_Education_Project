"use client";
import type { ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TreeNodeData } from "@/lib/data-structures/types";
import TreeNode from "./TreeNode";

interface TreeViewProps {
  nodes: TreeNodeData[];
  containerHeight?: number;
}

const isValidPoint = (node: TreeNodeData): boolean =>
  node.isVisible && Number.isFinite(node.x) && Number.isFinite(node.y);

export default function TreeView({ nodes, containerHeight = 400 }: TreeViewProps) {
  const nodeMap = new Map<string, TreeNodeData>();
  let canvasHeight = containerHeight;

  for (const node of nodes) {
    nodeMap.set(node.id, node);
    if (node.isVisible) {
      const safeY = Number.isFinite(node.y) ? node.y : 0;
      canvasHeight = Math.max(canvasHeight, safeY + 84);
    }
  }

  const edges: ReactNode[] = [];
  const edgeLabels: ReactNode[] = [];

  const pushEdge = (key: string, parent: TreeNodeData, child: TreeNodeData | undefined) => {
    if (!child || !isValidPoint(child)) return;
    edges.push(
      <motion.line
        key={key}
        initial={{
          x1: `${parent.x}%`,
          y1: parent.y + 25,
          x2: `${child.x}%`,
          y2: child.y + 25,
          opacity: 0,
        }}
        animate={{
          x1: `${parent.x}%`,
          y1: parent.y + 25,
          x2: `${child.x}%`,
          y2: child.y + 25,
          opacity: 1,
        }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
        stroke="#5c4b43"
        strokeWidth="2"
      />
    );

    const edgeLabel =
      typeof child.auxiliary?.edgeLabel === "string" && child.auxiliary.edgeLabel.length > 0
        ? child.auxiliary.edgeLabel
        : undefined;

    if (edgeLabel) {
      const midX = (parent.x + child.x) / 2;
      const midY = (parent.y + child.y) / 2 + 16;
      edgeLabels.push(
        <span
          key={`lbl-${key}`}
          className="absolute -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-slate-950/95 border border-[#d4a359]/50 text-[10px] leading-none font-mono font-bold text-[#e9c987] pointer-events-none shadow whitespace-nowrap"
          style={{ left: `${midX}%`, top: `${midY}px`, zIndex: 15 }}
        >
          {edgeLabel}
        </span>
      );
    }
  };

  for (const node of nodes) {
    if (!isValidPoint(node)) continue;

    if (node.left || node.right) {
      if (node.left) {
        pushEdge(`edge-l-${node.id}-${node.left}`, node, nodeMap.get(node.left));
      }
      if (node.right) {
        pushEdge(`edge-r-${node.id}-${node.right}`, node, nodeMap.get(node.right));
      }
    } else if (node.children && node.children.length > 0) {
      for (const childId of node.children) {
        pushEdge(`edge-c-${node.id}-${childId}`, node, nodeMap.get(childId));
      }
    }
  }

  const visibleNodes = nodes.filter(isValidPoint);

  return (
    <div className="relative w-full overflow-auto" style={{ height: containerHeight }}>
      <div className="relative" style={{ height: canvasHeight, minWidth: "100%" }}>
        <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 0 }}>
          {edges}
        </svg>

        {edgeLabels}

        <AnimatePresence>
          {visibleNodes.map((node) => (
            <TreeNode key={node.id} node={node} />
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
