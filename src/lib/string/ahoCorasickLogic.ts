// src/lib/string/ahoCorasickLogic.ts

import {
  GraphEdgeData,
  GraphNodeAuxiliary,
  GraphNodeData,
  GraphStateData,
  MemoryState,
} from "@/lib/data-structures/types";
import {
  AHO_CORASICK_FAIL_LINES,
  AHO_CORASICK_SCAN_LINES,
  AHO_CORASICK_TRIE_LINES,
  AhoCorasickCodeContext,
} from "./ahoCorasickCode";

export const AC_MIN_PATTERNS = 2;
export const AC_MAX_PATTERNS = 5;
export const AC_MAX_PATTERN_LEN = 6;
export const AC_MAX_TEXT_LEN = 24;

export interface AhoCorasickPreset {
  id: string;
  label: string;
  patterns: readonly string[];
  text: string;
  description: string;
}

export const AHO_CORASICK_PRESETS: readonly AhoCorasickPreset[] = [
  {
    id: "ushers",
    label: "Kinh điển Aho-Corasick (1975)",
    patterns: ["he", "she", "his", "hers"],
    text: "ushers",
    description:
      "Ví dụ kinh điển: tại 'e' phát hiện đồng thời 'she' & 'he' qua Output Link, sau đó nhảy Failure Link she → he để khớp tiếp 'hers'!",
  },
  {
    id: "abccab",
    label: "Chồng lấn & Fail đa tầng",
    patterns: ["ab", "bc", "bab", "d"],
    text: "abccab",
    description:
      "Chồng lấn liên tiếp: sau khi khớp 'ab', nhảy Failure Link sang 'b' để nhận ngay 'bc' rồi tiếp tục quét không quay lui.",
  },
] as const;

export type AhoCorasickPhase =
  | "TRIE_INIT"
  | "TRIE_TRAVERSE"
  | "TRIE_ADD_NODE"
  | "TRIE_MARK_OUTPUT"
  | "FAIL_INIT"
  | "FAIL_COMPUTE"
  | "FAIL_DONE"
  | "SCAN_INIT"
  | "SCAN_FAIL_JUMP"
  | "SCAN_GOTO"
  | "SCAN_STAY_ROOT"
  | "SCAN_MATCH"
  | "DONE";

export interface ACStateTableRow {
  id: number;
  prefix: string;
  depth: number;
  gotoEntries: { char: string; target: number }[];
  fail: number | null;
  directOutputs: string[];
  output: string[];
  isActive: boolean;
  isFailTarget: boolean;
}

export interface ACMatchRecord {
  id: string;
  pattern: string;
  start: number;
  end: number;
  stateId: number;
  isNew: boolean;
}

export interface AhoCorasickStep {
  phase: AhoCorasickPhase;
  phaseNumber: 1 | 2 | 3;
  patterns: string[];
  text: string;
  graphState: GraphStateData;
  stateTable: ACStateTableRow[];
  bfsQueue: number[];
  activePatternIndex: number | null;
  activePatternCharIndex: number | null;
  activeStateId: number;
  activeTextIndex: number | null;
  matches: ACMatchRecord[];
  failJumpCount: number;
  gotoStepCount: number;
  message: string;
  codeContext: AhoCorasickCodeContext;
  codeLine: number;
}

interface ACInternalState {
  id: number;
  depth: number;
  prefix: string;
  parentId: number | null;
  incomingChar: string | null;
  goto: Map<string, number>;
  fail: number | null;
  directOutputs: string[];
  output: string[];
}

export interface AhoCorasickExactResult {
  patterns: string[];
  text: string;
  stateCount: number;
  failLinks: number[];
  outputs: string[][];
  matches: ACMatchRecord[];
}

