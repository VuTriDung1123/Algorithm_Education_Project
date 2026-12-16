import { DSAnimationStep, TreeNodeData } from './types';
import type { SplayCodeContext } from './splayCode';

export const MIN_SPLAY_VALUE = -999;
export const MAX_SPLAY_VALUE = 999;
export const MAX_SPLAY_NODES = 15;
export const PRESET_SPLAY_VALUES: readonly number[] = [10, 50, 20, 40, 30, 25];

let splaySeq = 0;

function generateSplayId(): string {
  splaySeq += 1;
  return `splay-${splaySeq}-${Math.random().toString(36).slice(2, 7)}`;
}

export function isValidSplayValue(value: number): boolean {
  return Number.isSafeInteger(value) && value >= MIN_SPLAY_VALUE && value <= MAX_SPLAY_VALUE;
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

export function findSplayRootId(tree: TreeNodeData[]): string | null {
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

function recalculateSplayLayout(
  tree: TreeNodeData[],
  primaryRootId: string | null,
  secondaryRootId: string | null = null
): void {
  if (tree.length === 0 || (!primaryRootId && !secondaryRootId)) return;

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

  if (primaryRootId) inOrder(primaryRootId, 0);
  if (secondaryRootId) inOrder(secondaryRootId, 0);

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
  code: SplayCodeContext,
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

function* splaySubtree(
  tree: TreeNodeData[],
  initialRootId: string,
  targetId: string,
  secondaryRootId: string | null = null
): Generator<DSAnimationStep, string, void> {
  let rootId = initialRootId;
  const targetNode = getNode(tree, targetId);
  if (!targetNode) return rootId;

  if (targetId === rootId) {
    targetNode.state = 'FOUND';
    yield makeStep(
      tree,
      `Nút ${targetNode.value} đã nằm sẵn ở gốc — không cần thực hiện phép xoay Splay.`,
      'SPLAY',
      19
    );
    return rootId;
  }

  yield makeStep(
    tree,
    `Bắt đầu Splay nút ${targetNode.value} lên vị trí gốc...`,
    'SPLAY',
    1
  );

  while (targetId !== rootId) {
    const parentMap = buildParentMap(tree, rootId);
    const pId = parentMap.get(targetId) ?? null;
    if (!pId) break;
    const gId = parentMap.get(pId) ?? null;

    const pNode = getNode(tree, pId);
    const gNode = getNode(tree, gId);
    if (!pNode) break;

    if (!gId || !gNode) {
      // Case 1: ZIG (parent is root)
      resetNodeStates(tree);
      targetNode.state = 'FOUND';
      pNode.state = 'SHIFTING';

      if (pNode.left === targetId) {
        yield makeStep(
          tree,
          `Zig (Trái): Cha ${pNode.value} đang là gốc → Xoay Phải tại ${pNode.value} để đưa ${targetNode.value} lên gốc.`,
          'SPLAY',
          5
        );
        rootId = rightRotate(tree, rootId, pId);
        recalculateSplayLayout(tree, rootId, secondaryRootId);
        yield makeStep(
          tree,
          `Hoàn tất phép xoay Zig (Right Rotate tại ${pNode.value}): nút ${targetNode.value} trở thành gốc!`,
          'SPLAY',
          5
        );
      } else {
        yield makeStep(
          tree,
          `Zig (Phải): Cha ${pNode.value} đang là gốc → Xoay Trái tại ${pNode.value} để đưa ${targetNode.value} lên gốc.`,
          'SPLAY',
          6
        );
        rootId = leftRotate(tree, rootId, pId);
        recalculateSplayLayout(tree, rootId, secondaryRootId);
        yield makeStep(
          tree,
          `Hoàn tất phép xoay Zig (Left Rotate tại ${pNode.value}): nút ${targetNode.value} trở thành gốc!`,
          'SPLAY',
          6
        );
      }
    } else if (pNode.left === targetId && gNode.left === pId) {
      // Case 2a: ZIG-ZIG (LL) — rotate grandparent FIRST, then parent!
      resetNodeStates(tree);
      targetNode.state = 'FOUND';
      pNode.state = 'SHIFTING';
      gNode.state = 'SHIFTING';

      yield makeStep(
        tree,
        `Zig-Zig (Trái-Trái LL) với Ông ${gNode.value} → Cha ${pNode.value} → ${targetNode.value}: Bước 1 xoay Phải tại Ông ${gNode.value} trước!`,
        'SPLAY',
        8
      );
      rootId = rightRotate(tree, rootId, gId);
      recalculateSplayLayout(tree, rootId, secondaryRootId);
      yield makeStep(
        tree,
        `Zig-Zig (LL) Bước 1 xong (Right Rotate tại ${gNode.value}). Bước 2: Xoay Phải tại Cha ${pNode.value}.`,
        'SPLAY',
        9
      );

      rootId = rightRotate(tree, rootId, pId);
      recalculateSplayLayout(tree, rootId, secondaryRootId);
      yield makeStep(
        tree,
        `Hoàn tất Zig-Zig (LL): nút ${targetNode.value} đã leo lên 2 bậc!`,
        'SPLAY',
        9
      );
    } else if (pNode.right === targetId && gNode.right === pId) {
      // Case 2b: ZIG-ZIG (RR) — rotate grandparent FIRST, then parent!
      resetNodeStates(tree);
      targetNode.state = 'FOUND';
      pNode.state = 'SHIFTING';
      gNode.state = 'SHIFTING';

      yield makeStep(
        tree,
        `Zig-Zig (Phải-Phải RR) với Ông ${gNode.value} → Cha ${pNode.value} → ${targetNode.value}: Bước 1 xoay Trái tại Ông ${gNode.value} trước!`,
        'SPLAY',
        11
      );
      rootId = leftRotate(tree, rootId, gId);
      recalculateSplayLayout(tree, rootId, secondaryRootId);
      yield makeStep(
        tree,
        `Zig-Zig (RR) Bước 1 xong (Left Rotate tại ${gNode.value}). Bước 2: Xoay Trái tại Cha ${pNode.value}.`,
        'SPLAY',
        12
      );

      rootId = leftRotate(tree, rootId, pId);
      recalculateSplayLayout(tree, rootId, secondaryRootId);
      yield makeStep(
        tree,
        `Hoàn tất Zig-Zig (RR): nút ${targetNode.value} đã leo lên 2 bậc!`,
        'SPLAY',
        12
      );
    } else if (pNode.right === targetId && gNode.left === pId) {
      // Case 3a: ZIG-ZAG (LR) — rotate parent FIRST, then grandparent!
      resetNodeStates(tree);
      targetNode.state = 'FOUND';
      pNode.state = 'SHIFTING';
      gNode.state = 'SHIFTING';

      yield makeStep(
        tree,
        `Zig-Zag (Trái-Phải LR) với Ông ${gNode.value} → Cha ${pNode.value} → ${targetNode.value}: Bước 1 xoay Trái tại Cha ${pNode.value}.`,
        'SPLAY',
        14
      );
      rootId = leftRotate(tree, rootId, pId);
      recalculateSplayLayout(tree, rootId, secondaryRootId);
      yield makeStep(
        tree,
        `Zig-Zag (LR) Bước 1 xong (Left Rotate tại ${pNode.value}). Bước 2: Xoay Phải tại Ông ${gNode.value}.`,
        'SPLAY',
        15
      );

      rootId = rightRotate(tree, rootId, gId);
      recalculateSplayLayout(tree, rootId, secondaryRootId);
      yield makeStep(
        tree,
        `Hoàn tất Zig-Zag (LR): nút ${targetNode.value} đã leo lên 2 bậc!`,
        'SPLAY',
        15
      );
    } else {
      // Case 3b: ZIG-ZAG (RL) — rotate parent FIRST, then grandparent!
      resetNodeStates(tree);
      targetNode.state = 'FOUND';
      pNode.state = 'SHIFTING';
      gNode.state = 'SHIFTING';

      yield makeStep(
        tree,
        `Zig-Zag (Phải-Trái RL) với Ông ${gNode.value} → Cha ${pNode.value} → ${targetNode.value}: Bước 1 xoay Phải tại Cha ${pNode.value}.`,
        'SPLAY',
        17
      );
      rootId = rightRotate(tree, rootId, pId);
      recalculateSplayLayout(tree, rootId, secondaryRootId);
      yield makeStep(
        tree,
        `Zig-Zag (RL) Bước 1 xong (Right Rotate tại ${pNode.value}). Bước 2: Xoay Trái tại Ông ${gNode.value}.`,
        'SPLAY',
        18
      );

      rootId = leftRotate(tree, rootId, gId);
      recalculateSplayLayout(tree, rootId, secondaryRootId);
      yield makeStep(
        tree,
        `Hoàn tất Zig-Zag (RL): nút ${targetNode.value} đã leo lên 2 bậc!`,
        'SPLAY',
        18
      );
    }
  }

  return rootId;
}

function* insertSplayInternal(
  currentTree: TreeNodeData[],
  value: number,
  nextId: () => string
): Generator<DSAnimationStep> {
  const tree = cloneTree(currentTree);
  resetNodeStates(tree);

  if (!isValidSplayValue(value)) {
    yield makeStep(
      tree,
      `Giá trị không hợp lệ. Vui lòng nhập số nguyên trong khoảng [${MIN_SPLAY_VALUE}, ${MAX_SPLAY_VALUE}].`,
      'INSERT'
    );
    return;
  }

  let rootId = findSplayRootId(tree);

  if (!rootId) {
    yield makeStep(tree, `Cây đang rỗng. Tạo nút gốc mới ${value}.`, 'INSERT', 2);
    const newNode: TreeNodeData = {
      id: nextId(),
      value,
      state: 'ACCESS',
      x: 50,
      y: 40,
      left: null,
      right: null,
      isVisible: true,
    };
    tree.push(newNode);
    yield makeStep(tree, `Đã tạo nút ${value} tại gốc.`, 'INSERT', 3);
    resetNodeStates(tree);
    yield makeStep(tree, `Hoàn tất chèn ${value} làm gốc của Splay Tree.`, 'INSERT', 3);
    return;
  }

  yield makeStep(tree, `Bắt đầu chèn khóa ${value} vào Splay Tree...`, 'INSERT', 1);

  let currId: string | null = rootId;
  let parentId: string | null = null;
  let isLeft = false;

  while (currId) {
    const currNode = getNode(tree, currId);
    if (!currNode) break;

    currNode.state = 'SELECTED';
    yield makeStep(tree, `So sánh ${value} với nút ${currNode.value}...`, 'INSERT', 5);

    if (value === currNode.value) {
      currNode.state = 'FOUND';
      yield makeStep(
        tree,
        `Khóa ${value} đã tồn tại — không tạo bản sao, nhưng Splay nút ${value} lên gốc để tối ưu truy cập!`,
        'INSERT',
        8
      );
      rootId = yield* splaySubtree(tree, rootId, currNode.id);
      recalculateSplayLayout(tree, rootId);
      resetNodeStates(tree);
      yield makeStep(
        tree,
        `Khóa ${value} đã được đưa lên gốc của Splay Tree.`,
        'INSERT',
        8
      );
      return;
    }

    parentId = currNode.id;
    if (value < (currNode.value as number)) {
      isLeft = true;
      yield makeStep(tree, `${value} < ${currNode.value} → đi sang nhánh trái.`, 'INSERT', 9);
      currNode.state = 'DEFAULT';
      currId = currNode.left ?? null;
    } else {
      isLeft = false;
      yield makeStep(tree, `${value} > ${currNode.value} → đi sang nhánh phải.`, 'INSERT', 10);
      currNode.state = 'DEFAULT';
      currId = currNode.right ?? null;
    }
  }

  if (tree.length >= MAX_SPLAY_NODES) {
    resetNodeStates(tree);
    yield makeStep(
      tree,
      `Splay Tree đã đạt giới hạn tối đa ${MAX_SPLAY_NODES} nút. Hãy xóa bớt nút hoặc Reset.`,
      'INSERT'
    );
    return;
  }

  const parentNode = getNode(tree, parentId);
  if (!parentNode) return;

  const newNode: TreeNodeData = {
    id: nextId(),
    value,
    state: 'ACCESS',
    x: parentNode.x,
    y: parentNode.y + 80,
    left: null,
    right: null,
    isVisible: true,
  };

  if (isLeft) parentNode.left = newNode.id;
  else parentNode.right = newNode.id;

  tree.push(newNode);
  recalculateSplayLayout(tree, rootId);
  yield makeStep(
    tree,
    `Chèn nút ${value} làm con ${isLeft ? 'trái' : 'phải'} của ${parentNode.value}. Tiếp theo sẽ Splay ${value} lên gốc!`,
    'INSERT',
    isLeft ? 12 : 13
  );

  rootId = yield* splaySubtree(tree, rootId, newNode.id);
  recalculateSplayLayout(tree, rootId);
  resetNodeStates(tree);
  yield makeStep(
    tree,
    `Hoàn tất Insert(${value}): nút ${value} đã trở thành gốc mới của Splay Tree!`,
    'INSERT',
    14
  );
}

export function* generateSplayInsert(
  currentTree: TreeNodeData[],
  value: number
): Generator<DSAnimationStep> {
  yield* insertSplayInternal(currentTree, value, generateSplayId);
}

export function* generateSplaySearch(
  currentTree: TreeNodeData[],
  value: number
): Generator<DSAnimationStep> {
  const tree = cloneTree(currentTree);
  resetNodeStates(tree);

  if (!isValidSplayValue(value)) {
    yield makeStep(
      tree,
      `Giá trị không hợp lệ. Vui lòng nhập số nguyên trong khoảng [${MIN_SPLAY_VALUE}, ${MAX_SPLAY_VALUE}].`,
      'SEARCH'
    );
    return;
  }

  let rootId = findSplayRootId(tree);
  if (!rootId) {
    yield makeStep(tree, `Splay Tree đang rỗng — không tìm thấy khóa ${value}.`, 'SEARCH', 2);
    return;
  }

  yield makeStep(tree, `Bắt đầu tìm kiếm khóa ${value} trong Splay Tree...`, 'SEARCH', 3);

  let currId: string | null = rootId;
  let lastVisitedId: string = rootId;
  let foundId: string | null = null;

  while (currId) {
    const currNode = getNode(tree, currId);
    if (!currNode) break;
    lastVisitedId = currNode.id;

    currNode.state = 'SELECTED';
    yield makeStep(tree, `Kiểm tra nút ${currNode.value}...`, 'SEARCH', 4);

    if (value === currNode.value) {
      foundId = currNode.id;
      currNode.state = 'FOUND';
      yield makeStep(
        tree,
        `Tìm thấy khóa ${value}! Tiến hành Splay nút ${value} lên gốc để tăng tốc truy cập kế tiếp.`,
        'SEARCH',
        7
      );
      break;
    }

    if (value < (currNode.value as number)) {
      yield makeStep(tree, `${value} < ${currNode.value} → rẽ sang nhánh trái.`, 'SEARCH', 8);
      currNode.state = 'DEFAULT';
      currId = currNode.left ?? null;
    } else {
      yield makeStep(tree, `${value} > ${currNode.value} → rẽ sang nhánh phải.`, 'SEARCH', 9);
      currNode.state = 'DEFAULT';
      currId = currNode.right ?? null;
    }
  }

  if (foundId) {
    rootId = yield* splaySubtree(tree, rootId, foundId);
    recalculateSplayLayout(tree, rootId);
    resetNodeStates(tree);
    yield makeStep(
      tree,
      `Tìm thấy ${value} và đã đưa nút ${value} lên gốc Splay Tree!`,
      'SEARCH',
      7
    );
    return;
  }

  const lastNode = getNode(tree, lastVisitedId);
  if (lastNode) {
    lastNode.state = 'ACCESS';
    yield makeStep(
      tree,
      `Không tìm thấy ${value}. Theo cơ chế Splay Tree, đưa nút cuối cùng vừa duyệt (${lastNode.value}) lên gốc!`,
      'SEARCH',
      11
    );
    rootId = yield* splaySubtree(tree, rootId, lastVisitedId);
  }

  recalculateSplayLayout(tree, rootId);
  resetNodeStates(tree);
  yield makeStep(
    tree,
    `Không tìm thấy khóa ${value}. Nút truy cập gần nhất (${lastNode?.value ?? ''}) đã trở thành gốc.`,
    'SEARCH',
    11
  );
}

export function* generateSplayDelete(
  currentTree: TreeNodeData[],
  value: number
): Generator<DSAnimationStep> {
  let tree = cloneTree(currentTree);
  resetNodeStates(tree);

  if (!isValidSplayValue(value)) {
    yield makeStep(
      tree,
      `Giá trị không hợp lệ. Vui lòng nhập số nguyên trong khoảng [${MIN_SPLAY_VALUE}, ${MAX_SPLAY_VALUE}].`,
      'DELETE'
    );
    return;
  }

  let rootId = findSplayRootId(tree);
  if (!rootId) {
    yield makeStep(tree, `Splay Tree đang rỗng — không có nút nào để xóa.`, 'DELETE', 2);
    return;
  }

  yield makeStep(tree, `Bắt đầu xóa khóa ${value}: tìm nút cần xóa trước khi Splay lên gốc...`, 'DELETE', 3);

  let currId: string | null = rootId;
  let lastVisitedId: string = rootId;
  let targetId: string | null = null;

  while (currId) {
    const currNode = getNode(tree, currId);
    if (!currNode) break;
    lastVisitedId = currNode.id;

    currNode.state = 'SELECTED';
    yield makeStep(tree, `So sánh ${value} với nút ${currNode.value}...`, 'DELETE', 3);

    if (value === currNode.value) {
      targetId = currNode.id;
      currNode.state = 'FOUND';
      yield makeStep(
        tree,
        `Tìm thấy nút ${value}! Splay nút ${value} lên vị trí gốc trước khi tách cây.`,
        'DELETE',
        4
      );
      break;
    }

    if (value < (currNode.value as number)) {
      yield makeStep(tree, `${value} < ${currNode.value} → đi sang nhánh trái.`, 'DELETE', 3);
      currNode.state = 'DEFAULT';
      currId = currNode.left ?? null;
    } else {
      yield makeStep(tree, `${value} > ${currNode.value} → đi sang nhánh phải.`, 'DELETE', 3);
      currNode.state = 'DEFAULT';
      currId = currNode.right ?? null;
    }
  }

  if (!targetId) {
    const lastNode = getNode(tree, lastVisitedId);
    yield makeStep(
      tree,
      `Không tìm thấy khóa ${value}. Splay nút cuối cùng vừa duyệt (${lastNode?.value ?? ''}) lên gốc.`,
      'DELETE',
      4
    );
    rootId = yield* splaySubtree(tree, rootId, lastVisitedId);
    recalculateSplayLayout(tree, rootId);
    resetNodeStates(tree);
    yield makeStep(
      tree,
      `Không thể xóa vì khóa ${value} không tồn tại trong cây (gốc mới là ${lastNode?.value ?? ''}).`,
      'DELETE',
      6
    );
    return;
  }

  // Step 1: Splay target to root
  rootId = yield* splaySubtree(tree, rootId, targetId);
  recalculateSplayLayout(tree, rootId);

  const rootNode = getNode(tree, rootId);
  if (!rootNode) return;

  rootNode.state = 'DELETED';
  const leftRootId = rootNode.left ?? null;
  const rightRootId = rootNode.right ?? null;

  yield makeStep(
    tree,
    `Nút ${value} đã ở gốc! Chuẩn bị xóa nút ${value} và tách thành cây con trái L và cây con phải R.`,
    'DELETE',
    9
  );

  // Step 2: Detach root
  tree = tree.filter((n) => n.id !== rootId);

  if (!leftRootId && !rightRootId) {
    yield makeStep(tree, `Đã xóa nút gốc duy nhất ${value}. Splay Tree hiện đang rỗng.`, 'DELETE', 10);
    return;
  }

  if (!leftRootId) {
    recalculateSplayLayout(tree, rightRootId);
    resetNodeStates(tree);
    yield makeStep(
      tree,
      `Cây con trái L rỗng → cây con phải R (gốc ${getNode(tree, rightRootId)?.value}) trở thành cây mới.`,
      'DELETE',
      10
    );
    return;
  }

  if (!rightRootId) {
    recalculateSplayLayout(tree, leftRootId);
    resetNodeStates(tree);
    yield makeStep(
      tree,
      `Cây con phải R rỗng → cây con trái L (gốc ${getNode(tree, leftRootId)?.value}) trở thành cây mới.`,
      'DELETE',
      11
    );
    return;
  }

  // Step 3: Both L and R exist — find max of L, splay it to root of L, attach R as its right child!
  recalculateSplayLayout(tree, leftRootId, rightRootId);
  yield makeStep(
    tree,
    `Đã gỡ nút ${value}. Tìm phần tử lớn nhất (max) trong cây con trái L để nối với cây con phải R...`,
    'DELETE',
    12
  );

  let maxId: string = leftRootId;
  while (true) {
    const maxNode = getNode(tree, maxId);
    if (!maxNode) break;
    maxNode.state = 'ACCESS';
    yield makeStep(
      tree,
      maxNode.right
        ? `Đang đi về cực phải của L: qua nút ${maxNode.value}...`
        : `Tìm thấy phần tử lớn nhất của L là ${maxNode.value}!`,
      'DELETE',
      12
    );
    if (!maxNode.right) break;
    maxNode.state = 'DEFAULT';
    maxId = maxNode.right;
  }

  const maxNode = getNode(tree, maxId);
  if (maxNode) {
    maxNode.state = 'FOUND';
    yield makeStep(
      tree,
      `Splay nút lớn nhất ${maxNode.value} lên làm gốc của cây con trái L.`,
      'DELETE',
      13
    );
  }

  const newLeftRootId = yield* splaySubtree(tree, leftRootId, maxId, rightRootId);
  const newRootNode = getNode(tree, newLeftRootId);
  if (newRootNode) {
    newRootNode.right = rightRootId;
    resetNodeStates(tree);
    newRootNode.state = 'ACCESS';
    const rightRootNode = getNode(tree, rightRootId);
    if (rightRootNode) rightRootNode.state = 'SELECTED';

    recalculateSplayLayout(tree, newLeftRootId);
    yield makeStep(
      tree,
      `Gắn toàn bộ cây con phải R (gốc ${rightRootNode?.value}) làm con phải của gốc mới ${newRootNode.value}!`,
      'DELETE',
      14
    );
  }

  resetNodeStates(tree);
  yield makeStep(
    tree,
    `Hoàn tất Delete(${value})! Gốc mới của Splay Tree là ${newRootNode?.value ?? ''}.`,
    'DELETE',
    15
  );
}

export function createPresetSplayTree(
  values: readonly number[] = PRESET_SPLAY_VALUES
): TreeNodeData[] {
  let tree: TreeNodeData[] = [];
  let presetIdx = 0;
  for (const val of values) {
    let lastTree = tree;
    for (const step of insertSplayInternal(tree, val, () => `splay-preset-${++presetIdx}`)) {
      if (step.treeState) {
        lastTree = step.treeState;
      }
    }
    tree = lastTree;
  }
  resetNodeStates(tree);
  return cloneTree(tree);
}
