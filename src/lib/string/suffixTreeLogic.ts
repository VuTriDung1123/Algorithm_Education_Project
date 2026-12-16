// src/lib/string/suffixTreeLogic.ts

import {
  MemoryState,
  TreeNodeAuxiliary,
  TreeNodeData,
} from "@/lib/data-structures/types";
import {
  SUFFIX_TREE_BUILD_LINES,
  SUFFIX_TREE_SEARCH_LINES,
  SuffixTreeCodeContext,
} from "./suffixTreeCode";

export const SUFFIX_SENTINEL = "$";
export const SUFFIX_TREE_MAX_LENGTH = 8;

export interface SuffixTreePreset {
  id: string;
  text: string;
  defaultQuery: string;
  suggestedQueries: readonly string[];
  description: string;
}

export const SUFFIX_TREE_PRESETS: readonly SuffixTreePreset[] = [
  {
    id: "banana",
    text: "BANANA",
    defaultQuery: "ANA",
    suggestedQueries: ["ANA", "NA", "BAN", "A", "NANB"],
    description: "Kinh điển: nhiều hậu tố lặp (ANA, NA) tạo tách cạnh rõ nét",
  },
  {
    id: "abab",
    text: "ABAB",
    defaultQuery: "AB",
    suggestedQueries: ["AB", "BA", "BAB", "ABA", "AA"],
    description: "Chuỗi tuần hoàn ngắn: cấu trúc nhánh nén gọn gàng",
  },
  {
    id: "missis",
    text: "MISSIS",
    defaultQuery: "IS",
    suggestedQueries: ["IS", "SS", "SIS", "MIS", "SI", "IM"],
    description: "Biến thể MISSISSIPPI thu gọn: nhiều nhánh tách S / IS",
  },
] as const;

export interface SuffixTreeInternalNode {
  id: string;
  edgeLabel: string;
  suffixIndex: number | null;
  internalOrder: number | null;
  children: Map<string, SuffixTreeInternalNode>;
}

export interface SuffixEdgeSplitInfo {
  parentId: string;
  splitNodeId: string;
  splitNodeLabel: string;
  originalEdge: string;
  sharedPrefix: string;
  oldRemainder: string;
  newRemainder: string;
  suffixIndex: number;
}

export type SuffixTreePhase =
  | "INIT"
  | "START_SUFFIX"
  | "TRAVERSE_EDGE"
  | "ADD_LEAF"
  | "SPLIT_EDGE"
  | "BUILD_DONE"
  | "SEARCH_START"
  | "SEARCH_EDGE"
  | "SEARCH_MISMATCH"
  | "SEARCH_COLLECT"
  | "SEARCH_DONE";

export interface SuffixTreeStep {
  mode: SuffixTreeCodeContext;
  phase: SuffixTreePhase;
  baseString: string;
  sentinelString: string;
  treeNodes: TreeNodeData[];
  nodeCount: number;
  leafCount: number;
  internalCount: number;
  splitCount: number;
  uncompressedTrieNodeCount: number;
  activeSuffixIndex: number | null;
  activeRemaining: string;
  lastSplit: SuffixEdgeSplitInfo | null;
  query: string;
  matchedQueryLength: number;
  mismatchQueryIndex: number | null;
  foundOccurrences: number[];
  message: string;
  codeContext: SuffixTreeCodeContext;
  codeLine: number;
}

export interface SuffixTreeBuildResult {
  baseString: string;
  sentinelString: string;
  root: SuffixTreeInternalNode;
  nodeCount: number;
  leafCount: number;
  internalCount: number;
  splitCount: number;
  uncompressedTrieNodeCount: number;
}

