# ⛩️ Học Viện Giải Thuật · 演算法道場 (Algorithm Visualizer)

> **Nền tảng học tập & mô phỏng trực quan Cấu trúc Dữ liệu và Giải thuật** mang phong cách **Mỹ thuật Nhật Bản cổ truyền thống** (*Wabi-Sabi · Sơn mài Urushi · Vàng Kintsugi · Sóng Seigaiha · Hoa văn Asanoha · Triện đỏ Hanko*).

---

## ✨ Điểm Nổi Bật

- **Mô phỏng từng bước trực quan & Mã giả đồng bộ:** Theo dõi chính xác từng thao tác trên bộ nhớ, cây, đồ thị, bảng quy hoạch động với dòng mã giả (`pseudocode` / đa ngôn ngữ) được tô sáng khớp theo thời gian thực.
- **Chế độ Thực hành Tương tác (Practice Mode):** Toàn bộ 11 thuật toán sắp xếp đều tích hợp chế độ luyện tập có chấm điểm, ẩn đáp án chống spoiler và phản hồi âm thanh Web Audio.
- **Giao diện Văn hóa Nhật Bản Cổ Truyền Thống:**
  - Bảng màu **Urushi (sơn mài đen ấm)**, **Washi (giấy ngà)**, **Kintsugi (vàng kim)** và **Shu-iro (đỏ son cổng Torii)**.
  - Họa tiết truyền thống **Seigaiha (青海波)**, **Asanoha (麻の葉)**, vòng mực thiền **Enso (円相)**, cổng **Torii (鳥居)**, con dấu triện **Hanko (印鑑)** và bộ chữ cổ điển `Shippori Mincho` kết hợp `Noto Serif` / `Be Vietnam Pro` / `JetBrains Mono`.
- **An toàn & Chuẩn Kỹ thuật:**
  - **0 lỗ hổng bảo mật** theo `npm audit` (Next.js `16.4.6`).
  - Bộ **Security HTTP Headers** chặt chẽ (`Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security`, `Referrer-Policy`, `Permissions-Policy`).
  - Kiểm tra biên đầu vào nghiêm ngặt (`Number.isSafeInteger`, giới hạn độ dài / số bước / số node) chống crash và client-side DoS.
  - **0 lỗi TypeScript** (`tsc --noEmit`) và **0 lỗi / 0 cảnh báo ESLint** (`npm run lint`).

---

## 📚 Danh Mục Giải Thuật Hiện Có (54 Bài Mô Phỏng Sẵn Sàng)

| Chuyên đề | Danh mục đã khai mở |
| :--- | :--- |
| **壱 · Cấu trúc dữ liệu (18)** | Array (Unsorted / Sorted / Prefix Sum), Dynamic Array (Vector), Linked List, Doubly Linked List, Stack, Queue (kèm `Front`), Deque, Binary Tree (Pre/In/Post-Order), BST (Insert / Search / Delete), AVL Tree (LL/RR/LR/RL + chiều cao), Trie (Insert / Search / `startsWith`), Hash Table, Hash Map, Hash Set, Bloom Filter (16-bit, 3 hàm băm), Min Heap, Max Heap, Priority Queue (`Value` + `Priority` + FIFO tie-breaking) |
| **弐 · Sắp xếp (11)** | Bubble Sort, Selection Sort, Insertion Sort, Merge Sort, Quick Sort, Heap Sort, Counting Sort, Radix Sort, Bucket Sort, Tim Sort, Shell Sort *(đầy đủ 6 ngôn ngữ minh họa + Practice Mode + chia sẻ URL `?arr=`)* |
| **参 · Tìm kiếm (6)** | Linear Search, Binary Search, Ternary Search, Interpolation Search, Jump Search, Exponential Search |
| **四 · Đồ thị (8)** | DFS, BFS, Dijkstra, Bellman-Ford *(preset đồ thị chuẩn & chu trình âm)*, Kruskal MST *(minh họa phát hiện chu trình)*, Prim MST *(cảnh báo đồ thị không liên thông)*, Topological Sort *(Kahn + phát hiện chu trình)*, Union-Find (DSU — Union by Rank & Path Compression) |
| **五 · Quy hoạch động (8)** | Fibonacci DP, 0/1 Knapsack *(hỗ trợ cả `weight = 0`)*, Coin Change, LCS, LIS, Edit Distance, Matrix Chain Multiplication (MCM), Subset Sum *(có truy vết nghiệm `FOUND` + bộ điều khiển phát & tùy biến dữ liệu)* |
| **七 · Chia để trị (3 liên kết)** | Merge Sort, Quick Sort, Binary Search |

