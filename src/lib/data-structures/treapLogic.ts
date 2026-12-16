import { DSAnimationStep, TreeNodeData } from './types';
import type { TreapCodeContext } from './treapCode';

export const MIN_TREAP_KEY = -999;
export const MAX_TREAP_KEY = 999;
export const MIN_TREAP_PRIORITY = 1;
export const MAX_TREAP_PRIORITY = 99;
export const MAX_TREAP_NODES = 15;

export interface TreapEntry {
  key: number;
  priority: number;
}

export const PRESET_TREAP_ENTRIES: readonly TreapEntry[] = [
  { key: 50, priority: 82 },
  { key: 30, priority: 64 },
  { key: 70, priority: 75 },
  { key: 20, priority: 41 },
  { key: 40, priority: 53 },
  { key: 60, priority: 38 },
  { key: 80, priority: 29 },
];

let treapSeq = 0;

function generateTreapId(): string {
  treapSeq += 1;
  return `treap-${treapSeq}-${Math.random().toString(36).slice(2, 7)}`;
}

export function generateRandomTreapPriority(): number {
  return (
    Math.floor(Math.random() * (MAX_TREAP_PRIORITY - MIN_TREAP_PRIORITY + 1)) +
    MIN_TREAP_PRIORITY
  );
}

export function isValidTreapKey(key: number): boolean {
  return Number.isSafeInteger(key) && key >= MIN_TREAP_KEY && key <= MAX_TREAP_KEY;
}

export function isValidTreapPriority(priority: number): boolean {
  return (
    Number.isSafeInteger(priority) &&
    priority >= MIN_TREAP_PRIORITY &&
    priority <= MAX_TREAP_PRIORITY
  );
}

function cloneTree(tree: TreeNodeData[]): TreeNodeData[] {
  return tree.map((node) => ({
    ...node,
    children: node.children ? [...node.children] : undefined,
    auxiliary: node.auxiliary ? { ...node.auxiliary } : undefined,
  }));
}

function resetNodeStates(tree: TreeNodeData[]): void {
  for (const node of tree) {
    node.state = 'DEFAULT';
  }
}

export function findTreapRootId(tree: TreeNodeData[]): string | null {
  if (tree.length === 0) return null;
  const childIds = new Set<string>();
  for (const node of tree) {
    if (node.left) childIds.add(node.left);
    if (node.right) childIds.add(node.right);
  }
  const root =
    tree.find((n) => n.isVisible && !childIds.has(n.id)) ??
    tree.find((n) => !childIds.has(n.id));
  return root ? root.id : tree[0].id;
}

function getNode(tree: TreeNodeData[], id: string | null | undefined): TreeNodeData | undefined {
  if (!id) return undefined;
  return tree.find((n) => n.id === id);
}

export function getNodePriority(node: TreeNodeData | undefined): number {
  const prio = node?.auxiliary?.priority;
  return typeof prio === 'number' && Number.isFinite(prio) ? prio : 0;
}

function buildParentMap(tree: TreeNodeData[], rootId: string | null): Map<string, string | null> {
  const parentMap = new Map<string, string | null>();
  if (!rootId) return parentMap;

  const nodeMap = new Map<string, TreeNodeData>();
  for (const node of tree) {
    nodeMap.set(node.id, node);
  }

  const visited = new Set<string>();
  const stack: Array<{ id: string; parentId: string | null }> = [{ id: rootId, parentId: null }];

  while (stack.length > 0) {
    const item = stack.pop();
    if (!item || visited.has(item.id)) continue;
    const node = nodeMap.get(item.id);
    if (!node) continue;
    visited.add(item.id);
    parentMap.set(item.id, item.parentId);
    if (node.right) stack.push({ id: node.right, parentId: item.id });
    if (node.left) stack.push({ id: node.left, parentId: item.id });
  }

  return parentMap;
}

function recalculateTreapLayout(tree: TreeNodeData[], rootId: string | null): void {
  if (!rootId || tree.length === 0) return;

  const nodeMap = new Map<string, TreeNodeData>();
  for (const node of tree) {
    nodeMap.set(node.id, node);
  }

  const ordered: Array<{ node: TreeNodeData; depth: number }> = [];
  const visited = new Set<string>();

  function inOrder(id: string | null | undefined, depth: number): void {
    if (!id || visited.has(id)) return;
    const node = nodeMap.get(id);
    if (!node) return;
    visited.add(id);
    inOrder(node.left, depth + 1);
    ordered.push({ node, depth });
    inOrder(node.right, depth + 1);
  }

  inOrder(rootId, 0);

  const count = ordered.length;
  if (count === 0) return;

  if (count === 1) {
    ordered[0].node.x = 50;
    ordered[0].node.y = 40;
    return;
  }

  const step = Math.min(20, 84 / (count - 1));
  const totalWidth = step * (count - 1);
  const startX = 50 - totalWidth / 2;

  for (let i = 0; i < count; i++) {
    ordered[i].node.x = Math.min(92, Math.max(8, startX + i * step));
    ordered[i].node.y = 40 + ordered[i].depth * 80;
  }
}