function clampCodeLine(context: SuffixTreeCodeContext, line: number): number {
  const maxLine =
    context === "BUILD"
      ? SUFFIX_TREE_BUILD_LINES.length
      : SUFFIX_TREE_SEARCH_LINES.length;
  return Math.max(1, Math.min(maxLine, Math.trunc(line)));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function compareKeysDeterministic(a: string, b: string): number {
  return (a.codePointAt(0) ?? 0) - (b.codePointAt(0) ?? 0);
}

export function validateSuffixBaseString(raw: string): {
  sanitized: string;
  error: string | null;
} {
  const sanitized = raw.trim();
  if (sanitized.length === 0) {
    return {
      sanitized: "",
      error: `Vui lòng nhập chuỗi S không rỗng (1–${SUFFIX_TREE_MAX_LENGTH} ký tự).`,
    };
  }
  if (/\s/.test(sanitized)) {
    return {
      sanitized,
      error: "Chuỗi S không được chứa khoảng trắng ở giữa.",
    };
  }
  if (sanitized.includes(SUFFIX_SENTINEL)) {
    return {
      sanitized,
      error: `Ký tự '${SUFFIX_SENTINEL}' được dành riêng làm sentinel kết thúc tự động.`,
    };
  }
  if (sanitized.length > SUFFIX_TREE_MAX_LENGTH) {
    return {
      sanitized,
      error: `Chuỗi S dài ${sanitized.length} ký tự — vượt giới hạn tối đa ${SUFFIX_TREE_MAX_LENGTH} ký tự để cây hiển thị rõ nét.`,
    };
  }
  return { sanitized, error: null };
}

export function validateSuffixQuery(raw: string): {
  sanitized: string;
  error: string | null;
} {
  const sanitized = raw.trim();
  if (sanitized.length === 0) {
    return {
      sanitized: "",
      error: "Vui lòng nhập chuỗi con P cần tìm (không rỗng).",
    };
  }
  if (/\s/.test(sanitized)) {
    return {
      sanitized,
      error: "Chuỗi con P không được chứa khoảng trắng.",
    };
  }
  if (sanitized.includes(SUFFIX_SENTINEL)) {
    return {
      sanitized,
      error: `Không dùng ký tự sentinel '${SUFFIX_SENTINEL}' trong chuỗi con cần tìm.`,
    };
  }
  if (sanitized.length > SUFFIX_TREE_MAX_LENGTH) {
    return {
      sanitized,
      error: `Chuỗi con P dài tối đa ${SUFFIX_TREE_MAX_LENGTH} ký tự.`,
    };
  }
  return { sanitized, error: null };
}

export function computeUncompressedSuffixTrieNodeCount(
  sentinelString: string
): number {
  interface NaiveTrieNode {
    children: Map<string, NaiveTrieNode>;
  }
  const root: NaiveTrieNode = { children: new Map() };
  let count = 1;
  for (let i = 0; i < sentinelString.length; i++) {
    let curr = root;
    for (let j = i; j < sentinelString.length; j++) {
      const ch = sentinelString[j];
      let next = curr.children.get(ch);
      if (!next) {
        next = { children: new Map() };
        curr.children.set(ch, next);
        count += 1;
      }
      curr = next;
    }
  }
  return count;
}

function getSortedChildren(
  node: SuffixTreeInternalNode
): SuffixTreeInternalNode[] {
  return Array.from(node.children.entries())
    .sort(([ka], [kb]) => compareKeysDeterministic(ka, kb))
    .map(([, child]) => child);
}

function countTreeStats(root: SuffixTreeInternalNode): {
  nodeCount: number;
  leafCount: number;
  internalCount: number;
} {
  let nodeCount = 0;
  let leafCount = 0;
  let internalCount = 0;

  const dfs = (node: SuffixTreeInternalNode): void => {
    nodeCount += 1;
    if (node.suffixIndex !== null) {
      leafCount += 1;
    } else {
      internalCount += 1;
    }
    for (const child of node.children.values()) {
      dfs(child);
    }
  };

  dfs(root);
  return { nodeCount, leafCount, internalCount };
}

function countLayoutLeaves(node: SuffixTreeInternalNode): number {
  if (node.children.size === 0) return 1;
  let sum = 0;
  for (const child of node.children.values()) {
    sum += countLayoutLeaves(child);
  }
  return sum;
}

export function serializeSuffixTree(
  root: SuffixTreeInternalNode,
  stateOverrides: ReadonlyMap<string, MemoryState>
): TreeNodeData[] {
  const totalLeaves = countLayoutLeaves(root);
  let leafCursor = 0;
  const result: TreeNodeData[] = [];

  const layout = (node: SuffixTreeInternalNode, depth: number): number => {
    const orderedChildren = getSortedChildren(node);
    let myX: number;
    const childIds: string[] = [];

    if (orderedChildren.length === 0) {
      myX =
        totalLeaves <= 1
          ? 50
          : round2(6 + (leafCursor / (totalLeaves - 1)) * 88);
      leafCursor += 1;
    } else {
      const childXs: number[] = [];
      for (const child of orderedChildren) {
        childIds.push(child.id);
        childXs.push(layout(child, depth + 1));
      }
      myX = round2((childXs[0] + childXs[childXs.length - 1]) / 2);
    }

    const isLeaf = node.suffixIndex !== null;
    const displayValue: number | string = isLeaf
      ? node.suffixIndex!
      : node.id === "st-root"
        ? "ROOT"
        : `I${node.internalOrder ?? 1}`;

    const auxiliary: TreeNodeAuxiliary = {};
    if (node.edgeLabel.length > 0) {
      auxiliary.edgeLabel = node.edgeLabel;
    }
    if (isLeaf && node.suffixIndex !== null) {
      auxiliary.isEnd = true;
      auxiliary.range = `S[${node.suffixIndex}..]`;
    }

    const nodeData: TreeNodeData = {
      id: node.id,
      value: displayValue,
      state: stateOverrides.get(node.id) ?? "DEFAULT",
      x: myX,
      y: 24 + depth * 96,
      children: childIds.length > 0 ? childIds : undefined,
      isVisible: true,
      auxiliary: Object.keys(auxiliary).length > 0 ? auxiliary : undefined,
    };

    result.push(nodeData);
    return myX;
  };

  layout(root, 0);
  return result;
}

function cloneTreeNodes(nodes: readonly TreeNodeData[]): TreeNodeData[] {
  return nodes.map((node) => ({
    ...node,
    children: node.children ? [...node.children] : undefined,
    auxiliary: node.auxiliary ? { ...node.auxiliary } : undefined,
  }));
}

function makeStep(params: {
  mode: SuffixTreeCodeContext;
  phase: SuffixTreePhase;
  baseString: string;
  sentinelString: string;
  root: SuffixTreeInternalNode;
  stateOverrides: ReadonlyMap<string, MemoryState>;
  splitCount: number;
  uncompressedTrieNodeCount: number;
  activeSuffixIndex: number | null;
  activeRemaining: string;
  lastSplit: SuffixEdgeSplitInfo | null;
  query: string;
  matchedQueryLength: number;
  mismatchQueryIndex: number | null;
  foundOccurrences: readonly number[];
  message: string;
  codeLine: number;
}): SuffixTreeStep {
  const stats = countTreeStats(params.root);
  const serialized = serializeSuffixTree(params.root, params.stateOverrides);
  return {
    mode: params.mode,
    phase: params.phase,
    baseString: params.baseString,
    sentinelString: params.sentinelString,
    treeNodes: cloneTreeNodes(serialized),
    nodeCount: stats.nodeCount,
    leafCount: stats.leafCount,
    internalCount: stats.internalCount,
    splitCount: params.splitCount,
    uncompressedTrieNodeCount: params.uncompressedTrieNodeCount,
    activeSuffixIndex: params.activeSuffixIndex,
    activeRemaining: params.activeRemaining,
    lastSplit: params.lastSplit ? { ...params.lastSplit } : null,
    query: params.query,
    matchedQueryLength: params.matchedQueryLength,
    mismatchQueryIndex: params.mismatchQueryIndex,
    foundOccurrences: [...params.foundOccurrences],
    message: params.message,
    codeContext: params.mode,
    codeLine: clampCodeLine(params.mode, params.codeLine),
  };
}

function longestCommonPrefixLen(a: string, b: string): number {
  const limit = Math.min(a.length, b.length);
  let k = 0;
  while (k < limit && a[k] === b[k]) {
    k += 1;
  }
  return k;
}

function collectSubtreeLeaves(
  startNode: SuffixTreeInternalNode
): { occurrences: number[]; leafIds: string[]; internalIds: string[] } {
  const occurrences: number[] = [];
  const leafIds: string[] = [];
  const internalIds: string[] = [];

  const dfs = (node: SuffixTreeInternalNode): void => {
    if (node.suffixIndex !== null) {
      occurrences.push(node.suffixIndex);
      leafIds.push(node.id);
      return;
    }
    if (node.id !== startNode.id) {
      internalIds.push(node.id);
    }
    for (const child of getSortedChildren(node)) {
      dfs(child);
    }
  };

  dfs(startNode);
  occurrences.sort((a, b) => a - b);
  return { occurrences, leafIds, internalIds };
}

export function buildSuffixTreeStructure(
  rawBase: string
): SuffixTreeBuildResult {
  const { sanitized, error } = validateSuffixBaseString(rawBase);
  if (error) {
    throw new Error(error);
  }

  const sentinelString = `${sanitized}${SUFFIX_SENTINEL}`;
  const uncompressedTrieNodeCount =
    computeUncompressedSuffixTrieNodeCount(sentinelString);

  const root: SuffixTreeInternalNode = {
    id: "st-root",
    edgeLabel: "",
    suffixIndex: null,
    internalOrder: null,
    children: new Map(),
  };

  let nextInternalOrder = 1;
  let splitCount = 0;

  for (let i = 0; i < sentinelString.length; i++) {
    let curr = root;
    let rem = sentinelString.slice(i);

    while (rem.length > 0) {
      const firstChar = rem[0];
      const child = curr.children.get(firstChar);

      if (!child) {
        const leaf: SuffixTreeInternalNode = {
          id: `st-leaf-${i}`,
          edgeLabel: rem,
          suffixIndex: i,
          internalOrder: null,
          children: new Map(),
        };
        curr.children.set(firstChar, leaf);
        break;
      }

      const edge = child.edgeLabel;
      const k = longestCommonPrefixLen(rem, edge);

      if (k === edge.length) {
        curr = child;
        rem = rem.slice(k);
      } else {
        const sharedPrefix = edge.slice(0, k);
        const oldRemainder = edge.slice(k);
        const newRemainder = rem.slice(k);

        const internalOrder = nextInternalOrder++;
        const splitNode: SuffixTreeInternalNode = {
          id: `st-int-${internalOrder}`,
          edgeLabel: sharedPrefix,
          suffixIndex: null,
          internalOrder,
          children: new Map(),
        };

        child.edgeLabel = oldRemainder;
        splitNode.children.set(oldRemainder[0], child);

        const newLeaf: SuffixTreeInternalNode = {
          id: `st-leaf-${i}`,
          edgeLabel: newRemainder,
          suffixIndex: i,
          internalOrder: null,
          children: new Map(),
        };
        splitNode.children.set(newRemainder[0], newLeaf);

        curr.children.set(sharedPrefix[0], splitNode);
        splitCount += 1;
        break;
      }
    }
  }

  const stats = countTreeStats(root);
  return {
    baseString: sanitized,
    sentinelString,
    root,
    nodeCount: stats.nodeCount,
    leafCount: stats.leafCount,
    internalCount: stats.internalCount,
    splitCount,
    uncompressedTrieNodeCount,
  };
}

export function traceSuffixToLeaf(
  root: SuffixTreeInternalNode,
  suffix: string
): number | null {
  let curr = root;
  let pos = 0;
  while (pos < suffix.length) {
    const child = curr.children.get(suffix[pos]);
    if (!child) return null;
    const edge = child.edgeLabel;
    if (!suffix.startsWith(edge, pos)) return null;
    pos += edge.length;
    curr = child;
  }
  return curr.suffixIndex;
}

export function searchSuffixTreeExact(
  root: SuffixTreeInternalNode,
  rawQuery: string
): number[] {
  const { sanitized, error } = validateSuffixQuery(rawQuery);
  if (error) {
    throw new Error(error);
  }

  let curr = root;
  let pos = 0;

  while (pos < sanitized.length) {
    const child = curr.children.get(sanitized[pos]);
    if (!child) return [];
    const edge = child.edgeLabel;
    let j = 0;
    while (j < edge.length && pos < sanitized.length) {
      if (sanitized[pos] !== edge[j]) {
        return [];
      }
      pos += 1;
      j += 1;
    }
    curr = child;
  }

  return collectSubtreeLeaves(curr).occurrences;
}

export function* generateSuffixTreeBuildSteps(
  rawBase: string
): Generator<SuffixTreeStep> {
  const { sanitized, error } = validateSuffixBaseString(rawBase);
  if (error) {
    throw new Error(error);
  }

  const sentinelString = `${sanitized}${SUFFIX_SENTINEL}`;
  const uncompressedTrieNodeCount =
    computeUncompressedSuffixTrieNodeCount(sentinelString);

  const root: SuffixTreeInternalNode = {
    id: "st-root",
    edgeLabel: "",
    suffixIndex: null,
    internalOrder: null,
    children: new Map(),
  };

  let nextInternalOrder = 1;
  let splitCount = 0;
  let lastSplit: SuffixEdgeSplitInfo | null = null;

  const initStates = new Map<string, MemoryState>([["st-root", "SELECTED"]]);
  yield makeStep({
    mode: "BUILD",
    phase: "INIT",
    baseString: sanitized,
    sentinelString,
    root,
    stateOverrides: initStates,
    splitCount,
    uncompressedTrieNodeCount,
    activeSuffixIndex: null,
    activeRemaining: "",
    lastSplit: null,
    query: "",
    matchedQueryLength: 0,
    mismatchQueryIndex: null,
    foundOccurrences: [],
    message: `Khởi tạo cây hậu tố nén cho T = "${sentinelString}" (|T| = ${sentinelString.length}, đã thêm sentinel '${SUFFIX_SENTINEL}' để mọi hậu tố kết thúc tại 1 lá duy nhất).`,
    codeLine: 3,
  });

  for (let i = 0; i < sentinelString.length; i++) {
    const fullSuffix = sentinelString.slice(i);
    let curr = root;
    let rem = fullSuffix;
    const pathIds: string[] = [root.id];

    const startStates = new Map<string, MemoryState>([["st-root", "SELECTED"]]);
    yield makeStep({
      mode: "BUILD",
      phase: "START_SUFFIX",
      baseString: sanitized,
      sentinelString,
      root,
      stateOverrides: startStates,
      splitCount,
      uncompressedTrieNodeCount,
      activeSuffixIndex: i,
      activeRemaining: rem,
      lastSplit,
      query: "",
      matchedQueryLength: 0,
      mismatchQueryIndex: null,
      foundOccurrences: [],
      message: `Hậu tố i = ${i}: chèn S[${i}..] = "${fullSuffix}" bắt đầu từ ROOT.`,
      codeLine: 5,
    });

    while (rem.length > 0) {
      const firstChar = rem[0];
      const child = curr.children.get(firstChar);

      if (!child) {
        const leaf: SuffixTreeInternalNode = {
          id: `st-leaf-${i}`,
          edgeLabel: rem,
          suffixIndex: i,
          internalOrder: null,
          children: new Map(),
        };
        curr.children.set(firstChar, leaf);

        const addStates = new Map<string, MemoryState>();
        for (const pid of pathIds) {
          addStates.set(pid, "ACCESS");
        }
        addStates.set(leaf.id, "FOUND");

        yield makeStep({
          mode: "BUILD",
          phase: "ADD_LEAF",
          baseString: sanitized,
          sentinelString,
          root,
          stateOverrides: addStates,
          splitCount,
          uncompressedTrieNodeCount,
          activeSuffixIndex: i,
          activeRemaining: rem,
          lastSplit,
          query: "",
          matchedQueryLength: 0,
          mismatchQueryIndex: null,
          foundOccurrences: [],
          message: `Không có nhánh bắt đầu bằng '${firstChar}' tại ${curr.id === "st-root" ? "ROOT" : `I${curr.internalOrder}`} → gắn ngay lá ${i} với cạnh nén "${rem}".`,
          codeLine: 9,
        });
        break;
      }

      const edge = child.edgeLabel;
      const k = longestCommonPrefixLen(rem, edge);

      if (k === edge.length) {
        pathIds.push(child.id);
        const nextRem = rem.slice(k);

        const traverseStates = new Map<string, MemoryState>();
        for (const pid of pathIds) {
          traverseStates.set(pid, "ACCESS");
        }
        traverseStates.set(child.id, "SELECTED");

        yield makeStep({
          mode: "BUILD",
          phase: "TRAVERSE_EDGE",
          baseString: sanitized,
          sentinelString,
          root,
          stateOverrides: traverseStates,
          splitCount,
          uncompressedTrieNodeCount,
          activeSuffixIndex: i,
          activeRemaining: nextRem,
          lastSplit,
          query: "",
          matchedQueryLength: 0,
          mismatchQueryIndex: null,
          foundOccurrences: [],
          message: `Khớp trọn cạnh "${edge}" (k = ${k}) → đi xuống nút I${child.internalOrder}, phần hậu tố còn lại "${nextRem}".`,
          codeLine: 12,
        });

        curr = child;
        rem = nextRem;
      } else {
        const sharedPrefix = edge.slice(0, k);
        const oldRemainder = edge.slice(k);
        const newRemainder = rem.slice(k);

        // Step 1: Show divergence point before splitting
        const preSplitStates = new Map<string, MemoryState>();
        for (const pid of pathIds) {
          preSplitStates.set(pid, "ACCESS");
        }
        preSplitStates.set(child.id, "SELECTED");

        yield makeStep({
          mode: "BUILD",
          phase: "TRAVERSE_EDGE",
          baseString: sanitized,
          sentinelString,
          root,
          stateOverrides: preSplitStates,
          splitCount,
          uncompressedTrieNodeCount,
          activeSuffixIndex: i,
          activeRemaining: rem,
          lastSplit,
          query: "",
          matchedQueryLength: 0,
          mismatchQueryIndex: null,
          foundOccurrences: [],
          message: `Hậu tố "${rem}" khớp ${k}/${edge.length} ký tự đầu ("${sharedPrefix}") với cạnh "${edge}" rồi phân nhánh ('${newRemainder[0]}' ≠ '${oldRemainder[0]}') → cần Tách cạnh!`,
          codeLine: 13,
        });

        // Step 2: Perform authentic edge split
        const internalOrder = nextInternalOrder++;
        const splitNode: SuffixTreeInternalNode = {
          id: `st-int-${internalOrder}`,
          edgeLabel: sharedPrefix,
          suffixIndex: null,
          internalOrder,
          children: new Map(),
        };

        child.edgeLabel = oldRemainder;
        splitNode.children.set(oldRemainder[0], child);

        const newLeaf: SuffixTreeInternalNode = {
          id: `st-leaf-${i}`,
          edgeLabel: newRemainder,
          suffixIndex: i,
          internalOrder: null,
          children: new Map(),
        };
        splitNode.children.set(newRemainder[0], newLeaf);

        curr.children.set(sharedPrefix[0], splitNode);
        splitCount += 1;

        lastSplit = {
          parentId: curr.id,
          splitNodeId: splitNode.id,
          splitNodeLabel: `I${internalOrder}`,
          originalEdge: edge,
          sharedPrefix,
          oldRemainder,
          newRemainder,
          suffixIndex: i,
        };

        const splitStates = new Map<string, MemoryState>();
        for (const pid of pathIds) {
          splitStates.set(pid, "ACCESS");
        }
        splitStates.set(splitNode.id, "SHIFTING");
        splitStates.set(child.id, "SELECTED");
        splitStates.set(newLeaf.id, "FOUND");

        yield makeStep({
          mode: "BUILD",
          phase: "SPLIT_EDGE",
          baseString: sanitized,
          sentinelString,
          root,
          stateOverrides: splitStates,
          splitCount,
          uncompressedTrieNodeCount,
          activeSuffixIndex: i,
          activeRemaining: newRemainder,
          lastSplit,
          query: "",
          matchedQueryLength: 0,
          mismatchQueryIndex: null,
          foundOccurrences: [],
          message: `Tách cạnh "${edge}" → "${sharedPrefix}" → nút nhánh I${internalOrder}, rẽ 2 cạnh "${oldRemainder}" (nhánh cũ) và "${newRemainder}" (lá ${i}).`,
          codeLine: 16,
        });
        break;
      }
    }
  }

  const finalStats = countTreeStats(root);
  const doneStates = new Map<string, MemoryState>();
  const markLeaves = (node: SuffixTreeInternalNode): void => {
    if (node.suffixIndex !== null) {
      doneStates.set(node.id, "ACCESS");
    }
    for (const child of node.children.values()) {
      markLeaves(child);
    }
  };
  markLeaves(root);

  yield makeStep({
    mode: "BUILD",
    phase: "BUILD_DONE",
    baseString: sanitized,
    sentinelString,
    root,
    stateOverrides: doneStates,
    splitCount,
    uncompressedTrieNodeCount,
    activeSuffixIndex: null,
    activeRemaining: "",
    lastSplit,
    query: "",
    matchedQueryLength: 0,
    mismatchQueryIndex: null,
    foundOccurrences: [],
    message: `Hoàn tất Suffix Tree cho "${sentinelString}"! Chỉ dùng ${finalStats.nodeCount} nút (≤ 2·${sentinelString.length} = ${2 * sentinelString.length}, nén từ ${uncompressedTrieNodeCount} nút của Suffix Trie thường) sau ${splitCount} lần tách cạnh.`,
    codeLine: 18,
  });
}

export function* generateSuffixTreeSearchSteps(
  rawBase: string,
  rawQuery: string
): Generator<SuffixTreeStep> {
  const built = buildSuffixTreeStructure(rawBase);
  const { sanitized: query, error } = validateSuffixQuery(rawQuery);
  if (error) {
    throw new Error(error);
  }

  const {
    baseString,
    sentinelString,
    root,
    splitCount,
    uncompressedTrieNodeCount,
  } = built;

  const startStates = new Map<string, MemoryState>([["st-root", "SELECTED"]]);
  yield makeStep({
    mode: "SEARCH",
    phase: "SEARCH_START",
    baseString,
    sentinelString,
    root,
    stateOverrides: startStates,
    splitCount,
    uncompressedTrieNodeCount,
    activeSuffixIndex: null,
    activeRemaining: query,
    lastSplit: null,
    query,
    matchedQueryLength: 0,
    mismatchQueryIndex: null,
    foundOccurrences: [],
    message: `Bắt đầu tìm chuỗi con P = "${query}" (|P| = ${query.length}) trong Suffix Tree của "${sentinelString}" từ ROOT.`,
    codeLine: 2,
  });

  let curr = root;
  let pos = 0;
  const pathIds: string[] = [root.id];

  while (pos < query.length) {
    const firstChar = query[pos];
    const child = curr.children.get(firstChar);

    if (!child) {
      const missStates = new Map<string, MemoryState>();
      for (const pid of pathIds) {
        missStates.set(pid, "ACCESS");
      }
      missStates.set(curr.id, "DELETED");

      yield makeStep({
        mode: "SEARCH",
        phase: "SEARCH_MISMATCH",
        baseString,
        sentinelString,
        root,
        stateOverrides: missStates,
        splitCount,
        uncompressedTrieNodeCount,
        activeSuffixIndex: null,
        activeRemaining: query.slice(pos),
        lastSplit: null,
        query,
        matchedQueryLength: pos,
        mismatchQueryIndex: pos,
        foundOccurrences: [],
        message: `Tại ${curr.id === "st-root" ? "ROOT" : `nút ${curr.suffixIndex !== null ? `lá ${curr.suffixIndex}` : `I${curr.internalOrder}`}`} không có cạnh bắt đầu bằng '${firstChar}' → P = "${query}" KHÔNG tồn tại trong "${baseString}".`,
        codeLine: 5,
      });
      return;
    }

    const edge = child.edgeLabel;
    let j = 0;
    const startPos = pos;

    while (j < edge.length && pos < query.length) {
      if (query[pos] !== edge[j]) {
        const missStates = new Map<string, MemoryState>();
        for (const pid of pathIds) {
          missStates.set(pid, "ACCESS");
        }
        missStates.set(child.id, "DELETED");

        yield makeStep({
          mode: "SEARCH",
          phase: "SEARCH_MISMATCH",
          baseString,
          sentinelString,
          root,
          stateOverrides: missStates,
          splitCount,
          uncompressedTrieNodeCount,
          activeSuffixIndex: null,
          activeRemaining: query.slice(pos),
          lastSplit: null,
          query,
          matchedQueryLength: pos,
          mismatchQueryIndex: pos,
          foundOccurrences: [],
          message: `Đối chiếu trên cạnh "${edge}": lệch tại ký tự P[${pos}] = '${query[pos]}' ≠ edge[${j}] = '${edge[j]}' → P = "${query}" KHÔNG xuất hiện trong "${baseString}".`,
          codeLine: 8,
        });
        return;
      }
      pos += 1;
      j += 1;
    }

    pathIds.push(child.id);
    curr = child;

    const matchedPortion = edge.slice(0, j);
    const edgeStates = new Map<string, MemoryState>();
    for (const pid of pathIds) {
      edgeStates.set(pid, "ACCESS");
    }
    edgeStates.set(curr.id, "SELECTED");

    const stoppedMidEdge = j < edge.length;
    yield makeStep({
      mode: "SEARCH",
      phase: "SEARCH_EDGE",
      baseString,
      sentinelString,
      root,
      stateOverrides: edgeStates,
      splitCount,
      uncompressedTrieNodeCount,
      activeSuffixIndex: null,
      activeRemaining: query.slice(pos),
      lastSplit: null,
      query,
      matchedQueryLength: pos,
      mismatchQueryIndex: null,
      foundOccurrences: [],
      message: stoppedMidEdge
        ? `Khớp đoạn đầu "${matchedPortion}" (P[${startPos}..${pos - 1}]) trên cạnh nén "${edge}" → đã đối chiếu hết toàn bộ P!`
        : `Khớp trọn cạnh "${edge}" (P[${startPos}..${pos - 1}]) → tiến xuống ${curr.suffixIndex !== null ? `lá ${curr.suffixIndex}` : `nút nhánh I${curr.internalOrder}`}.`,
      codeLine: 10,
    });
  }

  const { occurrences, leafIds, internalIds } = collectSubtreeLeaves(curr);

  const collectStates = new Map<string, MemoryState>();
  for (const pid of pathIds) {
    collectStates.set(pid, "ACCESS");
  }
  collectStates.set(curr.id, "SELECTED");
  for (const iid of internalIds) {
    collectStates.set(iid, "SHIFTING");
  }
  for (const lid of leafIds) {
    collectStates.set(lid, "FOUND");
  }

  yield makeStep({
    mode: "SEARCH",
    phase: "SEARCH_COLLECT",
    baseString,
    sentinelString,
    root,
    stateOverrides: collectStates,
    splitCount,
    uncompressedTrieNodeCount,
    activeSuffixIndex: null,
    activeRemaining: "",
    lastSplit: null,
    query,
    matchedQueryLength: query.length,
    mismatchQueryIndex: null,
    foundOccurrences: occurrences,
    message: `DFS thu thập toàn bộ ${occurrences.length} lá trong cây con gốc ${curr.suffixIndex !== null ? `lá ${curr.suffixIndex}` : `I${curr.internalOrder}`} → tìm thấy tại các chỉ số [${occurrences.join(", ")}].`,
    codeLine: 11,
  });

  const doneStates = new Map<string, MemoryState>();
  for (const pid of pathIds) {
    doneStates.set(pid, "ACCESS");
  }
  for (const lid of leafIds) {
    doneStates.set(lid, "FOUND");
  }

  yield makeStep({
    mode: "SEARCH",
    phase: "SEARCH_DONE",
    baseString,
    sentinelString,
    root,
    stateOverrides: doneStates,
    splitCount,
    uncompressedTrieNodeCount,
    activeSuffixIndex: null,
    activeRemaining: "",
    lastSplit: null,
    query,
    matchedQueryLength: query.length,
    mismatchQueryIndex: null,
    foundOccurrences: occurrences,
    message: `Hoàn tất tìm kiếm O(m + k)! Chuỗi con "${query}" xuất hiện ${occurrences.length} lần trong "${baseString}" tại các vị trí bắt đầu: [${occurrences.join(", ")}].`,
    codeLine: 12,
  });
}
