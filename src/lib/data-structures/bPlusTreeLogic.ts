// src/lib/data-structures/bPlusTreeLogic.ts

import type {
  MultiKeyNode,
  MultiKeyTreeState,
} from "@/components/Visualization/Tree/MultiKeyTreeView";
import type { BPlusTreeCodeKey } from "./bPlusTreeCode";

export const BPLUS_ORDER = 4; // Order m = 4
export const BPLUS_MAX_KEYS = BPLUS_ORDER - 1; // 3 keys max per node
export const BPLUS_MIN_KEYS = Math.ceil(BPLUS_ORDER / 2) - 1; // 1 key min per non-root internal node
export const MIN_BPLUS_VALUE = -999;
export const MAX_BPLUS_VALUE = 999;
export const MAX_BPLUS_KEYS = 20;
export const BPLUS_SAMPLE_KEYS: readonly number[] = [
  5, 15, 25, 35, 45, 10, 20, 30, 40,
];

export interface BPlusTreeAnimationStep {
  treeState: MultiKeyTreeState;
  message: string;
  codeContext: BPlusTreeCodeKey;
  codeLine: number;
  rangeResult?: number[];
  activeLeafLinkFromIds?: string[];
  highlightLeafChain?: boolean;
}

export function createEmptyBPlusTree(): MultiKeyTreeState {
  return {
    nodes: [],
    rootId: null,
  };
}

export function isValidBPlusKey(value: number): boolean {
  return (
    Number.isSafeInteger(value) &&
    value >= MIN_BPLUS_VALUE &&
    value <= MAX_BPLUS_VALUE
  );
}

export function cloneBPlusState(state: MultiKeyTreeState): MultiKeyTreeState {
  return {
    rootId: state.rootId,
    nodes: state.nodes.map((node) => ({
      ...node,
      keys: [...node.keys],
      children: [...node.children],
      highlightedKeyIndices: node.highlightedKeyIndices
        ? [...node.highlightedKeyIndices]
        : undefined,
    })),
  };
}

export function resetBPlusVisualStates(
  state: MultiKeyTreeState
): MultiKeyTreeState {
  const cloned = cloneBPlusState(state);
  for (const node of cloned.nodes) {
    node.state = "DEFAULT";
    node.highlightedKeyIndex = undefined;
    node.highlightedKeyIndices = undefined;
  }
  return cloned;
}

export function countBPlusDataKeys(state: MultiKeyTreeState): number {
  let total = 0;
  for (const node of state.nodes) {
    if (node.isLeaf) {
      total += node.keys.length;
    }
  }
  return total;
}

export function countBPlusLeaves(state: MultiKeyTreeState): number {
  let leaves = 0;
  for (const node of state.nodes) {
    if (node.isLeaf) leaves += 1;
  }
  return leaves;
}

export function getBPlusHeight(state: MultiKeyTreeState): number {
  if (!state.rootId || state.nodes.length === 0) return 0;
  let maxLevel = 0;
  for (const node of state.nodes) {
    if (node.level > maxLevel) maxLevel = node.level;
  }
  return maxLevel + 1;
}

export function getBPlusLeafChainKeys(state: MultiKeyTreeState): number[] {
  if (!state.rootId || state.nodes.length === 0) return [];
  const nodeMap = new Map<string, MultiKeyNode>();
  for (const node of state.nodes) {
    nodeMap.set(node.id, node);
  }
  let curr = nodeMap.get(state.rootId);
  const guard = new Set<string>();
  while (curr && !curr.isLeaf) {
    if (guard.has(curr.id)) break;
    guard.add(curr.id);
    const firstChild = curr.children[0];
    curr = firstChild ? nodeMap.get(firstChild) : undefined;
  }
  const keys: number[] = [];
  const visitedLeaves = new Set<string>();
  while (curr && !visitedLeaves.has(curr.id)) {
    visitedLeaves.add(curr.id);
    keys.push(...curr.keys);
    curr = curr.nextLeafId ? nodeMap.get(curr.nextLeafId) : undefined;
  }
  return keys;
}

