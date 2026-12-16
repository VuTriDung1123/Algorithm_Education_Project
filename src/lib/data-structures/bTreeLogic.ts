// src/lib/data-structures/bTreeLogic.ts

import type {
  MultiKeyNode,
  MultiKeyTreeState,
} from "@/components/Visualization/Tree/MultiKeyTreeView";
import type { BTreeCodeKey } from "./bTreeCode";

export const BTREE_ORDER = 4; // Order m = 4 (min degree t = 2)
export const BTREE_MAX_KEYS = BTREE_ORDER - 1; // 3 keys max per node
export const BTREE_MIN_KEYS = Math.ceil(BTREE_ORDER / 2) - 1; // 1 key min per non-root node
export const MIN_BTREE_VALUE = -999;
export const MAX_BTREE_VALUE = 999;
export const MAX_BTREE_KEYS = 20;
export const BTREE_SAMPLE_KEYS: readonly number[] = [10, 20, 5, 6, 12, 30, 7, 17];

export interface BTreeAnimationStep {
  treeState: MultiKeyTreeState;
  message: string;
  codeContext: BTreeCodeKey;
  codeLine: number;
}

export function createEmptyBTree(): MultiKeyTreeState {
  return {
    nodes: [],
    rootId: null,
  };
}

export function isValidBTreeKey(value: number): boolean {
  return (
    Number.isSafeInteger(value) &&
    value >= MIN_BTREE_VALUE &&
    value <= MAX_BTREE_VALUE
  );
}

