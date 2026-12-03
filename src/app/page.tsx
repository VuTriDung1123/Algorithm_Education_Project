import AlgorithmCard from "@/components/AlgorithmCard";
import {
  EnsoCircle,
  HankoSeal,
  KintsugiDivider,
  ToriiEmblem,
} from "@/components/JapaneseDecor";
import { algorithmCategories } from "@/lib/algorithmData";

export default function Home() {
  const totalItems = algorithmCategories.reduce((acc, cat) => acc + cat.items.length, 0);
  const readyItems = algorithmCategories.reduce(
    (acc, cat) => acc + cat.items.filter((i) => i.isReady).length,
    0
  );

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 px-4 py-8 md:px-10 md:py-12 relative">
      <div className="max-w-7xl mx-auto">
        {/* HERO SECTION — Traditional Edo Scroll & Torii Entrance */}
        <header className="relative mb-16 md:mb-20 pt-4 pb-10 px-6 md:px-12 rounded-2xl jp-shoji-panel jp-bg-asanoha overflow-hidden">
          {/* Four corner Kintsugi gold brackets */}
          <span
            aria-hidden="true"
            className="absolute top-3.5 left-3.5 w-5 h-5 border-t-2 border-l-2 border-[#d4a359]/60"
          />
          <span
            aria-hidden="true"
            className="absolute top-3.5 right-3.5 w-5 h-5 border-t-2 border-r-2 border-[#d4a359]/60"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-3.5 left-3.5 w-5 h-5 border-b-2 border-l-2 border-[#d4a359]/60"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-3.5 right-3.5 w-5 h-5 border-b-2 border-r-2 border-[#d4a359]/60"
          />

          {/* Decorative Vertical Calligraphy (Tategaki) on Desktop */}
          <div
            aria-hidden="true"
            className="hidden lg:flex flex-col items-center gap-3 absolute left-8 top-1/2 -translate-y-1/2 select-none"
          >
            <span className="jp-vertical-text font-serif text-lg tracking-[0.4em] text-[#d4a359]/50">
              演算法道場
            </span>
            <HankoSeal kanji="道" size="sm" />
          </div>

          <div
            aria-hidden="true"
            className="hidden lg:flex flex-col items-center gap-3 absolute right-8 top-1/2 -translate-y-1/2 select-none"
          >
            <span className="jp-vertical-text font-serif text-lg tracking-[0.4em] text-[#d4a359]/50">
              和敬清寂
            </span>
            <HankoSeal kanji="極" size="sm" />
          </div>

          <div className="relative z-10 flex flex-col items-center text-center max-w-3xl mx-auto">
            {/* Torii Gate framed by Enso Brush Circle */}
            <div className="relative flex items-center justify-center mb-4">
              <EnsoCircle className="w-28 h-28 md:w-32 md:h-32" />
              <div className="absolute inset-0 flex items-center justify-center">
                <ToriiEmblem className="w-14 h-14 md:w-16 md:h-16" />
              </div>
            </div>

            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-slate-950/85 border border-[#d4a359]/30 text-xs text-[#d6c8b6] font-mono mb-4">
              <HankoSeal kanji="極" title="Bản hoàn chỉnh" size="sm" />
              <span>v2.0 · Wabi-Sabi &amp; Urushi Edition</span>
            </div>

            <h1 className="text-4xl md:text-6xl font-bold bg-linear-to-r from-[#faf5ec] via-[#e9c987] to-[#d4a359] bg-clip-text text-transparent mb-3 leading-tight">
              Học Viện Giải Thuật
            </h1>
            <p className="font-serif text-sm md:text-base tracking-[0.28em] uppercase text-[#c93b32] mb-4">
              Algorithm Visualizer · 演算法
            </p>

            <p className="text-slate-300 text-base md:text-lg max-w-2xl mx-auto leading-relaxed mb-7">
              Không gian rèn luyện trực quan Cấu trúc Dữ liệu &amp; Giải thuật qua từng bước mô phỏng tĩnh tại, mã giả đồng bộ và chế độ thực hành tương tác.
            </p>

            {/* Dojo Readiness Metrics */}
            <div className="flex flex-wrap items-center justify-center gap-3 text-xs md:text-sm font-mono">
              <div className="px-4 py-2 rounded-lg bg-slate-950/80 border border-[#d4a359]/25 text-[#e9c987]">
                <span className="font-bold text-[#f4ece0]">{readyItems}</span> / {totalItems} bài mô phỏng sẵn sàng
              </div>
              <div className="px-4 py-2 rounded-lg bg-slate-950/80 border border-[#3e312c] text-slate-300">
                <span className="font-bold text-[#f4ece0]">{algorithmCategories.length}</span> chuyên đề cốt lõi
              </div>
            </div>
          </div>
        </header>

        {/* QUICK CATEGORY JUMP BAR — Traditional Kanji Numerals */}
        <nav
          aria-label="Danh mục giải thuật"
          className="mb-14 flex items-center gap-2.5 overflow-x-auto pb-2 custom-scrollbar"
        >
          {algorithmCategories.map((category) => {
            const catReady = category.items.filter((i) => i.isReady).length;
            return (
              <a
                key={category.id}
                href={`#${category.id}`}
                className="inline-flex items-center gap-2 shrink-0 px-3.5 py-2 rounded-lg bg-slate-900/90 border border-[#3e312c] hover:border-[#d4a359]/60 hover:bg-slate-800/80 text-xs md:text-sm text-slate-300 hover:text-[#e9c987] transition-all"
              >
                <span className="font-serif font-bold text-[#e05246]">
                  {category.kanjiNumeral}
                </span>
                <span>{category.title.split(" (")[0]}</span>
                <span className="text-[11px] font-mono text-slate-500">
                  ({catReady}/{category.items.length})
                </span>
              </a>
            );
          })}
        </nav>

        {/* MAIN CONTENT AREA */}
        <div className="space-y-20">
          {algorithmCategories.map((category) => {
            const catReady = category.items.filter((i) => i.isReady).length;

            return (
              <section key={category.id} id={category.id} className="scroll-mt-24">
                {/* Category Header — Shoji Sticky Ribbon */}
                <div className="sticky top-0 z-20 bg-slate-950/92 backdrop-blur-md pt-4 pb-4 mb-7 border-b border-[#d4a359]/25">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      {/* Traditional Kanji Numeral Seal Box */}
                      <div className="w-11 h-11 rounded-lg bg-slate-900 border border-[#d4a359]/40 flex items-center justify-center font-serif text-xl font-bold text-[#e9c987] shadow-inner shrink-0">
                        {category.kanjiNumeral}
                      </div>

                      <div className={`p-2.5 rounded-lg bg-slate-900 border border-[#3e312c] ${category.color}`}>
                        <category.icon size={22} />
                      </div>

                      <div>
                        <h2 className="text-xl md:text-2xl font-bold text-[#f4ece0]">
                          {category.title}
                        </h2>
                        <p className="text-xs font-serif tracking-[0.18em] text-[#d4a359]/80 mt-0.5">
                          {category.japaneseSubtitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-mono px-3 py-1.5 rounded-full bg-slate-900 border border-[#3e312c] text-slate-300">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          catReady > 0 ? "bg-[#5d8f6b]" : "bg-slate-600"
                        }`}
                      />
                      <span>
                        {catReady}/{category.items.length} khai mở
                      </span>
                    </div>
                  </div>
                </div>

                {/* Grid Items */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {category.items.map((algo, index) => (
                    <AlgorithmCard
                      key={`${category.id}-${algo.href}-${index}`}
                      title={algo.title}
                      description={algo.description}
                      href={algo.href}
                      icon={<category.icon size={20} />}
                      isReady={algo.isReady}
                      tags={algo.tags}
                      accentColor={category.color}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        {/* FOOTER — Wabi-Sabi Closing Scroll */}
        <footer className="mt-28 pt-8 pb-12 text-center space-y-5">
          <KintsugiDivider className="max-w-md mx-auto" />
          <div className="flex items-center justify-center gap-3 text-slate-400">
            <HankoSeal kanji="和" size="sm" />
            <p className="font-serif tracking-[0.22em] text-sm text-[#d4a359]/85">
              和敬清寂 · Hòa · Kính · Thanh · Tịch
            </p>
          </div>
          <p className="text-slate-500 text-xs font-mono">
            © 2026 Học Viện Giải Thuật (Algorithm Visualizer) · Built for Education.
          </p>
        </footer>
      </div>
    </main>
  );
}
