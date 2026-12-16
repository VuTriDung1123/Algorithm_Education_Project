"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
    GraphEdgeData,
    GraphNodeData,
    GraphStateData,
    MemoryState,
} from "@/lib/data-structures/types";
import GraphNode from "./GraphNode";
import { motion, AnimatePresence } from "framer-motion";

interface GraphViewProps {
    graph: GraphStateData;
    containerHeight?: number;
}

const NODE_RADIUS = 25;
const ARROW_GAP = 4;

interface EdgeStyle {
    stroke: string;
    strokeWidth: number;
    markerId: string;
    strokeDasharray?: string;
    opacity: number;
    labelFill: string;
}

function getEdgeStyle(state: MemoryState, uid: string): EdgeStyle {
    switch (state) {
        case "SELECTED":
            return {
                stroke: "#facc15",
                strokeWidth: 3,
                markerId: `arrow-selected-${uid}`,
                opacity: 1,
                labelFill: "#facc15",
            };
        case "FOUND":
            return {
                stroke: "#3b82f6",
                strokeWidth: 3,
                markerId: `arrow-found-${uid}`,
                opacity: 1,
                labelFill: "#60a5fa",
            };
        case "ACCESS":
            return {
                stroke: "#38bdf8",
                strokeWidth: 2.5,
                markerId: `arrow-access-${uid}`,
                opacity: 1,
                labelFill: "#38bdf8",
            };
        case "DELETED":
            return {
                stroke: "#ef4444",
                strokeWidth: 2,
                markerId: `arrow-deleted-${uid}`,
                strokeDasharray: "6 4",
                opacity: 0.7,
                labelFill: "#f87171",
            };
        case "SHIFTING":
            return {
                stroke: "#a855f7",
                strokeWidth: 2.5,
                markerId: `arrow-shifting-${uid}`,
                opacity: 1,
                labelFill: "#c084fc",
            };
        case "DEFAULT":
        default:
            return {
                stroke: "#64748b",
                strokeWidth: 2,
                markerId: `arrow-${uid}`,
                opacity: 1,
                labelFill: "#cbd5e1",
            };
    }
}

interface ComputedEdge {
    edge: GraphEdgeData;
    pathD: string;
    labelX: number;
    labelY: number;
}