export function cloneBTreeState(state: MultiKeyTreeState): MultiKeyTreeState {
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

export function resetBTreeVisualStates(state: MultiKeyTreeState): MultiKeyTreeState {
  const cloned = cloneBTreeState(state);
  for (const node of cloned.nodes) {
    node.state = "DEFAULT";
    node.highlightedKeyIndex = undefined;
    node.highlightedKeyIndices = undefined;
  }
  return cloned;
}

export function countBTreeKeys(state: MultiKeyTreeState): number {
  let total = 0;
  for (const node of state.nodes) {
    total += node.keys.length;
  }
  return total;
}

export function getBTreeHeight(state: MultiKeyTreeState): number {
  if (!state.rootId || state.nodes.length === 0) return 0;
  let maxLevel = 0;
  for (const node of state.nodes) {
    if (node.level > maxLevel) maxLevel = node.level;
  }
  return maxLevel + 1;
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

export function* generateBTreeInsert(
  currentState: MultiKeyTreeState,
  key: number
): Generator<BTreeAnimationStep> {
  const state = cloneBTreeState(currentState);
  resetStatesInPlace(state);

  if (!isValidBTreeKey(key)) {
    yield {
      treeState: cloneBTreeState(state),
      message: `Invalid key. Please enter an integer between ${MIN_BTREE_VALUE} and ${MAX_BTREE_VALUE}.`,
      codeContext: "INSERT",
      codeLine: 1,
    };
    return;
  }

  if (countBTreeKeys(state) >= MAX_BTREE_KEYS) {
    yield {
      treeState: cloneBTreeState(state),
      message: `B-Tree capacity reached (max ${MAX_BTREE_KEYS} keys). Reset to insert more.`,
      codeContext: "INSERT",
      codeLine: 1,
    };
    return;
  }

  // Case 1: Empty tree
  if (!state.rootId || state.nodes.length === 0) {
    yield {
      treeState: cloneBTreeState(state),
      message: `Tree is empty. Creating root leaf node with key ${key}.`,
      codeContext: "INSERT",
      codeLine: 2,
    };

    const rootNode: MultiKeyNode = {
      id: nextUniqueNodeId(state.nodes, "bt"),
      keys: [key],
      highlightedKeyIndex: 0,
      isLeaf: true,
      children: [],
      state: "ACCESS",
      level: 0,
    };
    state.nodes = [rootNode];
    state.rootId = rootNode.id;

    yield {
      treeState: cloneBTreeState(state),
      message: `Created root node [${key}] (height = 1).`,
      codeContext: "INSERT",
      codeLine: 3,
    };

    resetStatesInPlace(state);
    yield {
      treeState: cloneBTreeState(state),
      message: `Inserted ${key} as root of the B-Tree.`,
      codeContext: "INSERT",
      codeLine: 14,
    };
    return;
  }

  const nodeMap = new Map<string, MultiKeyNode>();
  for (const node of state.nodes) {
    nodeMap.set(node.id, node);
  }

  yield {
    treeState: cloneBTreeState(state),
    message: `Starting insert(${key}) from root...`,
    codeContext: "INSERT",
    codeLine: 4,
  };

  const path: { nodeId: string; childIndex: number }[] = [];
  let currentNode = nodeMap.get(state.rootId);
  if (!currentNode) return;

  // Step 1: Descend to the target leaf while checking for duplicates
  while (!currentNode.isLeaf) {
    currentNode.state = "SELECTED";
    let childIdx = 0;

    for (let j = 0; j < currentNode.keys.length; j++) {
      currentNode.highlightedKeyIndex = j;
      yield {
        treeState: cloneBTreeState(state),
        message: `Comparing ${key} with internal key ${currentNode.keys[j]} in [${currentNode.keys.join(" | ")}].`,
        codeContext: "INSERT",
        codeLine: 6,
      };

      if (key === currentNode.keys[j]) {
        currentNode.state = "DELETED";
        currentNode.highlightedKeyIndex = j;
        yield {
          treeState: cloneBTreeState(state),
          message: `Duplicate key ${key} already exists in internal node. Insertion rejected.`,
          codeContext: "INSERT",
          codeLine: 7,
        };
        resetStatesInPlace(state);
        yield {
          treeState: cloneBTreeState(state),
          message: `Skipped insert: key ${key} already exists in the B-Tree.`,
          codeContext: "INSERT",
          codeLine: 7,
        };
        return;
      }

      if (key < currentNode.keys[j]) {
        childIdx = j;
        break;
      }
      childIdx = j + 1;
    }

    path.push({ nodeId: currentNode.id, childIndex: childIdx });
    const nextChildId = currentNode.children[childIdx];

    yield {
      treeState: cloneBTreeState(state),
      message: `Routing ${key} down child pointer #${childIdx} from [${currentNode.keys.join(" | ")}].`,
      codeContext: "INSERT",
      codeLine: 9,
    };

    currentNode.state = "DEFAULT";
    currentNode.highlightedKeyIndex = undefined;

    const nextNode = nodeMap.get(nextChildId);
    if (!nextNode) break;
    currentNode = nextNode;
  }

  // Step 2: Inspect leaf for duplicates and find sorted insertion position
  currentNode.state = "SELECTED";
  let insertPos = 0;

  for (let j = 0; j < currentNode.keys.length; j++) {
    currentNode.highlightedKeyIndex = j;
    yield {
      treeState: cloneBTreeState(state),
      message: `Comparing ${key} with leaf key ${currentNode.keys[j]} in [${currentNode.keys.join(" | ")}].`,
      codeContext: "INSERT",
      codeLine: 10,
    };

    if (key === currentNode.keys[j]) {
      currentNode.state = "DELETED";
      currentNode.highlightedKeyIndex = j;
      yield {
        treeState: cloneBTreeState(state),
        message: `Duplicate key ${key} already exists in leaf node. Insertion rejected.`,
        codeContext: "INSERT",
        codeLine: 10,
      };
      resetStatesInPlace(state);
      yield {
        treeState: cloneBTreeState(state),
        message: `Skipped insert: key ${key} already exists in the B-Tree.`,
        codeContext: "INSERT",
        codeLine: 10,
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
    treeState: cloneBTreeState(state),
    message: `Inserted ${key} into leaf -> [${currentNode.keys.join(" | ")}].`,
    codeContext: "INSERT",
    codeLine: 11,
  };

  // Step 3: Bottom-up splitting while any node exceeds BTREE_MAX_KEYS (3)
  while (currentNode.keys.length > BTREE_MAX_KEYS) {
    const midIndex = Math.floor(BTREE_MAX_KEYS / 2); // 1 for m = 4 (splits 4 keys into [1] + promote + [2])
    const promotedKey = currentNode.keys[midIndex];

    currentNode.state = "SHIFTING";
    currentNode.highlightedKeyIndex = midIndex;

    yield {
      treeState: cloneBTreeState(state),
      message: `Node [${currentNode.keys.join(" | ")}] overflows (${currentNode.keys.length} > ${BTREE_MAX_KEYS} keys)! Triggering splitNode().`,
      codeContext: "INSERT",
      codeLine: 12,
    };

    yield {
      treeState: cloneBTreeState(state),
      message: `Median key ${promotedKey} (index ${midIndex}) selected for promotion.`,
      codeContext: "SPLIT",
      codeLine: 3,
    };

    const leftKeys = currentNode.keys.slice(0, midIndex);
    const rightKeys = currentNode.keys.slice(midIndex + 1);
    const wasLeaf = currentNode.isLeaf;
    const leftChildren = wasLeaf ? [] : currentNode.children.slice(0, midIndex + 1);
    const rightChildren = wasLeaf ? [] : currentNode.children.slice(midIndex + 1);

    const rightNode: MultiKeyNode = {
      id: nextUniqueNodeId(state.nodes, "bt"),
      keys: rightKeys,
      isLeaf: wasLeaf,
      children: rightChildren,
      state: "SHIFTING",
      level: currentNode.level,
    };

    currentNode.keys = leftKeys;
    currentNode.children = leftChildren;
    currentNode.highlightedKeyIndex = undefined;
    currentNode.state = "SHIFTING";

    state.nodes.push(rightNode);
    nodeMap.set(rightNode.id, rightNode);

    const parentInfo = path.pop();

    if (!parentInfo) {
      // Splitting the root creates a new root and increases tree height by 1
      const newRoot: MultiKeyNode = {
        id: nextUniqueNodeId(state.nodes, "bt"),
        keys: [promotedKey],
        highlightedKeyIndex: 0,
        isLeaf: false,
        children: [currentNode.id, rightNode.id],
        state: "ACCESS",
        level: 0,
      };
      state.nodes.push(newRoot);
      nodeMap.set(newRoot.id, newRoot);
      state.rootId = newRoot.id;
      recomputeLevels(state);

      yield {
        treeState: cloneBTreeState(state),
        message: `Root split! Promoted ${promotedKey} to new root [${promotedKey}]. Tree height is now ${getBTreeHeight(state)}.`,
        codeContext: "SPLIT",
        codeLine: 10,
      };

      currentNode.state = "DEFAULT";
      rightNode.state = "DEFAULT";
      currentNode = newRoot;
    } else {
      const parentNode = nodeMap.get(parentInfo.nodeId);
      if (!parentNode) break;

      parentNode.keys.splice(parentInfo.childIndex, 0, promotedKey);
      parentNode.children.splice(parentInfo.childIndex + 1, 0, rightNode.id);
      parentNode.state =
        parentNode.keys.length > BTREE_MAX_KEYS ? "SHIFTING" : "ACCESS";
      parentNode.highlightedKeyIndex = parentInfo.childIndex;
      recomputeLevels(state);

      yield {
        treeState: cloneBTreeState(state),
        message: `Split into [${leftKeys.join(" | ")}] & [${rightKeys.join(" | ")}]; promoted ${promotedKey} into parent [${parentNode.keys.join(" | ")}].`,
        codeContext: "SPLIT",
        codeLine: 12,
      };

      currentNode.state = "DEFAULT";
      rightNode.state = "DEFAULT";
      currentNode = parentNode;
    }
  }

  resetStatesInPlace(state);
  recomputeLevels(state);

  yield {
    treeState: cloneBTreeState(state),
    message: `Insert(${key}) complete. B-Tree has ${countBTreeKeys(state)} keys across height ${getBTreeHeight(state)}.`,
    codeContext: "INSERT",
    codeLine: 14,
  };
}

export function* generateBTreeSearch(
  currentState: MultiKeyTreeState,
  key: number
): Generator<BTreeAnimationStep> {
  const state = cloneBTreeState(currentState);
  resetStatesInPlace(state);

  if (!isValidBTreeKey(key)) {
    yield {
      treeState: cloneBTreeState(state),
      message: `Invalid key. Please enter an integer between ${MIN_BTREE_VALUE} and ${MAX_BTREE_VALUE}.`,
      codeContext: "SEARCH",
      codeLine: 1,
    };
    return;
  }

  if (!state.rootId || state.nodes.length === 0) {
    yield {
      treeState: cloneBTreeState(state),
      message: `B-Tree is empty. Key ${key} not found.`,
      codeContext: "SEARCH",
      codeLine: 3,
    };
    return;
  }

  const nodeMap = new Map<string, MultiKeyNode>();
  for (const node of state.nodes) {
    nodeMap.set(node.id, node);
  }

  let currentId: string | undefined = state.rootId;

  while (currentId) {
    const node = nodeMap.get(currentId);
    if (!node) break;

    node.state = "SELECTED";
    let i = 0;

    for (let j = 0; j < node.keys.length; j++) {
      node.highlightedKeyIndex = j;
      yield {
        treeState: cloneBTreeState(state),
        message: `Scanning node [${node.keys.join(" | ")}]: comparing ${key} with ${node.keys[j]}.`,
        codeContext: "SEARCH",
        codeLine: 5,
      };

      if (key === node.keys[j]) {
        node.state = "FOUND";
        node.highlightedKeyIndex = j;
        yield {
          treeState: cloneBTreeState(state),
          message: `Found key ${key} at level ${node.level} (slot ${j})!`,
          codeContext: "SEARCH",
          codeLine: 8,
        };
        return;
      }

      if (key < node.keys[j]) {
        i = j;
        break;
      }
      i = j + 1;
    }

    if (node.isLeaf) {
      node.state = "DELETED";
      node.highlightedKeyIndex = undefined;
      yield {
        treeState: cloneBTreeState(state),
        message: `Reached leaf [${node.keys.join(" | ")}] — key ${key} does not exist in the B-Tree.`,
        codeContext: "SEARCH",
        codeLine: 10,
      };
      return;
    }

    const nextChildId = node.children[i];
    yield {
      treeState: cloneBTreeState(state),
      message: `Key ${key} belongs in child subtree #${i} — descending...`,
      codeContext: "SEARCH",
      codeLine: 11,
    };

    node.state = "DEFAULT";
    node.highlightedKeyIndex = undefined;
    currentId = nextChildId;
  }
}

export function buildBTreeFromKeys(keys: readonly number[]): MultiKeyTreeState {
  let state = createEmptyBTree();
  for (const key of keys) {
    let lastState = state;
    for (const step of generateBTreeInsert(state, key)) {
      lastState = step.treeState;
    }
    state = resetBTreeVisualStates(lastState);
  }
  return state;
}