> **Lộ trình sắp khai mở (Coming Soon):** Red-Black Tree, Splay Tree, Treap, B-Tree, B+ Tree, Segment Tree, Fenwick Tree (BIT), Floyd–Warshall, A* Search, Tarjan SCC, Kosaraju SCC, Edmonds–Karp, Dinic, cùng các chuyên đề Greedy, String Matching (KMP, Rabin-Karp, Z-Algo, Boyer-Moore, Suffix Array/Tree, Aho-Corasick) và Toán rời rạc.

---

## 🛠️ Công Nghệ Sử Dụng

- **Framework:** [Next.js 16.4.6](https://nextjs.org/) (App Router) & [React 19](https://react.dev/)
- **Ngôn ngữ:** [TypeScript 5](https://www.typescriptlang.org/) (Strict mode)
- **Giao diện:** [Tailwind CSS v4](https://tailwindcss.com/), [Framer Motion 12](https://www.framer.com/motion/), [Lucide React](https://lucide.dev/)
- **Âm thanh:** Web Audio API ([src/lib/sound.ts](src/lib/sound.ts))

---

## 📁 Cấu Trúc Thư Mục

```text
algorithm-education-project/
├── next.config.ts                # Security headers & cấu hình Next.js 16
├── eslint.config.mjs             # Cấu hình ESLint 9 + Next Core Web Vitals
├── src/
│   ├── app/
│   │   ├── layout.tsx            # Typography Nhật Bản (Shippori Mincho / Noto Serif / Be Vietnam Pro / JetBrains Mono)
│   │   ├── globals.css           # Bảng màu Urushi/Washi/Kintsugi & họa tiết Seigaiha/Asanoha
│   │   ├── page.tsx              # Trang chủ Đạo Quán Giải Thuật
│   │   ├── data-structures/      # 25 trang Cấu trúc dữ liệu
│   │   ├── sorting/              # 11 trang Sắp xếp + Practice Mode
│   │   ├── search/               # 6 trang Tìm kiếm
│   │   ├── graph/                # 9 trang Thuật toán Đồ thị
│   │   └── dp/                   # 8 trang Quy hoạch động
│   ├── components/
│   │   ├── AlgorithmCard.tsx     # Thẻ Shoji + triện đỏ Hanko + góc vàng Kintsugi
│   │   ├── JapaneseDecor.tsx     # SVG Torii, Enso, HankoSeal, KintsugiDivider, ComingSoonDojoPage
│   │   └── Visualization/        # Các bộ hiển thị Sorting, Array, LinkedList, Tree, Graph, Search, DP
│   └── lib/
│       ├── algorithmData.ts      # Danh mục 9 chuyên đề & trạng thái khai mở
│       ├── sound.ts              # Bộ phát âm thanh Web Audio an toàn
│       ├── algorithms/           # Logic, inputUtils & codeSnippets (6 ngôn ngữ) cho Sorting
│       ├── data-structures/      # Types & logic/code cho 18+ Cấu trúc dữ liệu
│       └── search/               # Logic & code cho Searching, Graph & Dynamic Programming
└── README.md
```

---

## 🚀 Cài Đặt & Chạy Dự Án

### Yêu cầu môi trường
- **Node.js** `>= 20.x`
- **npm** `>= 10.x`

### Các lệnh phát triển

```bash
# 1. Cài đặt phụ thuộc
npm install

# 2. Chạy server phát triển (http://localhost:3000)
npm run dev

# 3. Kiểm tra kiểu TypeScript toàn dự án
npx tsc --noEmit

# 4. Kiểm tra ESLint toàn dự án
npm run lint

# 5. Build bản production
npm run build

# 6. Chạy bản production
npm run start
```

---

## 📜 Ghi Chú Học Thuật

Dự án được xây dựng phục vụ mục đích giáo dục và tự học Cấu trúc Dữ liệu & Giải thuật.

*和敬清寂 — Hòa · Kính · Thanh · Tịch*
