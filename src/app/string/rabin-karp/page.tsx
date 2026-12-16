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
  AlertTriangle,
  CheckCircle2,
  Hash,
  ShieldAlert,
  Sparkles,
  ArrowRightLeft,
} from "lucide-react";
import { HankoSeal, KintsugiDivider } from "@/components/JapaneseDecor";
import {
  RABIN_KARP_BASE,
  RABIN_KARP_MAX_STEPS,
  RABIN_KARP_MOD,
  RABIN_KARP_PATTERN_MAX_LEN,
  RABIN_KARP_PRESETS,
  RABIN_KARP_TEXT_MAX_LEN,
  RabinKarpPresetKey,
  RabinKarpStep,
  computeHighPower,
  computePolynomialHash,
  countRabinKarpNaiveComparisons,
  generateRabinKarpSteps,
  validateRabinKarpInput,
} from "@/lib/string/rabinKarpLogic";
import { rabinKarpSnippets } from "@/lib/string/rabinKarpCode";

const CODE_LINES = rabinKarpSnippets.javascript.split("\n");
const CELL_WIDTH = 36;
const CELL_GAP = 4;
const CELL_STRIDE = CELL_WIDTH + CELL_GAP;

const RabinKarpTheory = () => (
  <div className="space-y-4 text-slate-300 text-sm leading-relaxed">
    <p>
      <strong>Thuật toán Rabin–Karp (Michael O. Rabin &amp; Richard M. Karp, 1987)</strong> sử dụng{" "}
      <strong>Hàm Băm Trượt Đa Thức (Polynomial Rolling Hash)</strong> để biến việc so sánh một
      cửa sổ dài <code>m</code> ký tự thành so sánh <strong>hai số nguyên duy nhất</strong> trong{" "}
      <code>O(1)</code>.
    </p>

    <div className="bg-slate-950/90 border border-[#d4a359]/30 rounded-xl p-3.5 font-mono text-xs md:text-sm text-[#e9c987] space-y-1.5">
      <div>H(S[0..m−1]) = ( Σ c_k · base^(m − 1 − k) ) mod Q</div>
      <div className="text-slate-300">
        hPow = base^(m − 1) mod Q &nbsp;|&nbsp; base = 256, Q = 101 (số nguyên tố)
      </div>
      <div className="text-emerald-300">
        Trượt O(1): H_mới = ((H_cũ − outChar · hPow) · base + inChar) mod Q
      </div>
    </div>

    <div className="space-y-2">
      <h3 className="text-base font-bold text-[#f4ece0]">
        Tại sao cần chuẩn hóa modulo không âm &amp; kiểm tra va chạm giả?
      </h3>
      <ul className="list-disc pl-5 space-y-1.5">
        <li>
          <strong>Chuẩn hóa modulo không âm:</strong> Trong JavaScript/C++, phép trừ{" "}
          <code>(wHash − outChar · hPow) % Q</code> có thể ra số âm. Luôn chuẩn hóa bằng công thức{" "}
          <code>((x % Q) + Q) % Q</code> để đảm bảo giá trị băm luôn nằm trong đoạn{" "}
          <code>[0, Q − 1]</code>.
        </li>
        <li>
          <strong>Va chạm Hash giả (Spurious Hit):</strong> Vì modulo <code>Q</code> nén vô số chuỗi
          vào <code>Q</code> giá trị, hai chuỗi khác nhau vẫn có thể trùng Hash (ví dụ với{" "}
          <code>base = 256, Q = 101</code>, cả <code>&quot;CAT&quot;</code>,{" "}
          <code>&quot;CCM&quot;</code> và <code>&quot;CEF&quot;</code> đều có Hash ={" "}
          <code>97</code>!). Do đó khi <code>wHash === pHash</code>, bắt buộc phải kiểm chứng từng
          ký tự để tách bạch <strong>Khớp thật (True Match)</strong> và{" "}
          <strong>Va chạm giả (Spurious Hit)</strong>.
        </li>
        <li>
          <strong>Độ phức tạp:</strong> Trung bình <code>O(n + m)</code> khi chọn <code>Q</code> đủ
          lớn (ví dụ <code>10⁹ + 7</code> trong thực tế). Trường hợp xấu nhất (mọi cửa sổ đều va
          chạm) là <code>O(n · m)</code>. Đặc biệt tỏa sáng khi tìm kiếm{" "}
          <strong>nhiều mẫu cùng độ dài</strong> (như phát hiện đạo văn).
        </li>
      </ul>
    </div>
  </div>
);

