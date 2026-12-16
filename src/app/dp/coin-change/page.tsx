"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Code2,
  Activity,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  BookOpen,
  Coins,
  Sigma,
} from "lucide-react";
import DPTableView from "@/components/Visualization/DP/DPTableView";
import {
  CoinChangeAnimationStep,
  MAX_COIN_CHANGE_AMOUNT,
  MAX_COIN_CHANGE_COINS,
  MAX_COIN_VALUE,
  generateCoinChange,
  generateCoinChangeWays,
} from "@/lib/search/coinChangeLogic";
import {
  CoinChangeMode,
  coinChangeSnippets,
} from "@/lib/search/coinChangeCode";

const MAX_STEPS = 2500;
const MIN_COINS_CODE_LINES = coinChangeSnippets.javascript.split("\n");
const COUNT_WAYS_CODE_LINES = coinChangeSnippets.countWays.split("\n");

function parseIntList(raw: string): number[] | null {
  const trimmed = raw.trim();
  if (trimmed === "") return [];
  const parts = trimmed.split(",").map((s) => s.trim());
  const result: number[] = [];
  for (const part of parts) {
    if (!/^-?\d+$/.test(part)) return null;
    const num = Number(part);
    if (!Number.isSafeInteger(num)) return null;
    result.push(num);
  }
  return result;
}

