"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  BookOpen,
  X,
  Code2,
  Activity,
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Eraser,
  Compass,
  Layers,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { HankoSeal } from "@/components/JapaneseDecor";
import {
  ASTAR_COLS,
  ASTAR_GOAL,
  ASTAR_MAX_STEPS,
  ASTAR_ROWS,
  ASTAR_START,
  AStarCell,
  AStarPreset,
  AStarStep,
  cloneWalls,
  createEmptyWalls,
  createInitialAStarGrid,
  createPresetWalls,
  generateAStarSteps,
} from "@/lib/search/aStarLogic";
import { aStarSnippets } from "@/lib/search/aStarCode";

const AStarTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong>Thuật toán tìm kiếm A* (A-Star Search)</strong> là thuật toán tìm đường đi ngắn nhất
      thông minh, kết hợp giữa <strong>chi phí thực tế đã đi</strong> (như Dijkstra) và{" "}
      <strong>hàm ước lượng khoảng cách đến đích (Heuristic)</strong> (như Greedy Best-First Search).
    </p>

    <div className="bg-slate-950/90 border border-[#d4a359]/30 rounded-xl p-3.5 font-mono text-xs md:text-sm text-[#e9c987] space-y-1">
      <div>f(n) = g(n) + h(n)</div>
      <div className="text-slate-400 text-xs">
        h(r, c) = |r − r_G| + |c − c_G| (Khoảng cách Manhattan trên lưới 4 hướng)
      </div>
    </div>

    <ul className="list-disc pl-5 space-y-2">
      <li>
        <strong><code>g(n)</code> (Chi phí thực tế):</strong> Số bước ngắn nhất đã biết từ ô xuất
        phát <code>S</code> đến ô <code>n</code>.
      </li>
      <li>
        <strong><code>h(n)</code> (Hàm Heuristic Manhattan):</strong> Ước lượng tối thiểu số bước
        còn lại từ <code>n</code> tới đích <code>G</code> khi chỉ di chuyển 4 hướng (lên, xuống,
        trái, phải).
      </li>
      <li>
        <strong>Tính chấp nhận được (Admissible) &amp; Tính tối ưu:</strong> Vì không có đường đi
        4 hướng nào ngắn hơn khoảng cách Manhattan, nên{" "}
        <code className="text-emerald-400">h(n) ≤ h*(n)</code> (không bao giờ ước lượng quá lố) và
        thỏa mãn bất đẳng thức tam giác (<em>consistent</em>). Nhờ đó, A*{" "}
        <strong>luôn đảm bảo tìm ra đường đi ngắn nhất tối ưu</strong> ngay khi lấy đích{" "}
        <code>G</code> ra khỏi <strong>Open Set</strong>!
      </li>
      <li>
        <strong>Open Set &amp; Closed Set:</strong> <strong>Open Set</strong> là hàng đợi ưu tiên
        chứa các ô biên đang chờ xét, luôn chọn ô có <code>f(n)</code> nhỏ nhất (nếu bằng nhau thì
        ưu tiên <code>h(n)</code> nhỏ hơn để tiến gần đích hơn). <strong>Closed Set</strong> lưu các
        ô đã duyệt tối ưu để không mở rộng lặp lại.
      </li>
      <li>
        <strong>Bẫy Heuristic (Chữ U):</strong> Khi gặp tường lõm hình chữ U chắn thẳng hướng đích,
        <code>h(n)</code> ban đầu kéo A* đi sâu vào lòng chữ U; nhưng khi <code>g(n)</code> tăng
        lên làm tổng <code>f(n)</code> vượt qua các ô vòng ngoài, A* tự động chuyển hướng vòng qua
        tường và vẫn tìm được đường ngắn nhất!
      </li>
    </ul>
  </div>
);

