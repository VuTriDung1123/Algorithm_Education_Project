# ⛩️ Học Viện Giải Thuật · 演算法道場 (Algorithm Visualizer)

> **Nền tảng học tập & mô phỏng trực quan Cấu trúc Dữ liệu và Giải thuật** mang phong cách **Mỹ thuật Nhật Bản cổ truyền thống** (*Wabi-Sabi · Sơn mài Urushi · Vàng Kintsugi · Sóng Seigaiha · Hoa văn Asanoha · Triện đỏ Hanko*).

---

## ✨ Điểm Nổi Bật

- **Hoàn thiện 100% — 87/87 Mục Danh Mục (83 Trang Mô Phỏng Độc Lập) trên Toàn Bộ 9 Chuyên Đề:** Không còn mục *Coming Soon*; mọi cấu trúc dữ liệu và giải thuật từ cơ bản đến nâng cao đều có mô phỏng từng bước trực quan.
- **Mô phỏng từng bước trực quan & Mã giả đồng bộ:** Theo dõi chính xác từng thao tác trên mảng, cây tự cân bằng, cây đa khóa, đồ thị, luồng cực đại, bảng quy hoạch động, chuỗi và số học với dòng mã giả tô sáng theo thời gian thực.
- **Chế độ Thực hành Tương tác (Practice Mode):** Toàn bộ 11 thuật toán sắp xếp đều tích hợp chế độ luyện tập có chấm điểm, ẩn đáp án chống spoiler và phản hồi âm thanh Web Audio.
- **Giao diện Văn hóa Nhật Bản Cổ Truyền Thống:**
  - Bảng màu **Urushi (sơn mài đen ấm)**, **Washi (giấy ngà)**, **Kintsugi (vàng kim)** và **Shu-iro (đỏ son cổng Torii)**.
  - Họa tiết truyền thống **Seigaiha (青海波)**, **Asanoha (麻の葉)**, vòng mực thiền **Enso (円相)**, cổng **Torii (鳥居)**, con dấu triện **Hanko (印鑑)** và bộ chữ cổ điển `Shippori Mincho` kết hợp `Noto Serif` / `Be Vietnam Pro` / `JetBrains Mono`.
- **An toàn & Chuẩn Kỹ thuật:**
  - **0 lỗ hổng bảo mật** theo `npm audit` (Next.js `16.4.6`).
  - Bộ **Security HTTP Headers** chặt chẽ (`Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security`, `Referrer-Policy`, `Permissions-Policy`).
  - Kiểm tra biên đầu vào nghiêm ngặt (`Number.isSafeInteger`, `BigInt` chống tràn số, giới hạn độ dài / số bước / số node) chống crash và client-side DoS.
  - **0 lỗi TypeScript** (`tsc --noEmit`) và **0 lỗi / 0 cảnh báo ESLint** (`npm run lint`).

---

## 📚 Danh Mục Giải Thuật Đã Khai Mở (87/87 Mục — 100% Hoàn Thiện)

