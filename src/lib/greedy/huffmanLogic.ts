import {
  MemoryState,
  TreeNodeAuxiliary,
  TreeNodeData,
} from "@/lib/data-structures/types";
import { HUFFMAN_CODE_LINES } from "./huffmanCode";

export const HUFFMAN_MAX_LENGTH = 40;
export const HUFFMAN_MAX_DISTINCT = 10;
export const HUFFMAN_PRESETS = ["ABRACADABRA", "HUFFMAN", "MISSISSIPPI"] as const;

export type HuffmanPhase =
  | "COUNT_FREQ"
  | "BUILD_HEAP"
  | "EXTRACT_MIN"
  | "MERGE"
  | "GENERATE_CODES"
  | "ENCODE"
  | "DONE";

export interface HuffmanTreeNode {
  id: string;
  char: string | null;
  freq: number;
  order: number;
  left: HuffmanTreeNode | null;
  right: HuffmanTreeNode | null;
}

export interface HuffmanFrequencyItem {
  char: string;
  displayChar: string;
  freq: number;
}

export interface HuffmanQueueItem {
  id: string;
  label: string;
  char: string | null;
  freq: number;
  isLeaf: boolean;
  state: "DEFAULT" | "SELECTED" | "MERGED";
}

export interface HuffmanCodeEntry {
  char: string;
  displayChar: string;
  freq: number;
  code: string;
  bitLength: number;
  totalBits: number;
  isActive: boolean;
}

export interface HuffmanEncodedToken {
  index: number;
  char: string;
  displayChar: string;
  code: string;
}

export interface HuffmanStep {
  phase: HuffmanPhase;
  inputText: string;
  frequencies: HuffmanFrequencyItem[];
  priorityQueue: HuffmanQueueItem[];
  treeNodes: TreeNodeData[];
  codeTable: HuffmanCodeEntry[];
  encodedTokens: HuffmanEncodedToken[];
  encodedBits: string;
  decodedText: string;
  originalBits: number;
  huffmanBits: number;
  compressionRatio: number;
  weightedPathLength: number;
  activeChar: string | null;
  activePathBits: string;
  message: string;
  codeLine: number;
}

export interface HuffmanAnalysisResult {
  inputText: string;
  root: HuffmanTreeNode | null;
  codesMap: Record<string, string>;
  codeEntries: HuffmanCodeEntry[];
  encodedBits: string;
  decodedText: string;
  originalBits: number;
  huffmanBits: number;
  compressionRatio: number;
  weightedPathLength: number;
  prefixFree: boolean;
}

const MAX_CODE_LINE = HUFFMAN_CODE_LINES.length;

function clampCodeLine(line: number): number {
  return Math.max(1, Math.min(MAX_CODE_LINE, Math.trunc(line)));
}

export function formatHuffmanChar(ch: string): string {
  if (ch === " ") return "␣";
  if (ch === "\t") return "⇥";
  if (ch === "\n") return "↵";
  return ch;
}

export function validateHuffmanInput(raw: string): {
  sanitized: string;
  error: string | null;
} {
  const sanitized = raw.trim();
  const chars = Array.from(sanitized);

  if (chars.length === 0) {
    return {
      sanitized: "",
      error: "Vui lòng nhập chuỗi văn bản không rỗng (1–40 ký tự).",
    };
  }

  if (chars.length > HUFFMAN_MAX_LENGTH) {
    return {
      sanitized,
      error: `Chuỗi dài ${chars.length} ký tự — vượt giới hạn tối đa ${HUFFMAN_MAX_LENGTH} ký tự.`,
    };
  }

  const distinct = new Set(chars);
  if (distinct.size > HUFFMAN_MAX_DISTINCT) {
    return {
      sanitized,
      error: `Chuỗi có ${distinct.size} ký tự phân biệt — vui lòng dùng tối đa ${HUFFMAN_MAX_DISTINCT} ký tự phân biệt để cây Huffman hiển thị rõ ràng.`,
    };
  }

  return { sanitized, error: null };
}