function resetStatesInPlace(state: MultiKeyTreeState): void {
  for (const node of state.nodes) {
    node.state = "DEFAULT";
    node.highlightedKeyIndex = undefined;
    node.highlightedKeyIndices = undefined;
  }
}

function nextUniqueNodeId(nodes: MultiKeyNode[], prefix: string): string {
  let maxNum = 0;
  for (const node of nodes) {
    const match = /-(\d+)$/.exec(node.id);
    if (match) {
      const parsed = Number(match[1]);
      if (parsed > maxNum) maxNum = parsed;
    }
  }
  return `${prefix}-${maxNum + 1}`;
}

function recomputeLevels(state: MultiKeyTreeState): void {
  if (!state.rootId) return;
  const nodeMap = new Map<string, MultiKeyNode>();
  for (const node of state.nodes) {
    nodeMap.set(node.id, node);
  }
  const queue: { id: string; level: number }[] = [{ id: state.rootId, level: 0 }];
  const visited = new Set<string>();
  while (queue.length > 0) {
    const current = queue.shift();
    if (!current || visited.has(current.id)) continue;
    visited.add(current.id);
    const node = nodeMap.get(current.id);
    if (!node) continue;
    node.level = current.level;
    for (const childId of node.children) {
      queue.push({ id: childId, level: current.level + 1 });
    }
  }
}

