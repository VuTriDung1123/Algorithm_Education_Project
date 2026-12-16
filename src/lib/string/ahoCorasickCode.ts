// src/lib/string/ahoCorasickCode.ts

export type AhoCorasickCodeContext = "TRIE" | "FAIL" | "SCAN";

export const AHO_CORASICK_TRIE_LINES: readonly string[] = [
  "// Pha 1: Dựng Keyword Trie (goto = new Map())",
  "states ← [State(0, goto: new Map(), output: [])]",
  "for each pattern P in patterns:",
  "  u ← 0",
  "  for each char c in P:",
  "    if !states[u].goto.has(c):",
  "      v ← states.length; states.push(new State(v))",
  "      states[u].goto.set(c, v)",
  "    u ← states[u].goto.get(c)",
  "  states[u].output.push(P)  // Đánh dấu trạng thái nhận",
] as const;

export const AHO_CORASICK_FAIL_LINES: readonly string[] = [
  "// Pha 2: Xây Failure Links & Output Links bằng BFS",
  "fail[0] ← 0; queue ← []",
  "for each (c, v) in states[0].goto:",
  "  fail[v] ← 0; queue.push(v)",
  "while queue is not empty:",
  "  r ← queue.shift()",
  "  for each (c, u) in states[r].goto:",
  "    queue.push(u)",
  "    f ← fail[r]",
  "    while f ≠ 0 and !states[f].goto.has(c):",
  "      f ← fail[f]",
  "    fail[u] ← states[f].goto.get(c) ?? 0",
  "    output[u] ← output[u] ∪ output[fail[u]]  // Dict link",
] as const;

export const AHO_CORASICK_SCAN_LINES: readonly string[] = [
  "// Pha 3: Quét văn bản 1 lượt O(n + m + z)",
  "state ← 0; matches ← []",
  "for i ← 0 to |text| - 1:",
  "  c ← text[i]",
  "  while state ≠ 0 and !states[state].goto.has(c):",
  "    state ← fail[state]  // Nhảy theo Failure Link",
  "  if states[state].goto.has(c):",
  "    state ← states[state].goto.get(c)  // Theo Goto edge",
  "  for each pattern P in output[state]:",
  "    matches.push({ pattern: P, start: i - |P| + 1, end: i })",
  "return matches  // Không bao giờ quay lui trên text!",
] as const;

export const ahoCorasickSnippets: Record<AhoCorasickCodeContext, string> = {
  TRIE: AHO_CORASICK_TRIE_LINES.join("\n"),
  FAIL: AHO_CORASICK_FAIL_LINES.join("\n"),
  SCAN: AHO_CORASICK_SCAN_LINES.join("\n"),
};
