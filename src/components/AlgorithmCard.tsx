import Link from "next/link";
import { ArrowRight, Lock } from "lucide-react";
import { HankoSeal } from "@/components/JapaneseDecor";

interface AlgorithmCardProps {
  title: string;
  description: string;
  href: string;
  icon: React.ReactNode;
  isReady?: boolean;
  tags: string[];
  accentColor?: string;
}

export default function AlgorithmCard({
  title,
  description,
  href,
  icon,
  isReady = false,
  tags,
  accentColor = "text-[#d4a359]",
}: AlgorithmCardProps) {
  const cardClasses = `relative group block p-5 rounded-xl border transition-all duration-300 overflow-hidden ${
    isReady
      ? "jp-shoji-panel hover:border-[#d4a359]/65 hover:shadow-[0_14px_34px_rgba(201,59,50,0.14)] hover:-translate-y-1 cursor-pointer"
      : "bg-slate-900/65 border-slate-800/80 opacity-60 cursor-not-allowed"
  }`;

  const content = (
    <>
      {/* Subtle Asanoha lattice on hover for active cards */}
      {isReady && (
        <div
          aria-hidden="true"
          className="jp-bg-asanoha absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
        />
      )}

      {/* Kintsugi gold corner accents */}
      {isReady && (
        <>
          <span
            aria-hidden="true"
            className="absolute top-2 left-2 w-2.5 h-2.5 border-t border-l border-[#d4a359]/30 group-hover:border-[#e9c987]/85 transition-colors"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-2 right-2 w-2.5 h-2.5 border-b border-r border-[#d4a359]/30 group-hover:border-[#c93b32]/85 transition-colors"
          />
        </>
      )}

      <div className="relative z-10">
        <div className="flex justify-between items-start mb-4">
          <div
            className={`p-2.5 rounded-lg border transition-colors ${
              isReady
                ? `bg-slate-950/75 border-[#d4a359]/25 group-hover:border-[#d4a359]/55 ${accentColor}`
                : "bg-slate-950/60 border-slate-800 text-slate-500"
            }`}
          >
            {icon}
          </div>

          <div className="flex items-center gap-2">
            {isReady ? (
              <>
                <HankoSeal kanji="開" title="Đã khai mở" size="sm" />
                <ArrowRight
                  className="text-slate-500 group-hover:text-[#e9c987] group-hover:translate-x-0.5 transition-all"
                  size={17}
                />
              </>
            ) : (
              <>
                <HankoSeal kanji="封" title="Sắp ra mắt" size="sm" muted />
                <Lock className="text-slate-600" size={15} />
              </>
            )}
          </div>
        </div>

        <h3
          className={`text-lg font-bold mb-1.5 transition-colors ${
            isReady ? "text-[#f4ece0] group-hover:text-[#e9c987]" : "text-slate-400"
          }`}
        >
          {title}
        </h3>
        <p className="text-slate-400 text-sm mb-4 line-clamp-2 leading-relaxed">
          {description}
        </p>

        <div className="flex gap-1.5 flex-wrap">
          {tags.map((tag, index) => (
            <span
              key={index}
              className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                tag === "Coming Soon"
                  ? "bg-slate-950/80 border-slate-800 text-slate-500"
                  : isReady
                    ? "bg-slate-950/85 border-[#3e312c] text-[#cbbba6] group-hover:border-[#d4a359]/35"
                    : "bg-slate-950/60 border-slate-800 text-slate-500"
              }`}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </>
  );

  if (!isReady) {
    return (
      <div aria-disabled="true" className={cardClasses}>
        {content}
      </div>
    );
  }

  return (
    <Link href={href} className={cardClasses}>
      {content}
    </Link>
  );
}