export function* generateBPlusInsert(
  currentState: MultiKeyTreeState,
  key: number
): Generator<BPlusTreeAnimationStep> {
  const state = cloneBPlusState(currentState);
  resetStatesInPlace(state);

  if (!isValidBPlusKey(key)) {
    yield {
      treeState: cloneBPlusState(state),
      message: `Invalid key. Please enter an integer between ${MIN_BPLUS_VALUE} and ${MAX_BPLUS_VALUE}.`,
      codeContext: "INSERT",
      codeLine: 1,
    };
    return;
  }

  if (countBPlusDataKeys(state) >= MAX_BPLUS_KEYS) {
    yield {
      treeState: cloneBPlusState(state),
      message: `B+ Tree capacity reached (max ${MAX_BPLUS_KEYS} data keys in leaves). Reset to insert more.`,
      codeContext: "INSERT",
      codeLine: 1,
    };
    return;
  }

  // Case 1: Empty tree
  if (!state.rootId || state.nodes.length === 0) {
    yield {
      treeState: cloneBPlusState(state),
      message: `Tree is empty. Creating root leaf node with key ${key}.`,
      codeContext: "INSERT",
      codeLine: 2,
    };

    const rootLeaf: MultiKeyNode = {
      id: nextUniqueNodeId(state.nodes, "bp"),
      keys: [key],
      highlightedKeyIndex: 0,
      isLeaf: true,
      children: [],
      nextLeafId: null,
      state: "ACCESS",
      level: 0,
    };
    state.nodes = [rootLeaf];
    state.rootId = rootLeaf.id;

    yield {
      treeState: cloneBPlusState(state),
      message: `Created root leaf [${key}] (nextLeafId = null).`,
      codeContext: "INSERT",
      codeLine: 3,
    };

    resetStatesInPlace(state);
    yield {
      treeState: cloneBPlusState(state),
      message: `Inserted ${key} into B+ Tree.`,
      codeContext: "INSERT",
      codeLine: 17,
    };
    return;
  }

  const nodeMap = new Map<string, MultiKeyNode>();
  for (const node of state.nodes) {
    nodeMap.set(node.id, node);
  }

  yield {
    treeState: cloneBPlusState(state),
    message: `Starting insert(${key}) — routing down internal index nodes to leaf...`,
    codeContext: "INSERT",
    codeLine: 4,
  };

  const path: { nodeId: string; childIndex: number }[] = [];
  let currentNode = nodeMap.get(state.rootId);
  if (!currentNode) return;

  // Step 1: Route down internal index nodes (key < sep -> left, key >= sep -> right)
  while (!currentNode.isLeaf) {
    currentNode.state = "SELECTED";
    let childIdx = 0;

    for (let j = 0; j < currentNode.keys.length; j++) {
      currentNode.highlightedKeyIndex = j;
      yield {
        treeState: cloneBPlusState(state),
        message: `Index node [${currentNode.keys.join(" | ")}]: comparing ${key} against separator ${currentNode.keys[j]} (${key < currentNode.keys[j] ? "< go left" : ">= go right"}).`,
        codeContext: "INSERT",
        codeLine: 6,
      };

      if (key < currentNode.keys[j]) {
        childIdx = j;
        break;
      }
      childIdx = j + 1;
    }

    path.push({ nodeId: currentNode.id, childIndex: childIdx });
    const nextChildId = currentNode.children[childIdx];

    yield {
      treeState: cloneBPlusState(state),
      message: `Descending pointer #${childIdx} from index node [${currentNode.keys.join(" | ")}].`,
      codeContext: "INSERT",
      codeLine: 8,
    };

    currentNode.state = "DEFAULT";
    currentNode.highlightedKeyIndex = undefined;

    const nextNode = nodeMap.get(nextChildId);
    if (!nextNode) break;
    currentNode = nextNode;
  }

  // Step 2: Check duplicate & find sorted position in leaf
  currentNode.state = "SELECTED";
  let insertPos = 0;

  for (let j = 0; j < currentNode.keys.length; j++) {
    currentNode.highlightedKeyIndex = j;
    yield {
      treeState: cloneBPlusState(state),
      message: `Scanning leaf [${currentNode.keys.join(" | ")}]: comparing ${key} with ${currentNode.keys[j]}.`,
      codeContext: "INSERT",
      codeLine: 9,
    };

    if (key === currentNode.keys[j]) {
      currentNode.state = "DELETED";
      currentNode.highlightedKeyIndex = j;
      yield {
        treeState: cloneBPlusState(state),
        message: `Duplicate key ${key} already exists in leaf. Insertion rejected.`,
        codeContext: "INSERT",
        codeLine: 9,
      };
      resetStatesInPlace(state);
      yield {
        treeState: cloneBPlusState(state),
        message: `Skipped insert: key ${key} already exists in the B+ Tree.`,
        codeContext: "INSERT",
        codeLine: 9,
      };
      return;
    }

    if (key < currentNode.keys[j]) {
      insertPos = j;
      break;
    }
    insertPos = j + 1;
  }

  // Insert sorted into leaf
  currentNode.keys.splice(insertPos, 0, key);
  currentNode.state = "ACCESS";
  currentNode.highlightedKeyIndex = insertPos;

  yield {
    treeState: cloneBPlusState(state),
    message: `Inserted ${key} into leaf -> [${currentNode.keys.join(" | ")}].`,
    codeContext: "INSERT",
    codeLine: 10,
  };

  // Step 3: Handle leaf overflow by splitting & COPYING rightLeaf.keys[0] up to parent
  if (currentNode.keys.length > BPLUS_MAX_KEYS) {
    const splitMid = Math.ceil(currentNode.keys.length / 2); // 2 for 4 keys -> [2] & [2]
    const copyUpKey = currentNode.keys[splitMid];

    currentNode.state = "SHIFTING";
    currentNode.highlightedKeyIndex = splitMid;

    yield {
      treeState: cloneBPlusState(state),
      message: `Leaf [${currentNode.keys.join(" | ")}] overflows (${currentNode.keys.length} > ${BPLUS_MAX_KEYS})! Splitting leaf at index ${splitMid}.`,
      codeContext: "INSERT",
      codeLine: 11,
    };

    const leftKeys = currentNode.keys.slice(0, splitMid);
    const rightKeys = currentNode.keys.slice(splitMid);
    const oldNextLeafId = currentNode.nextLeafId ?? null;

    const rightLeaf: MultiKeyNode = {
      id: nextUniqueNodeId(state.nodes, "bp"),
      keys: rightKeys,
      highlightedKeyIndex: 0,
      isLeaf: true,
      children: [],
      nextLeafId: oldNextLeafId,
      state: "SHIFTING",
      level: currentNode.level,
    };

    currentNode.keys = leftKeys;
    currentNode.nextLeafId = rightLeaf.id;
    currentNode.highlightedKeyIndex = undefined;
    currentNode.state = "SHIFTING";

    state.nodes.push(rightLeaf);
    nodeMap.set(rightLeaf.id, rightLeaf);

    yield {
      treeState: cloneBPlusState(state),
      message: `Leaf split -> [${leftKeys.join(" | ")}] → [${rightKeys.join(" | ")}] (linked via nextLeafId). COPYING ${copyUpKey} up to parent while keeping it in right leaf!`,
      codeContext: "INSERT",
      codeLine: 15,
      activeLeafLinkFromIds: [currentNode.id],
      highlightLeafChain: true,
    };

    // Propagate separator upward into internal nodes (splitting internal nodes by MOVING middle key up)
    let leftChildId = currentNode.id;
    let rightChildId = rightLeaf.id;
    let promotedSeparator = copyUpKey;

    while (true) {
      const parentInfo = path.pop();

      if (!parentInfo) {
        const newRoot: MultiKeyNode = {
          id: nextUniqueNodeId(state.nodes, "bp"),
          keys: [promotedSeparator],
          highlightedKeyIndex: 0,
          isLeaf: false,
          children: [leftChildId, rightChildId],
          nextLeafId: null,
          state: "ACCESS",
          level: 0,
        };
        state.nodes.push(newRoot);
        nodeMap.set(newRoot.id, newRoot);
        state.rootId = newRoot.id;
        recomputeLevels(state);

        yield {
          treeState: cloneBPlusState(state),
          message: `Created new internal root [${promotedSeparator}]! B+ Tree height is now ${getBPlusHeight(state)}.`,
          codeContext: "INSERT",
          codeLine: 16,
        };

        const leftNode = nodeMap.get(leftChildId);
        const rightNode = nodeMap.get(rightChildId);
        if (leftNode) {
          leftNode.state = "DEFAULT";
          leftNode.highlightedKeyIndex = undefined;
        }
        if (rightNode) {
          rightNode.state = "DEFAULT";
          rightNode.highlightedKeyIndex = undefined;
        }
        break;
      }

      const parentNode = nodeMap.get(parentInfo.nodeId);
      if (!parentNode) break;

      parentNode.keys.splice(parentInfo.childIndex, 0, promotedSeparator);
      parentNode.children.splice(parentInfo.childIndex + 1, 0, rightChildId);
      parentNode.state =
        parentNode.keys.length > BPLUS_MAX_KEYS ? "SHIFTING" : "ACCESS";
      parentNode.highlightedKeyIndex = parentInfo.childIndex;
      recomputeLevels(state);

      yield {
        treeState: cloneBPlusState(state),
        message: `Inserted separator ${promotedSeparator} into internal node [${parentNode.keys.join(" | ")}].`,
        codeContext: "INSERT",
        codeLine: 16,
      };

      const prevLeft = nodeMap.get(leftChildId);
      const prevRight = nodeMap.get(rightChildId);
      if (prevLeft) {
        prevLeft.state = "DEFAULT";
        prevLeft.highlightedKeyIndex = undefined;
      }
      if (prevRight) {
        prevRight.state = "DEFAULT";
        prevRight.highlightedKeyIndex = undefined;
      }

      if (parentNode.keys.length <= BPLUS_MAX_KEYS) {
        break;
      }

      // Internal node overflow: MOVE middle separator up (not copied!)
      const internalMid = Math.floor(parentNode.keys.length / 2); // 2 for 4 keys
      const movedUpKey = parentNode.keys[internalMid];
      parentNode.state = "SHIFTING";
      parentNode.highlightedKeyIndex = internalMid;

      yield {
        treeState: cloneBPlusState(state),
        message: `Internal node [${parentNode.keys.join(" | ")}] overflows! Splitting internal node & MOVING separator ${movedUpKey} upward.`,
        codeContext: "INSERT",
        codeLine: 16,
      };

      const rightInternal: MultiKeyNode = {
        id: nextUniqueNodeId(state.nodes, "bp"),
        keys: parentNode.keys.slice(internalMid + 1),
        isLeaf: false,
        children: parentNode.children.slice(internalMid + 1),
        nextLeafId: null,
        state: "SHIFTING",
        level: parentNode.level,
      };

      parentNode.keys = parentNode.keys.slice(0, internalMid);
      parentNode.children = parentNode.children.slice(0, internalMid + 1);
      parentNode.highlightedKeyIndex = undefined;

      state.nodes.push(rightInternal);
      nodeMap.set(rightInternal.id, rightInternal);

      leftChildId = parentNode.id;
      rightChildId = rightInternal.id;
      promotedSeparator = movedUpKey;
    }
  }

  resetStatesInPlace(state);
  recomputeLevels(state);

  yield {
    treeState: cloneBPlusState(state),
    message: `Insert(${key}) complete. B+ Tree stores ${countBPlusDataKeys(state)} data keys across ${countBPlusLeaves(state)} linked leaves.`,
    codeContext: "INSERT",
    codeLine: 17,
  };
}