function leftRotate(tree: TreeNodeData[], rootId: string, xId: string): string {
  const xNode = getNode(tree, xId);
  if (!xNode || !xNode.right) return rootId;
  const yId = xNode.right;
  const yNode = getNode(tree, yId);
  if (!yNode) return rootId;

  const parentMap = buildParentMap(tree, rootId);
  const xParentId = parentMap.get(xId) ?? null;

  xNode.right = yNode.left ?? null;
  yNode.left = xId;

  if (xParentId === null) {
    return yId;
  }

  const xParent = getNode(tree, xParentId);
  if (xParent) {
    if (xParent.left === xId) xParent.left = yId;
    else if (xParent.right === xId) xParent.right = yId;
  }
  return rootId;
}

function rightRotate(tree: TreeNodeData[], rootId: string, yId: string): string {
  const yNode = getNode(tree, yId);
  if (!yNode || !yNode.left) return rootId;
  const xId = yNode.left;
  const xNode = getNode(tree, xId);
  if (!xNode) return rootId;

  const parentMap = buildParentMap(tree, rootId);
  const yParentId = parentMap.get(yId) ?? null;

  yNode.left = xNode.right ?? null;
  xNode.right = yId;

  if (yParentId === null) {
    return xId;
  }

  const yParent = getNode(tree, yParentId);
  if (yParent) {
    if (yParent.left === yId) yParent.left = xId;
    else if (yParent.right === yId) yParent.right = xId;
  }
  return rootId;
}

function makeStep(
  tree: TreeNodeData[],
  message: string,
  code: TreapCodeContext,
  codeLine?: number
): DSAnimationStep {
  return {
    arrayState: [],
    treeState: cloneTree(tree),
    message,
    codeLine,
    auxiliary: { code },
  };
}

