"use client";
import { motion } from "framer-motion";
import { GraphNodeData } from "@/lib/data-structures/types";

const SCC_STYLES = [
  "bg-emerald-700/90 border-emerald-300 text-white",
  "bg-amber-700/90 border-amber-300 text-white",
  "bg-rose-700/90 border-rose-300 text-white",
  "bg-sky-700/90 border-sky-300 text-white",
  "bg-violet-700/90 border-violet-300 text-white",
];

export default function GraphNode({ node }: { node: GraphNodeData }) {
  const { value, state, x, y } = node;

  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return null;
  }

  const sccIndex =
    typeof node.auxiliary?.sccIndex === "number" && node.auxiliary.sccIndex >= 0
      ? node.auxiliary.sccIndex
      : undefined;

  let colorClass = "bg-slate-800 border-slate-700 text-white";
  let ringClass = "";
  let zIndex = 10;

  if (sccIndex !== undefined && state === "DEFAULT") {
    colorClass = SCC_STYLES[sccIndex % SCC_STYLES.length];
    zIndex = 15;
  }

  if (state === "ACCESS") {
    colorClass = "bg-green-600 border-green-400 text-white";
    zIndex = 20;
  } else if (state === "SELECTED") {
    colorClass = "bg-yellow-600 border-yellow-400 text-black";
    zIndex = 25;
  } else if (state === "SHIFTING") {
    colorClass = "bg-purple-600 border-purple-300 text-white";
    zIndex = 20;
  } else if (state === "FOUND") {
    if (sccIndex !== undefined) {
      colorClass = SCC_STYLES[sccIndex % SCC_STYLES.length];
      ringClass = "ring-2 ring-white/70";
    } else {
      colorClass = "bg-blue-600 border-blue-400 text-white";
    }
    zIndex = 30;
  } else if (state === "DELETED") {
    colorClass = "bg-red-900/50 border-red-600 text-red-400";
    zIndex = 20;
  }

  const badge =
    typeof node.auxiliary?.badge === "string" && node.auxiliary.badge.length > 0
      ? node.auxiliary.badge
      : undefined;

  const subLabel =
    typeof node.auxiliary?.subLabel === "string" && node.auxiliary.subLabel.length > 0
      ? node.auxiliary.subLabel
      : undefined;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className={`absolute flex items-center justify-center rounded-full border-2 shadow-lg font-bold font-mono text-lg ${colorClass} ${ringClass}`}
      style={{
        width: 50,
        height: 50,
        left: `calc(${x}% - 25px)`,
        top: `calc(${y}% - 25px)`,
        zIndex,
      }}
    >
      <span>{value}</span>

      {badge && (
        <span className="absolute -top-2.5 -right-2.5 px-1.5 py-0.5 rounded bg-slate-950/95 border border-[#d4a359]/60 text-[9px] leading-none font-mono font-semibold text-[#e9c987] whitespace-nowrap shadow pointer-events-none">
          {badge}
        </span>
      )}

      {subLabel && (
        <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-slate-950/95 border border-slate-600 text-[9px] leading-none font-mono text-slate-200 whitespace-nowrap shadow pointer-events-none">
          {subLabel}
        </span>
      )}
    </motion.div>
  );
}