function getCellClassName(
  cell: AStarCell,
  isStart: boolean,
  isGoal: boolean,
  canEdit: boolean
): string {
  const editCursor =
    canEdit && !isStart && !isGoal ? "cursor-pointer hover:brightness-125" : "cursor-default";

  if (cell.status === "WALL") {
    return `bg-[#1f181a] border-[#443530] text-slate-600 ${editCursor}`;
  }
  if (cell.status === "PATH") {
    if (isStart) {
      return `bg-emerald-500 border-[#f4ece0] text-slate-950 ring-2 ring-[#e9c987]/80 shadow-md shadow-emerald-500/30 ${editCursor}`;
    }
    if (isGoal) {
      return `bg-[#c93b32] border-[#f4ece0] text-white ring-2 ring-[#e9c987]/90 shadow-md shadow-red-500/30 ${editCursor}`;
    }
    return `bg-emerald-400/90 border-[#e9c987] text-slate-950 shadow-md shadow-emerald-500/25 ${editCursor}`;
  }
  if (cell.status === "CURRENT") {
    return `bg-amber-400 border-amber-100 text-slate-950 ring-2 ring-amber-300/70 shadow-lg shadow-amber-400/35 z-10 ${editCursor}`;
  }
  if (isStart) {
    return `bg-emerald-600 border-emerald-300 text-white shadow-md shadow-emerald-600/30 ${editCursor}`;
  }
  if (isGoal) {
    return `bg-[#c93b32] border-[#e9c987] text-[#faf5ec] shadow-md shadow-red-700/30 ${editCursor}`;
  }
  if (cell.status === "OPEN") {
    return `bg-sky-950/75 border-amber-400/80 text-sky-100 ${editCursor}`;
  }
  if (cell.status === "CLOSED") {
    return `bg-indigo-950/80 border-indigo-500/45 text-indigo-200 ${editCursor}`;
  }
  return `bg-slate-950/70 border-slate-800/90 text-slate-500 ${editCursor}`;
}

