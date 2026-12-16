"use client";
import { motion } from "framer-motion";
import { TreeNodeData } from "@/lib/data-structures/types";

export default function TreeNode({ node }: { node: TreeNodeData }) {
  const { value, state, x, y } = node;
  const safeX = Number.isFinite(x) ? x : 50;
  const safeY = Number.isFinite(y) ? y : 40;
  const displayValue = value === null || value === undefined ? "" : String(value);

  const fontSizeClass =
    displayValue.length >= 4
      ? "text-xs"
      : displayValue.length === 3
        ? "text-sm"
        : "text-lg";

  const rbColor = node.auxiliary?.rbColor;

  let bgColor = "bg-slate-800";
  let borderColor = "border-slate-700";
  let textColor = "text-white";
  let ringClass = "";
  let zIndex = 10;

  if (rbColor === "RED") {
    bgColor = "bg-[#b91c1c]";
    borderColor = "border-[#f87171]";
    textColor = "text-white";
  } else if (rbColor === "BLACK") {
    bgColor = "bg-[#181416]";
    borderColor = "border-[#a89582]";
    textColor = "text-[#f4ece0]";
  }

  if (state === "ACCESS") {
    if (rbColor) {
      ringClass = "ring-4 ring-emerald-400/80";
    } else {
      bgColor = "bg-green-600";
      borderColor = "border-green-400";
    }
    zIndex = 20;
  } else if (state === "SELECTED") {
    if (rbColor) {
      ringClass = "ring-4 ring-yellow-400";
    } else {
      bgColor = "bg-yellow-600";
      borderColor = "border-yellow-400";
      textColor = "text-black";
    }
    zIndex = 20;
  } else if (state === "FOUND") {
    if (rbColor) {
      ringClass = "ring-4 ring-sky-400";
    } else {
      bgColor = "bg-blue-600";
      borderColor = "border-blue-400";
    }
    zIndex = 30;
  } else if (state === "SHIFTING") {
    if (rbColor) {
      ringClass = "ring-4 ring-purple-400";
    } else {
      bgColor = "bg-purple-600";
      borderColor = "border-purple-300";
    }
    zIndex = 25;
  } else if (state === "DELETED") {
    bgColor = "bg-red-900/50";
    borderColor = "border-red-600";
    textColor = "text-red-400";
    zIndex = 25;
  }

  const isEndOfWord = Boolean(node.auxiliary?.isEnd);
  if (isEndOfWord && state === "DEFAULT") {
    borderColor = "border-emerald-400";
    bgColor = "bg-slate-700";
  }

  const height =
    typeof node.auxiliary?.height === "number" && Number.isFinite(node.auxiliary.height)
      ? node.auxiliary.height
      : undefined;

  const priority =
    typeof node.auxiliary?.priority === "number" && Number.isFinite(node.auxiliary.priority)
      ? node.auxiliary.priority
      : undefined;

  const rangeLabel =
    typeof node.auxiliary?.range === "string" && node.auxiliary.range.length > 0
      ? node.auxiliary.range
      : undefined;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className={`absolute flex items-center justify-center rounded-full border-2 shadow-lg font-bold font-mono ${fontSizeClass} ${bgColor} ${borderColor} ${textColor} ${ringClass}`}
      style={{
        width: 50,
        height: 50,
        left: `calc(${safeX}% - 25px)`,
        top: `${safeY}px`,
        zIndex,
      }}
      title={displayValue}
    >
      <span className="truncate px-1 max-w-full leading-none">{displayValue}</span>

      {height !== undefined && (
        <span
          className="absolute -top-2 -right-2 px-1 py-0.5 rounded bg-slate-900/95 border border-fuchsia-500/60 text-[10px] leading-none font-mono font-semibold text-fuchsia-300 shadow pointer-events-none"
          title={`Height: ${height}`}
        >
          h:{height}
        </span>
      )}

      {rbColor && (
        <span
          className={`absolute -top-2 -right-2 px-1 py-0.5 rounded text-[9px] leading-none font-mono font-bold shadow pointer-events-none border ${
            rbColor === "RED"
              ? "bg-red-950 border-red-400 text-red-200"
              : "bg-stone-950 border-stone-400 text-stone-200"
          }`}
          title={`Color: ${rbColor}`}
        >
          {rbColor === "RED" ? "R" : "B"}
        </span>
      )}

      {priority !== undefined && (
        <span
          className="absolute -top-2.5 -right-2.5 px-1 py-0.5 rounded bg-slate-950/95 border border-amber-400/70 text-[9px] leading-none font-mono font-semibold text-amber-300 shadow pointer-events-none"
          title={`Priority: ${priority}`}
        >
          p:{priority}
        </span>
      )}

      {rangeLabel && (
        <span
          className="absolute -bottom-4 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-slate-950/95 border border-[#d4a359]/45 text-[9px] leading-none font-mono text-[#e9c987] whitespace-nowrap shadow pointer-events-none"
          title={`Range: ${rangeLabel}`}
        >
          {rangeLabel}
        </span>
      )}

      {isEndOfWord && (
        <span
          className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-400 border-2 border-slate-950 shadow pointer-events-none"
          title="End of word"
        />
      )}
    </motion.div>
  );
}