function clampCodeLine(
  context: AhoCorasickCodeContext,
  line: number
): number {
  const maxLine =
    context === "TRIE"
      ? AHO_CORASICK_TRIE_LINES.length
      : context === "FAIL"
        ? AHO_CORASICK_FAIL_LINES.length
        : AHO_CORASICK_SCAN_LINES.length;
  return Math.max(1, Math.min(maxLine, Math.trunc(line)));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function parsePatternsInput(raw: string): string[] {
  const tokens = raw
    .split(/[,;\n\r\t\s]+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const token of tokens) {
    if (!seen.has(token)) {
      seen.add(token);
      unique.push(token);
    }
  }
  return unique;
}

export function validateAhoCorasickInput(
  rawPatterns: readonly string[],
  rawText: string
): { patterns: string[]; text: string; error: string | null } {
  const seen = new Set<string>();
  const patterns: string[] = [];

  for (const item of rawPatterns) {
    const cleaned = item.trim();
    if (cleaned.length === 0) continue;
    if (/\s/.test(cleaned)) {
      return {
        patterns: [],
        text: rawText.trim(),
        error: `Mẫu "${cleaned}" không được chứa khoảng trắng ở giữa.`,
      };
    }
    if (cleaned.length > AC_MAX_PATTERN_LEN) {
      return {
        patterns: [],
        text: rawText.trim(),
        error: `Mẫu "${cleaned}" dài ${cleaned.length} ký tự — vượt giới hạn tối đa ${AC_MAX_PATTERN_LEN} ký tự/mẫu.`,
      };
    }
    if (!seen.has(cleaned)) {
      seen.add(cleaned);
      patterns.push(cleaned);
    }
  }

  if (patterns.length < AC_MIN_PATTERNS) {
    return {
      patterns,
      text: rawText.trim(),
      error: `Vui lòng cung cấp ít nhất ${AC_MIN_PATTERNS} mẫu phân biệt (hiện có ${patterns.length}).`,
    };
  }
  if (patterns.length > AC_MAX_PATTERNS) {
    return {
      patterns,
      text: rawText.trim(),
      error: `Số lượng mẫu (${patterns.length}) vượt giới hạn tối đa ${AC_MAX_PATTERNS} mẫu để đồ thị Automaton hiển thị rõ ràng.`,
    };
  }

  const text = rawText.trim();
  if (text.length === 0) {
    return {
      patterns,
      text: "",
      error: `Vui lòng nhập văn bản cần quét (1–${AC_MAX_TEXT_LEN} ký tự).`,
    };
  }
  if (text.length > AC_MAX_TEXT_LEN) {
    return {
      patterns,
      text,
      error: `Văn bản dài ${text.length} ký tự — vượt giới hạn tối đa ${AC_MAX_TEXT_LEN} ký tự.`,
    };
  }

  return { patterns, text, error: null };
}

function createEmptyState(
  id: number,
  depth: number,
  prefix: string,
  parentId: number | null,
  incomingChar: string | null
): ACInternalState {
  return {
    id,
    depth,
    prefix,
    parentId,
    incomingChar,
    goto: new Map<string, number>(),
    fail: null,
    directOutputs: [],
    output: [],
  };
}

function precomputeTrieLayout(
  patterns: readonly string[]
): Map<number, { x: number; y: number }> {
  // Build deterministic full trie skeleton to anchor every state's (x, y) smoothly
  const skeleton: ACInternalState[] = [createEmptyState(0, 0, "", null, null)];
  let maxDepth = 0;

  for (const pattern of patterns) {
    let u = 0;
    for (let j = 0; j < pattern.length; j++) {
      const ch = pattern[j];
      let next = skeleton[u].goto.get(ch);
      if (next === undefined) {
        next = skeleton.length;
        const depth = skeleton[u].depth + 1;
        skeleton.push(
          createEmptyState(next, depth, skeleton[u].prefix + ch, u, ch)
        );
        skeleton[u].goto.set(ch, next);
        if (depth > maxDepth) maxDepth = depth;
      }
      u = next;
    }
  }

  // Count leaves in trie skeleton (for left-to-right vertical spread)
  const countLeaves = (stateId: number): number => {
    const st = skeleton[stateId];
    if (st.goto.size === 0) return 1;
    let total = 0;
    for (const childId of st.goto.values()) {
      total += countLeaves(childId);
    }
    return total;
  };

  const totalLeaves = Math.max(1, countLeaves(0));
  let leafCursor = 0;
  const coords = new Map<number, { x: number; y: number }>();

  const depthToX = (depth: number): number => {
    if (maxDepth === 0) return 50;
    if (maxDepth === 1) return depth === 0 ? 22 : 78;
    return round2(9 + (depth / maxDepth) * 82);
  };

  const assignCoords = (stateId: number): number => {
    const st = skeleton[stateId];
    const children = Array.from(st.goto.values());
    let myY: number;

    if (children.length === 0) {
      myY =
        totalLeaves <= 1
          ? 50
          : round2(15 + (leafCursor / (totalLeaves - 1)) * 70);
      leafCursor += 1;
    } else {
      const childYs: number[] = [];
      for (const childId of children) {
        childYs.push(assignCoords(childId));
      }
      myY = round2((childYs[0] + childYs[childYs.length - 1]) / 2);
    }

    coords.set(stateId, { x: depthToX(st.depth), y: myY });
    return myY;
  };

  assignCoords(0);
  return coords;
}

function buildGraphStateSnapshot(
  states: readonly ACInternalState[],
  layoutCoords: ReadonlyMap<number, { x: number; y: number }>,
  nodeStateOverrides: ReadonlyMap<number, MemoryState>,
  activeGotoEdge: { from: number; to: number; state: MemoryState } | null,
  activeFailEdge: { from: number; to: number; state: MemoryState } | null
): GraphStateData {
  const nodes: GraphNodeData[] = [];
  const edges: GraphEdgeData[] = [];

  for (const st of states) {
    const pos = layoutCoords.get(st.id) ?? { x: 50, y: 50 };
    const auxiliary: GraphNodeAuxiliary = {
      subLabel: st.id === 0 ? "ε" : st.prefix,
    };

    if (st.output.length > 0) {
      auxiliary.badge = `✓ ${st.output.join(",")}`;
    }

    const stateOverride = nodeStateOverrides.get(st.id);
    const visualState: MemoryState =
      stateOverride ?? (st.output.length > 0 ? "ACCESS" : "DEFAULT");

    nodes.push({
      id: `ac-${st.id}`,
      value: st.id,
      x: pos.x,
      y: pos.y,
      state: visualState,
      auxiliary,
    });

    // Solid Goto edges
    for (const [ch, targetId] of st.goto.entries()) {
      const isActiveGoto =
        activeGotoEdge !== null &&
        activeGotoEdge.from === st.id &&
        activeGotoEdge.to === targetId;

      edges.push({
        id: `goto-${st.id}-${targetId}-${ch}`,
        source: `ac-${st.id}`,
        target: `ac-${targetId}`,
        isDirected: true,
        state: isActiveGoto ? activeGotoEdge.state : "DEFAULT",
        auxiliary: {
          kind: "GOTO",
          label: ch,
        },
      });
    }

    // Dashed Failure Link edges (u > 0 once computed in Phase 2)
    if (st.id > 0 && st.fail !== null) {
      const failTarget = st.fail;
      const isActiveFail =
        activeFailEdge !== null &&
        activeFailEdge.from === st.id &&
        activeFailEdge.to === failTarget;

      edges.push({
        id: `fail-${st.id}-${failTarget}`,
        source: `ac-${st.id}`,
        target: `ac-${failTarget}`,
        isDirected: true,
        state: isActiveFail ? activeFailEdge.state : "DELETED",
        auxiliary: {
          kind: "FAIL",
          isRootFail: failTarget === 0,
          label: isActiveFail ? "fail" : undefined,
        },
      });
    }
  }

  return { nodes, edges };
}

function buildStateTableSnapshot(
  states: readonly ACInternalState[],
  activeStateId: number,
  failTargetId: number | null
): ACStateTableRow[] {
  return states.map((st) => ({
    id: st.id,
    prefix: st.prefix,
    depth: st.depth,
    gotoEntries: Array.from(st.goto.entries()).map(([char, target]) => ({
      char,
      target,
    })),
    fail: st.fail,
    directOutputs: [...st.directOutputs],
    output: [...st.output],
    isActive: st.id === activeStateId,
    isFailTarget: failTargetId !== null && st.id === failTargetId,
  }));
}

function mergeUniqueStrings(
  base: readonly string[],
  extra: readonly string[]
): string[] {
  const seen = new Set<string>(base);
  const merged = [...base];
  for (const item of extra) {
    if (!seen.has(item)) {
      seen.add(item);
      merged.push(item);
    }
  }
  return merged;
}

function cloneStepGraph(graph: GraphStateData): GraphStateData {
  return {
    nodes: graph.nodes.map((node) => ({
      ...node,
      auxiliary: node.auxiliary ? { ...node.auxiliary } : undefined,
    })),
    edges: graph.edges.map((edge) => ({
      ...edge,
      auxiliary: edge.auxiliary ? { ...edge.auxiliary } : undefined,
    })),
  };
}

function makeStep(params: {
  phase: AhoCorasickPhase;
  phaseNumber: 1 | 2 | 3;
  patterns: readonly string[];
  text: string;
  states: readonly ACInternalState[];
  layoutCoords: ReadonlyMap<number, { x: number; y: number }>;
  nodeStateOverrides: ReadonlyMap<number, MemoryState>;
  activeGotoEdge: { from: number; to: number; state: MemoryState } | null;
  activeFailEdge: { from: number; to: number; state: MemoryState } | null;
  failTargetId: number | null;
  bfsQueue: readonly number[];
  activePatternIndex: number | null;
  activePatternCharIndex: number | null;
  activeStateId: number;
  activeTextIndex: number | null;
  matches: readonly ACMatchRecord[];
  newMatchIds: ReadonlySet<string>;
  failJumpCount: number;
  gotoStepCount: number;
  message: string;
  codeContext: AhoCorasickCodeContext;
  codeLine: number;
}): AhoCorasickStep {
  const graph = buildGraphStateSnapshot(
    params.states,
    params.layoutCoords,
    params.nodeStateOverrides,
    params.activeGotoEdge,
    params.activeFailEdge
  );
  const table = buildStateTableSnapshot(
    params.states,
    params.activeStateId,
    params.failTargetId
  );

  return {
    phase: params.phase,
    phaseNumber: params.phaseNumber,
    patterns: [...params.patterns],
    text: params.text,
    graphState: cloneStepGraph(graph),
    stateTable: table,
    bfsQueue: [...params.bfsQueue],
    activePatternIndex: params.activePatternIndex,
    activePatternCharIndex: params.activePatternCharIndex,
    activeStateId: params.activeStateId,
    activeTextIndex: params.activeTextIndex,
    matches: params.matches.map((m) => ({
      ...m,
      isNew: params.newMatchIds.has(m.id),
    })),
    failJumpCount: params.failJumpCount,
    gotoStepCount: params.gotoStepCount,
    message: params.message,
    codeContext: params.codeContext,
    codeLine: clampCodeLine(params.codeContext, params.codeLine),
  };
}

export function runAhoCorasickExact(
  rawPatterns: readonly string[],
  rawText: string
): AhoCorasickExactResult {
  const { patterns, text, error } = validateAhoCorasickInput(
    rawPatterns,
    rawText
  );
  if (error) {
    throw new Error(error);
  }

  // Phase 1: Build Keyword Trie using Map<string, number>
  const states: ACInternalState[] = [createEmptyState(0, 0, "", null, null)];
  for (const pattern of patterns) {
    let u = 0;
    for (let j = 0; j < pattern.length; j++) {
      const ch = pattern[j];
      let next = states[u].goto.get(ch);
      if (next === undefined) {
        next = states.length;
        states.push(
          createEmptyState(next, states[u].depth + 1, states[u].prefix + ch, u, ch)
        );
        states[u].goto.set(ch, next);
      }
      u = next;
    }
    states[u].directOutputs.push(pattern);
    states[u].output = mergeUniqueStrings(states[u].output, [pattern]);
  }

  // Phase 2: Build Failure Links & Output Links via BFS
  states[0].fail = 0;
  const queue: number[] = [];
  for (const childId of states[0].goto.values()) {
    states[childId].fail = 0;
    queue.push(childId);
  }

  while (queue.length > 0) {
    const r = queue.shift()!;
    for (const [ch, u] of states[r].goto.entries()) {
      queue.push(u);
      let f = states[r].fail ?? 0;
      while (f !== 0 && !states[f].goto.has(ch)) {
        f = states[f].fail ?? 0;
      }
      const target = states[f].goto.get(ch) ?? 0;
      states[u].fail = target;
      states[u].output = mergeUniqueStrings(
        states[u].output,
        states[target].output
      );
    }
  }

  // Phase 3: Single-Pass Text Scan O(n + m + z)
  const matches: ACMatchRecord[] = [];
  let state = 0;
  let matchCounter = 0;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    while (state !== 0 && !states[state].goto.has(ch)) {
      state = states[state].fail ?? 0;
    }
    const nextState = states[state].goto.get(ch);
    if (nextState !== undefined) {
      state = nextState;
    }
    if (states[state].output.length > 0) {
      for (const pattern of states[state].output) {
        matches.push({
          id: `match-${matchCounter++}`,
          pattern,
          start: i - pattern.length + 1,
          end: i,
          stateId: state,
          isNew: false,
        });
      }
    }
  }

  return {
    patterns,
    text,
    stateCount: states.length,
    failLinks: states.map((s) => s.fail ?? 0),
    outputs: states.map((s) => [...s.output]),
    matches,
  };
}