function* insertTreapInternal(
  currentTree: TreeNodeData[],
  key: number,
  priorityInput: number | undefined,
  nextId: () => string
): Generator<DSAnimationStep> {
  const tree = cloneTree(currentTree);
  resetNodeStates(tree);

  if (!isValidTreapKey(key)) {
    yield makeStep(
      tree,
      `Khóa không hợp lệ. Vui lòng nhập số nguyên trong khoảng [${MIN_TREAP_KEY}, ${MAX_TREAP_KEY}].`,
      'INSERT'
    );
    return;
  }

  const priority = priorityInput === undefined ? generateRandomTreapPriority() : priorityInput;
  if (!isValidTreapPriority(priority)) {
    yield makeStep(
      tree,
      `Độ ưu tiên không hợp lệ. Vui lòng nhập số nguyên trong khoảng [${MIN_TREAP_PRIORITY}, ${MAX_TREAP_PRIORITY}].`,
      'INSERT'
    );
    return;
  }

  if (tree.length >= MAX_TREAP_NODES) {
    yield makeStep(
      tree,
      `Treap đã đạt giới hạn tối đa ${MAX_TREAP_NODES} nút. Hãy xóa bớt nút hoặc Reset.`,
      'INSERT'
    );
    return;
  }

  let rootId = findTreapRootId(tree);

  if (!rootId) {
    yield makeStep(
      tree,
      `Treap đang rỗng. Tạo nút gốc mới (khóa = ${key}, ưu tiên p:${priority}).`,
      'INSERT',
      2
    );
    const newNode: TreeNodeData = {
      id: nextId(),
      value: key,
      state: 'ACCESS',
      x: 50,
      y: 40,
      left: null,
      right: null,
      isVisible: true,
      auxiliary: { priority },
    };
    tree.push(newNode);
    yield makeStep(
      tree,
      `Đã tạo nút gốc ${key} với độ ưu tiên p:${priority}.`,
      'INSERT',
      3
    );
    resetNodeStates(tree);
    yield makeStep(
      tree,
      `Hoàn tất chèn (${key}, p:${priority}) làm gốc của Treap.`,
      'INSERT',
      14
    );
    return;
  }

  yield makeStep(
    tree,
    `Bắt đầu chèn nút (khóa = ${key}, ưu tiên p:${priority}) theo thứ tự BST...`,
    'INSERT',
    1
  );

  // Step 1: Standard BST insert by key
  let currId: string | null = rootId;
  let parentId: string | null = null;
  let isLeft = false;

  while (currId) {
    const currNode = getNode(tree, currId);
    if (!currNode) break;

    currNode.state = 'SELECTED';
    yield makeStep(
      tree,
      `So sánh khóa ${key} với nút ${currNode.value} (p:${getNodePriority(currNode)})...`,
      'INSERT',
      4
    );

    if (key === currNode.value) {
      currNode.state = 'FOUND';
      yield makeStep(
        tree,
        `Khóa ${key} đã tồn tại trong Treap — bỏ qua thao tác chèn trùng lặp.`,
        'INSERT',
        5
      );
      resetNodeStates(tree);
      yield makeStep(
        tree,
        `Không chèn vì khóa ${key} đã có sẵn trong Treap.`,
        'INSERT',
        5
      );
      return;
    }

    parentId = currNode.id;
    if (key < (currNode.value as number)) {
      isLeft = true;
      yield makeStep(tree, `${key} < ${currNode.value} → đi sang nhánh trái.`, 'INSERT', 7);
      currNode.state = 'DEFAULT';
      currId = currNode.left ?? null;
    } else {
      isLeft = false;
      yield makeStep(tree, `${key} > ${currNode.value} → đi sang nhánh phải.`, 'INSERT', 11);
      currNode.state = 'DEFAULT';
      currId = currNode.right ?? null;
    }
  }

  const parentNode = getNode(tree, parentId);
  if (!parentNode) return;

  const newNode: TreeNodeData = {
    id: nextId(),
    value: key,
    state: 'ACCESS',
    x: parentNode.x,
    y: parentNode.y + 80,
    left: null,
    right: null,
    isVisible: true,
    auxiliary: { priority },
  };

  if (isLeft) parentNode.left = newNode.id;
  else parentNode.right = newNode.id;

  tree.push(newNode);
  recalculateTreapLayout(tree, rootId);
  yield makeStep(
    tree,
    `Chèn lá (${key}, p:${priority}) làm con ${isLeft ? 'trái' : 'phải'} của ${parentNode.value} (p:${getNodePriority(parentNode)}). Kiểm tra tính chất Max-Heap...`,
    'INSERT',
    3
  );

  // Step 2: Bubble up via rotations to restore Max-Heap property
  while (newNode.id !== rootId) {
    const parentMap = buildParentMap(tree, rootId);
    const pId = parentMap.get(newNode.id) ?? null;
    if (!pId) break;
    const pNode = getNode(tree, pId);
    if (!pNode) break;

    const pPrio = getNodePriority(pNode);
    if (priority <= pPrio) {
      resetNodeStates(tree);
      newNode.state = 'ACCESS';
      pNode.state = 'ACCESS';
      yield makeStep(
        tree,
        `Tính chất Max-Heap đã thỏa mãn: p:${priority} ≤ p:${pPrio} (cha ${pNode.value}). Dừng xoay!`,
        'INSERT',
        14
      );
      break;
    }

    resetNodeStates(tree);
    newNode.state = 'FOUND';
    pNode.state = 'SHIFTING';

    if (pNode.left === newNode.id) {
      yield makeStep(
        tree,
        `Vi phạm Max-Heap ở nhánh trái: p:${priority} (nút ${key}) > p:${pPrio} (cha ${pNode.value}) → Xoay Phải (Right Rotate) tại ${pNode.value}!`,
        'INSERT',
        8
      );
      rootId = rightRotate(tree, rootId, pId);
      recalculateTreapLayout(tree, rootId);
      yield makeStep(
        tree,
        `Hoàn tất Right Rotate tại ${pNode.value}: nút (${key}, p:${priority}) đã nổi lên trên ${pNode.value} mà vẫn giữ nguyên thứ tự BST!`,
        'INSERT',
        9
      );
    } else {
      yield makeStep(
        tree,
        `Vi phạm Max-Heap ở nhánh phải: p:${priority} (nút ${key}) > p:${pPrio} (cha ${pNode.value}) → Xoay Trái (Left Rotate) tại ${pNode.value}!`,
        'INSERT',
        12
      );
      rootId = leftRotate(tree, rootId, pId);
      recalculateTreapLayout(tree, rootId);
      yield makeStep(
        tree,
        `Hoàn tất Left Rotate tại ${pNode.value}: nút (${key}, p:${priority}) đã nổi lên trên ${pNode.value} mà vẫn giữ nguyên thứ tự BST!`,
        'INSERT',
        13
      );
    }
  }

  recalculateTreapLayout(tree, rootId);
  resetNodeStates(tree);
  yield makeStep(
    tree,
    `Hoàn tất Insert(${key}, p:${priority})! Cả hai tính chất BST (khóa) và Max-Heap (ưu tiên) đều được bảo toàn.`,
    'INSERT',
    14
  );
}

