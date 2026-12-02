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
            canvasHeight = Math.max(canvasHeight, safeY + 80);
        }
    }

    const edges: ReactNode[] = [];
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
                    opacity: 0
                }}
                animate={{
                    x1: `${parent.x}%`,
                    y1: parent.y + 25,
                    x2: `${child.x}%`,
                    y2: child.y + 25,
                    opacity: 1
                }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                stroke="#475569"
                strokeWidth="2"
            />
        );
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
                {/* SVG cho các đường nối (Edges) */}
                <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 0 }}>
                    {edges}
                </svg>

                {/* Các Node */}
                <AnimatePresence>
                    {visibleNodes.map(node => (
                        <TreeNode key={node.id} node={node} />
                    ))}
                </AnimatePresence>
            </div>
        </div>
    );
}