export default function AStarSearchPage() {
  const [activePreset, setActivePreset] = useState<AStarPreset | "custom">("standard");
  const [walls, setWalls] = useState<boolean[][]>(() => createPresetWalls("standard"));
  const [timeline, setTimeline] = useState<AStarStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speed, setSpeed] = useState(220);
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);

  const collectSteps = useCallback((wallGrid: boolean[][]): AStarStep[] => {
    const steps: AStarStep[] = [];
    for (const step of generateAStarSteps(wallGrid, ASTAR_START, ASTAR_GOAL)) {
      steps.push(step);
      if (steps.length >= ASTAR_MAX_STEPS) break;
    }
    return steps;
  }, []);

  const resetPlayback = useCallback(() => {
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
  }, []);

  const handleSelectPreset = (preset: AStarPreset) => {
    if (isAnimating) return;
    setActivePreset(preset);
    setWalls(createPresetWalls(preset));
    setTimeline([]);
    setCurrentStep(0);
  };

  const handleClearWalls = () => {
    if (isAnimating) return;
    setActivePreset("custom");
    setWalls(createEmptyWalls());
    setTimeline([]);
    setCurrentStep(0);
  };

  const handleToggleWall = (row: number, col: number) => {
    if (isAnimating) return;
    if (
      (row === ASTAR_START.row && col === ASTAR_START.col) ||
      (row === ASTAR_GOAL.row && col === ASTAR_GOAL.col)
    ) {
      return;
    }
    setWalls((prev) => {
      const next = cloneWalls(prev);
      next[row][col] = !next[row][col];
      return next;
    });
    setActivePreset("custom");
    if (timeline.length > 0) {
      setTimeline([]);
      setCurrentStep(0);
    }
  };

  useEffect(() => {
    if (!isAnimating || timeline.length === 0) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (currentStep < timeline.length - 1) {
      timer = setTimeout(() => setCurrentStep((prev) => prev + 1), speed);
    } else {
      timer = setTimeout(() => setIsAnimating(false), Math.min(speed, 350));
    }
    return () => {
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [isAnimating, currentStep, timeline.length, speed]);

  const baseGrid = useMemo(
    () => createInitialAStarGrid(walls, ASTAR_START, ASTAR_GOAL),
    [walls]
  );

  const activeStep = timeline.length > 0 ? timeline[currentStep] : undefined;
  const displayedGrid = activeStep?.grid ?? baseGrid;
  const openSet = activeStep?.openSet ?? [];
  const closedCount = activeStep?.closedCount ?? 0;
  const currentNode = activeStep?.current ?? null;
  const isCompleted = timeline.length > 0 && currentStep >= timeline.length - 1;
  const isFound = Boolean(activeStep?.found);
  const isNotFound = Boolean(activeStep?.terminated && !activeStep.found);
  const optimalPathLength =
    isFound && activeStep ? Math.max(0, activeStep.path.length - 1) : null;

  const currentMessage =
    activeStep?.message ??
    "Sẵn sàng. Nhấn vào ô trống để dựng/xóa tường cản hoặc chọn bản đồ mẫu, rồi nhấn Bắt đầu.";

  const handlePlayPause = () => {
    if (isAnimating) {
      setIsAnimating(false);
      return;
    }
    if (timeline.length === 0) {
      const steps = collectSteps(walls);
      if (steps.length === 0) return;
      setTimeline(steps);
      setCurrentStep(0);
      setIsAnimating(true);
      return;
    }
    if (currentStep >= timeline.length - 1) {
      setCurrentStep(0);
    }
    setIsAnimating(true);
  };

  const handleStepBackward = () => {
    if (isAnimating || timeline.length === 0 || currentStep <= 0) return;
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  const handleStepForward = () => {
    if (isAnimating) return;
    if (timeline.length === 0) {
      const steps = collectSteps(walls);
      if (steps.length === 0) return;
      setTimeline(steps);
      setCurrentStep(0);
      return;
    }
    if (currentStep < timeline.length - 1) {
      setCurrentStep((prev) => Math.min(timeline.length - 1, prev + 1));
    }
  };

  const playLabel = isAnimating
    ? "Tạm dừng"
    : timeline.length === 0
      ? "Bắt đầu"
      : isCompleted
        ? "Chạy lại"
        : "Tiếp tục";

  const codeLines = useMemo(() => aStarSnippets.javascript.split("\n"), []);
  const topOpenNodes = openSet.slice(0, 12);

  return (
    <main className="flex min-h-screen flex-col items-center bg-slate-950 text-white p-4 md:p-8 relative font-sans">
      {/* THEORY MODAL */}
      <AnimatePresence>
        {isTheoryOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
            onClick={() => setIsTheoryOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-[#d4a359]/40 p-6 rounded-2xl w-full max-w-2xl shadow-2xl max-h-[85vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-4 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <HankoSeal kanji="星" title="A* Search" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0]">
                    Lý thuyết Thuật toán Tìm kiếm A* (Heuristic Pathfinding)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsTheoryOpen(false)}
                  className="text-slate-400 hover:text-white p-1"
                  aria-label="Đóng lý thuyết"
                >
                  <X size={20} />
                </button>
              </div>
              <AStarTheory />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TOP BAR */}
      <div className="w-full max-w-7xl mb-5 flex justify-between items-center">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900/90 border border-slate-800 text-slate-300 hover:text-[#e9c987] hover:border-[#d4a359]/50 transition-colors text-sm"
        >
          <ArrowLeft size={18} />
          <span>Dashboard</span>
        </Link>

        <button
          type="button"
          onClick={() => setIsTheoryOpen(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900 border border-[#d4a359]/35 text-[#e9c987] hover:bg-slate-800 transition-colors text-sm font-medium"
          aria-label="Mở lý thuyết A* Search"
        >
          <BookOpen size={18} />
          <span>Lý thuyết</span>
        </button>
      </div>

      {/* TITLE */}
      <div className="flex items-center gap-3 mb-1.5">
        <HankoSeal kanji="星" title="A*探索" size="md" />
        <h1 className="text-3xl md:text-4xl font-extrabold bg-linear-to-r from-[#f4ece0] via-[#e9c987] to-amber-500 bg-clip-text text-transparent">
          A* Search
        </h1>
      </div>
      <p className="text-slate-400 text-sm mb-4 text-center">
        Tìm đường đi ngắn nhất với hàm Heuristic (A*探索) — f(n) = g(n) + h(n) · Manhattan trên lưới{" "}
        {ASTAR_ROWS}×{ASTAR_COLS}
      </p>

      {/* PRESET BAR + CLEAR WALLS */}
      <div className="flex flex-wrap items-center justify-center gap-2 bg-slate-900 border border-[#d4a359]/25 p-1.5 rounded-xl shadow-lg">
        <button
          type="button"
          onClick={() => handleSelectPreset("standard")}
          disabled={isAnimating}
          className={`px-3.5 py-2 rounded-lg text-xs md:text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
            activePreset === "standard"
              ? "bg-amber-600 text-slate-950 font-bold shadow"
              : "text-slate-300 hover:text-[#f4ece0] hover:bg-slate-800/60"
          }`}
        >
          Mê cung chuẩn
        </button>
        <button
          type="button"
          onClick={() => handleSelectPreset("u-trap")}
          disabled={isAnimating}
          className={`px-3.5 py-2 rounded-lg text-xs md:text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
            activePreset === "u-trap"
              ? "bg-amber-600 text-slate-950 font-bold shadow"
              : "text-slate-300 hover:text-[#f4ece0] hover:bg-slate-800/60"
          }`}
        >
          Chữ U (Bẫy Heuristic)
        </button>
        <button
          type="button"
          onClick={() => handleSelectPreset("blocked")}
          disabled={isAnimating}
          className={`px-3.5 py-2 rounded-lg text-xs md:text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
            activePreset === "blocked"
              ? "bg-[#c93b32] text-white font-bold shadow"
              : "text-slate-300 hover:text-[#f4ece0] hover:bg-slate-800/60"
          }`}
        >
          Không có đường đi
        </button>
        <div className="h-6 w-px bg-slate-700 mx-0.5 hidden sm:block" />
        <button
          type="button"
          onClick={handleClearWalls}
          disabled={isAnimating}
          className="px-3.5 py-2 rounded-lg text-xs md:text-sm font-semibold text-slate-300 hover:text-[#e9c987] hover:bg-slate-800/80 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Eraser size={15} />
          <span>Xóa tường</span>
        </button>
      </div>

      {/* MAIN LAYOUT */}
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        {/* LEFT 2 COLUMNS: INTERACTIVE GRID + OPEN SET + STATUS + PLAYBACK */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 md:p-5 shadow-xl flex flex-col gap-4">
            {/* METRICS STRIP */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="bg-slate-950/80 border border-slate-800 rounded-lg px-3 py-2">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  Open Set
                </span>
                <span className="font-mono text-base font-bold text-amber-300">
                  {openSet.length}
                </span>
              </div>
              <div className="bg-slate-950/80 border border-slate-800 rounded-lg px-3 py-2">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  Closed Set
                </span>
                <span className="font-mono text-base font-bold text-indigo-300">
                  {closedCount}
                </span>
              </div>
              <div className="bg-slate-950/80 border border-slate-800 rounded-lg px-3 py-2">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  Đang xét (Current)
                </span>
                <span className="font-mono text-sm font-bold text-[#e9c987]">
                  {currentNode
                    ? `(${currentNode.row},${currentNode.col}) f=${currentNode.f}`
                    : "—"}
                </span>
              </div>
              <div className="bg-slate-950/80 border border-slate-800 rounded-lg px-3 py-2">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  Đường ngắn nhất
                </span>
                <span
                  className={`font-mono text-sm font-bold ${
                    isFound
                      ? "text-emerald-400"
                      : isNotFound
                        ? "text-red-400"
                        : "text-slate-400"
                  }`}
                >
                  {optimalPathLength !== null
                    ? `${optimalPathLength} bước`
                    : isNotFound
                      ? "Không có"
                      : "—"}
                </span>
              </div>
            </div>

            {/* RESULT BANNER */}
            {isFound && optimalPathLength !== null && (
              <div className="px-3.5 py-2.5 rounded-lg bg-emerald-950/60 border border-emerald-400/50 flex items-center gap-2.5 text-emerald-200 text-xs md:text-sm font-semibold">
                <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                <span>
                  Tìm thấy đường đi tối ưu dài{" "}
                  <strong className="font-mono text-emerald-300">
                    {optimalPathLength}
                  </strong>{" "}
                  bước ({activeStep?.path.length ?? 0} ô) — mở rộng {closedCount} ô!
                </span>
              </div>
            )}

            {isNotFound && (
              <div className="px-3.5 py-2.5 rounded-lg bg-red-950/60 border border-red-500/50 flex items-center gap-2.5 text-red-200 text-xs md:text-sm font-semibold">
                <AlertTriangle size={18} className="text-red-400 shrink-0" />
                <span>
                  Không tìm thấy đường đi! Đích G bị tường ngăn cách hoàn toàn khỏi S.
                </span>
              </div>
            )}

            {/* INTERACTIVE 8x12 GRID */}
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
                <span className="text-xs font-mono text-slate-400 inline-flex items-center gap-1.5">
                  <Compass size={14} className="text-[#d4a359]" />
                  Nhấn vào ô bất kỳ (khi dừng) để bật/tắt tường cản (#)
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  Mỗi ô hiển thị: <strong className="text-slate-300">f</strong> (trên) ·{" "}
                  <strong className="text-slate-300">g</strong> (trái) ·{" "}
                  <strong className="text-slate-300">h</strong> (phải)
                </span>
              </div>

              <div className="w-full overflow-x-auto pb-1">
                <div
                  className="grid gap-1 mx-auto min-w-[600px]"
                  style={{
                    gridTemplateColumns: `repeat(${ASTAR_COLS}, minmax(0, 1fr))`,
                  }}
                >
                  {displayedGrid.map((row) =>
                    row.map((cell) => {
                      const isStart =
                        cell.row === ASTAR_START.row && cell.col === ASTAR_START.col;
                      const isGoal =
                        cell.row === ASTAR_GOAL.row && cell.col === ASTAR_GOAL.col;
                      const hasScores =
                        cell.f !== null && cell.g !== null && cell.h !== null;
                      const isDarkText =
                        cell.status === "CURRENT" ||
                        (cell.status === "PATH" && !isGoal);

                      return (
                        <button
                          key={`${cell.row}-${cell.col}`}
                          type="button"
                          onClick={() => handleToggleWall(cell.row, cell.col)}
                          disabled={isAnimating}
                          title={`(${cell.row}, ${cell.col})${
                            hasScores
                              ? ` | f=${cell.f}, g=${cell.g}, h=${cell.h}`
                              : cell.isWall
                                ? " | Tường cản"
                                : ""
                          }`}
                          aria-label={`Ô hàng ${cell.row} cột ${cell.col}${
                            isStart
                              ? " Điểm xuất phát S"
                              : isGoal
                                ? " Đích G"
                                : cell.isWall
                                  ? " Tường"
                                  : ""
                          }`}
                          className={`relative aspect-square min-h-[46px] rounded-md border flex flex-col justify-between p-1 transition-all duration-150 select-none ${getCellClassName(
                            cell,
                            isStart,
                            isGoal,
                            !isAnimating
                          )}`}
                        >
                          {/* Subtle wall diagonal texture */}
                          {cell.isWall ? (
                            <span className="m-auto font-mono text-xs font-bold text-[#6f5a4f]">
                              #
                            </span>
                          ) : (
                            <>
                              {/* TOP ROW: S/G marker + f-score */}
                              <div className="w-full flex items-center justify-between leading-none">
                                {isStart ? (
                                  <span className="text-[11px] font-extrabold font-mono px-1 rounded bg-black/25">
                                    S
                                  </span>
                                ) : isGoal ? (
                                  <span className="text-[11px] font-extrabold font-mono px-1 rounded bg-black/30">
                                    G
                                  </span>
                                ) : (
                                  <span className="text-[8px] font-mono opacity-40">
                                    {cell.row},{cell.col}
                                  </span>
                                )}

                                {hasScores && (
                                  <span
                                    className={`text-[11px] font-mono font-extrabold leading-none ${
                                      isDarkText ? "text-slate-950" : "text-[#f4ece0]"
                                    }`}
                                  >
                                    {cell.f}
                                  </span>
                                )}
                              </div>

                              {/* CENTER MARKER FOR UNEXPLORED S/G */}
                              {!hasScores && (isStart || isGoal) && (
                                <span className="m-auto text-sm font-extrabold font-mono leading-none">
                                  {isStart ? "S" : "G"}
                                </span>
                              )}

                              {/* BOTTOM ROW: g (left) and h (right) */}
                              {hasScores && (
                                <div
                                  className={`w-full flex items-center justify-between text-[9px] font-mono leading-none ${
                                    isDarkText
                                      ? "text-slate-900/85 font-semibold"
                                      : "text-slate-300/85"
                                  }`}
                                >
                                  <span>{cell.g}</span>
                                  <span>{cell.h}</span>
                                </div>
                              )}
                            </>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* LEGEND */}
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-2 border-t border-slate-800 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-emerald-600 border border-emerald-300 inline-block" />
                  Xuất phát (S)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-[#c93b32] border border-[#e9c987] inline-block" />
                  Đích (G)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-[#1f181a] border border-[#443530] inline-block" />
                  Tường (#)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-sky-950 border border-amber-400 inline-block" />
                  Open Set
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-indigo-950 border border-indigo-400/60 inline-block" />
                  Closed Set
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-amber-400 border border-amber-100 inline-block" />
                  Đang xét
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-emerald-400 border border-[#e9c987] inline-block" />
                  Đường tối ưu
                </span>
              </div>
            </div>

            {/* LIVE OPEN SET (PRIORITY QUEUE) PANEL */}
            <div className="bg-slate-950/80 border border-[#d4a359]/25 rounded-xl p-3.5">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#e9c987]">
                  <Layers size={14} className="text-amber-400" />
                  <span>Open Set — Hàng đợi ưu tiên (Sắp xếp theo f, rồi h)</span>
                </div>
                <span className="text-[11px] font-mono text-slate-500">
                  {openSet.length} ô biên
                </span>
              </div>

              {topOpenNodes.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {topOpenNodes.map((node, idx) => (
                    <span
                      key={`open-${node.row}-${node.col}`}
                      className={`px-2.5 py-1 rounded-md border font-mono text-xs flex items-center gap-1.5 ${
                        idx === 0
                          ? "bg-amber-500/20 border-amber-400 text-amber-200 font-bold"
                          : "bg-slate-900 border-slate-700/90 text-slate-300"
                      }`}
                    >
                      <span className="text-slate-400">
                        ({node.row},{node.col}):
                      </span>
                      <span>
                        {node.f} = {node.g} + {node.h}
                      </span>
                    </span>
                  ))}
                  {openSet.length > topOpenNodes.length && (
                    <span className="px-2 py-1 rounded-md bg-slate-900/70 border border-slate-800 text-slate-500 font-mono text-xs">
                      +{openSet.length - topOpenNodes.length} ô khác
                    </span>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic">
                  {timeline.length === 0
                    ? "Open Set sẽ hiển thị các ô biên hàng đầu theo dạng (r, c): f = g + h khi chạy."
                    : "Open Set hiện đang rỗng."}
                </p>
              )}
            </div>
          </div>

          {/* STATUS MESSAGE BAR */}
          <div
            className={`bg-slate-900 border-l-4 ${
              isNotFound
                ? "border-red-500"
                : isFound
                  ? "border-emerald-400"
                  : "border-[#d4a359]"
            } p-4 rounded-r-xl shadow-lg flex items-center justify-between gap-3`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <Activity
                size={18}
                className={
                  isNotFound
                    ? "text-red-400 shrink-0"
                    : isFound
                      ? "text-emerald-400 shrink-0"
                      : "text-[#e9c987] shrink-0"
                }
              />
              <p className="font-mono text-slate-200 text-sm">{currentMessage}</p>
            </div>
            {timeline.length > 0 && (
              <span className="text-xs font-mono text-slate-400 shrink-0">
                Bước {currentStep + 1} / {timeline.length}
              </span>
            )}
          </div>

          {/* PLAYBACK CONTROLS */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handlePlayPause}
                className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-slate-950 rounded-lg font-bold flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isAnimating ? <Pause size={18} /> : <Play size={18} />}
                {playLabel}
              </button>

              <button
                type="button"
                onClick={handleStepBackward}
                disabled={isAnimating || timeline.length === 0 || currentStep <= 0}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <SkipBack size={16} /> Lùi
              </button>

              <button
                type="button"
                onClick={handleStepForward}
                disabled={
                  isAnimating ||
                  (timeline.length > 0 && currentStep >= timeline.length - 1)
                }
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Tiến <SkipForward size={16} />
              </button>

              <div className="h-7 w-px bg-slate-700 mx-1 hidden sm:block" />

              <button
                type="button"
                onClick={resetPlayback}
                className="px-3.5 py-2 bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw size={16} /> Reset
              </button>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2 border-t border-slate-800">
              <span className="text-xs text-slate-400">Nhanh</span>
              <input
                type="range"
                min={50}
                max={1000}
                step={25}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                aria-label="Tốc độ mô phỏng"
                className="w-48 accent-amber-500 cursor-pointer"
              />
              <span className="text-xs text-slate-400">Chậm</span>
              <span className="text-xs font-mono text-[#e9c987] bg-slate-950 border border-slate-800 px-2 py-0.5 rounded">
                {speed}ms
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: PSEUDOCODE */}
        <div className="lg:col-span-1">
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl sticky top-6">
            <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-950">
              <div className="flex items-center gap-2">
                <Code2 size={18} className="text-amber-400" />
                <span className="font-bold text-slate-200">Pseudocode</span>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300">
                f = g + h
              </span>
            </div>
            <div className="p-4 bg-[#161214] overflow-x-auto min-h-[420px]">
              <table className="w-full border-collapse font-mono text-xs md:text-sm">
                <tbody>
                  {codeLines.map((line, i) => {
                    const isActive =
                      timeline.length > 0 && activeStep?.codeLine === i + 1;
                    return (
                      <tr
                        key={i}
                        className={`${
                          isActive ? "bg-amber-500/20" : ""
                        } transition-colors`}
                      >
                        <td className="w-6 text-right pr-3 py-0.5 text-slate-600 border-r border-slate-700/50 select-none">
                          {i + 1}
                        </td>
                        <td
                          className={`pl-3 py-0.5 whitespace-pre-wrap ${
                            isActive
                              ? "text-amber-100 font-bold"
                              : "text-emerald-400"
                          }`}
                        >
                          {line}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
