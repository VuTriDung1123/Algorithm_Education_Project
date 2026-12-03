import {
  Box,
  ArrowUpDown,
  Search,
  Share2,
  Layers,
  Zap,
  Scissors,
  Type,
  Calculator,
  LucideIcon,
} from "lucide-react";

export interface AlgorithmItem {
  title: string;
  description: string;
  href: string;
  tags: string[];
  isReady: boolean;
}

export interface AlgorithmCategory {
  id: string;
  title: string;
  kanjiNumeral: string;
  japaneseSubtitle: string;
  icon: LucideIcon;
  color: string;
  items: AlgorithmItem[];
}

export const algorithmCategories: AlgorithmCategory[] = [
  // I. CẤU TRÚC DỮ LIỆU
  {
    id: "data-structures",
    title: "Cấu trúc dữ liệu (Data Structures)",
    kanjiNumeral: "壱",
    japaneseSubtitle: "構造 · Kōzō",
    icon: Box,
    color: "text-[#7aa5d2]",
    items: [
      // 1. Cơ bản
      { title: "Array", description: "Mảng tĩnh cố định kích thước.", href: "/data-structures/array", tags: ["Basic"], isReady: true },
      { title: "Dynamic Array (Vector)", description: "Mảng có thể thay đổi kích thước.", href: "/data-structures/dynamic-array", tags: ["Basic"], isReady: true },
      { title: "Linked List", description: "Danh sách liên kết đơn.", href: "/data-structures/linked-list", tags: ["Basic"], isReady: true },
      { title: "Doubly Linked List", description: "Danh sách liên kết đôi.", href: "/data-structures/doubly-linked-list", tags: ["Basic"], isReady: true },
      { title: "Stack", description: "Ngăn xếp (LIFO).", href: "/data-structures/stack", tags: ["Basic"], isReady: true },
      { title: "Queue", description: "Hàng đợi (FIFO).", href: "/data-structures/queue", tags: ["Basic"], isReady: true },
      { title: "Deque", description: "Hàng đợi hai đầu.", href: "/data-structures/deque", tags: ["Basic"], isReady: true },
      // 2. Cây
      { title: "Binary Tree", description: "Cây nhị phân cơ bản.", href: "/data-structures/binary-tree", tags: ["Tree"], isReady: true },
      { title: "Binary Search Tree (BST)", description: "Cây tìm kiếm nhị phân.", href: "/data-structures/binary-search-tree", tags: ["Tree"], isReady: true },
      { title: "AVL Tree", description: "BST tự cân bằng.", href: "/data-structures/avl-tree", tags: ["Tree"], isReady: true },
      { title: "Red-Black Tree", description: "BST cân bằng (dùng nhiều trong thư viện).", href: "/data-structures/rbt", tags: ["Tree", "Coming Soon"], isReady: false },
      { title: "Splay Tree", description: "Cây tự điều chỉnh (mới truy cập đưa lên gốc).", href: "/data-structures/splay", tags: ["Tree", "Coming Soon"], isReady: false },
      { title: "Treap", description: "Kết hợp Tree và Heap.", href: "/data-structures/treap", tags: ["Tree", "Coming Soon"], isReady: false },
      { title: "B-Tree", description: "Cây đa phân (dùng cho Disk Storage).", href: "/data-structures/b-tree", tags: ["Tree", "Database", "Coming Soon"], isReady: false },
      { title: "B+ Tree", description: "Biến thể B-Tree tối ưu truy vấn khoảng.", href: "/data-structures/b-plus-tree", tags: ["Tree", "Database", "Coming Soon"], isReady: false },
      { title: "Segment Tree", description: "Truy vấn đoạn (RMQ, Sum).", href: "/data-structures/segment-tree", tags: ["Tree", "Advanced", "Coming Soon"], isReady: false },
      { title: "Fenwick Tree (BIT)", description: "Cây chỉ số nhị phân.", href: "/data-structures/fenwick", tags: ["Tree", "Advanced", "Coming Soon"], isReady: false },
      { title: "Trie (Prefix Tree)", description: "Cây tiền tố xử lý chuỗi.", href: "/data-structures/trie", tags: ["Tree", "String"], isReady: true },
      // 3. Hash / Set
      { title: "Hash Table", description: "Bảng băm (Key-Value).", href: "/data-structures/hash-table", tags: ["Hash"], isReady: true },
      { title: "Hash Set", description: "Tập hợp các phần tử duy nhất.", href: "/data-structures/hash-set", tags: ["Hash"], isReady: true },
      { title: "Hash Map", description: "Ánh xạ khóa - giá trị.", href: "/data-structures/hash-map", tags: ["Hash"], isReady: true },
      { title: "Bloom Filter", description: "Kiểm tra tồn tại xác suất (tiết kiệm nhớ).", href: "/data-structures/bloom-filter", tags: ["Hash", "Probabilistic"], isReady: true },
      // 4. Heap
      { title: "Min Heap", description: "Phần tử nhỏ nhất ở gốc.", href: "/data-structures/min-heap", tags: ["Heap"], isReady: true },
      { title: "Max Heap", description: "Phần tử lớn nhất ở gốc.", href: "/data-structures/max-heap", tags: ["Heap"], isReady: true },
      { title: "Priority Queue", description: "Hàng đợi ưu tiên.", href: "/data-structures/priority-queue", tags: ["Heap"], isReady: true },
    ],
  },

  // II. THUẬT TOÁN SẮP XẾP
  {
    id: "sorting",
    title: "Thuật toán Sắp xếp (Sorting)",
    kanjiNumeral: "弐",
    japaneseSubtitle: "整列 · Seiretsu",
    icon: ArrowUpDown,
    color: "text-[#7bb386]",
    items: [
      { title: "Bubble Sort", description: "Sắp xếp nổi bọt.", href: "/sorting/bubble", tags: ["O(n²)", "Simple"], isReady: true },
      { title: "Selection Sort", description: "Sắp xếp chọn.", href: "/sorting/selection", tags: ["O(n²)"], isReady: true },
      { title: "Insertion Sort", description: "Sắp xếp chèn.", href: "/sorting/insertion", tags: ["O(n²)"], isReady: true },
      { title: "Merge Sort", description: "Sắp xếp trộn (Chia để trị).", href: "/sorting/merge", tags: ["O(n log n)"], isReady: true },
      { title: "Quick Sort", description: "Sắp xếp nhanh (Phân hoạch).", href: "/sorting/quick", tags: ["O(n log n)"], isReady: true },
      { title: "Heap Sort", description: "Sắp xếp vun đống.", href: "/sorting/heap", tags: ["O(n log n)"], isReady: true },
      { title: "Counting Sort", description: "Đếm số lần xuất hiện.", href: "/sorting/counting", tags: ["Linear"], isReady: true },
      { title: "Radix Sort", description: "Sắp xếp theo cơ số.", href: "/sorting/radix", tags: ["Linear"], isReady: true },
      { title: "Bucket Sort", description: "Chia vào các xô (bucket).", href: "/sorting/bucket", tags: ["Distribution"], isReady: true },
      { title: "Tim Sort", description: "Lai giữa Merge & Insertion (Python/Java dùng).", href: "/sorting/tim", tags: ["Hybrid"], isReady: true },
      { title: "Shell Sort", description: "Cải tiến của Insertion Sort.", href: "/sorting/shell", tags: ["Gap"], isReady: true },
    ],
  },

  // III. THUẬT TOÁN TÌM KIẾM
  {
    id: "searching",
    title: "Thuật toán Tìm kiếm (Searching)",
    kanjiNumeral: "参",
    japaneseSubtitle: "探索 · Tansaku",
    icon: Search,
    color: "text-[#d98e9a]",
    items: [
      { title: "Linear Search", description: "Tìm kiếm tuần tự.", href: "/search/linear", tags: ["Basic"], isReady: true },
      { title: "Binary Search", description: "Tìm kiếm nhị phân (mảng đã sort).", href: "/search/binary", tags: ["O(log n)"], isReady: true },
      { title: "Ternary Search", description: "Tìm kiếm tam phân.", href: "/search/ternary", tags: ["O(log n)"], isReady: true },
      { title: "Interpolation Search", description: "Tìm kiếm nội suy.", href: "/search/interpolation", tags: ["Optimized"], isReady: true },
      { title: "Jump Search", description: "Nhảy từng bước căn bậc 2.", href: "/search/jump", tags: ["Block"], isReady: true },
      { title: "Exponential Search", description: "Tìm kiếm số mũ.", href: "/search/exponential", tags: ["Range"], isReady: true },
    ],
  },

  // IV. THUẬT TOÁN ĐỒ THỊ
  {
    id: "graph",
    title: "Thuật toán Đồ thị (Graph)",
    kanjiNumeral: "四",
    japaneseSubtitle: "図網 · Zumō",
    icon: Share2,
    color: "text-[#e05246]",
    items: [
      { title: "DFS", description: "Duyệt theo chiều sâu (Depth First Search).", href: "/data-structures/graph-traversal", tags: ["Traversal"], isReady: true },
      { title: "BFS", description: "Duyệt theo chiều rộng (Breadth First Search).", href: "/data-structures/graph-traversal", tags: ["Traversal"], isReady: true },
      { title: "Dijkstra", description: "Ngắn nhất từ 1 nguồn (không âm).", href: "/data-structures/dijkstra", tags: ["Shortest Path"], isReady: true },
      { title: "Bellman-Ford", description: "Ngắn nhất từ 1 nguồn (có âm).", href: "/graph/bellman-ford", tags: ["Shortest Path"], isReady: true },
      { title: "Floyd–Warshall", description: "Ngắn nhất giữa mọi cặp đỉnh.", href: "/graph/floyd", tags: ["All-pairs", "Coming Soon"], isReady: false },
      { title: "A* Search", description: "Tìm đường thông minh (Heuristic).", href: "/graph/a-star", tags: ["Pathfinding", "Coming Soon"], isReady: false },
      { title: "Kruskal", description: "Cây khung nhỏ nhất (Cạnh).", href: "/data-structures/mst-kruskal", tags: ["MST"], isReady: true },
      { title: "Prim", description: "Cây khung nhỏ nhất (Đỉnh).", href: "/graph/prim", tags: ["MST"], isReady: true },
      { title: "Topological Sort", description: "Sắp xếp tô-pô (DAG).", href: "/graph/topo", tags: ["DAG"], isReady: true },
      { title: "Union-Find (DSU)", description: "Cấu trúc dữ liệu các tập rời nhau.", href: "/data-structures/dsu", tags: ["Structure"], isReady: true },
      { title: "Tarjan", description: "Tìm thành phần liên thông mạnh (SCC).", href: "/graph/tarjan", tags: ["SCC", "Coming Soon"], isReady: false },
      { title: "Kosaraju", description: "Tìm SCC (Duyệt 2 lần DFS).", href: "/graph/kosaraju", tags: ["SCC", "Coming Soon"], isReady: false },
      { title: "Edmonds–Karp", description: "Luồng cực đại (Max Flow).", href: "/graph/edmonds-karp", tags: ["Flow", "Coming Soon"], isReady: false },
      { title: "Dinic", description: "Max Flow tối ưu hơn.", href: "/graph/dinic", tags: ["Flow", "Coming Soon"], isReady: false },
    ],
  },

  // V. QUY HOẠCH ĐỘNG
  {
    id: "dp",
    title: "Quy hoạch động (Dynamic Programming)",
    kanjiNumeral: "五",
    japaneseSubtitle: "動的 · Dōteki",
    icon: Layers,
    color: "text-[#e9c987]",
    items: [
      { title: "Fibonacci DP", description: "Ghi nhớ các số Fib đã tính.", href: "/dp/fibonacci", tags: ["Basic"], isReady: true },
      { title: "Knapsack Problem", description: "Bài toán cái túi (0/1).", href: "/dp/knapsack", tags: ["Classic"], isReady: true },
      { title: "Coin Change", description: "Đổi tiền (Số lượng ít nhất/Số cách).", href: "/dp/coin-change", tags: ["Classic"], isReady: true },
      { title: "LCS", description: "Chuỗi con chung dài nhất.", href: "/dp/lcs", tags: ["String"], isReady: true },
      { title: "LIS", description: "Dãy con tăng dài nhất.", href: "/dp/lis", tags: ["Sequence"], isReady: true },
      { title: "Edit Distance", description: "Khoảng cách chỉnh sửa chuỗi.", href: "/dp/edit-distance", tags: ["String"], isReady: true },
      { title: "Matrix Chain Multiplication", description: "Nhân chuỗi ma trận tối ưu.", href: "/dp/mcm", tags: ["Optimization"], isReady: true },
      { title: "Subset Sum", description: "Tổng tập con bằng K.", href: "/dp/subset-sum", tags: ["Decision"], isReady: true },
    ],
  },

  // VI. THAM LAM
  {
    id: "greedy",
    title: "Tham lam (Greedy)",
    kanjiNumeral: "六",
    japaneseSubtitle: "貪欲 · Don'yoku",
    icon: Zap,
    color: "text-[#e2a76f]",
    items: [
      { title: "Activity Selection", description: "Chọn nhiều hoạt động nhất.", href: "/greedy/activity", tags: ["Interval", "Coming Soon"], isReady: false },
      { title: "Fractional Knapsack", description: "Cái túi phân số (lấy 1 phần).", href: "/greedy/fractional-knapsack", tags: ["Classic", "Coming Soon"], isReady: false },
      { title: "Huffman Coding", description: "Nén dữ liệu không mất tin.", href: "/greedy/huffman", tags: ["Compression", "Coming Soon"], isReady: false },
      { title: "Job Scheduling", description: "Lên lịch công việc.", href: "/greedy/job-scheduling", tags: ["Scheduling", "Coming Soon"], isReady: false },
      { title: "Interval Scheduling", description: "Lên lịch khoảng.", href: "/greedy/interval", tags: ["Interval", "Coming Soon"], isReady: false },
    ],
  },

  // VII. CHIA ĐỂ TRỊ
  {
    id: "divide-conquer",
    title: "Chia để trị (Divide & Conquer)",
    kanjiNumeral: "七",
    japaneseSubtitle: "分割 · Bunkatsu",
    icon: Scissors,
    color: "text-[#77b6a8]",
    items: [
      { title: "Merge Sort", description: "Đã có trong phần Sorting.", href: "/sorting/merge", tags: ["Sort"], isReady: true },
      { title: "Quick Sort", description: "Đã có trong phần Sorting.", href: "/sorting/quick", tags: ["Sort"], isReady: true },
      { title: "Binary Search", description: "Đã có trong phần Searching.", href: "/search/binary", tags: ["Search"], isReady: true },
      { title: "Strassen Matrix", description: "Nhân ma trận nhanh.", href: "/dc/strassen", tags: ["Math", "Coming Soon"], isReady: false },
      { title: "Karatsuba", description: "Nhân số lớn nhanh.", href: "/dc/karatsuba", tags: ["Math", "Coming Soon"], isReady: false },
    ],
  },

  // VIII. THUẬT TOÁN CHUỖI
  {
    id: "string",
    title: "Thuật toán Chuỗi (String)",
    kanjiNumeral: "八",
    japaneseSubtitle: "文字 · Moji",
    icon: Type,
    color: "text-[#82b8c9]",
    items: [
      { title: "KMP Algorithm", description: "Tìm chuỗi mẫu (Prefix function).", href: "/string/kmp", tags: ["Pattern", "Coming Soon"], isReady: false },
      { title: "Rabin-Karp", description: "Rolling Hash.", href: "/string/rabin-karp", tags: ["Hash", "Coming Soon"], isReady: false },
      { title: "Z-Algorithm", description: "Z-array.", href: "/string/z-algo", tags: ["Pattern", "Coming Soon"], isReady: false },
      { title: "Boyer-Moore", description: "Tìm chuỗi nhảy cóc.", href: "/string/boyer-moore", tags: ["Pattern", "Coming Soon"], isReady: false },
      { title: "Suffix Array", description: "Mảng hậu tố.", href: "/string/suffix-array", tags: ["Advanced", "Coming Soon"], isReady: false },
      { title: "Suffix Tree", description: "Cây hậu tố.", href: "/string/suffix-tree", tags: ["Advanced", "Coming Soon"], isReady: false },
      { title: "Aho-Corasick", description: "Tìm nhiều mẫu cùng lúc.", href: "/string/aho-corasick", tags: ["Advanced", "Coming Soon"], isReady: false },
    ],
  },

  // IX. TOÁN & SỐ HỌC
  {
    id: "math",
    title: "Thuật toán Số / Toán rời rạc",
    kanjiNumeral: "九",
    japaneseSubtitle: "数理 · Sūri",
    icon: Calculator,
    color: "text-[#d96b63]",
    items: [
      { title: "Euclidean Algorithm", description: "Tìm ước chung lớn nhất (GCD).", href: "/math/gcd", tags: ["Number Theory", "Coming Soon"], isReady: false },
      { title: "Extended Euclidean", description: "Tìm nghịch đảo modulo.", href: "/math/extended-gcd", tags: ["Number Theory", "Coming Soon"], isReady: false },
      { title: "Sieve of Eratosthenes", description: "Sàng số nguyên tố.", href: "/math/sieve", tags: ["Primes", "Coming Soon"], isReady: false },
      { title: "Fast Exponentiation", description: "Lũy thừa nhanh (Binary Exponentiation).", href: "/math/fast-pow", tags: ["Math", "Coming Soon"], isReady: false },
      { title: "Modular Exponentiation", description: "Lũy thừa module.", href: "/math/mod-pow", tags: ["Math", "Coming Soon"], isReady: false },
      { title: "Chinese Remainder", description: "Định lý phần dư Trung Hoa.", href: "/math/crt", tags: ["Number Theory", "Coming Soon"], isReady: false },
    ],
  },
];