function compareHuffmanNodes(a: HuffmanTreeNode, b: HuffmanTreeNode): number {
  return a.freq - b.freq || a.order - b.order;
}

function compareCharsDeterministic(a: string, b: string): number {
  const cpA = a.codePointAt(0) ?? 0;
  const cpB = b.codePointAt(0) ?? 0;
  return cpA - cpB;
}

function countFrequencies(text: string): HuffmanFrequencyItem[] {
  const counts = new Map<string, number>();
  for (const ch of Array.from(text)) {
    counts.set(ch, (counts.get(ch) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([char, freq]) => ({
      char,
      displayChar: formatHuffmanChar(char),
      freq,
    }))
    .sort((a, b) => a.freq - b.freq || compareCharsDeterministic(a.char, b.char));
}

function countLeaves(node: HuffmanTreeNode): number {
  if (!node.left && !node.right) return 1;
  return (
    (node.left ? countLeaves(node.left) : 0) +
    (node.right ? countLeaves(node.right) : 0)
  );
}

function serializeForestToTreeNodes(
  forestRoots: readonly HuffmanTreeNode[],
  stateOverrides: ReadonlyMap<string, MemoryState>,
  revealedCodes: ReadonlyMap<string, string>
): TreeNodeData[] {
  if (forestRoots.length === 0) return [];

  let totalLeaves = 0;
  for (const root of forestRoots) {
    totalLeaves += countLeaves(root);
  }

  const gap = forestRoots.length > 1 ? 0.55 : 0;
  const totalUnits = Math.max(
    0,
    totalLeaves - 1 + (forestRoots.length - 1) * gap
  );

  const unitToPercent = (unit: number): number => {
    if (totalUnits <= 0) return 50;
    return 7 + (unit / totalUnits) * 86;
  };

  let cursor = 0;
  const result: TreeNodeData[] = [];

  function layoutSubtree(
    node: HuffmanTreeNode,
    depth: number,
    edgeLabel: "0" | "1" | undefined
  ): number {
    let myX: number;
    if (!node.left && !node.right) {
      myX = unitToPercent(cursor);
      cursor += 1;
    } else {
      const leftX = node.left ? layoutSubtree(node.left, depth + 1, "0") : 50;
      const rightX = node.right ? layoutSubtree(node.right, depth + 1, "1") : 50;
      myX = (leftX + rightX) / 2;
    }

    const state = stateOverrides.get(node.id) ?? "DEFAULT";
    const assignedCode = revealedCodes.get(node.id);
    const displayValue =
      node.char !== null
        ? `${formatHuffmanChar(node.char)}:${node.freq}`
        : node.freq;

    const auxiliary: TreeNodeAuxiliary = {};
    if (edgeLabel !== undefined) {
      auxiliary.edgeLabel = edgeLabel;
    }
    if (assignedCode !== undefined) {
      auxiliary.range = assignedCode;
    }

    result.push({
      id: node.id,
      value: displayValue,
      state,
      x: myX,
      y: 28 + depth * 84,
      left: node.left ? node.left.id : null,
      right: node.right ? node.right.id : null,
      isVisible: true,
      auxiliary: Object.keys(auxiliary).length > 0 ? auxiliary : undefined,
    });

    return myX;
  }

  for (let i = 0; i < forestRoots.length; i++) {
    layoutSubtree(forestRoots[i], 0, undefined);
    if (i < forestRoots.length - 1) {
      cursor += gap;
    }
  }

  return result;
}

function serializeQueue(
  heap: readonly HuffmanTreeNode[],
  selectedIds: ReadonlySet<string>,
  mergedId: string | null
): HuffmanQueueItem[] {
  return heap.map((node) => {
    let state: "DEFAULT" | "SELECTED" | "MERGED" = "DEFAULT";
    if (mergedId === node.id) {
      state = "MERGED";
    } else if (selectedIds.has(node.id)) {
      state = "SELECTED";
    }
    return {
      id: node.id,
      label:
        node.char !== null
          ? `'${formatHuffmanChar(node.char)}'`
          : `∑${node.freq}`,
      char: node.char,
      freq: node.freq,
      isLeaf: node.char !== null,
      state,
    };
  });
}

function cloneTreeNodes(nodes: readonly TreeNodeData[]): TreeNodeData[] {
  return nodes.map((node) => ({
    ...node,
    children: node.children ? [...node.children] : undefined,
    auxiliary: node.auxiliary ? { ...node.auxiliary } : undefined,
  }));
}

function makeStep(params: {
  phase: HuffmanPhase;
  inputText: string;
  frequencies: readonly HuffmanFrequencyItem[];
  priorityQueue: readonly HuffmanQueueItem[];
  treeNodes: readonly TreeNodeData[];
  codeTable: readonly HuffmanCodeEntry[];
  encodedTokens: readonly HuffmanEncodedToken[];
  encodedBits: string;
  decodedText: string;
  originalBits: number;
  huffmanBits: number;
  compressionRatio: number;
  weightedPathLength: number;
  activeChar: string | null;
  activePathBits: string;
  message: string;
  codeLine: number;
}): HuffmanStep {
  return {
    phase: params.phase,
    inputText: params.inputText,
    frequencies: params.frequencies.map((f) => ({ ...f })),
    priorityQueue: params.priorityQueue.map((q) => ({ ...q })),
    treeNodes: cloneTreeNodes(params.treeNodes),
    codeTable: params.codeTable.map((entry) => ({ ...entry })),
    encodedTokens: params.encodedTokens.map((tok) => ({ ...tok })),
    encodedBits: params.encodedBits,
    decodedText: params.decodedText,
    originalBits: params.originalBits,
    huffmanBits: params.huffmanBits,
    compressionRatio: params.compressionRatio,
    weightedPathLength: params.weightedPathLength,
    activeChar: params.activeChar,
    activePathBits: params.activePathBits,
    message: params.message,
    codeLine: clampCodeLine(params.codeLine),
  };
}

export function isPrefixFree(codes: readonly string[]): boolean {
  for (let i = 0; i < codes.length; i++) {
    if (codes[i].length === 0) return false;
    for (let j = 0; j < codes.length; j++) {
      if (i !== j && codes[j].startsWith(codes[i])) {
        return false;
      }
    }
  }
  return true;
}

export function decodeHuffmanBits(
  encodedBits: string,
  root: HuffmanTreeNode | null
): string {
  if (!root || encodedBits.length === 0) return "";

  // Single unique character edge case: root itself is a leaf coded as "0"
  if (!root.left && !root.right) {
    if (root.char === null) return "";
    let decoded = "";
    for (const bit of encodedBits) {
      if (bit !== "0") {
        throw new Error(`Bit không hợp lệ "${bit}" khi giải mã cây đơn lá.`);
      }
      decoded += root.char;
    }
    return decoded;
  }

  let output = "";
  let current: HuffmanTreeNode = root;

  for (const bit of encodedBits) {
    if (bit === "0") {
      if (!current.left) {
        throw new Error("Luồng bit không khớp nhánh trái của cây Huffman.");
      }
      current = current.left;
    } else if (bit === "1") {
      if (!current.right) {
        throw new Error("Luồng bit không khớp nhánh phải của cây Huffman.");
      }
      current = current.right;
    } else {
      throw new Error(`Bit không hợp lệ "${bit}" trong chuỗi mã hóa.`);
    }

    if (!current.left && !current.right) {
      if (current.char === null) {
        throw new Error("Nút lá Huffman bị thiếu ký tự.");
      }
      output += current.char;
      current = root;
    }
  }

  if (current !== root) {
    throw new Error("Luồng bit kết thúc giữa chừng (chưa tới nút lá).");
  }

  return output;
}

export function buildHuffmanAnalysis(rawText: string): HuffmanAnalysisResult {
  const { sanitized, error } = validateHuffmanInput(rawText);
  if (error) {
    throw new Error(error);
  }

  const chars = Array.from(sanitized);
  const frequencies = countFrequencies(sanitized);
  let orderCounter = 0;

  const heap: HuffmanTreeNode[] = frequencies.map((item, idx) => ({
    id: `leaf-${idx}`,
    char: item.char,
    freq: item.freq,
    order: orderCounter++,
    left: null,
    right: null,
  }));
  heap.sort(compareHuffmanNodes);

  let mergeIdx = 1;
  while (heap.length > 1) {
    const left = heap.shift();
    const right = heap.shift();
    if (!left || !right) break;
    const parent: HuffmanTreeNode = {
      id: `merge-${mergeIdx++}`,
      char: null,
      freq: left.freq + right.freq,
      order: orderCounter++,
      left,
      right,
    };
    heap.push(parent);
    heap.sort(compareHuffmanNodes);
  }

  const root = heap[0] ?? null;
  const codesMap: Record<string, string> = {};
  const codeEntries: HuffmanCodeEntry[] = [];

  if (root) {
    if (!root.left && !root.right && root.char !== null) {
      codesMap[root.char] = "0";
      codeEntries.push({
        char: root.char,
        displayChar: formatHuffmanChar(root.char),
        freq: root.freq,
        code: "0",
        bitLength: 1,
        totalBits: root.freq,
        isActive: false,
      });
    } else {
      const dfs = (node: HuffmanTreeNode, prefix: string): void => {
        if (!node.left && !node.right && node.char !== null) {
          codesMap[node.char] = prefix;
          codeEntries.push({
            char: node.char,
            displayChar: formatHuffmanChar(node.char),
            freq: node.freq,
            code: prefix,
            bitLength: prefix.length,
            totalBits: node.freq * prefix.length,
            isActive: false,
          });
          return;
        }
        if (node.left) dfs(node.left, `${prefix}0`);
        if (node.right) dfs(node.right, `${prefix}1`);
      };
      dfs(root, "");
    }
  }

  const encodedBits = chars.map((ch) => codesMap[ch] ?? "").join("");
  const decodedText = decodeHuffmanBits(encodedBits, root);
  const originalBits = chars.length * 8;
  const huffmanBits = encodedBits.length;
  const weightedPathLength = codeEntries.reduce(
    (sum, entry) => sum + entry.totalBits,
    0
  );
  const compressionRatio =
    originalBits > 0 ? ((originalBits - huffmanBits) / originalBits) * 100 : 0;

  return {
    inputText: sanitized,
    root,
    codesMap,
    codeEntries,
    encodedBits,
    decodedText,
    originalBits,
    huffmanBits,
    compressionRatio,
    weightedPathLength,
    prefixFree: isPrefixFree(Object.values(codesMap)),
  };
}

export function* generateHuffmanSteps(rawText: string): Generator<HuffmanStep> {
  const { sanitized, error } = validateHuffmanInput(rawText);
  if (error) {
    throw new Error(error);
  }

  const chars = Array.from(sanitized);
  const originalBits = chars.length * 8;
  const frequencies = countFrequencies(sanitized);

  let orderCounter = 0;
  const heap: HuffmanTreeNode[] = frequencies.map((item, idx) => ({
    id: `leaf-${idx}`,
    char: item.char,
    freq: item.freq,
    order: orderCounter++,
    left: null,
    right: null,
  }));
  heap.sort(compareHuffmanNodes);

  const revealedCodes = new Map<string, string>();
  const codeTable: HuffmanCodeEntry[] = [];
  const freqSummary = frequencies
    .map((f) => `'${f.displayChar}':${f.freq}`)
    .join(", ");

  // Phase 1a: Count character frequencies
  yield makeStep({
    phase: "COUNT_FREQ",
    inputText: sanitized,
    frequencies,
    priorityQueue: [],
    treeNodes: [],
    codeTable: [],
    encodedTokens: [],
    encodedBits: "",
    decodedText: "",
    originalBits,
    huffmanBits: 0,
    compressionRatio: 0,
    weightedPathLength: 0,
    activeChar: null,
    activePathBits: "",
    message: `Giai đoạn 1 — Đếm tần suất ${chars.length} ký tự (${frequencies.length} ký tự phân biệt): ${freqSummary}.`,
    codeLine: 2,
  });

  // Phase 1b: Build Min-Heap of leaf nodes
  const leafHighlight = new Map<string, MemoryState>();
  for (const node of heap) {
    leafHighlight.set(node.id, "ACCESS");
  }
  yield makeStep({
    phase: "BUILD_HEAP",
    inputText: sanitized,
    frequencies,
    priorityQueue: serializeQueue(heap, new Set(), null),
    treeNodes: serializeForestToTreeNodes(heap, leafHighlight, revealedCodes),
    codeTable: [],
    encodedTokens: [],
    encodedBits: "",
    decodedText: "",
    originalBits,
    huffmanBits: 0,
    compressionRatio: 0,
    weightedPathLength: 0,
    activeChar: null,
    activePathBits: "",
    message: `Đưa ${heap.length} nút lá vào Hàng đợi ưu tiên Min-Heap (sắp xếp theo tần suất tăng dần).`,
    codeLine: 3,
  });

  // Phase 2: Iterative Merge from Min-Heap
  let mergeStepNum = 1;
  while (heap.length > 1) {
    const left = heap[0];
    const right = heap[1];
    const leftLabel =
      left.char !== null
        ? `'${formatHuffmanChar(left.char)}' (${left.freq})`
        : `∑${left.freq}`;
    const rightLabel =
      right.char !== null
        ? `'${formatHuffmanChar(right.char)}' (${right.freq})`
        : `∑${right.freq}`;

    // Step 2a: Highlight two minimum nodes being extracted
    const extractStates = new Map<string, MemoryState>();
    extractStates.set(left.id, "SELECTED");
    extractStates.set(right.id, "SELECTED");

    yield makeStep({
      phase: "EXTRACT_MIN",
      inputText: sanitized,
      frequencies,
      priorityQueue: serializeQueue(heap, new Set([left.id, right.id]), null),
      treeNodes: serializeForestToTreeNodes(heap, extractStates, revealedCodes),
      codeTable: [],
      encodedTokens: [],
      encodedBits: "",
      decodedText: "",
      originalBits,
      huffmanBits: 0,
      compressionRatio: 0,
      weightedPathLength: 0,
      activeChar: null,
      activePathBits: "",
      message: `Lần gộp #${mergeStepNum}: Rút 2 nút tần suất nhỏ nhất từ Min-Heap → trái = ${leftLabel}, phải = ${rightLabel}.`,
      codeLine: 5,
    });

    // Perform pop & merge
    heap.splice(0, 2);
    const parent: HuffmanTreeNode = {
      id: `merge-${mergeStepNum}`,
      char: null,
      freq: left.freq + right.freq,
      order: orderCounter++,
      left,
      right,
    };
    heap.push(parent);
    heap.sort(compareHuffmanNodes);

    const mergeStates = new Map<string, MemoryState>();
    mergeStates.set(parent.id, "FOUND");
    mergeStates.set(left.id, "SHIFTING");
    mergeStates.set(right.id, "SHIFTING");

    yield makeStep({
      phase: "MERGE",
      inputText: sanitized,
      frequencies,
      priorityQueue: serializeQueue(heap, new Set(), parent.id),
      treeNodes: serializeForestToTreeNodes(heap, mergeStates, revealedCodes),
      codeTable: [],
      encodedTokens: [],
      encodedBits: "",
      decodedText: "",
      originalBits,
      huffmanBits: 0,
      compressionRatio: 0,
      weightedPathLength: 0,
      activeChar: null,
      activePathBits: "",
      message: `Gộp ${leftLabel} (nhánh "0") + ${rightLabel} (nhánh "1") → nút cha ∑${parent.freq}, đẩy lại vào Min-Heap (còn ${heap.length} cây).`,
      codeLine: 8,
    });

    mergeStepNum += 1;
  }

  const root = heap[0];
  const rootStates = new Map<string, MemoryState>();
  rootStates.set(root.id, "FOUND");

  yield makeStep({
    phase: "MERGE",
    inputText: sanitized,
    frequencies,
    priorityQueue: serializeQueue(heap, new Set(), root.id),
    treeNodes: serializeForestToTreeNodes(heap, rootStates, revealedCodes),
    codeTable: [],
    encodedTokens: [],
    encodedBits: "",
    decodedText: "",
    originalBits,
    huffmanBits: 0,
    compressionRatio: 0,
    weightedPathLength: 0,
    activeChar: null,
    activePathBits: "",
    message:
      frequencies.length === 1
        ? `Min-Heap chỉ còn 1 nút lá duy nhất '${formatHuffmanChar(root.char ?? "")}' (tần suất ${root.freq}) — không cần gộp thêm.`
        : `Hoàn tất Giai đoạn 2! Chỉ còn 1 cây duy nhất với gốc tổng tần suất = ${root.freq}. Bắt đầu sinh mã tiền tố.`,
    codeLine: 10,
  });

  // Phase 3: Generate Prefix Binary Codes via DFS root-to-leaf
  const codesMap: Record<string, string> = {};

  if (!root.left && !root.right && root.char !== null) {
    const singleChar = root.char;
    const code = "0";
    codesMap[singleChar] = code;
    revealedCodes.set(root.id, code);
    codeTable.push({
      char: singleChar,
      displayChar: formatHuffmanChar(singleChar),
      freq: root.freq,
      code,
      bitLength: 1,
      totalBits: root.freq,
      isActive: true,
    });

    const singleState = new Map<string, MemoryState>();
    singleState.set(root.id, "FOUND");

    yield makeStep({
      phase: "GENERATE_CODES",
      inputText: sanitized,
      frequencies,
      priorityQueue: [],
      treeNodes: serializeForestToTreeNodes([root], singleState, revealedCodes),
      codeTable,
      encodedTokens: [],
      encodedBits: "",
      decodedText: "",
      originalBits,
      huffmanBits: 0,
      compressionRatio: 0,
      weightedPathLength: root.freq,
      activeChar: singleChar,
      activePathBits: code,
      message: `Trường hợp đặc biệt (1 ký tự duy nhất): gán mã nhị phân '${formatHuffmanChar(singleChar)}' → "${code}" (1 bit/ký tự).`,
      codeLine: 11,
    });

    codeTable[0].isActive = false;
  } else {
    const leafPaths: {
      node: HuffmanTreeNode;
      code: string;
      pathIds: string[];
    }[] = [];

    const collectLeafPaths = (
      node: HuffmanTreeNode,
      prefix: string,
      pathIds: string[]
    ): void => {
      const nextPath = [...pathIds, node.id];
      if (!node.left && !node.right && node.char !== null) {
        leafPaths.push({ node, code: prefix, pathIds: nextPath });
        return;
      }
      if (node.left) collectLeafPaths(node.left, `${prefix}0`, nextPath);
      if (node.right) collectLeafPaths(node.right, `${prefix}1`, nextPath);
    };
    collectLeafPaths(root, "", []);

    let runningWeightedPath = 0;
    for (const item of leafPaths) {
      const ch = item.node.char;
      if (ch === null) continue;

      codesMap[ch] = item.code;
      revealedCodes.set(item.node.id, item.code);

      for (const entry of codeTable) {
        entry.isActive = false;
      }
      const totalBits = item.node.freq * item.code.length;
      runningWeightedPath += totalBits;
      codeTable.push({
        char: ch,
        displayChar: formatHuffmanChar(ch),
        freq: item.node.freq,
        code: item.code,
        bitLength: item.code.length,
        totalBits,
        isActive: true,
      });

      const pathStates = new Map<string, MemoryState>();
      for (const pid of item.pathIds) {
        pathStates.set(pid, "SELECTED");
      }
      pathStates.set(item.node.id, "FOUND");

      yield makeStep({
        phase: "GENERATE_CODES",
        inputText: sanitized,
        frequencies,
        priorityQueue: [],
        treeNodes: serializeForestToTreeNodes([root], pathStates, revealedCodes),
        codeTable,
        encodedTokens: [],
        encodedBits: "",
        decodedText: "",
        originalBits,
        huffmanBits: 0,
        compressionRatio: 0,
        weightedPathLength: runningWeightedPath,
        activeChar: ch,
        activePathBits: item.code,
        message: `Duyệt từ gốc đến lá '${formatHuffmanChar(ch)}' (tần suất ${item.node.freq}) → mã tiền tố "${item.code}" (${item.code.length} bit, đóng góp ${totalBits} bit).`,
        codeLine: 12,
      });
    }

    for (const entry of codeTable) {
      entry.isActive = false;
    }
  }

  // Sort final code table cleanly: shorter codes first, then higher frequency
  codeTable.sort(
    (a, b) =>
      a.bitLength - b.bitLength ||
      b.freq - a.freq ||
      compareCharsDeterministic(a.char, b.char)
  );

  // Encode full input string
  const encodedTokens: HuffmanEncodedToken[] = chars.map((ch, index) => ({
    index,
    char: ch,
    displayChar: formatHuffmanChar(ch),
    code: codesMap[ch] ?? "0",
  }));
  const encodedBits = encodedTokens.map((t) => t.code).join("");
  const decodedText = decodeHuffmanBits(encodedBits, root);
  const huffmanBits = encodedBits.length;
  const weightedPathLength = codeTable.reduce((acc, e) => acc + e.totalBits, 0);
  const compressionRatio =
    originalBits > 0 ? ((originalBits - huffmanBits) / originalBits) * 100 : 0;

  const encodeStates = new Map<string, MemoryState>();
  const markLeaves = (node: HuffmanTreeNode, state: MemoryState): void => {
    if (!node.left && !node.right) {
      encodeStates.set(node.id, state);
      return;
    }
    if (node.left) markLeaves(node.left, state);
    if (node.right) markLeaves(node.right, state);
  };
  markLeaves(root, "SELECTED");

  yield makeStep({
    phase: "ENCODE",
    inputText: sanitized,
    frequencies,
    priorityQueue: [],
    treeNodes: serializeForestToTreeNodes([root], encodeStates, revealedCodes),
    codeTable,
    encodedTokens,
    encodedBits,
    decodedText,
    originalBits,
    huffmanBits,
    compressionRatio,
    weightedPathLength,
    activeChar: null,
    activePathBits: "",
    message: `Mã hóa chuỗi "${sanitized}" thành ${huffmanBits} bit (so với ${originalBits} bit ASCII 8-bit → tiết kiệm ${compressionRatio.toFixed(1)}%).`,
    codeLine: 13,
  });

  // Final DONE state
  const doneStates = new Map<string, MemoryState>();
  const markDoneLeaves = (node: HuffmanTreeNode): void => {
    if (!node.left && !node.right) {
      doneStates.set(node.id, "ACCESS");
      return;
    }
    if (node.left) markDoneLeaves(node.left);
    if (node.right) markDoneLeaves(node.right);
  };
  markDoneLeaves(root);

  yield makeStep({
    phase: "DONE",
    inputText: sanitized,
    frequencies,
    priorityQueue: [],
    treeNodes: serializeForestToTreeNodes([root], doneStates, revealedCodes),
    codeTable,
    encodedTokens,
    encodedBits,
    decodedText,
    originalBits,
    huffmanBits,
    compressionRatio,
    weightedPathLength,
    activeChar: null,
    activePathBits: "",
    message: `Hoàn tất nén Huffman không mất tin! ${originalBits} bit ASCII → ${huffmanBits} bit Huffman (tiết kiệm ${compressionRatio.toFixed(1)}%, Σf·l = ${weightedPathLength} bit, giải mã khớp 100%).`,
    codeLine: 14,
  });
}
