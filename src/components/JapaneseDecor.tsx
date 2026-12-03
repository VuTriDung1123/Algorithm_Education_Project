import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/**
 * Minimalist Traditional Shinto Torii Gate SVG Emblem (鳥居)
 */
export function ToriiEmblem({ className = "w-14 h-14" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 80 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Kasagi (Curved top lintel) */}
      <path
        d="M6 15C18 20 62 20 74 15L71 21C58 25 22 25 9 21L6 15Z"
        fill="#c93b32"
        stroke="#e9c987"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Nuki (Lower tie beam) */}
      <rect x="13" y="29" width="54" height="5" rx="1.5" fill="#c93b32" />
      {/* Gakuzuka (Center tablet) */}
      <rect
        x="36"
        y="22"
        width="8"
        height="11"
        rx="1"
        fill="#191416"
        stroke="#d4a359"
        strokeWidth="1.3"
      />
      {/* Hashira (Twin pillars) */}
      <path d="M22 22L19 66H26L28 22H22Z" fill="#c93b32" />
      <path d="M58 22L61 66H54L52 22H58Z" fill="#c93b32" />
      {/* Daiwa & Nemaki (Gold accents & stone bases) */}
      <rect x="16.5" y="62" width="11.5" height="5" rx="1" fill="#3e312c" stroke="#d4a359" strokeWidth="1" />
      <rect x="52" y="62" width="11.5" height="5" rx="1" fill="#3e312c" stroke="#d4a359" strokeWidth="1" />
    </svg>
  );
}

/**
 * Sumi-e Enso Zen Brush Circle (円相)
 */
export function EnsoCircle({ className = "w-36 h-36" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 160 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M84 16C45 14 14 44 16 83C18 122 50 148 89 144C125 140 148 109 144 73C141 47 125 27 104 20"
        stroke="url(#ensoGold)"
        strokeWidth="7"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />
      <path
        d="M80 21C46 20 21 48 22 82C23 116 52 140 86 138"
        stroke="#c93b32"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeOpacity="0.35"
        strokeDasharray="3 6"
      />
      <defs>
        <linearGradient id="ensoGold" x1="16" y1="16" x2="144" y2="144" gradientUnits="userSpaceOnUse">
          <stop stopColor="#e9c987" />
          <stop offset="0.55" stopColor="#c93b32" />
          <stop offset="1" stopColor="#d4a359" stopOpacity="0.15" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/**
 * Authentic Red Vermilion Hanko Stamp Seal (印鑑)
 */
export function HankoSeal({
  kanji,
  title,
  muted = false,
  size = "md",
}: {
  kanji: string;
  title?: string;
  muted?: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const sizeClass =
    size === "sm"
      ? "w-6 h-6 text-xs rounded-[4px]"
      : size === "lg"
        ? "w-11 h-11 text-lg rounded-[6px]"
        : "w-8 h-8 text-sm rounded-[5px]";

  return (
    <span
      title={title}
      className={`${muted ? "jp-hanko-muted" : "jp-hanko"} ${sizeClass} font-bold select-none shrink-0 leading-none`}
    >
      {kanji}
    </span>
  );
}

/**
 * Kintsugi Gold Seam Divider with Diamond Kamon Crest (菱)
 */
export function KintsugiDivider({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-4 ${className}`} aria-hidden="true">
      <div className="jp-kintsugi-line flex-1" />
      <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#d4a359]/80 shrink-0" fill="currentColor">
        <path d="M12 2L22 12L12 22L2 12L12 2ZM12 6.2L6.2 12L12 17.8L17.8 12L12 6.2Z" />
      </svg>
      <div className="jp-kintsugi-line flex-1" />
    </div>
  );
}

/**
 * Shared Traditional Japanese "Under Construction / In Training" Dojo Page
 * Used by upcoming Advanced Data Structures & Advanced Graph Algorithm routes.
 */
export function ComingSoonDojoPage({
  title,
  japaneseTitle,
  categoryLabel,
  description,
}: {
  title: string;
  japaneseTitle: string;
  categoryLabel: string;
  description: string;
}) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 text-slate-100 p-6 relative">
      <Link
        href="/"
        className="absolute top-6 left-6 md:top-8 md:left-8 inline-flex items-center gap-2.5 px-4 py-2 rounded-lg bg-slate-900/90 border border-[#d4a359]/25 text-slate-300 hover:text-[#e9c987] hover:border-[#d4a359]/60 transition-all text-sm"
      >
        <ArrowLeft size={16} />
        <span>Trở về Đạo Quán</span>
      </Link>

      <div className="jp-shoji-panel jp-bg-asanoha relative rounded-2xl p-10 md:p-12 flex flex-col items-center text-center max-w-lg w-full overflow-hidden">
        {/* Corner Kintsugi Brackets */}
        <span className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-[#d4a359]/60" />
        <span className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-[#d4a359]/60" />
        <span className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-[#d4a359]/60" />
        <span className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-[#d4a359]/60" />

        <div className="relative flex items-center justify-center mb-5">
          <EnsoCircle className="w-28 h-28" />
          <div className="absolute inset-0 flex items-center justify-center">
            <ToriiEmblem className="w-12 h-12" />
          </div>
        </div>

        <div className="flex items-center gap-2.5 mb-3">
          <HankoSeal kanji="修" title="Đang rèn luyện" size="sm" />
          <span className="text-xs uppercase tracking-[0.2em] text-[#d4a359] font-medium">
            {categoryLabel} · {japaneseTitle}
          </span>
        </div>

        <h1 className="text-3xl md:text-4xl font-bold mb-4 bg-linear-to-r from-[#f4ece0] via-[#e9c987] to-[#d4a359] bg-clip-text text-transparent">
          {title}
        </h1>

        <KintsugiDivider className="w-40 mb-5" />

        <p className="text-slate-300 leading-relaxed text-sm md:text-base mb-6">
          {description}
        </p>

        <span className="text-xs font-mono text-slate-400 px-3 py-1.5 rounded-full bg-slate-950/80 border border-[#3e312c]">
          Sắp khai mở trong bản cập nhật tới · 準備中
        </span>
      </div>
    </main>
  );
}
