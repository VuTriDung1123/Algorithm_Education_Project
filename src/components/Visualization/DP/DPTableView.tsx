"use client";

import React from "react";
import { DPTableCell, DPTableState } from "@/lib/data-structures/types";

interface DPTableViewProps {
  dpState: DPTableState;
}

function getCellColor(state: DPTableCell["state"]): string {
  switch (state) {
    case "SELECTED":
      return "bg-yellow-500 text-yellow-950 border-yellow-400 font-bold";
    case "COMPARE":
      return "bg-blue-500 text-white border-blue-400 font-semibold";
    case "FOUND":
      return "bg-emerald-500 text-white border-emerald-400 font-bold";
    case "DELETED":
      return "bg-red-600 text-white border-red-400 font-bold";
    default:
      return "bg-slate-800 text-slate-200 border-slate-700";
  }
}

function formatCellValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "T" : "F";
  if (typeof value === "number") {
    if (Number.isNaN(value)) return "";
    if (value === Infinity) return "∞";
    if (value === -Infinity) return "-∞";
    return String(value);
  }
  return String(value);
}

export default function DPTableView({ dpState }: DPTableViewProps) {
  if (
    !dpState ||
    !dpState.table ||
    dpState.table.length === 0 ||
    !dpState.table[0] ||
    dpState.table[0].length === 0
  ) {
    return null;
  }

  return (
    <div className="w-full overflow-auto p-4 max-h-[520px]">
      <table className="border-collapse mx-auto">
        {dpState.colLabels && (
          <thead>
            <tr>
              {dpState.rowLabels && (
                <th className="p-2 border border-transparent" />
              )}
              {dpState.colLabels.map((label, j) => (
                <th
                  key={`col-label-${j}`}
                  className="px-2 py-2 text-pink-400 font-bold text-xs md:text-sm min-w-12 text-center whitespace-nowrap"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {dpState.table.map((row, i) => (
            <tr key={`row-${i}`}>
              {dpState.rowLabels && (
                <th className="px-2 py-2 text-pink-400 font-bold text-xs md:text-sm text-center whitespace-nowrap border-r border-transparent">
                  {dpState.rowLabels[i]}
                </th>
              )}
              {row.map((cell, j) => (
                <td key={`cell-${i}-${j}`} className="p-1">
                  <div
                    className={`min-w-12 h-12 md:min-w-14 md:h-14 px-2 flex items-center justify-center border-2 rounded-md whitespace-nowrap text-sm md:text-base transition-colors duration-200 ${getCellColor(cell.state)}`}
                  >
                    {formatCellValue(cell.value)}
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