export default function RabinKarpPage() {
  const [activePreset, setActivePreset] = useState<RabinKarpPresetKey | "custom">("spurious");
  const [rawText, setRawText] = useState(RABIN_KARP_PRESETS.spurious.text);
  const [rawPattern, setRawPattern] = useState(RABIN_KARP_PRESETS.spurious.pattern);
  const [inputError, setInputError] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<RabinKarpStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [speed, setSpeed] = useState(600);
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);

  const clearPlayback = useCallback(() => {
    setTimeline([]);
    setCurrentStep(0);
    setIsAnimating(false);
  }, []);

  const handleSelectPreset = (key: RabinKarpPresetKey) => {
    if (isAnimating) return;
    const preset = RABIN_KARP_PRESETS[key];
    setActivePreset(key);
    setRawText(preset.text);
    setRawPattern(preset.pattern);
    setInputError(null);
    clearPlayback();
  };

  const handleInputChange = (field: "text" | "pattern", value: string) => {
    if (isAnimating) return;
    if (field === "text") setRawText(value);
    else setRawPattern(value);
    setActivePreset("custom");
    setInputError(null);
    if (timeline.length > 0) {
      clearPlayback();
    }
  };

  const buildTimeline = useCallback((): RabinKarpStep[] | null => {
    const validation = validateRabinKarpInput(rawText, rawPattern);
    if (!validation.valid) {
      setInputError(validation.error ?? "Dữ liệu đầu vào không hợp lệ.");
      return null;
    }
    setInputError(null);
    const steps: RabinKarpStep[] = [];
    for (const step of generateRabinKarpSteps(
      rawText,
      rawPattern,
      RABIN_KARP_BASE,
      RABIN_KARP_MOD
    )) {
      steps.push(step);
      if (steps.length >= RABIN_KARP_MAX_STEPS) break;
    }
    return steps;
  }, [rawText, rawPattern]);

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

  const handlePlayPause = () => {
    if (isAnimating) {
      setIsAnimating(false);
      return;
    }
    if (timeline.length === 0) {
      const steps = buildTimeline();
      if (!steps || steps.length === 0) return;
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

  const handleStepBack = () => {
    if (isAnimating || timeline.length === 0 || currentStep <= 0) return;
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  const handleStepForward = () => {
    if (isAnimating) return;
    if (timeline.length === 0) {
      const steps = buildTimeline();
      if (!steps || steps.length === 0) return;
      setTimeline(steps);
      setCurrentStep(0);
      return;
    }
    if (currentStep < timeline.length - 1) {
      setCurrentStep((prev) => Math.min(timeline.length - 1, prev + 1));
    }
  };

  const previewValidation = useMemo(
    () => validateRabinKarpInput(rawText, rawPattern),
    [rawText, rawPattern]
  );

  const previewTextChars = useMemo(
    () => previewValidation.textChars ?? Array.from(rawText.trim()),
    [previewValidation.textChars, rawText]
  );

  const previewPatternChars = useMemo(
    () => previewValidation.patternChars ?? Array.from(rawPattern.trim()),
    [previewValidation.patternChars, rawPattern]
  );

  const previewHashMeta = useMemo(() => {
    if (!previewValidation.valid || !previewValidation.textChars || !previewValidation.patternChars) {
      return { hPow: 1, patternHash: 0, initWindowHash: 0, naive: 0 };
    }
    const T = previewValidation.textChars;
    const P = previewValidation.patternChars;
    const hPow = computeHighPower(P.length, RABIN_KARP_BASE, RABIN_KARP_MOD);
    const patternHash = computePolynomialHash(P, 0, P.length, RABIN_KARP_BASE, RABIN_KARP_MOD);
    const initWindowHash =
      P.length <= T.length
        ? computePolynomialHash(T, 0, P.length, RABIN_KARP_BASE, RABIN_KARP_MOD)
        : 0;
    const naive = countRabinKarpNaiveComparisons(T, P);
    return { hPow, patternHash, initWindowHash, naive };
  }, [previewValidation]);

  const activeStep = timeline.length > 0 ? timeline[currentStep] : undefined;
  const isCompleted = timeline.length > 0 && currentStep >= timeline.length - 1;
  const isDone = activeStep?.phase === "DONE";

  const displayTextChars = activeStep ? activeStep.textChars : previewTextChars;
  const displayPatternChars = activeStep ? activeStep.patternChars : previewPatternChars;
  const windowStart = activeStep?.windowStart ?? 0;
  const windowLen = activeStep?.windowLen ?? displayPatternChars.length;
  const hPow = activeStep?.hPow ?? previewHashMeta.hPow;
  const patternHash = activeStep?.patternHash ?? previewHashMeta.patternHash;
  const windowHash = activeStep?.windowHash ?? previewHashMeta.initWindowHash;
  const matches = useMemo(() => activeStep?.matches ?? [], [activeStep]);
  const spuriousHitIndices = useMemo(
    () => activeStep?.spuriousHitIndices ?? [],
    [activeStep]
  );
  const trueMatchCount = activeStep?.trueMatchCount ?? 0;
  const spuriousHitCount = activeStep?.spuriousHitCount ?? 0;
  const charComparisons = activeStep?.charComparisons ?? 0;
  const naiveComparisons = activeStep?.naiveComparisons ?? previewHashMeta.naive;

  const matchStartSet = useMemo(() => new Set<number>(matches), [matches]);
  const spuriousStartSet = useMemo(
    () => new Set<number>(spuriousHitIndices),
    [spuriousHitIndices]
  );
  const matchedTextCellSet = useMemo(() => {
    const set = new Set<number>();
    const m = displayPatternChars.length;
    for (const s of matches) {
      for (let k = 0; k < m; k++) set.add(s + k);
    }
    return set;
  }, [matches, displayPatternChars.length]);

  const hashMatches = activeStep !== undefined && windowHash === patternHash;
  const roll = activeStep?.rollTransition ?? null;

  const currentMessage =
    activeStep?.message ??
    `Sẵn sàng. Chọn preset (thử "Bắt va chạm Hash giả" để xem Spurious Hit!) hoặc nhập T, P rồi nhấn Bắt đầu.`;

  const playLabel = isAnimating
    ? "Tạm dừng"
    : timeline.length === 0
      ? "Bắt đầu"
      : isCompleted
        ? "Chạy lại"
        : "Tiếp tục";

  const totalCols = Math.max(displayTextChars.length, windowStart + displayPatternChars.length, 1);
  const trackMinWidth = totalCols * CELL_STRIDE;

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
              className="jp-shoji-panel p-6 rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-4 border-b border-[#d4a359]/25 pb-3">
                <div className="flex items-center gap-2.5">
                  <HankoSeal kanji="符" title="Rabin-Karp" size="sm" />
                  <h2 className="text-xl font-bold text-[#f4ece0]">
                    Lý thuyết Thuật toán Rabin–Karp (Rolling Hash)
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
              <RabinKarpTheory />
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
          aria-label="Mở lý thuyết Rabin-Karp"
        >
          <BookOpen size={18} />
          <span>Lý thuyết</span>
        </button>
      </div>

      {/* HEADER */}
      <div className="flex items-center gap-3 mb-1.5">
        <HankoSeal kanji="符" title="回転ハッシュ · Rabin-Karp" size="md" />
        <h1 className="text-3xl md:text-4xl font-extrabold text-center bg-linear-to-r from-[#faf5ec] via-[#e9c987] to-[#82b8c9] bg-clip-text text-transparent">
          Rabin–Karp (Rolling Hash)
        </h1>
      </div>
      <p className="text-slate-400 text-sm mb-3 text-center">
        Băm trượt đa thức{" "}
        <span className="font-mono text-[#e9c987]">
          H = (Σ c_k · {RABIN_KARP_BASE}^(m−1−k)) mod {RABIN_KARP_MOD}
        </span>{" "}
        — Trượt cửa sổ <span className="font-mono text-[#82b8c9]">O(1)</span> &amp; phân biệt{" "}
        <span className="font-mono text-emerald-300">True Match</span> vs{" "}
        <span className="font-mono text-[#e05246]">Spurious Hit</span>
      </p>
      <KintsugiDivider className="w-56 mb-5" />

      {/* PRESET BAR (3 PRESETS) */}
      <div className="jp-shoji-panel flex flex-wrap items-center justify-center gap-2 p-1.5 rounded-xl">
        {(Object.keys(RABIN_KARP_PRESETS) as RabinKarpPresetKey[]).map((key) => {
          const preset = RABIN_KARP_PRESETS[key];
          const isSelected = activePreset === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleSelectPreset(key)}
              disabled={isAnimating}
              className={`px-3.5 py-2 rounded-lg text-xs md:text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                isSelected
                  ? "bg-[#d4a359] text-slate-950 font-bold shadow"
                  : "text-slate-300 hover:text-[#f4ece0] hover:bg-slate-800/70"
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* MAIN GRID */}
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        {/* LEFT 2 COLUMNS */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          <div className="jp-shoji-panel rounded-2xl p-4 md:p-5 flex flex-col gap-5">
            {/* INPUT CONTROLS */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3 bg-slate-950/75 border border-slate-800 rounded-xl p-3.5">
              <label className="md:col-span-3 flex flex-col gap-1 text-xs text-slate-400">
                <span className="flex items-center justify-between">
                  <span>Văn bản T (tối đa {RABIN_KARP_TEXT_MAX_LEN} ký tự)</span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {Array.from(rawText.trim()).length}/{RABIN_KARP_TEXT_MAX_LEN}
                  </span>
                </span>
                <input
                  type="text"
                  maxLength={RABIN_KARP_TEXT_MAX_LEN + 4}
                  value={rawText}
                  onChange={(e) => handleInputChange("text", e.target.value)}
                  disabled={isAnimating}
                  placeholder="ABCCMCATCEFDCAT"
                  className="px-3.5 py-2 bg-slate-900 border border-[#d4a359]/35 rounded-lg text-sm md:text-base text-[#f4ece0] font-mono font-bold tracking-wider focus:outline-none focus:border-[#e9c987] disabled:opacity-60"
                />
              </label>

              <label className="md:col-span-2 flex flex-col gap-1 text-xs text-slate-400">
                <span className="flex items-center justify-between">
                  <span>Mẫu P (tối đa {RABIN_KARP_PATTERN_MAX_LEN} ký tự)</span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {Array.from(rawPattern.trim()).length}/{RABIN_KARP_PATTERN_MAX_LEN}
                  </span>
                </span>
                <input
                  type="text"
                  maxLength={RABIN_KARP_PATTERN_MAX_LEN + 4}
                  value={rawPattern}
                  onChange={(e) => handleInputChange("pattern", e.target.value)}
                  disabled={isAnimating}
                  placeholder="CAT"
                  className="px-3.5 py-2 bg-slate-900 border border-[#82b8c9]/40 rounded-lg text-sm md:text-base text-[#f4ece0] font-mono font-bold tracking-wider focus:outline-none focus:border-[#82b8c9] disabled:opacity-60"
                />
              </label>
            </div>

            {inputError && (
              <div className="px-3.5 py-2.5 rounded-xl bg-red-950/60 border border-red-500/50 flex items-center gap-2.5 text-red-200 text-xs md:text-sm font-semibold">
                <AlertTriangle size={18} className="text-red-400 shrink-0" />
                <span>{inputError}</span>
              </div>
            )}

            {/* METRICS STRIP: TRUE MATCH vs SPURIOUS HIT vs COMPARISONS */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="bg-slate-950/85 border border-emerald-500/35 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  True Match (Khớp thật)
                </span>
                <span className="font-mono text-base font-bold text-emerald-400">
                  {trueMatchCount}
                </span>
              </div>

              <div className="bg-slate-950/85 border border-[#c93b32]/45 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  Spurious Hit (Va chạm giả)
                </span>
                <span className="font-mono text-base font-bold text-[#e05246]">
                  {spuriousHitCount}
                </span>
              </div>

              <div className="bg-slate-950/85 border border-slate-800 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  So sánh ký tự (RK)
                </span>
                <span className="font-mono text-base font-bold text-[#82b8c9]">
                  {charComparisons}
                </span>
              </div>

              <div className="bg-slate-950/85 border border-slate-800 rounded-xl px-3 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 block">
                  So sánh Brute-Force
                </span>
                <span className="font-mono text-base font-bold text-slate-300">
                  {naiveComparisons}
                </span>
              </div>
            </div>

            {/* 1. ROLLING HASH FORMULA CARD */}
            <div className="bg-slate-950/90 border border-[#d4a359]/40 rounded-xl p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#e9c987]">
                  <Hash size={14} className="text-[#d4a359]" />
                  <span>Rolling Hash Formula Card</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                    base = {RABIN_KARP_BASE}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                    Q = {RABIN_KARP_MOD}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#d4a359]/15 border border-[#d4a359]/40 text-[#e9c987]">
                    hPow = {RABIN_KARP_BASE}^{Math.max(0, displayPatternChars.length - 1)} mod {RABIN_KARP_MOD} = {hPow}
                  </span>
                </div>
              </div>

              {/* patternHash vs windowHash */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                <div className="rounded-xl bg-slate-900/90 border border-[#82b8c9]/40 p-3 text-center">
                  <span className="text-[11px] font-mono text-[#82b8c9] block">
                    patternHash · H(P)
                  </span>
                  <span className="font-mono text-2xl font-extrabold text-[#faf5ec]">
                    {patternHash}
                  </span>
                </div>

                <div className="flex flex-col items-center justify-center gap-1">
                  <span
                    className={`px-3 py-1 rounded-full font-mono text-xs font-bold border ${
                      activeStep?.phase === "TRUE_MATCH"
                        ? "bg-emerald-500/25 border-emerald-400 text-emerald-100"
                        : activeStep?.phase === "SPURIOUS_HIT"
                          ? "bg-[#c93b32]/25 border-[#e05246] text-red-100"
                          : hashMatches
                            ? "bg-amber-500/25 border-amber-400 text-amber-100"
                            : "bg-slate-900 border-slate-700 text-slate-400"
                    }`}
                  >
                    {activeStep?.phase === "TRUE_MATCH"
                      ? "=== KHỚP THẬT ✓"
                      : activeStep?.phase === "SPURIOUS_HIT"
                        ? "=== VA CHẠM GIẢ ✕"
                        : hashMatches
                          ? "=== TRÙNG HASH!"
                          : activeStep
                            ? "≠ Bỏ qua O(1)"
                            : "Chờ so sánh"}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">
                    Cửa sổ s = {windowStart}..{Math.max(windowStart, windowStart + windowLen - 1)}
                  </span>
                </div>

                <div
                  className={`rounded-xl border p-3 text-center transition-all ${
                    activeStep?.phase === "TRUE_MATCH"
                      ? "bg-emerald-500/15 border-emerald-400 ring-1 ring-emerald-400/60"
                      : activeStep?.phase === "SPURIOUS_HIT"
                        ? "bg-[#c93b32]/15 border-[#e05246] ring-1 ring-[#e05246]/60"
                        : hashMatches
                          ? "bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/50"
                          : "bg-slate-900/90 border-[#d4a359]/35"
                  }`}
                >
                  <span className="text-[11px] font-mono text-[#e9c987] block">
                    windowHash · H(T[s..s+m−1])
                  </span>
                  <span className="font-mono text-2xl font-extrabold text-[#faf5ec]">
                    {displayPatternChars.length > displayTextChars.length ? "—" : windowHash}
                  </span>
                </div>
              </div>

              {/* O(1) Slide Transition Formula */}
              <div
                className={`rounded-xl border px-3.5 py-2.5 font-mono text-xs transition-all ${
                  roll
                    ? "bg-[#d4a359]/12 border-[#d4a359]/60 text-[#faf5ec]"
                    : "bg-slate-900/75 border-slate-800 text-slate-400"
                }`}
              >
                <div className="flex items-center gap-2 mb-1 text-[11px] uppercase tracking-wider text-[#e9c987] font-semibold">
                  <ArrowRightLeft size={13} />
                  <span>Công thức trượt cửa sổ O(1)</span>
                </div>
                {roll ? (
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span>h&apos; = ((</span>
                      <span className="text-amber-300 font-bold">{roll.prevHash}</span>
                      <span>−</span>
                      <span className="text-[#e05246] font-bold">
                        &apos;{roll.outChar}&apos;({roll.outCode})
                      </span>
                      <span>· {hPow}) · {RABIN_KARP_BASE} +</span>
                      <span className="text-sky-300 font-bold">
                        &apos;{roll.inChar}&apos;({roll.inCode})
                      </span>
                      <span>) mod {RABIN_KARP_MOD}</span>
                    </div>
                    <div className="text-[11px] text-slate-300 flex flex-wrap items-center gap-2">
                      <span>
                        Bỏ ký tự trái (mod chuẩn hóa):{" "}
                        <strong className="text-[#e9c987]">{roll.afterRemoveHash}</strong>
                      </span>
                      <span className="text-slate-600">→</span>
                      <span>
                        Hash cửa sổ mới s = {roll.toShift}:{" "}
                        <strong className="text-emerald-300 text-sm">{roll.nextHash}</strong>
                      </span>
                    </div>
                  </div>
                ) : (
                  <div>
                    h&apos; = ((h − outChar · hPow) · {RABIN_KARP_BASE} + inChar) mod {RABIN_KARP_MOD}{" "}
                    <span className="text-slate-500">
                      (luôn chuẩn hóa không âm ((x % Q) + Q) % Q)
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* 2. SLIDING WINDOW & ALIGNED PATTERN VISUALIZER */}
            <div className="bg-slate-950/90 border border-[#82b8c9]/40 rounded-xl p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#82b8c9]">
                  Cửa sổ trượt trên Văn bản T &amp; Khớp mẫu P
                </span>
                {activeStep?.phase === "SPURIOUS_HIT" && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#c93b32]/25 border border-[#e05246] text-red-100 font-mono text-[11px] font-bold">
                    <ShieldAlert size={13} />
                    Bắt được Spurious Hit tại s = {windowStart}!
                  </span>
                )}
              </div>

              <div className="overflow-x-auto pb-2 custom-scrollbar">
                <div
                  className="inline-flex flex-col gap-1.5"
                  style={{ minWidth: `${trackMinWidth + 72}px` }}
                >
                  {/* Out / In / Match Marker Row */}
                  <div className="flex items-end">
                    <div className="w-16 shrink-0 text-[10px] font-mono uppercase text-slate-500 pr-2 text-right">
                      Đánh dấu
                    </div>
                    <div className="flex items-center" style={{ gap: `${CELL_GAP}px` }}>
                      {displayTextChars.map((_, idx) => {
                        const isOut = roll !== null && roll.outIndex === idx;
                        const isIn = roll !== null && roll.inIndex === idx;
                        const isMatchStart = matchStartSet.has(idx);
                        const isSpuriousStart = spuriousStartSet.has(idx);
                        return (
                          <div
                            key={`rk-tag-${idx}`}
                            style={{ width: `${CELL_WIDTH}px` }}
                            className="h-5 flex items-center justify-center font-mono text-[10px] font-bold"
                          >
                            {isOut ? (
                              <span className="px-1 rounded bg-[#c93b32]/30 text-red-200 border border-[#e05246]/60">
                                −out
                              </span>
                            ) : isIn ? (
                              <span className="px-1 rounded bg-sky-500/25 text-sky-200 border border-sky-400/60">
                                +in
                              </span>
                            ) : isMatchStart ? (
                              <span className="text-emerald-400" title={`True Match tại ${idx}`}>
                                ★
                              </span>
                            ) : isSpuriousStart ? (
                              <span className="text-[#e05246]" title={`Spurious Hit tại ${idx}`}>
                                !
                              </span>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Index Row */}
                  <div className="flex items-center">
                    <div className="w-16 shrink-0 text-[10px] font-mono uppercase text-slate-500 pr-2 text-right">
                      Index
                    </div>
                    <div className="flex items-center" style={{ gap: `${CELL_GAP}px` }}>
                      {displayTextChars.map((_, idx) => (
                        <div
                          key={`rk-idx-${idx}`}
                          style={{ width: `${CELL_WIDTH}px` }}
                          className={`text-center font-mono text-[10px] ${
                            matchStartSet.has(idx)
                              ? "text-emerald-400 font-bold"
                              : spuriousStartSet.has(idx)
                                ? "text-[#e05246] font-bold"
                                : "text-slate-500"
                          }`}
                        >
                          {idx}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Text Row */}
                  <div className="flex items-center">
                    <div className="w-16 shrink-0 text-xs font-mono font-bold text-[#e9c987] pr-2 text-right">
                      Text T
                    </div>
                    <div className="flex items-center" style={{ gap: `${CELL_GAP}px` }}>
                      {displayTextChars.map((ch, idx) => {
                        const inWindow =
                          displayPatternChars.length <= displayTextChars.length &&
                          idx >= windowStart &&
                          idx < windowStart + windowLen;
                        const offsetInWin = idx - windowStart;
                        const isOut = roll !== null && roll.outIndex === idx;
                        const isIn = roll !== null && roll.inIndex === idx;
                        const isMismatchChar =
                          activeStep?.phase === "SPURIOUS_HIT" &&
                          activeStep.mismatchOffset !== null &&
                          idx === windowStart + activeStep.mismatchOffset;
                        const isVerifyChar =
                          activeStep?.phase === "VERIFY_CHAR" &&
                          activeStep.verifyOffset !== null &&
                          idx === windowStart + activeStep.verifyOffset;
                        const isVerifiedMatch =
                          inWindow &&
                          activeStep !== undefined &&
                          (activeStep.phase === "TRUE_MATCH" ||
                            offsetInWin < activeStep.verifiedMatchedLen);
                        const isPrevMatched = matchedTextCellSet.has(idx);

                        let cellCls = "bg-slate-900 border-slate-700 text-[#f4ece0]";
                        if (isMismatchChar) {
                          cellCls =
                            "bg-[#c93b32]/35 border-[#e05246] text-red-100 ring-2 ring-[#e05246]/70";
                        } else if (isVerifyChar || activeStep?.phase === "TRUE_MATCH" && inWindow) {
                          cellCls =
                            "bg-emerald-500/30 border-emerald-400 text-emerald-50 ring-2 ring-emerald-400/70";
                        } else if (isVerifiedMatch) {
                          cellCls = "bg-emerald-500/20 border-emerald-400/70 text-emerald-100";
                        } else if (isOut) {
                          cellCls =
                            "bg-[#c93b32]/20 border-[#e05246]/70 text-red-200 border-dashed";
                        } else if (isIn) {
                          cellCls =
                            "bg-sky-500/25 border-sky-400 text-sky-100 ring-1 ring-sky-400/60";
                        } else if (inWindow && activeStep?.phase === "HASH_HIT") {
                          cellCls =
                            "bg-amber-500/25 border-amber-400 text-amber-100 ring-1 ring-amber-400/60";
                        } else if (inWindow && activeStep?.phase === "SPURIOUS_HIT") {
                          cellCls = "bg-[#c93b32]/15 border-[#e05246]/55 text-red-200";
                        } else if (inWindow) {
                          cellCls =
                            "bg-[#d4a359]/18 border-[#d4a359]/70 text-[#faf5ec]";
                        } else if (isPrevMatched) {
                          cellCls = "bg-emerald-950/50 border-emerald-500/35 text-emerald-200";
                        }

                        return (
                          <div
                            key={`rk-t-${idx}`}
                            style={{ width: `${CELL_WIDTH}px` }}
                            className={`h-10 rounded-md border flex items-center justify-center font-mono font-bold text-sm transition-colors ${cellCls}`}
                          >
                            {ch === " " ? "␣" : ch}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Aligned Sliding Pattern Row */}
                  <div className="flex items-center">
                    <div className="w-16 shrink-0 text-xs font-mono font-bold text-[#82b8c9] pr-2 text-right">
                      Mẫu P
                    </div>
                    <div className="relative" style={{ minWidth: `${trackMinWidth}px` }}>
                      <motion.div
                        animate={{ x: windowStart * CELL_STRIDE }}
                        transition={{ type: "spring", stiffness: 360, damping: 32 }}
                        className="flex items-center"
                        style={{ gap: `${CELL_GAP}px` }}
                      >
                        {displayPatternChars.map((ch, idx) => {
                          const isMismatch =
                            activeStep?.phase === "SPURIOUS_HIT" &&
                            activeStep.mismatchOffset === idx;
                          const isVerify =
                            activeStep?.phase === "VERIFY_CHAR" &&
                            activeStep.verifyOffset === idx;
                          const isMatched =
                            activeStep !== undefined &&
                            (activeStep.phase === "TRUE_MATCH" ||
                              idx < activeStep.verifiedMatchedLen);

                          let cellCls = "bg-slate-900/90 border-[#82b8c9]/40 text-[#e9decb]";
                          if (isMismatch) {
                            cellCls =
                              "bg-[#c93b32]/35 border-[#e05246] text-red-100 ring-2 ring-[#e05246]/70";
                          } else if (isVerify || activeStep?.phase === "TRUE_MATCH") {
                            cellCls =
                              "bg-emerald-500/30 border-emerald-400 text-emerald-50 ring-1 ring-emerald-400/70";
                          } else if (isMatched) {
                            cellCls = "bg-emerald-500/20 border-emerald-400/60 text-emerald-100";
                          } else if (activeStep?.phase === "HASH_HIT") {
                            cellCls = "bg-amber-500/20 border-amber-400/70 text-amber-100";
                          }

                          return (
                            <div
                              key={`rk-p-${idx}`}
                              style={{ width: `${CELL_WIDTH}px` }}
                              className={`h-10 rounded-md border flex items-center justify-center font-mono font-bold text-sm transition-colors ${cellCls}`}
                            >
                              {ch === " " ? "␣" : ch}
                            </div>
                          );
                        })}
                      </motion.div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Match & Spurious Summary Badges */}
              <div className="pt-2.5 border-t border-slate-800/90 flex flex-col gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-emerald-300 font-semibold flex items-center gap-1.5">
                    <Sparkles size={13} />
                    True Matches:
                  </span>
                  {matches.length === 0 ? (
                    <span className="font-mono text-slate-500 italic">
                      {isDone ? "Không tìm thấy (0 khớp)" : "Chưa có"}
                    </span>
                  ) : (
                    matches.map((idx) => (
                      <span
                        key={`rk-m-${idx}`}
                        className="px-2.5 py-0.5 rounded-full font-mono font-bold bg-emerald-500/15 border border-emerald-400/45 text-emerald-200"
                      >
                        s = {idx}
                      </span>
                    ))
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[#e05246] font-semibold flex items-center gap-1.5">
                    <ShieldAlert size={13} />
                    Spurious Hits (đã loại bỏ):
                  </span>
                  {spuriousHitIndices.length === 0 ? (
                    <span className="font-mono text-slate-500 italic">0 va chạm giả</span>
                  ) : (
                    spuriousHitIndices.map((idx) => (
                      <span
                        key={`rk-sp-${idx}`}
                        className="px-2.5 py-0.5 rounded-full font-mono font-bold bg-[#c93b32]/20 border border-[#e05246]/50 text-red-200"
                      >
                        s = {idx} (&quot;{displayTextChars.slice(idx, idx + windowLen).join("")}&quot;)
                      </span>
                    ))
                  )}
                </div>

                {isDone && (
                  <div className="flex items-center gap-1.5 text-emerald-300 font-mono pt-1">
                    <CheckCircle2 size={14} />
                    <span>Đã kiểm tra toàn bộ cửa sổ hợp lệ chính xác 100%.</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* STATUS MESSAGE BAR */}
          <div
            className={`bg-slate-900 border-l-4 ${
              inputError || activeStep?.phase === "SPURIOUS_HIT"
                ? "border-[#e05246]"
                : activeStep?.phase === "TRUE_MATCH" || isDone
                  ? "border-emerald-400"
                  : "border-[#d4a359]"
            } p-4 rounded-r-xl shadow-lg flex items-center justify-between gap-3`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <Activity
                size={18}
                className={
                  inputError || activeStep?.phase === "SPURIOUS_HIT"
                    ? "text-[#e05246] shrink-0"
                    : activeStep?.phase === "TRUE_MATCH" || isDone
                      ? "text-emerald-400 shrink-0"
                      : "text-[#e9c987] shrink-0"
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

          {/* PLAYBACK CONTROLS */}
          <div className="jp-shoji-panel rounded-2xl p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handlePlayPause}
                className="px-5 py-2 bg-[#d4a359] hover:bg-[#e9c987] text-slate-950 rounded-lg font-bold flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isAnimating ? <Pause size={18} /> : <Play size={18} />}
                {playLabel}
              </button>

              <button
                type="button"
                onClick={handleStepBack}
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
                onClick={clearPlayback}
                className="px-3.5 py-2 bg-slate-800/70 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw size={16} /> Reset
              </button>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2 border-t border-slate-800">
              <span className="text-xs text-slate-400">Nhanh</span>
              <input
                type="range"
                min={120}
                max={1400}
                step={40}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                aria-label="Tốc độ mô phỏng"
                className="w-48 accent-[#d4a359] cursor-pointer"
              />
              <span className="text-xs text-slate-400">Chậm</span>
              <span className="text-xs font-mono text-[#e9c987] bg-slate-950 border border-slate-800 px-2 py-0.5 rounded">
                {speed}ms
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: SYNCHRONIZED PSEUDOCODE */}
        <div className="lg:col-span-1">
          <div className="jp-shoji-panel rounded-2xl overflow-hidden sticky top-6">
            <div className="flex items-center justify-between p-4 border-b border-[#d4a359]/20 bg-slate-950/90">
              <div className="flex items-center gap-2">
                <Code2 size={18} className="text-[#e9c987]" />
                <span className="font-bold text-slate-200">Pseudocode</span>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#d4a359]/15 border border-[#d4a359]/40 text-[#e9c987]">
                Rolling Hash · O(n+m)
              </span>
            </div>
            <div className="p-4 bg-[#161214] overflow-x-auto max-h-[75vh] overflow-y-auto custom-scrollbar">
              <table className="w-full border-collapse font-mono text-xs md:text-[13px]">
                <tbody>
                  {CODE_LINES.map((line, i) => {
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
                          className={`pl-3 py-0.5 whitespace-pre ${
                            isActive
                              ? "text-amber-100 font-bold"
                              : "text-emerald-300/90"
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