export function* generateTreapInsert(
  currentTree: TreeNodeData[],
  key: number,
  priority?: number
): Generator<DSAnimationStep> {
  yield* insertTreapInternal(currentTree, key, priority, generateTreapId);
}

export function* generateTreapSearch(
  currentTree: TreeNodeData[],
  key: number
): Generator<DSAnimationStep> {
  const tree = cloneTree(currentTree);
  resetNodeStates(tree);

  if (!isValidTreapKey(key)) {
    yield makeStep(
      tree,
      `Khóa không hợp lệ. Vui lòng nhập số nguyên trong khoảng [${MIN_TREAP_KEY}, ${MAX_TREAP_KEY}].`,
      'SEARCH'
    );
    return;
  }

  const rootId = findTreapRootId(tree);
  if (!rootId) {
    yield makeStep(tree, `Treap đang rỗng — không tìm thấy khóa ${key}.`, 'SEARCH', 10);
    return;
  }

  yield makeStep(tree, `Bắt đầu tìm kiếm khóa ${key} theo quy tắc BST...`, 'SEARCH', 2);

  let currId: string | null = rootId;
  while (currId) {
    const currNode = getNode(tree, currId);
    if (!currNode) break;

    currNode.state = 'SELECTED';
    yield makeStep(
      tree,
      `Đang kiểm tra nút ${currNode.value} (p:${getNodePriority(currNode)})...`,
      'SEARCH',
      3
    );

    if (key === currNode.value) {
      currNode.state = 'FOUND';
      yield makeStep(
        tree,
        `Tìm thấy khóa ${key} (độ ưu tiên p:${getNodePriority(currNode)})!`,
        'SEARCH',
        5
      );
      resetNodeStates(tree);
      yield makeStep(
        tree,
        `Hoàn tất tìm kiếm: Khóa ${key} tồn tại trong Treap.`,
        'SEARCH',
        5
      );
      return;
    }

    if (key < (currNode.value as number)) {
      yield makeStep(tree, `${key} < ${currNode.value} → rẽ sang nhánh trái.`, 'SEARCH', 7);
      currNode.state = 'DEFAULT';
      currId = currNode.left ?? null;
    } else {
      yield makeStep(tree, `${key} > ${currNode.value} → rẽ sang nhánh phải.`, 'SEARCH', 9);
      currNode.state = 'DEFAULT';
      currId = currNode.right ?? null;
    }
  }

  resetNodeStates(tree);
  yield makeStep(tree, `Không tìm thấy khóa ${key} trong Treap.`, 'SEARCH', 10);
}