export function* generateBPlusSearch(
  currentState: MultiKeyTreeState,
  key: number
): Generator<BPlusTreeAnimationStep> {
  const state = cloneBPlusState(currentState);
  resetStatesInPlace(state);

  if (!isValidBPlusKey(key)) {
    yield {
      treeState: cloneBPlusState(state),
      message: `Invalid key. Please enter an integer between ${MIN_BPLUS_VALUE} and ${MAX_BPLUS_VALUE}.`,
      codeContext: "SEARCH",
      codeLine: 1,
    };
    return;
  }

  if (!state.rootId || state.nodes.length === 0) {
    yield {
      treeState: cloneBPlusState(state),
      message: `B+ Tree is empty. Key ${key} not found.`,
      codeContext: "SEARCH",
      codeLine: 3,
    };
    return;
  }

  const nodeMap = new Map<string, MultiKeyNode>();
  for (const node of state.nodes) {
    nodeMap.set(node.id, node);
  }

  let currentNode = nodeMap.get(state.rootId);
  if (!currentNode) return;

  // Route down all internal index nodes to reach the leaf
  while (!currentNode.isLeaf) {
    currentNode.state = "SELECTED";
    let childIdx = 0;

    for (let j = 0; j < currentNode.keys.length; j++) {
      currentNode.highlightedKeyIndex = j;
      const sep = currentNode.keys[j];
      const directionMsg =
        key < sep
          ? `${key} < ${sep} -> take left pointer #${j}`
          : `${key} >= ${sep} -> keep moving right (data lives in leaves!)`;

      yield {
        treeState: cloneBPlusState(state),
        message: `Index node [${currentNode.keys.join(" | ")}]: ${directionMsg}.`,
        codeContext: "SEARCH",
        codeLine: 7,
      };

      if (key < sep) {
        childIdx = j;
        break;
      }
      childIdx = j + 1;
    }

    const nextChildId = currentNode.children[childIdx];
    yield {
      treeState: cloneBPlusState(state),
      message: `Descending pointer #${childIdx} toward leaf level...`,
      codeContext: "SEARCH",
      codeLine: 9,
    };

    currentNode.state = "DEFAULT";
    currentNode.highlightedKeyIndex = undefined;

    const nextNode = nodeMap.get(nextChildId);
    if (!nextNode) break;
    currentNode = nextNode;
  }

  // Scan the target leaf
  currentNode.state = "SELECTED";
  for (let j = 0; j < currentNode.keys.length; j++) {
    currentNode.highlightedKeyIndex = j;
    yield {
      treeState: cloneBPlusState(state),
      message: `Checking leaf [${currentNode.keys.join(" | ")}]: comparing ${key} with ${currentNode.keys[j]}.`,
      codeContext: "SEARCH",
      codeLine: 11,
    };

    if (currentNode.keys[j] === key) {
      currentNode.state = "FOUND";
      currentNode.highlightedKeyIndex = j;
      yield {
        treeState: cloneBPlusState(state),
        message: `Found key ${key} in leaf node [${currentNode.keys.join(" | ")}] (slot ${j})!`,
        codeContext: "SEARCH",
        codeLine: 12,
      };
      return;
    }
  }

  currentNode.state = "DELETED";
  currentNode.highlightedKeyIndex = undefined;
  yield {
    treeState: cloneBPlusState(state),
    message: `Key ${key} not found in leaf [${currentNode.keys.join(" | ")}].`,
    codeContext: "SEARCH",
    codeLine: 13,
  };
}