| Chuyên đề | Số mục | Danh mục đã khai mở |
| :--- | :---: | :--- |
| **壱 · Cấu trúc dữ liệu** | **25/25** | Array (Unsorted / Sorted / Prefix Sum), Dynamic Array (Vector), Linked List, Doubly Linked List, Stack, Queue (kèm `Front`), Deque (kèm `Peek Front` / `Peek Rear`), Binary Tree (Pre / In / Post / **Level-Order BFS**), BST (Insert / Search / Delete), AVL Tree (Insert / **Search** / **Delete** + xoay LL/RR/LR/RL), Red-Black Tree, Splay Tree, Treap, B-Tree, B+ Tree, Segment Tree, Fenwick Tree (BIT), Trie (Insert / Search / `startsWith` / **Delete + cắt nhánh rỗng**), Hash Table, Hash Map, Hash Set, Bloom Filter (16-bit, 3 hàm băm), Min Heap (kèm **Peek** & **Build Heap O(n)**), Max Heap (kèm **Peek** & **Build Heap O(n)**), Priority Queue (`Value` + `Priority` + FIFO tie-breaking) |
| **弐 · Sắp xếp (Sorting)** | **11/11** | Bubble Sort, Selection Sort, Insertion Sort, Merge Sort, Quick Sort, Heap Sort, Counting Sort, Radix Sort, Bucket Sort, Tim Sort, Shell Sort *(đầy đủ 6 ngôn ngữ minh họa + Practice Mode + chia sẻ URL `?arr=`)* |
| **参 · Tìm kiếm (Searching)** | **6/6** | Linear Search, Binary Search, Ternary Search, Interpolation Search, Jump Search, Exponential Search |
| **四 · Đồ thị (Graph)** | **14/14** | DFS, BFS, Dijkstra, Bellman-Ford *(preset chuẩn & chu trình âm)*, Floyd–Warshall *(tất cả cặp + phát hiện chu trình âm)*, A* Search *(lưới 2D + heuristic Manhattan/Euclidean)*, Kruskal MST, Prim MST, Topological Sort *(Kahn + phát hiện chu trình)*, Union-Find (DSU), Tarjan SCC, Kosaraju SCC, Edmonds–Karp Max Flow, Dinic Max Flow |
| **五 · Quy hoạch động (DP)** | **8/8** | Fibonacci DP, 0/1 Knapsack *(hỗ trợ `weight = 0`)*, Coin Change *(2 chế độ: **Min Coins** & **Count Ways**)*, LCS, LIS, Edit Distance, Matrix Chain Multiplication (MCM), Subset Sum *(truy vết nghiệm + tùy biến dữ liệu)* |
| **六 · Tham lam (Greedy)** | **5/5** | Activity Selection, Fractional Knapsack, Huffman Coding *(cây mã hóa + bảng bit + tỉ lệ nén)*, Job Scheduling with Deadlines, Interval Scheduling *(phân phòng tối thiểu)* |
| **七 · Chia để trị (D&C)** | **5/5** | Merge Sort, Quick Sort, Binary Search *(liên kết chuyên đề)*, Strassen Matrix Multiplication *(7 phép nhân M1–M7)*, Karatsuba Multiplication *(nhân số lớn 3 phép nhân đệ quy)* |
| **八 · Thuật toán Chuỗi (String)** | **7/7** | KMP *(mảng LPS)*, Rabin–Karp *(Rolling Hash + phát hiện spurious hit)*, Z-Algorithm *(Z-box `[L, R]`)*, Boyer–Moore *(Bad Character rule)*, Suffix Array *(tìm kiếm nhị phân + LCP Kasai)*, Suffix Tree *(nén cạnh hậu tố + tìm kiếm O(m))*, Aho–Corasick *(Trie + Failure Links + Output Links)* |
| **九 · Toán & Số học (Math)** | **6/6** | Euclidean Algorithm *(GCD + LCM + lát hình vuông hình học)*, Extended Euclidean *(hệ số Bézout + nghịch đảo modulo)*, Sieve of Eratosthenes *(lưới 2..N + tô màu theo ước nguyên tố)*, Fast Exponentiation *(nhị phân `BigInt`)*, Modular Exponentiation *(`a^b mod m` rút gọn liên tục)*, Chinese Remainder Theorem *(kiểm tra nguyên tố cùng nhau + bảng `M_i, y_i` + kiểm chứng)* |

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
│   │   ├── page.tsx              # Trang chủ Đạo Quán Giải Thuật (87/87 khai mở)
│   │   ├── data-structures/      # 25 trang Cấu trúc dữ liệu
│   │   ├── sorting/              # 11 trang Sắp xếp + Practice Mode
│   │   ├── search/               # 6 trang Tìm kiếm
│   │   ├── graph/                # 12 trang Thuật toán Đồ thị (+ DFS/BFS trong data-structures)
│   │   ├── dp/                   # 8 trang Quy hoạch động
│   │   ├── greedy/               # 5 trang Thuật toán Tham lam
│   │   ├── dc/                   # 2 trang Chia để trị chuyên sâu (Strassen, Karatsuba)
│   │   ├── string/               # 7 trang Thuật toán Chuỗi
│   │   └── math/                 # 6 trang Thuật toán Toán học & Số học
│   ├── components/
│   │   ├── AlgorithmCard.tsx     # Thẻ Shoji + triện đỏ Hanko + góc vàng Kintsugi
│   │   ├── JapaneseDecor.tsx     # SVG Torii, Enso, HankoSeal, KintsugiDivider
│   │   └── Visualization/        # Các bộ hiển thị Sorting, Array, LinkedList, Tree, MultiKeyTree, Graph, Search, DP
│   └── lib/
│       ├── algorithmData.ts      # Danh mục 9 chuyên đề (87/87 ready)
│       ├── sound.ts              # Bộ phát âm thanh Web Audio an toàn
│       ├── algorithms/           # Logic, inputUtils & codeSnippets (6 ngôn ngữ) cho Sorting
│       ├── data-structures/      # Types & logic/code cho 25 Cấu trúc dữ liệu
│       ├── search/               # Logic & code cho Searching, Graph & Dynamic Programming
│       ├── greedy/               # Logic & code cho Greedy
│       ├── dc/                   # Logic & code cho Divide & Conquer
│       ├── string/               # Logic & code cho String Algorithms
│       └── math/                 # Logic & code cho Math & Number Theory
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