export default function GraphView({ graph, containerHeight = 400 }: GraphViewProps) {
    const { nodes, edges } = graph;
    const rawId = useId();
    const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, "");

    const containerRef = useRef<HTMLDivElement | null>(null);
    const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);

    useEffect(() => {
        const el = containerRef.current;
        if (!el || typeof ResizeObserver === "undefined") return;

        const observer = new ResizeObserver((entries) => {
            const entry = entries[0];
            if (!entry) return;
            const nextWidth = Math.round(entry.contentRect.width);
            const nextHeight = Math.round(entry.contentRect.height);
            if (nextWidth > 0 && nextHeight > 0) {
                setDimensions((prev) =>
                    prev && prev.width === nextWidth && prev.height === nextHeight
                        ? prev
                        : { width: nextWidth, height: nextHeight }
                );
            }
        });

        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const svgWidth = dimensions?.width ?? 800;
    const svgHeight = dimensions?.height ?? containerHeight;

    const nodeMap = useMemo(() => {
        const map = new Map<string, GraphNodeData>();
        for (const node of nodes) {
            if (Number.isFinite(node.x) && Number.isFinite(node.y)) {
                map.set(node.id, node);
            }
        }
        return map;
    }, [nodes]);

    const directedEdgeSet = useMemo(() => {
        const set = new Set<string>();
        for (const edge of edges) {
            if (edge.source !== edge.target) {
                set.add(`${edge.source}->${edge.target}`);
            }
        }
        return set;
    }, [edges]);

    const computedEdges = useMemo<ComputedEdge[]>(() => {
        interface StraightCandidate {
            edge: GraphEdgeData;
            sx: number;
            sy: number;
            ex: number;
            ey: number;
            nx: number;
            ny: number;
            midX: number;
            midY: number;
            pathD: string;
        }

        const straightCandidates: StraightCandidate[] = [];
        const results: ComputedEdge[] = [];

        for (const edge of edges) {
            const sourceNode = nodeMap.get(edge.source);
            const targetNode = nodeMap.get(edge.target);
            if (!sourceNode || !targetNode) continue;

            const x1 = (sourceNode.x / 100) * svgWidth;
            const y1 = (sourceNode.y / 100) * svgHeight;
            const x2 = (targetNode.x / 100) * svgWidth;
            const y2 = (targetNode.y / 100) * svgHeight;

            if (!Number.isFinite(x1) || !Number.isFinite(y1) || !Number.isFinite(x2) || !Number.isFinite(y2)) {
                continue;
            }

            const dx = x2 - x1;
            const dy = y2 - y1;
            const len = Math.hypot(dx, dy);
            if (!Number.isFinite(len) || len < 1) continue;

            const ux = dx / len;
            const uy = dy / len;
            const nx = -uy;
            const ny = ux;

            const rawStartOffset = NODE_RADIUS;
            const rawEndOffset = edge.isDirected ? NODE_RADIUS + ARROW_GAP : NODE_RADIUS;
            const maxSpan = Math.max(0, len - 4);
            const offsetScale =
                rawStartOffset + rawEndOffset > maxSpan && rawStartOffset + rawEndOffset > 0
                    ? maxSpan / (rawStartOffset + rawEndOffset)
                    : 1;
            const startOffset = rawStartOffset * offsetScale;
            const endOffset = rawEndOffset * offsetScale;

            const hasReverse =
                edge.source !== edge.target && directedEdgeSet.has(`${edge.target}->${edge.source}`);

            if (hasReverse) {
                const curveOffset = Math.min(40, Math.max(24, len * 0.18));
                const cx = (x1 + x2) / 2 + nx * curveOffset;
                const cy = (y1 + y2) / 2 + ny * curveOffset;

                const sdx = cx - x1;
                const sdy = cy - y1;
                const slen = Math.hypot(sdx, sdy) || 1;
                const sx = x1 + (sdx / slen) * startOffset;
                const sy = y1 + (sdy / slen) * startOffset;

                const edx = cx - x2;
                const edy = cy - y2;
                const elen = Math.hypot(edx, edy) || 1;
                const ex = x2 + (edx / elen) * endOffset;
                const ey = y2 + (edy / elen) * endOffset;

                const pathD = `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
                const apexX = 0.25 * sx + 0.5 * cx + 0.25 * ex;
                const apexY = 0.25 * sy + 0.5 * cy + 0.25 * ey;

                results.push({
                    edge,
                    pathD,
                    labelX: Math.min(svgWidth - 18, Math.max(18, apexX)),
                    labelY: Math.min(svgHeight - 14, Math.max(14, apexY)),
                });
            } else {
                const sx = x1 + ux * startOffset;
                const sy = y1 + uy * startOffset;
                const ex = x2 - ux * endOffset;
                const ey = y2 - uy * endOffset;
                const midX = (sx + ex) / 2;
                const midY = (sy + ey) / 2;
                const pathD = `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;

                straightCandidates.push({
                    edge,
                    sx,
                    sy,
                    ex,
                    ey,
                    nx,
                    ny,
                    midX,
                    midY,
                    pathD,
                });
            }
        }

        for (let i = 0; i < straightCandidates.length; i++) {
            const c = straightCandidates[i];
            let hasCrossingMidpoint = false;

            if (c.edge.weight !== undefined) {
                for (let j = 0; j < straightCandidates.length; j++) {
                    if (i === j) continue;
                    const other = straightCandidates[j];
                    if (other.edge.weight === undefined) continue;
                    if (Math.hypot(c.midX - other.midX, c.midY - other.midY) < 28) {
                        hasCrossingMidpoint = true;
                        break;
                    }
                }
            }

            const t = hasCrossingMidpoint ? 0.36 : 0.5;
            const perpOffset = hasCrossingMidpoint ? 12 : 14;
            const rawLabelX = c.sx + (c.ex - c.sx) * t + c.nx * perpOffset;
            const rawLabelY = c.sy + (c.ey - c.sy) * t + c.ny * perpOffset;

            results.push({
                edge: c.edge,
                pathD: c.pathD,
                labelX: Math.min(svgWidth - 18, Math.max(18, rawLabelX)),
                labelY: Math.min(svgHeight - 14, Math.max(14, rawLabelY)),
            });
        }

        return results;
    }, [edges, nodeMap, directedEdgeSet, svgWidth, svgHeight]);

    const markerConfigs = [
        { id: `arrow-${uid}`, fill: "#64748b" },
        { id: `arrow-selected-${uid}`, fill: "#facc15" },
        { id: `arrow-found-${uid}`, fill: "#3b82f6" },
        { id: `arrow-access-${uid}`, fill: "#38bdf8" },
        { id: `arrow-deleted-${uid}`, fill: "#ef4444" },
        { id: `arrow-shifting-${uid}`, fill: "#a855f7" },
    ];

    return (
        <div
            ref={containerRef}
            className="relative w-full overflow-hidden"
            style={{ height: containerHeight }}
        >
            {/* SVG cho các đường nối (Edges) */}
            <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                style={{ zIndex: 0 }}
            >
                <defs>
                    {markerConfigs.map((marker) => (
                        <marker
                            key={marker.id}
                            id={marker.id}
                            viewBox="0 0 10 10"
                            refX="8"
                            refY="5"
                            markerWidth="8"
                            markerHeight="8"
                            markerUnits="userSpaceOnUse"
                            orient="auto"
                        >
                            <path d="M 0 0 L 10 5 L 0 10 z" fill={marker.fill} />
                        </marker>
                    ))}
                </defs>
                <AnimatePresence>
                    {computedEdges.map(({ edge, pathD, labelX, labelY }) => {
                        const style = getEdgeStyle(edge.state, uid);
                        const markerEnd = edge.isDirected ? `url(#${style.markerId})` : undefined;
                        const weightStr =
                            typeof edge.auxiliary?.label === "string"
                                ? edge.auxiliary.label
                                : edge.weight !== undefined
                                    ? String(edge.weight)
                                    : "";
                        const pillWidth = Math.max(24, weightStr.length * 7.5 + 12);

                        return (
                            <motion.g
                                key={edge.id}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: style.opacity }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.2 }}
                            >
                                <motion.path
                                    initial={{ d: pathD }}
                                    animate={{
                                        d: pathD,
                                        stroke: style.stroke,
                                        strokeWidth: style.strokeWidth,
                                    }}
                                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                                    fill="none"
                                    strokeDasharray={style.strokeDasharray}
                                    markerEnd={markerEnd}
                                />
                                {weightStr.length > 0 && (
                                    <motion.g
                                        initial={{ x: labelX, y: labelY }}
                                        animate={{ x: labelX, y: labelY }}
                                        transition={{ type: "spring", stiffness: 300, damping: 25 }}
                                    >
                                        <rect
                                            x={-pillWidth / 2}
                                            y={-10}
                                            width={pillWidth}
                                            height={20}
                                            rx={6}
                                            fill="#0f172a"
                                            fillOpacity={0.92}
                                            stroke={style.stroke}
                                            strokeWidth={1}
                                        />
                                        <text
                                            x={0}
                                            y={0}
                                            dominantBaseline="central"
                                            textAnchor="middle"
                                            fill={style.labelFill}
                                            fontSize="12"
                                            fontWeight="bold"
                                            className="font-mono select-none"
                                        >
                                            {weightStr}
                                        </text>
                                    </motion.g>
                                )}
                            </motion.g>
                        );
                    })}
                </AnimatePresence>
            </svg>

            {/* Các Node */}
            <AnimatePresence>
                {nodes.map((node) => (
                    <GraphNode key={node.id} node={node} />
                ))}
            </AnimatePresence>
        </div>
    );
}

