// src/lib/string/suffixTreeCode.ts

export type SuffixTreeCodeContext = "BUILD" | "SEARCH";

export const SUFFIX_TREE_BUILD_LINES: readonly string[] = [
  "function buildSuffixTree(S):",
  "  T ← S + '$'  // Thêm sentinel kết thúc duy nhất",
  "  root ← Node(edgeLabel: '')",
  "  for i ← 0 to |T| - 1:",
  "    curr ← root; rem ← T[i..|T|-1]",
  "    while rem ≠ '':",
  "      child ← curr.children.get(rem[0])",
  "      if child == null:",
  "        curr.children.set(rem[0], Leaf(rem, i)); break",
  "      k ← longestCommonPrefix(rem, child.edgeLabel)",
  "      if k == |child.edgeLabel|:",
  "        curr ← child; rem ← rem[k..]",
  "      else:  // Tách cạnh nén (Edge Splitting)",
  "        mid ← Node(edgeLabel: child.edgeLabel[0..k-1])",
  "        child.edgeLabel ← child.edgeLabel[k..]",
  "        mid.attach(child); mid.attach(Leaf(rem[k..], i))",
  "        curr.children.set(mid.edgeLabel[0], mid); break",
  "  return root  // Tổng số nút ≤ 2·|T| (nén từ O(n²))",
] as const;

export const SUFFIX_TREE_SEARCH_LINES: readonly string[] = [
  "function searchSubstring(root, P):",
  "  curr ← root; pos ← 0",
  "  while pos < |P|:",
  "    child ← curr.children.get(P[pos])",
  "    if child == null: return []  // Không có nhánh khớp",
  "    edge ← child.edgeLabel; j ← 0",
  "    while j < |edge| and pos < |P|:",
  "      if P[pos] ≠ edge[j]: return []  // Lệch ký tự trên cạnh",
  "      pos ← pos + 1; j ← j + 1",
  "    curr ← child  // Khớp cạnh nén, tiếp tục xuống",
  "  leaves ← collectAllLeaves(curr)  // DFS toàn cây con",
  "  return sort(leaves.map(l => l.suffixIndex))",
] as const;

export const suffixTreeSnippets: Record<SuffixTreeCodeContext, string> = {
  BUILD: SUFFIX_TREE_BUILD_LINES.join("\n"),
  SEARCH: SUFFIX_TREE_SEARCH_LINES.join("\n"),
};