export function* generateAhoCorasickSteps(
  rawPatterns: readonly string[],
  rawText: string
): Generator<AhoCorasickStep> {
  const { patterns, text, error } = validateAhoCorasickInput(
    rawPatterns,
    rawText
  );
  if (error) {
    throw new Error(error);
  }

  const layoutCoords = precomputeTrieLayout(patterns);
  const states: ACInternalState[] = [createEmptyState(0, 0, "", null, null)];
  const matches: ACMatchRecord[] = [];
  const emptySet = new Set<string>();
  let failJumpCount = 0;
  let gotoStepCount = 0;
  let matchCounter = 0;

  // =========================================================================
  // PHASE 1: BUILD KEYWORD TRIE (Map<string, number>)
  // =========================================================================
  yield makeStep({
    phase: "TRIE_INIT",
    phaseNumber: 1,
    patterns,
    text,
    states,
    layoutCoords,
    nodeStateOverrides: new Map([[0, "SELECTED"]]),
    activeGotoEdge: null,
    activeFailEdge: null,
    failTargetId: null,
    bfsQueue: [],
    activePatternIndex: null,
    activePatternCharIndex: null,
    activeStateId: 0,
    activeTextIndex: null,
    matches,
    newMatchIds: emptySet,
    failJumpCount,
    gotoStepCount,
    message: `Pha 1/3 — Khởi tạo Keyword Trie với trạng thái gốc 0 (ε) để chèn ${patterns.length} mẫu: [${patterns.map((p) => `"${p}"`).join(", ")}].`,
    codeContext: "TRIE",
    codeLine: 2,
  });

  for (let pIdx = 0; pIdx < patterns.length; pIdx++) {
    const pattern = patterns[pIdx];
    let u = 0;

    for (let j = 0; j < pattern.length; j++) {
      const ch = pattern[j];
      const existing = states[u].goto.get(ch);

      if (existing !== undefined) {
        const nextId = existing;
        yield makeStep({
          phase: "TRIE_TRAVERSE",
          phaseNumber: 1,
          patterns,
          text,
          states,
          layoutCoords,
          nodeStateOverrides: new Map([
            [u, "ACCESS"],
            [nextId, "SELECTED"],
          ]),
          activeGotoEdge: { from: u, to: nextId, state: "ACCESS" },
          activeFailEdge: null,
          failTargetId: null,
          bfsQueue: [],
          activePatternIndex: pIdx,
          activePatternCharIndex: j,
          activeStateId: nextId,
          activeTextIndex: null,
          matches,
          newMatchIds: emptySet,
          failJumpCount,
          gotoStepCount,
          message: `Chèn "${pattern}": ký tự '${ch}' đã có cạnh goto(${u}, '${ch}') → ${nextId} ("${states[nextId].prefix}"), tái sử dụng tiền tố chung.`,
          codeContext: "TRIE",
          codeLine: 9,
        });
        u = nextId;
      } else {
        const v = states.length;
        const nextPrefix = states[u].prefix + ch;
        states.push(createEmptyState(v, states[u].depth + 1, nextPrefix, u, ch));
        states[u].goto.set(ch, v);

        yield makeStep({
          phase: "TRIE_ADD_NODE",
          phaseNumber: 1,
          patterns,
          text,
          states,
          layoutCoords,
          nodeStateOverrides: new Map([
            [u, "ACCESS"],
            [v, "FOUND"],
          ]),
          activeGotoEdge: { from: u, to: v, state: "SELECTED" },
          activeFailEdge: null,
          failTargetId: null,
          bfsQueue: [],
          activePatternIndex: pIdx,
          activePatternCharIndex: j,
          activeStateId: v,
          activeTextIndex: null,
          matches,
          newMatchIds: emptySet,
          failJumpCount,
          gotoStepCount,
          message: `Chèn "${pattern}": tạo trạng thái mới ${v} ("${nextPrefix}") và nối cạnh goto(${u}, '${ch}') → ${v}.`,
          codeContext: "TRIE",
          codeLine: 8,
        });
        u = v;
      }
    }

    states[u].directOutputs.push(pattern);
    states[u].output = mergeUniqueStrings(states[u].output, [pattern]);

    yield makeStep({
      phase: "TRIE_MARK_OUTPUT",
      phaseNumber: 1,
      patterns,
      text,
      states,
      layoutCoords,
      nodeStateOverrides: new Map([[u, "FOUND"]]),
      activeGotoEdge: null,
      activeFailEdge: null,
      failTargetId: null,
      bfsQueue: [],
      activePatternIndex: pIdx,
      activePatternCharIndex: pattern.length - 1,
      activeStateId: u,
      activeTextIndex: null,
      matches,
      newMatchIds: emptySet,
      failJumpCount,
      gotoStepCount,
      message: `Hoàn tất mẫu "${pattern}" → đánh dấu trạng thái nhận ${u} với output[${u}] = {${states[u].output.map((o) => `"${o}"`).join(", ")}}.`,
      codeContext: "TRIE",
      codeLine: 10,
    });
  }

  // =========================================================================
  // PHASE 2: BUILD FAILURE LINKS & OUTPUT LINKS VIA BFS
  // =========================================================================
  states[0].fail = 0;
  const bfsQueue: number[] = [];
  const depthOneOverrides = new Map<number, MemoryState>([[0, "ACCESS"]]);

  for (const childId of states[0].goto.values()) {
    states[childId].fail = 0;
    bfsQueue.push(childId);
    depthOneOverrides.set(childId, "SELECTED");
  }

  yield makeStep({
    phase: "FAIL_INIT",
    phaseNumber: 2,
    patterns,
    text,
    states,
    layoutCoords,
    nodeStateOverrides: depthOneOverrides,
    activeGotoEdge: null,
    activeFailEdge: null,
    failTargetId: 0,
    bfsQueue,
    activePatternIndex: null,
    activePatternCharIndex: null,
    activeStateId: 0,
    activeTextIndex: null,
    matches,
    newMatchIds: emptySet,
    failJumpCount,
    gotoStepCount,
    message: `Pha 2/3 (BFS) — Gán fail[0] = 0 và mọi nút tầng 1 [${bfsQueue.join(", ")}] đều trỏ fail → 0, đẩy vào hàng đợi BFS.`,
    codeContext: "FAIL",
    codeLine: 4,
  });

  while (bfsQueue.length > 0) {
    const r = bfsQueue.shift()!;

    for (const [ch, u] of states[r].goto.entries()) {
      bfsQueue.push(u);

      let f = states[r].fail ?? 0;
      while (f !== 0 && !states[f].goto.has(ch)) {
        f = states[f].fail ?? 0;
      }

      const target = states[f].goto.get(ch) ?? 0;
      states[u].fail = target;

      const prevOutputCount = states[u].output.length;
      const inheritedOutputs = states[target].output.filter(
        (item) => !states[u].output.includes(item)
      );
      states[u].output = mergeUniqueStrings(
        states[u].output,
        states[target].output
      );
      const didMergeOutput = states[u].output.length > prevOutputCount;

      const failOverrides = new Map<number, MemoryState>([
        [r, "ACCESS"],
        [u, "SELECTED"],
        [target, didMergeOutput ? "FOUND" : "SHIFTING"],
      ]);

      const suffixExplanation =
        target === 0
          ? `không có hậu tố thực sự nào nằm trong Trie → fail[${u}] = 0`
          : `hậu tố thực sự dài nhất của "${states[u].prefix}" trong Trie là "${states[target].prefix}" → fail[${u}] = ${target}`;

      const outputNote = didMergeOutput
        ? ` · Kế thừa Output Link: output[${u}] hợp thêm {${inheritedOutputs.map((o) => `"${o}"`).join(", ")}} → {${states[u].output.map((o) => `"${o}"`).join(", ")}}!`
        : "";

      yield makeStep({
        phase: "FAIL_COMPUTE",
        phaseNumber: 2,
        patterns,
        text,
        states,
        layoutCoords,
        nodeStateOverrides: failOverrides,
        activeGotoEdge: { from: r, to: u, state: "ACCESS" },
        activeFailEdge: { from: u, to: target, state: "SHIFTING" },
        failTargetId: target,
        bfsQueue,
        activePatternIndex: null,
        activePatternCharIndex: null,
        activeStateId: u,
        activeTextIndex: null,
        matches,
        newMatchIds: emptySet,
        failJumpCount,
        gotoStepCount,
        message: `BFS xét cạnh (${r} --'${ch}'--> ${u} "${states[u].prefix}"): ${suffixExplanation}.${outputNote}`,
        codeContext: "FAIL",
        codeLine: didMergeOutput ? 13 : 12,
      });
    }
  }

  const nonRootFailCount = states.filter(
    (s) => s.id > 0 && s.fail !== null && s.fail > 0
  ).length;

  yield makeStep({
    phase: "FAIL_DONE",
    phaseNumber: 2,
    patterns,
    text,
    states,
    layoutCoords,
    nodeStateOverrides: new Map([[0, "ACCESS"]]),
    activeGotoEdge: null,
    activeFailEdge: null,
    failTargetId: null,
    bfsQueue: [],
    activePatternIndex: null,
    activePatternCharIndex: null,
    activeStateId: 0,
    activeTextIndex: null,
    matches,
    newMatchIds: emptySet,
    failJumpCount,
    gotoStepCount,
    message: `Hoàn tất Pha 2! Automaton có ${states.length} trạng thái và ${nonRootFailCount} Failure Links liên nhánh (mũi tên nét đứt đỏ). Sẵn sàng quét văn bản "${text}" trong 1 lượt!`,
    codeContext: "FAIL",
    codeLine: 13,
  });

  // =========================================================================
  // PHASE 3: SINGLE-PASS TEXT SCAN O(n + m + z)
  // =========================================================================
  let currentState = 0;

  yield makeStep({
    phase: "SCAN_INIT",
    phaseNumber: 3,
    patterns,
    text,
    states,
    layoutCoords,
    nodeStateOverrides: new Map([[0, "SELECTED"]]),
    activeGotoEdge: null,
    activeFailEdge: null,
    failTargetId: null,
    bfsQueue: [],
    activePatternIndex: null,
    activePatternCharIndex: null,
    activeStateId: 0,
    activeTextIndex: null,
    matches,
    newMatchIds: emptySet,
    failJumpCount,
    gotoStepCount,
    message: `Pha 3/3 — Bắt đầu quét 1 lượt trên văn bản "${text}" (|text| = ${text.length}) từ trạng thái 0, không bao giờ quay lui chỉ số i!`,
    codeContext: "SCAN",
    codeLine: 2,
  });

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    // Follow failure links while no goto transition for ch
    while (currentState !== 0 && !states[currentState].goto.has(ch)) {
      const prevState = currentState;
      const nextFail = states[prevState].fail ?? 0;
      failJumpCount += 1;

      yield makeStep({
        phase: "SCAN_FAIL_JUMP",
        phaseNumber: 3,
        patterns,
        text,
        states,
        layoutCoords,
        nodeStateOverrides: new Map([
          [prevState, "DELETED"],
          [nextFail, "SHIFTING"],
        ]),
        activeGotoEdge: null,
        activeFailEdge: { from: prevState, to: nextFail, state: "SHIFTING" },
        failTargetId: nextFail,
        bfsQueue: [],
        activePatternIndex: null,
        activePatternCharIndex: null,
        activeStateId: nextFail,
        activeTextIndex: i,
        matches,
        newMatchIds: emptySet,
        failJumpCount,
        gotoStepCount,
        message: `Đọc text[${i}] = '${ch}' tại trạng thái ${prevState} ("${states[prevState].prefix}"): không có cạnh '${ch}' → nhảy Failure Link ${prevState} ⇢ ${nextFail} ("${states[nextFail].prefix || "ε"}").`,
        codeContext: "SCAN",
        codeLine: 6,
      });

      currentState = nextFail;
    }

    const gotoNext = states[currentState].goto.get(ch);
    if (gotoNext !== undefined) {
      const fromState = currentState;
      currentState = gotoNext;
      gotoStepCount += 1;

      yield makeStep({
        phase: "SCAN_GOTO",
        phaseNumber: 3,
        patterns,
        text,
        states,
        layoutCoords,
        nodeStateOverrides: new Map([
          [fromState, "ACCESS"],
          [currentState, "SELECTED"],
        ]),
        activeGotoEdge: { from: fromState, to: currentState, state: "SELECTED" },
        activeFailEdge: null,
        failTargetId: null,
        bfsQueue: [],
        activePatternIndex: null,
        activePatternCharIndex: null,
        activeStateId: currentState,
        activeTextIndex: i,
        matches,
        newMatchIds: emptySet,
        failJumpCount,
        gotoStepCount,
        message: `Đọc text[${i}] = '${ch}': đi theo cạnh goto(${fromState}, '${ch}') → trạng thái ${currentState} ("${states[currentState].prefix}").`,
        codeContext: "SCAN",
        codeLine: 8,
      });
    } else {
      yield makeStep({
        phase: "SCAN_STAY_ROOT",
        phaseNumber: 3,
        patterns,
        text,
        states,
        layoutCoords,
        nodeStateOverrides: new Map([[0, "SELECTED"]]),
        activeGotoEdge: null,
        activeFailEdge: null,
        failTargetId: null,
        bfsQueue: [],
        activePatternIndex: null,
        activePatternCharIndex: null,
        activeStateId: 0,
        activeTextIndex: i,
        matches,
        newMatchIds: emptySet,
        failJumpCount,
        gotoStepCount,
        message: `Đọc text[${i}] = '${ch}' tại gốc 0: không có nhánh bắt đầu bằng '${ch}' → giữ nguyên trạng thái 0.`,
        codeContext: "SCAN",
        codeLine: 7,
      });
    }

    // Emit ALL matching patterns at currentState simultaneously!
    if (states[currentState].output.length > 0) {
      const newIds = new Set<string>();
      const newlyFoundLabels: string[] = [];

      for (const pattern of states[currentState].output) {
        const start = i - pattern.length + 1;
        const end = i;
        const matchId = `match-${matchCounter++}`;
        matches.push({
          id: matchId,
          pattern,
          start,
          end,
          stateId: currentState,
          isNew: true,
        });
        newIds.add(matchId);
        newlyFoundLabels.push(`"${pattern}" @ [${start}..${end}]`);
      }

      const failId = states[currentState].fail;
      const matchOverrides = new Map<number, MemoryState>([
        [currentState, "FOUND"],
      ]);
      if (
        failId !== null &&
        failId > 0 &&
        states[failId].output.length > 0
      ) {
        matchOverrides.set(failId, "SHIFTING");
      }

      yield makeStep({
        phase: "SCAN_MATCH",
        phaseNumber: 3,
        patterns,
        text,
        states,
        layoutCoords,
        nodeStateOverrides: matchOverrides,
        activeGotoEdge: null,
        activeFailEdge:
          failId !== null && failId > 0 && states[failId].output.length > 0
            ? { from: currentState, to: failId, state: "SHIFTING" }
            : null,
        failTargetId:
          failId !== null && failId > 0 && states[failId].output.length > 0
            ? failId
            : null,
        bfsQueue: [],
        activePatternIndex: null,
        activePatternCharIndex: null,
        activeStateId: currentState,
        activeTextIndex: i,
        matches,
        newMatchIds: newIds,
        failJumpCount,
        gotoStepCount,
        message:
          newlyFoundLabels.length > 1
            ? `Phát hiện ĐỒNG THỜI ${newlyFoundLabels.length} mẫu tại text[${i}] = '${ch}' (trạng thái ${currentState}): ${newlyFoundLabels.join(" + ")}!`
            : `Phát hiện mẫu khớp tại text[${i}] = '${ch}' (trạng thái ${currentState}): ${newlyFoundLabels[0]}!`,
        codeContext: "SCAN",
        codeLine: 10,
      });
    }
  }

  const finalOverrides = new Map<number, MemoryState>([
    [currentState, "SELECTED"],
  ]);
  for (const m of matches) {
    finalOverrides.set(m.stateId, "FOUND");
  }

  yield makeStep({
    phase: "DONE",
    phaseNumber: 3,
    patterns,
    text,
    states,
    layoutCoords,
    nodeStateOverrides: finalOverrides,
    activeGotoEdge: null,
    activeFailEdge: null,
    failTargetId: null,
    bfsQueue: [],
    activePatternIndex: null,
    activePatternCharIndex: null,
    activeStateId: currentState,
    activeTextIndex: null,
    matches,
    newMatchIds: emptySet,
    failJumpCount,
    gotoStepCount,
    message: `Hoàn tất Aho-Corasick trong đúng 1 lượt quét (${text.length} ký tự, ${gotoStepCount} bước Goto, ${failJumpCount} bước nhảy Fail) → tìm thấy ${matches.length} kết quả khớp!`,
    codeContext: "SCAN",
    codeLine: 11,
  });
}