export default function Page() {
  const [mode, setMode] = useState<CoinChangeMode>("minCoins");
  const [coinsInput, setCoinsInput] = useState("1, 2, 5");
  const [amountInput, setAmountInput] = useState("11");
  const [inputError, setInputError] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<CoinChangeAnimationStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speed, setSpeed] = useState(600);

  const reset = useCallback(() => {
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
    setInputError(null);
  }, []);

  const handleModeChange = (nextMode: CoinChangeMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
    setInputError(null);
  };

  const runAnimation = useCallback(
    (generator: Generator<CoinChangeAnimationStep>) => {
      try {
        const steps: CoinChangeAnimationStep[] = [];
        for (const step of generator) {
          steps.push(step);
          if (steps.length >= MAX_STEPS) {
            steps.push({
              arrayState: [],
              dpTableState: step.dpTableState,
              message: `Đã đạt giới hạn hiển thị (${MAX_STEPS} bước).`,
              auxiliary: step.auxiliary,
            });
            break;
          }
        }
        if (steps.length === 0) return;
        setTimeline(steps);
        setCurrentStep(0);
        setIsAnimating(true);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Đã xảy ra lỗi không xác định.";
        setTimeline([{ arrayState: [], message: `Lỗi: ${msg}` }]);
        setCurrentStep(0);
        setIsAnimating(false);
      }
    },
    []
  );

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (isAnimating && timeline.length > 0) {
      if (currentStep < timeline.length - 1) {
        timer = setTimeout(() => {
          setCurrentStep((prev) => prev + 1);
        }, speed);
      } else {
        timer = setTimeout(() => {
          setIsAnimating(false);
        }, speed);
      }
    }
    return () => {
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [isAnimating, currentStep, timeline.length, speed]);

  const activeStep = timeline[currentStep];
  const currentMainDp = activeStep?.dpTableState ?? null;
  const currentMessage = activeStep?.message ?? "Sẵn sàng.";
  const activeAux = activeStep?.auxiliary;

  const activeCodeLines =
    mode === "minCoins" ? MIN_COINS_CODE_LINES : COUNT_WAYS_CODE_LINES;

  const targetCellValue = (() => {
    if (!currentMainDp || currentMainDp.table.length === 0) return null;
    const row = currentMainDp.table[0];
    if (!row || row.length === 0) return null;
    return row[row.length - 1]?.value ?? null;
  })();

  const handleRun = () => {
    const coins = parseIntList(coinsInput);
    const amtTrim = amountInput.trim();

    if (!coins || coins.length === 0) {
      setInputError(
        `Mệnh giá xu phải là danh sách số nguyên dương (1–${MAX_COIN_CHANGE_COINS} xu) cách nhau bằng dấu phẩy.`
      );
      return;
    }
    if (coins.some((c) => c < 1 || c > MAX_COIN_VALUE)) {
      setInputError(
        `Mỗi mệnh giá xu phải là số nguyên dương trong khoảng [1, ${MAX_COIN_VALUE}].`
      );
      return;
    }
    const uniqueCoins = Array.from(new Set(coins));
    if (uniqueCoins.length > MAX_COIN_CHANGE_COINS) {
      setInputError(`Tối đa ${MAX_COIN_CHANGE_COINS} mệnh giá xu khác nhau.`);
      return;
    }
    if (!/^-?\d+$/.test(amtTrim)) {
      setInputError(
        `Số tiền mục tiêu phải là số nguyên trong khoảng [0, ${MAX_COIN_CHANGE_AMOUNT}].`
      );
      return;
    }
    const amount = Number(amtTrim);
    if (
      !Number.isSafeInteger(amount) ||
      amount < 0 ||
      amount > MAX_COIN_CHANGE_AMOUNT
    ) {
      setInputError(
        `Số tiền mục tiêu phải nằm trong khoảng [0, ${MAX_COIN_CHANGE_AMOUNT}].`
      );
      return;
    }

    setInputError(null);
    if (mode === "minCoins") {
      runAnimation(generateCoinChange(uniqueCoins, amount));
    } else {
      runAnimation(generateCoinChangeWays(uniqueCoins, amount));
    }
  };

  const handleTogglePlay = () => {
    if (timeline.length === 0) {
      handleRun();
      return;
    }
    if (isAnimating) {
      setIsAnimating(false);
    } else {
      if (currentStep >= timeline.length - 1) {
        setCurrentStep(0);
      }
      setIsAnimating(true);
    }
  };

  const handleStepBack = () => {
    if (timeline.length === 0 || currentStep <= 0) return;
    setIsAnimating(false);
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  const handleStepForward = () => {
    if (timeline.length === 0 || currentStep >= timeline.length - 1) return;
    setIsAnimating(false);
    setCurrentStep((prev) => Math.min(timeline.length - 1, prev + 1));
  };

  return (
    <main className="flex min-h-screen flex-col items-center bg-slate-950 text-white p-4 md:p-8 relative font-sans">
      <div className="w-full max-w-7xl mb-6 flex justify-between items-center">
        <Link
          href="/"
          className="flex items-center text-slate-400 hover:text-white gap-2"
        >
          <ArrowLeft size={20} /> Dashboard
        </Link>
      </div>

      <h1 className="text-3xl font-extrabold mb-2 bg-linear-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent">
        Coin Change
      </h1>
      <p className="text-slate-400 text-sm mb-5 text-center">
        {mode === "minCoins"
          ? "Quy hoạch động tìm số lượng đồng xu ít nhất để tạo ra số tiền mục tiêu"
          : "Quy hoạch động đếm tổng số cách đổi (tổ hợp duy nhất, không phân biệt thứ tự)"}
      </p>

      {/* MODE TOGGLE */}
      <div
        role="tablist"
        aria-label="Chế độ Coin Change"
        className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800 shadow-lg"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "minCoins"}
          onClick={() => handleModeChange("minCoins")}
          className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${
            mode === "minCoins"
              ? "bg-indigo-600 text-white shadow"
              : "text-slate-400 hover:text-white hover:bg-slate-800/70"
          }`}
        >
          <Coins size={16} /> Số xu ít nhất (Min Coins)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "countWays"}
          onClick={() => handleModeChange("countWays")}
          className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${
            mode === "countWays"
              ? "bg-emerald-600 text-white shadow"
              : "text-slate-400 hover:text-white hover:bg-slate-800/70"
          }`}
        >
          <Sigma size={16} /> Đếm số cách đổi (Count Ways)
        </button>
      </div>

      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* VISUALIZATION PANEL */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 relative overflow-hidden flex flex-col items-center shadow-xl min-h-[380px]">
            {/* SUMMARY BANNER */}
            <div className="w-full mb-3 px-3 py-2.5 rounded-lg bg-slate-950/70 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded font-bold ${
                    mode === "minCoins"
                      ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/40"
                      : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                  }`}
                >
                  {mode === "minCoins" ? "MIN COINS" : "COUNT WAYS"}
                </span>
                {typeof activeAux?.activeCoin === "number" && (
                  <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    Đang xét xu: {activeAux.activeCoin}
                  </span>
                )}
              </div>
              <div className="text-slate-300">
                {mode === "minCoins" ? (
                  <span>
                    DP[amount] (Số xu ít nhất):{" "}
                    <strong className="text-indigo-300">
                      {targetCellValue !== null ? String(targetCellValue) : "—"}
                    </strong>
                  </span>
                ) : (
                  <span>
                    DP[amount] (Tổng số cách):{" "}
                    <strong className="text-emerald-300">
                      {targetCellValue !== null ? String(targetCellValue) : "—"}
                    </strong>
                  </span>
                )}
              </div>
            </div>

            {currentMainDp ? (
              <DPTableView dpState={currentMainDp} />
            ) : (
              <div className="flex-1 flex items-center justify-center text-slate-500 italic text-center px-4">
                {mode === "minCoins"
                  ? "Nhấn “Bắt đầu” để tạo Bảng phương án tìm số xu ít nhất"
                  : "Nhấn “Bắt đầu” để tạo Bảng phương án đếm tổng số cách đổi"}
              </div>
            )}

            <div className="w-full mt-auto pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-400">
              {mode === "minCoins" ? (
                <>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-yellow-500 inline-block" />{" "}
                    Đang tính (DP[i])
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-blue-500 inline-block" />{" "}
                    Phụ thuộc (DP[i - coin])
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-emerald-500 inline-block" />{" "}
                    Truy vết tối ưu
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-red-600 inline-block" />{" "}
                    Không thể đổi (-1)
                  </span>
                </>
              ) : (
                <>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-yellow-500 inline-block" />{" "}
                    Đang cộng dồn (DP[a])
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-blue-500 inline-block" />{" "}
                    Phụ thuộc (DP[a - coin])
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-emerald-500 inline-block" />{" "}
                    Tổng số cách đổi
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-red-600 inline-block" />{" "}
                    Không có cách (0)
                  </span>
                </>
              )}
            </div>
          </div>

          {/* STATUS BAR */}
          <div
            className={`bg-slate-900 border-l-4 ${
              mode === "minCoins" ? "border-indigo-500" : "border-emerald-500"
            } p-4 rounded-r-xl shadow-lg flex items-center justify-between gap-3`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <Activity
                size={18}
                className={
                  mode === "minCoins"
                    ? "text-indigo-400 shrink-0"
                    : "text-emerald-400 shrink-0"
                }
              />
              <p className="font-mono text-slate-200 text-sm break-words">
                {currentMessage}
              </p>
            </div>
            {timeline.length > 0 && (
              <span className="text-xs font-mono text-slate-400 shrink-0">
                Bước {currentStep + 1} / {timeline.length}
              </span>
            )}
          </div>

          {/* CONTROLS */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl p-5 flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
              <label className="flex flex-col gap-1 text-xs text-slate-400">
                <span>Mệnh giá xu (1–{MAX_COIN_CHANGE_COINS} xu, ≥ 1)</span>
                <input
                  type="text"
                  value={coinsInput}
                  onChange={(e) => setCoinsInput(e.target.value)}
                  disabled={isAnimating}
                  placeholder="1, 2, 5"
                  className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white font-mono focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-slate-400">
                <span>Số tiền mục tiêu (0 – {MAX_COIN_CHANGE_AMOUNT})</span>
                <input
                  type="number"
                  min={0}
                  max={MAX_COIN_CHANGE_AMOUNT}
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  disabled={isAnimating}
                  className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white font-mono focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                />
              </label>
              <button
                type="button"
                onClick={handleRun}
                disabled={isAnimating}
                className={`px-5 py-2 ${
                  mode === "minCoins"
                    ? "bg-indigo-600 hover:bg-indigo-500"
                    : "bg-emerald-600 hover:bg-emerald-500"
                } text-white rounded-lg font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                <Play size={16} /> Bắt đầu
              </button>
            </div>

            {inputError && (
              <p className="text-xs font-mono text-red-400">{inputError}</p>
            )}

            <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  disabled={timeline.length === 0}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-sm font-medium flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isAnimating ? <Pause size={15} /> : <Play size={15} />}
                  {isAnimating ? "Tạm dừng" : "Tiếp tục"}
                </button>
                <button
                  type="button"
                  onClick={handleStepBack}
                  disabled={timeline.length === 0 || currentStep <= 0}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-sm flex items-center gap-1 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Lùi 1 bước"
                >
                  <SkipBack size={15} /> Lùi
                </button>
                <button
                  type="button"
                  onClick={handleStepForward}
                  disabled={
                    timeline.length === 0 || currentStep >= timeline.length - 1
                  }
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-sm flex items-center gap-1 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Tiến 1 bước"
                >
                  Tiến <SkipForward size={15} />
                </button>
                <button
                  type="button"
                  onClick={reset}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-sm flex items-center gap-1.5 transition-colors"
                >
                  <RotateCcw size={15} /> Reset
                </button>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-400">
                <span>Tốc độ:</span>
                <input
                  type="range"
                  min={150}
                  max={1200}
                  step={50}
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="w-28 accent-indigo-500"
                />
                <span className="font-mono text-slate-300 w-14 text-right">
                  {speed}ms
                </span>
              </label>
            </div>
          </div>

          {/* THEORY EXPLANATION */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl">
            <div className="flex items-center gap-2 mb-3">
              <BookOpen
                size={18}
                className={
                  mode === "minCoins" ? "text-indigo-400" : "text-emerald-400"
                }
              />
              <h2 className="font-bold text-slate-100 text-sm md:text-base">
                {mode === "minCoins"
                  ? "Lý thuyết: Số xu ít nhất (Coin Change — Min Coins)"
                  : "Lý thuyết: Đếm số cách đổi (Coin Change II — Count Ways)"}
              </h2>
            </div>

            {mode === "minCoins" ? (
              <div className="space-y-2.5 text-sm text-slate-300">
                <p>
                  Gọi <code>dp[i]</code> là <strong>số lượng đồng xu ít nhất</strong>{" "}
                  để tạo ra đúng số tiền <code>i</code> (khởi tạo toàn bộ bằng{" "}
                  <code>∞</code>, cơ sở <code>dp[0] = 0</code>).
                </p>
                <p>
                  <strong>Công thức truy hồi:</strong> Với mỗi số tiền{" "}
                  <code>i = 1..amount</code> và mỗi mệnh giá <code>coin ≤ i</code>:
                  <br />
                  <code className="text-indigo-300">
                    dp[i] = min(dp[i], dp[i - coin] + 1)
                  </code>
                </p>
                <p className="text-xs text-slate-400">
                  Độ phức tạp: Thời gian <code>O(n × amount)</code>, Không gian{" "}
                  <code>O(amount)</code>. Nếu <code>dp[amount] === ∞</code> thì
                  không thể đổi được (trả về <code>-1</code>).
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 text-sm text-slate-300">
                <p>
                  Gọi <code>dp[a]</code> là{" "}
                  <strong>tổng số cách đổi (tổ hợp duy nhất)</strong> để tạo ra số
                  tiền <code>a</code> (khởi tạo toàn bộ bằng <code>0</code>, cơ sở{" "}
                  <code>dp[0] = 1</code> vì có đúng 1 cách đổi 0 đồng là không chọn
                  xu nào).
                </p>
                <p>
                  <strong>Công thức truy hồi (Unbounded Knapsack — Combinations):</strong>
                  <br />
                  Duyệt <strong>vòng ngoài theo từng mệnh giá xu</strong>{" "}
                  <code>for (const coin of coins)</code> và{" "}
                  <strong>vòng trong tăng dần</strong>{" "}
                  <code>for (let a = coin; a &lt;= amount; a++)</code>:
                  <br />
                  <code className="text-emerald-300">
                    dp[a] += dp[a - coin]
                  </code>
                </p>
                <p className="text-xs text-amber-300/90 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
                  <strong>Tại sao đặt vòng lặp xu ở ngoài?</strong> Khi xét cố định
                  từng mệnh giá xu lần lượt, các tập hợp như <code>[1, 2]</code> và{" "}
                  <code>[2, 1]</code> chỉ được đếm <strong>1 lần duy nhất</strong>{" "}
                  (tổ hợp). Nếu đảo ngược vòng lặp (<code>a</code> ở ngoài,{" "}
                  <code>coin</code> ở trong), bài toán sẽ trở thành đếm hoán vị có
                  phân biệt thứ tự!
                </p>
                <p className="text-xs text-slate-400">
                  Độ phức tạp: Thời gian <code>O(n × amount)</code>, Không gian{" "}
                  <code>O(amount)</code>.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* PSEUDOCODE PANEL */}
        <div className="lg:col-span-1">
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl sticky top-6">
            <div className="flex items-center gap-2 p-4 border-b border-slate-800 bg-slate-950">
              <Code2
                size={18}
                className={
                  mode === "minCoins" ? "text-indigo-400" : "text-emerald-400"
                }
              />
              <span className="font-bold text-slate-200">
                Pseudocode (
                {mode === "minCoins" ? "Min Coins" : "Count Ways"})
              </span>
            </div>
            <div className="p-4 bg-[#1e1e1e] overflow-x-auto min-h-[380px]">
              <table className="w-full border-collapse font-mono text-xs md:text-sm">
                <tbody>
                  {activeCodeLines.map((line, i) => {
                    const isActive =
                      timeline.length > 0 &&
                      timeline[currentStep]?.codeLine === i + 1;
                    return (
                      <tr
                        key={i}
                        className={`${isActive ? "bg-yellow-500/20" : ""} transition-colors`}
                      >
                        <td className="w-6 text-right pr-3 text-slate-600 border-r border-slate-700/50 select-none">
                          {i + 1}
                        </td>
                        <td
                          className={`pl-3 whitespace-pre-wrap ${
                            isActive
                              ? "text-yellow-100 font-bold"
                              : mode === "minCoins"
                                ? "text-indigo-200"
                                : "text-emerald-200"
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