export function* generateBPlusRangeQuery(
  currentState: MultiKeyTreeState,
  rangeStart: number,
  rangeEnd: number
): Generator<BPlusTreeAnimationStep> {
  const state = cloneBPlusState(currentState);
  resetStatesInPlace(state);

  if (!isValidBPlusKey(rangeStart) || !isValidBPlusKey(rangeEnd)) {
    yield {
      treeState: cloneBPlusState(state),
      message: `Invalid range bounds. Enter integers between ${MIN_BPLUS_VALUE} and ${MAX_BPLUS_VALUE}.`,
      codeContext: "RANGE_QUERY",
      codeLine: 2,
      rangeResult: [],
    };
    return;
  }

  if (rangeStart > rangeEnd) {
    yield {
      treeState: cloneBPlusState(state),
      message: `Invalid range [${rangeStart}, ${rangeEnd}]: lower bound L must be <= upper bound R.`,
      codeContext: "RANGE_QUERY",
      codeLine: 2,
      rangeResult: [],
    };
    return;
  }

  if (!state.rootId || state.nodes.length === 0) {
    yield {
      treeState: cloneBPlusState(state),
      message: `B+ Tree is empty. Range [${rangeStart}, ${rangeEnd}] returned [].`,
      codeContext: "RANGE_QUERY",
      codeLine: 2,
      rangeResult: [],
    };
    return;
  }

  const nodeMap = new Map<string, MultiKeyNode>();
  for (const node of state.nodes) {
    nodeMap.set(node.id, node);
  }

  // Phase 1: Descend internal nodes to locate the starting leaf for L = rangeStart
  let currentNode = nodeMap.get(state.rootId);
  if (!currentNode) return;

  yield {
    treeState: cloneBPlusState(state),
    message: `Range Query [${rangeStart}, ${rangeEnd}]: descending to starting leaf for L = ${rangeStart}...`,
    codeContext: "RANGE_QUERY",
    codeLine: 3,
    rangeResult: [],
  };

  while (!currentNode.isLeaf) {
    currentNode.state = "SELECTED";
    let childIdx = 0;

    for (let j = 0; j < currentNode.keys.length; j++) {
      currentNode.highlightedKeyIndex = j;
      yield {
        treeState: cloneBPlusState(state),
        message: `Routing lower bound L = ${rangeStart} at index [${currentNode.keys.join(" | ")}]: comparing with ${currentNode.keys[j]}.`,
        codeContext: "RANGE_QUERY",
        codeLine: 5,
        rangeResult: [],
      };

      if (rangeStart < currentNode.keys[j]) {
        childIdx = j;
        break;
      }
      childIdx = j + 1;
    }

    const nextChildId = currentNode.children[childIdx];
    yield {
      treeState: cloneBPlusState(state),
      message: `Descending pointer #${childIdx} to find starting leaf for L = ${rangeStart}.`,
      codeContext: "RANGE_QUERY",
      codeLine: 6,
      rangeResult: [],
    };

    currentNode.state = "DEFAULT";
    currentNode.highlightedKeyIndex = undefined;

    const nextNode = nodeMap.get(nextChildId);
    if (!nextNode) break;
    currentNode = nextNode;
  }

  // Phase 2: Sequential scan across horizontal leaf linked list via nextLeafId
  const collected: number[] = [];
  const traversedLinks: string[] = [];
  const matchedIndicesByLeaf = new Map<string, number[]>();

  const applyMatchedLeafStates = () => {
    for (const [leafId, indices] of matchedIndicesByLeaf.entries()) {
      const target = nodeMap.get(leafId);
      if (target) {
        target.state = "FOUND";
        target.highlightedKeyIndex = undefined;
        target.highlightedKeyIndices = [...indices];
      }
    }
  };

  let leaf: MultiKeyNode | undefined = currentNode;
  let stoppedByUpperBound = false;
  const visitedLeaves = new Set<string>();

  while (leaf && !visitedLeaves.has(leaf.id)) {
    visitedLeaves.add(leaf.id);
    const leafHits: number[] = [];

    for (let j = 0; j < leaf.keys.length; j++) {
      const k = leaf.keys[j];

      if (k > rangeEnd) {
        stoppedByUpperBound = true;
        applyMatchedLeafStates();
        if (leafHits.length === 0) {
          leaf.state = "SELECTED";
          leaf.highlightedKeyIndex = j;
          leaf.highlightedKeyIndices = undefined;
        } else {
          leaf.state = "FOUND";
          leaf.highlightedKeyIndex = undefined;
          leaf.highlightedKeyIndices = [...leafHits];
        }
        yield {
          treeState: cloneBPlusState(state),
          message: `Encountered key ${k} > R (${rangeEnd}) — stopping horizontal leaf scan!`,
          codeContext: "RANGE_QUERY",
          codeLine: 10,
          rangeResult: [...collected],
          activeLeafLinkFromIds: [...traversedLinks],
          highlightLeafChain: true,
        };
        break;
      }

      if (k < rangeStart) {
        applyMatchedLeafStates();
        leaf.state = "SELECTED";
        leaf.highlightedKeyIndex = j;
        leaf.highlightedKeyIndices = undefined;
        yield {
          treeState: cloneBPlusState(state),
          message: `Leaf key ${k} < L (${rangeStart}) — skipping.`,
          codeContext: "RANGE_QUERY",
          codeLine: 9,
          rangeResult: [...collected],
          activeLeafLinkFromIds: [...traversedLinks],
          highlightLeafChain: true,
        };
        continue;
      }

      // k is within [rangeStart, rangeEnd]
      collected.push(k);
      leafHits.push(j);
      matchedIndicesByLeaf.set(leaf.id, [...leafHits]);
      applyMatchedLeafStates();

      yield {
        treeState: cloneBPlusState(state),
        message: `Matched key ${k} ∈ [${rangeStart}, ${rangeEnd}]! Collected: [${collected.join(", ")}].`,
        codeContext: "RANGE_QUERY",
        codeLine: 11,
        rangeResult: [...collected],
        activeLeafLinkFromIds: [...traversedLinks],
        highlightLeafChain: true,
      };
    }

    if (stoppedByUpperBound) {
      break;
    }

    if (leaf.nextLeafId && nodeMap.has(leaf.nextLeafId)) {
      traversedLinks.push(leaf.id);
      if (leafHits.length === 0) {
        leaf.state = "DEFAULT";
        leaf.highlightedKeyIndex = undefined;
      }
      applyMatchedLeafStates();

      yield {
        treeState: cloneBPlusState(state),
        message: `Following nextLeafId link from [${leaf.keys.join(" | ")}] to next sibling leaf...`,
        codeContext: "RANGE_QUERY",
        codeLine: 12,
        rangeResult: [...collected],
        activeLeafLinkFromIds: [...traversedLinks],
        highlightLeafChain: true,
      };

      leaf = nodeMap.get(leaf.nextLeafId);
    } else {
      break;
    }
  }

  // Final result step keeping matched leaves and traversed links highlighted
  resetStatesInPlace(state);
  applyMatchedLeafStates();

  yield {
    treeState: cloneBPlusState(state),
    message:
      collected.length > 0
        ? `Range Query [${rangeStart}, ${rangeEnd}] found ${collected.length} key(s) in O(log n + k): [${collected.join(", ")}].`
        : `Range Query [${rangeStart}, ${rangeEnd}] complete — no keys found in range.`,
    codeContext: "RANGE_QUERY",
    codeLine: 13,
    rangeResult: [...collected],
    activeLeafLinkFromIds: [...traversedLinks],
    highlightLeafChain: true,
  };
}

export function buildBPlusTreeFromKeys(
  keys: readonly number[]
): MultiKeyTreeState {
  let state = createEmptyBPlusTree();
  for (const key of keys) {
    let lastState = state;
    for (const step of generateBPlusInsert(state, key)) {
      lastState = step.treeState;
    }
    state = resetBPlusVisualStates(lastState);
  }
  return state;
}