export function* generateTreapDelete(
  currentTree: TreeNodeData[],
  key: number
): Generator<DSAnimationStep> {
  let tree = cloneTree(currentTree);
  resetNodeStates(tree);

  if (!isValidTreapKey(key)) {
    yield makeStep(
      tree,
      `Khóa không hợp lệ. Vui lòng nhập số nguyên trong khoảng [${MIN_TREAP_KEY}, ${MAX_TREAP_KEY}].`,
      'DELETE'
    );
    return;
  }

  let rootId = findTreapRootId(tree);
  if (!rootId) {
    yield makeStep(tree, `Treap đang rỗng — không có nút nào để xóa.`, 'DELETE', 2);
    return;
  }

  yield makeStep(tree, `Bắt đầu tìm khóa ${key} để xóa khỏi Treap...`, 'DELETE', 1);

  let currId: string | null = rootId;
  let targetId: string | null = null;

  while (currId) {
    const currNode = getNode(tree, currId);
    if (!currNode) break;

    currNode.state = 'SELECTED';
    yield makeStep(
      tree,
      `So sánh ${key} với nút ${currNode.value} (p:${getNodePriority(currNode)})...`,
      'DELETE',
      3
    );

    if (key === currNode.value) {
      targetId = currNode.id;
      break;
    }

    if (key < (currNode.value as number)) {
      yield makeStep(tree, `${key} < ${currNode.value} → đi sang nhánh trái.`, 'DELETE', 4);
      currNode.state = 'DEFAULT';
      currId = currNode.left ?? null;
    } else {
      yield makeStep(tree, `${key} > ${currNode.value} → đi sang nhánh phải.`, 'DELETE', 6);
      currNode.state = 'DEFAULT';
      currId = currNode.right ?? null;
    }
  }

  if (!targetId) {
    resetNodeStates(tree);
    yield makeStep(tree, `Không tìm thấy khóa ${key} trong Treap — không thể xóa.`, 'DELETE', 2);
    return;
  }

  const targetNode = getNode(tree, targetId);
  if (!targetNode) return;

  resetNodeStates(tree);
  targetNode.state = 'DELETED';
  yield makeStep(
    tree,
    `Tìm thấy nút ${key} (p:${getNodePriority(targetNode)}). Xoay đẩy nút ${key} xuống dần cho tới khi trở thành lá (ưu tiên con có p cao hơn lên thay)!`,
    'DELETE',
    7
  );

  // Rotate target downward until it becomes a leaf
  while (targetNode.left || targetNode.right) {
    const leftChild = getNode(tree, targetNode.left);
    const rightChild = getNode(tree, targetNode.right);

    const shouldRightRotate =
      !rightChild ||
      (leftChild !== undefined && getNodePriority(leftChild) >= getNodePriority(rightChild));

    resetNodeStates(tree);
    targetNode.state = 'DELETED';

    if (shouldRightRotate && leftChild) {
      leftChild.state = 'SHIFTING';
      const reason = rightChild
        ? `con trái ${leftChild.value} (p:${getNodePriority(leftChild)}) ≥ con phải ${rightChild.value} (p:${getNodePriority(rightChild)})`
        : `chỉ có con trái ${leftChild.value} (p:${getNodePriority(leftChild)})`;

      yield makeStep(
        tree,
        `Đẩy ${key} xuống: ${reason} → Xoay Phải tại ${key} để đưa ${leftChild.value} lên trên!`,
        'DELETE',
        12
      );

      rootId = rightRotate(tree, rootId, targetId);
      recalculateTreapLayout(tree, rootId);
      yield makeStep(
        tree,
        `Hoàn tất Right Rotate: ${leftChild.value} lên thay vị trí, nút ${key} tụt xuống nhánh phải.`,
        'DELETE',
        13
      );
    } else if (rightChild) {
      rightChild.state = 'SHIFTING';
      const reason = leftChild
        ? `con phải ${rightChild.value} (p:${getNodePriority(rightChild)}) > con trái ${leftChild.value} (p:${getNodePriority(leftChild)})`
        : `chỉ có con phải ${rightChild.value} (p:${getNodePriority(rightChild)})`;

      yield makeStep(
        tree,
        `Đẩy ${key} xuống: ${reason} → Xoay Trái tại ${key} để đưa ${rightChild.value} lên trên!`,
        'DELETE',
        15
      );

      rootId = leftRotate(tree, rootId, targetId);
      recalculateTreapLayout(tree, rootId);
      yield makeStep(
        tree,
        `Hoàn tất Left Rotate: ${rightChild.value} lên thay vị trí, nút ${key} tụt xuống nhánh trái.`,
        'DELETE',
        16
      );
    } else {
      break;
    }
  }

  // Target is now a leaf — remove it cleanly
  resetNodeStates(tree);
  targetNode.state = 'DELETED';
  yield makeStep(
    tree,
    `Nút ${key} đã trở thành nút lá (không còn con nào) → tiến hành gỡ bỏ khỏi Treap!`,
    'DELETE',
    9
  );

  const parentMap = buildParentMap(tree, rootId);
  const parentId = parentMap.get(targetId) ?? null;

  if (parentId === null) {
    rootId = null;
  } else {
    const parent = getNode(tree, parentId);
    if (parent) {
      if (parent.left === targetId) parent.left = null;
      else if (parent.right === targetId) parent.right = null;
    }
  }

  tree = tree.filter((n) => n.id !== targetId);
  recalculateTreapLayout(tree, rootId);
  resetNodeStates(tree);

  yield makeStep(
    tree,
    tree.length === 0
      ? `Đã xóa nút cuối cùng ${key}. Treap hiện đang rỗng.`
      : `Hoàn tất Delete(${key})! Treap vẫn đảm bảo toàn vẹn BST và Max-Heap.`,
    'DELETE',
    17
  );
}

export function createPresetTreap(
  entries: readonly TreapEntry[] = PRESET_TREAP_ENTRIES
): TreeNodeData[] {
  let tree: TreeNodeData[] = [];
  let presetIdx = 0;
  for (const entry of entries) {
    let lastTree = tree;
    for (const step of insertTreapInternal(
      tree,
      entry.key,
      entry.priority,
      () => `treap-preset-${++presetIdx}`
    )) {
      if (step.treeState) {
        lastTree = step.treeState;
      }
    }
    tree = lastTree;
  }
  resetNodeStates(tree);
  return cloneTree(tree);
}
