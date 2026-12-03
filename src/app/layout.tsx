import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Học Viện Giải Thuật · 演算法道場 | Algorithm Visualizer",
  description:
    "Nền tảng học tập và mô phỏng trực quan Cấu trúc dữ liệu & Giải thuật mang phong cách Mỹ thuật Nhật Bản cổ truyền thống (Wabi-Sabi & Urushi).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className="scroll-smooth">
      <body className="antialiased bg-slate-950 text-slate-100 selection:bg-[#c93b32]/40 selection:text-[#f4ece0]">
        {/* Top Kintsugi Gold Lacquer Hairline */}
        <div
          aria-hidden="true"
          className="fixed top-0 inset-x-0 h-[2px] z-50 pointer-events-none"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, rgba(201,59,50,0.75) 20%, rgba(212,163,89,0.95) 50%, rgba(201,59,50,0.75) 80%, transparent 100%)",
          }}
        />
        {children}
      </body>
    </html>
  );
}
