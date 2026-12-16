"use client";

import { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";

export interface MultiKeyNode {
  id: string;
  keys: number[];
  highlightedKeyIndex?: number;
  highlightedKeyIndices?: number[];
  isLeaf: boolean;
  children: string[]; // child node IDs
  nextLeafId?: string | null; // for B+ Tree horizontal leaf linked list
  state: "DEFAULT" | "ACCESS" | "SELECTED" | "FOUND" | "SHIFTING" | "DELETED";
  level: number;
}

export interface MultiKeyTreeState {
  nodes: MultiKeyNode[];
  rootId: string | null;
}

export interface MultiKeyTreeViewProps {
  treeState: MultiKeyTreeState;
  variant?: "B_TREE" | "B_PLUS_TREE";
  containerHeight?: number;
  highlightLeafChain?: boolean;
  activeLeafLinkFromIds?: string[];
  emptyLabel?: string;
}

interface PositionedNode {
  node: MultiKeyNode;
  x: number; // left px
  y: number; // top px
  width: number;
  height: number;
  depth: number;
}

interface EdgeSegment {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  isActive: boolean;
  strokeColor: string;
}

interface LeafLinkSegment {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  isActive: boolean;
}

const CELL_WIDTH = 44;
const NODE_HEIGHT = 44;
const LEVEL_GAP = 100;
const PADDING_X = 48;
const PADDING_TOP = 38;
const PADDING_BOTTOM = 44;

function getNodeWidth(keyCount: number): number {
  return Math.max(1, keyCount) * CELL_WIDTH;
}

function getChildSlotX(parent: PositionedNode, childIndex: number, totalChildren: number): number {
  const keyCount = parent.node.keys.length;
  if (totalChildren === keyCount + 1 && keyCount >= 1) {
    if (childIndex === 0) return parent.x + 6;
    if (childIndex === keyCount) return parent.x + parent.width - 6;
    return parent.x + childIndex * CELL_WIDTH;
  }
  if (totalChildren <= 1) {
    return parent.x + parent.width / 2;
  }
  return parent.x + 6 + (childIndex / (totalChildren - 1)) * (parent.width - 12);
}

function getNodeFrameClasses(node: MultiKeyNode, variant: "B_TREE" | "B_PLUS_TREE"): string {
  switch (node.state) {
    case "SELECTED":
      return "bg-[#221b1d] border-[#e9c987] ring-2 ring-[#d4a359]/45 shadow-[0_0_20px_rgba(212,163,89,0.28)]";
    case "ACCESS":
      return "bg-[#17221d] border-emerald-400 ring-2 ring-emerald-400/35 shadow-[0_0_20px_rgba(52,211,153,0.28)]";
    case "FOUND":
      return node.highlightedKeyIndices && node.highlightedKeyIndices.length > 0
        ? "bg-[#14231d] border-emerald-400 ring-2 ring-emerald-400/45 shadow-[0_0_22px_rgba(52,211,153,0.32)]"
        : "bg-[#142029] border-sky-400 ring-2 ring-sky-400/45 shadow-[0_0_22px_rgba(56,189,248,0.32)]";
    case "SHIFTING":
      return "bg-[#261c12] border-amber-400 ring-2 ring-amber-400/50 shadow-[0_0_24px_rgba(251,191,36,0.34)]";
    case "DELETED":
      return "bg-[#2a1416] border-[#e05246] ring-2 ring-[#c93b32]/45 shadow-[0_0_20px_rgba(201,59,50,0.32)]";
    default:
      if (variant === "B_PLUS_TREE" && node.isLeaf) {
        return "bg-[#171d1a] border-[#4b7258] shadow-lg";
      }
      return "bg-[#1d1719] border-[#4f3f38] shadow-lg";
  }
}

function getKeyCellClasses(node: MultiKeyNode, keyIndex: number): string {
  const isMultiHit = node.highlightedKeyIndices?.includes(keyIndex) ?? false;
  const isSingleHit = node.highlightedKeyIndex === keyIndex;
  const isHighlighted = isMultiHit || isSingleHit;

  if (!isHighlighted) {
    return "text-[#f4ece0]";
  }

  switch (node.state) {
    case "SELECTED":
      return "bg-yellow-400 text-[#100d0e] font-extrabold";
    case "FOUND":
      return isMultiHit
        ? "bg-emerald-400 text-[#100d0e] font-extrabold"
        : "bg-sky-400 text-[#100d0e] font-extrabold";
    case "ACCESS":
      return "bg-emerald-400 text-[#100d0e] font-extrabold";
    case "SHIFTING":
      return "bg-amber-400 text-[#100d0e] font-extrabold";
    case "DELETED":
      return "bg-[#c93b32] text-white font-extrabold";
    default:
      return "bg-[#d4a359] text-[#100d0e] font-extrabold";
  }
}

function getEdgeStroke(child: MultiKeyNode): { color: string; active: boolean } {
  switch (child.state) {
    case "SELECTED":
      return { color: "#e9c987", active: true };
    case "ACCESS":
      return { color: "#34d399", active: true };
    case "FOUND":
      return { color: "#38bdf8", active: true };
    case "SHIFTING":
      return { color: "#fbbf24", active: true };
    case "DELETED":
      return { color: "#e05246", active: true };
    default:
      return { color: "#5c4b43", active: false };
  }
}

export default function MultiKeyTreeView({
  treeState,
  variant = "B_TREE",
  containerHeight = 380,
  highlightLeafChain = false,
  activeLeafLinkFromIds = [],
  emptyLabel = "Tree is empty. Insert a key or load the sample preset.",
}: MultiKeyTreeViewProps) {
  const horizontalGap = variant === "B_PLUS_TREE" ? 48 : 30;

  const layout = useMemo(() => {
    const { nodes, rootId } = treeState;
    if (!rootId || nodes.length === 0) {
      return {
        positioned: [] as PositionedNode[],
        edges: [] as EdgeSegment[],
        leafLinks: [] as LeafLinkSegment[],
        tailLeafId: null as string | null,
        canvasWidth: 640,
        canvasHeight: containerHeight,
      };
    }

    const nodeMap = new Map<string, MultiKeyNode>();
    for (const node of nodes) {
      nodeMap.set(node.id, node);
    }

    if (!nodeMap.has(rootId)) {
      return {
        positioned: [] as PositionedNode[],
        edges: [] as EdgeSegment[],
        leafLinks: [] as LeafLinkSegment[],
        tailLeafId: null as string | null,
        canvasWidth: 640,
        canvasHeight: containerHeight,
      };
    }

    const subtreeWidths = new Map<string, number>();

    const measureSubtree = (id: string, visited: Set<string>): number => {
      if (visited.has(id)) return CELL_WIDTH;
      visited.add(id);

      const node = nodeMap.get(id);
      if (!node) return CELL_WIDTH;

      const ownWidth = getNodeWidth(node.keys.length);
      const validChildren = node.children.filter((cid) => nodeMap.has(cid));

      if (validChildren.length === 0) {
        subtreeWidths.set(id, ownWidth);
        return ownWidth;
      }

      let childrenWidth = 0;
      for (const cid of validChildren) {
        childrenWidth += measureSubtree(cid, visited);
      }
      childrenWidth += horizontalGap * (validChildren.length - 1);

      const total = Math.max(ownWidth, childrenWidth);
      subtreeWidths.set(id, total);
      return total;
    };

    const rootSubtreeWidth = measureSubtree(rootId, new Set<string>());

    const positionedMap = new Map<string, PositionedNode>();
    let maxDepth = 0;

    const placeNode = (id: string, leftX: number, depth: number, visited: Set<string>): void => {
      if (visited.has(id)) return;
      visited.add(id);

      const node = nodeMap.get(id);
      if (!node) return;

      maxDepth = Math.max(maxDepth, depth);
      const ownWidth = getNodeWidth(node.keys.length);
      const subWidth = subtreeWidths.get(id) ?? ownWidth;

      const x = leftX + (subWidth - ownWidth) / 2;
      const y = PADDING_TOP + depth * LEVEL_GAP;

      positionedMap.set(id, {
        node,
        x,
        y,
        width: ownWidth,
        height: NODE_HEIGHT,
        depth,
      });

      const validChildren = node.children.filter((cid) => nodeMap.has(cid));
      if (validChildren.length === 0) return;

      let childrenTotal = 0;
      for (const cid of validChildren) {
        childrenTotal += subtreeWidths.get(cid) ?? CELL_WIDTH;
      }
      childrenTotal += horizontalGap * (validChildren.length - 1);

      let cursorX = leftX + (subWidth - childrenTotal) / 2;
      for (const cid of validChildren) {
        const cWidth = subtreeWidths.get(cid) ?? CELL_WIDTH;
        placeNode(cid, cursorX, depth + 1, visited);
        cursorX += cWidth + horizontalGap;
      }
    };

    placeNode(rootId, PADDING_X, 0, new Set<string>());

    const positioned = Array.from(positionedMap.values());
    const edges: EdgeSegment[] = [];

    for (const parent of positioned) {
      const validChildren = parent.node.children.filter((cid) => positionedMap.has(cid));
      for (let i = 0; i < validChildren.length; i++) {
        const childPos = positionedMap.get(validChildren[i]);
        if (!childPos) continue;
        const x1 = getChildSlotX(parent, i, validChildren.length);
        const y1 = parent.y + parent.height;
        const x2 = childPos.x + childPos.width / 2;
        const y2 = childPos.y;
        const { color, active } = getEdgeStroke(childPos.node);
        edges.push({
          id: `edge-${parent.node.id}-${childPos.node.id}-${i}`,
          x1,
          y1,
          x2,
          y2,
          isActive: active,
          strokeColor: color,
        });
      }
    }

    const activeLinkSet = new Set(activeLeafLinkFromIds);
    const leafLinks: LeafLinkSegment[] = [];
    let tailLeafId: string | null = null;

    if (variant === "B_PLUS_TREE") {
      const leaves = positioned
        .filter((p) => p.node.isLeaf)
        .sort((a, b) => a.x - b.x);

      for (const leaf of leaves) {
        const nextId = leaf.node.nextLeafId;
        if (!nextId) {
          tailLeafId = leaf.node.id;
          continue;
        }
        const nextPos = positionedMap.get(nextId);
        if (!nextPos) continue;

        const isActive =
          activeLinkSet.has(leaf.node.id) ||
          (highlightLeafChain &&
            (leaf.node.state === "FOUND" || leaf.node.state === "SELECTED") &&
            (nextPos.node.state === "FOUND" || nextPos.node.state === "SELECTED"));

        leafLinks.push({
          id: `leaf-link-${leaf.node.id}-${nextPos.node.id}`,
          x1: leaf.x + leaf.width + 2,
          y1: leaf.y + leaf.height / 2,
          x2: nextPos.x - 8,
          y2: nextPos.y + nextPos.height / 2,
          isActive,
        });
      }
    }

    const extraRightSpace = variant === "B_PLUS_TREE" ? 42 : 0;
    const canvasWidth = Math.max(560, rootSubtreeWidth + PADDING_X * 2 + extraRightSpace);
    const computedHeight =
      PADDING_TOP + maxDepth * LEVEL_GAP + NODE_HEIGHT + PADDING_BOTTOM;
    const canvasHeight = Math.max(containerHeight, computedHeight);

    return {
      positioned,
      edges,
      leafLinks,
      tailLeafId,
      canvasWidth,
      canvasHeight,
    };
  }, [treeState, variant, horizontalGap, containerHeight, highlightLeafChain, activeLeafLinkFromIds]);

  const isEmpty = layout.positioned.length === 0;

  return (
    <div className="w-full flex flex-col gap-3">
      <div
        className="relative w-full overflow-auto custom-scrollbar rounded-xl bg-slate-950/70 border border-slate-800/80"
        style={{ minHeight: containerHeight, maxHeight: Math.max(containerHeight + 140, 520) }}
      >
        {isEmpty ? (
          <div
            className="w-full flex flex-col items-center justify-center gap-2 text-center px-6"
            style={{ minHeight: containerHeight }}
          >
            <div className="px-3 py-1 rounded border border-[#d4a359]/30 bg-[#d4a359]/10 text-[#e9c987] text-xs font-mono tracking-wider uppercase">
              {variant === "B_PLUS_TREE" ? "B+ Tree · Order m = 4" : "B-Tree · Order m = 4"}
            </div>
            <p className="text-slate-400 text-sm font-mono max-w-md">{emptyLabel}</p>
          </div>
        ) : (
          <div
            className="relative mx-auto"
            style={{
              width: layout.canvasWidth,
              height: layout.canvasHeight,
            }}
          >
            {/* SVG Layer: Parent-Child Curves + B+ Tree Leaf Linked List Arrows */}
            <svg
              width={layout.canvasWidth}
              height={layout.canvasHeight}
              viewBox={`0 0 ${layout.canvasWidth} ${layout.canvasHeight}`}
              className="absolute inset-0 pointer-events-none"
              style={{ zIndex: 0 }}
            >
              <defs>
                <marker
                  id="bplus-leaf-arrow-default"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6.5"
                  markerHeight="6.5"
                  orient="auto"
                >
                  <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="#d4a359" />
                </marker>
                <marker
                  id="bplus-leaf-arrow-active"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="7.5"
                  markerHeight="7.5"
                  orient="auto"
                >
                  <path d="M 0 1 L 9.5 5 L 0 9 z" fill="#34d399" />
                </marker>
              </defs>

              {/* Hierarchical Parent-to-Child Curved Connectors */}
              {layout.edges.map((edge) => {
                const midY = (edge.y1 + edge.y2) / 2;
                const pathD = `M ${edge.x1} ${edge.y1} C ${edge.x1} ${midY}, ${edge.x2} ${midY}, ${edge.x2} ${edge.y2}`;
                return (
                  <g key={edge.id}>
                    <motion.path
                      d={pathD}
                      fill="none"
                      stroke={edge.strokeColor}
                      strokeWidth={edge.isActive ? 2.5 : 1.75}
                      strokeOpacity={edge.isActive ? 0.95 : 0.72}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.2 }}
                    />
                    <circle
                      cx={edge.x1}
                      cy={edge.y1}
                      r={edge.isActive ? 3.2 : 2.4}
                      fill={edge.isActive ? edge.strokeColor : "#877569"}
                    />
                  </g>
                );
              })}

              {/* B+ Tree Horizontal Leaf Linked List Connectors */}
              {layout.leafLinks.map((link) => {
                const sameRow = Math.abs(link.y1 - link.y2) < 4;
                const d = sameRow
                  ? `M ${link.x1} ${link.y1} L ${link.x2} ${link.y2}`
                  : `M ${link.x1} ${link.y1} C ${link.x1 + 20} ${link.y1}, ${link.x2 - 20} ${link.y2}, ${link.x2} ${link.y2}`;
                return (
                  <motion.path
                    key={link.id}
                    d={d}
                    fill="none"
                    stroke={link.isActive ? "#34d399" : "#d4a359"}
                    strokeWidth={link.isActive ? 2.8 : 1.9}
                    strokeOpacity={link.isActive ? 1 : 0.78}
                    strokeDasharray="6 4"
                    markerEnd={
                      link.isActive
                        ? "url(#bplus-leaf-arrow-active)"
                        : "url(#bplus-leaf-arrow-default)"
                    }
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.25 }}
                  />
                );
              })}
            </svg>

            {/* HTML Multi-Key Nodes Layer */}
            <AnimatePresence>
              {layout.positioned.map((pos) => {
                const { node, x, y, width, height } = pos;
                const isRoot = node.id === treeState.rootId;
                const frameClasses = getNodeFrameClasses(node, variant);
                const isTailLeaf =
                  variant === "B_PLUS_TREE" && node.isLeaf && layout.tailLeafId === node.id;

                return (
                  <motion.div
                    key={node.id}
                    layout
                    initial={{ opacity: 0, scale: 0.88, left: x, top: y }}
                    animate={{ opacity: 1, scale: 1, left: x, top: y }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ type: "spring", stiffness: 320, damping: 26 }}
                    className="absolute select-none"
                    style={{
                      width,
                      height,
                      zIndex: node.state === "DEFAULT" ? 10 : 25,
                    }}
                  >
                    {/* Role Badge above Root or Overflow indicator */}
                    {isRoot && (
                      <span className="absolute -top-5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#191416] border border-[#d4a359]/50 text-[#e9c987] text-[9px] leading-none font-mono font-semibold tracking-wider uppercase whitespace-nowrap">
                        ROOT
                      </span>
                    )}

                    {!isRoot && variant === "B_PLUS_TREE" && !node.isLeaf && (
                      <span className="absolute -top-4 left-1/2 -translate-x-1/2 text-[9px] leading-none font-mono text-slate-500 uppercase tracking-wider whitespace-nowrap">
                        INDEX
                      </span>
                    )}

                    {node.keys.length > 3 && (
                      <span className="absolute -top-5 right-0 px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/70 text-amber-300 text-[9px] leading-none font-mono font-bold uppercase whitespace-nowrap">
                        OVERFLOW
                      </span>
                    )}

                    {/* Sleek Multi-Key Horizontal Box [ k1 | k2 | k3 ] */}
                    <div
                      className={`w-full h-full flex items-stretch rounded-lg border-2 overflow-hidden transition-colors duration-200 ${frameClasses}`}
                    >
                      {node.keys.map((keyVal, idx) => {
                        const cellClasses = getKeyCellClasses(node, idx);
                        const fontSize =
                          String(keyVal).length >= 4 ? "text-xs" : "text-sm";
                        return (
                          <div
                            key={`${node.id}-k-${idx}`}
                            className={`flex-1 flex items-center justify-center font-mono font-bold transition-colors duration-200 ${fontSize} ${cellClasses} ${
                              idx > 0 ? "border-l border-slate-700/90" : ""
                            }`}
                            title={`Key ${keyVal}`}
                          >
                            {keyVal}
                          </div>
                        );
                      })}
                    </div>

                    {/* Tail Leaf Null Indicator for B+ Tree */}
                    {isTailLeaf && (
                      <span
                        className="absolute top-1/2 -translate-y-1/2 left-full ml-2 text-[10px] font-mono text-slate-500 whitespace-nowrap"
                        title="End of leaf linked list"
                      >
                        → ∅
                      </span>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Compact Color Legend */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] font-mono text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-yellow-400 inline-block" />
          Comparing
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-amber-400 inline-block" />
          Split / Promote
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-sky-400 inline-block" />
          Found
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400 inline-block" />
          {variant === "B_PLUS_TREE" ? "Inserted / Range Hit" : "Inserted"}
        </span>
        {variant === "B_PLUS_TREE" && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-5 h-0 border-t-2 border-dashed border-[#d4a359] inline-block" />
            Leaf Linked List (next)
          </span>
        )}
      </div>
    </div>
  );
}
