import { DSAnimationStep, TreeNodeData } from './types';
import type { RBTCodeContext } from './rbtCode';

export const MIN_RBT_VALUE = -999;
export const MAX_RBT_VALUE = 999;
export const MAX_RBT_NODES = 15;
export const PRESET_RBT_VALUES: readonly number[] = [10, 20, 30, 15, 25, 5, 1];

export type RBColor = 'RED' | 'BLACK';

let nodeSequence = 0;

function generateRBTId(): string {
  nodeSequence += 1;
  return `rbt-${nodeSequence}-${Math.random().toString(36).slice(2, 7)}`;
}

export function isValidRBTValue(value: number): boolean {
  return Number.isSafeInteger(value) && value >= MIN_RBT_VALUE && value <= MAX_RBT_VALUE;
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

export function findRBTRootId(tree: TreeNodeData[]): string | null {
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

function getColor(tree: TreeNodeData[], id: string | null | undefined): RBColor {
  if (!id) return 'BLACK';
  const node = getNode(tree, id);
  return node?.auxiliary?.rbColor === 'RED' ? 'RED' : 'BLACK';
}

function setColor(tree: TreeNodeData[], id: string | null | undefined, color: RBColor): void {
  const node = getNode(tree, id);
  if (!node) return;
  node.auxiliary = {
    ...node.auxiliary,
    rbColor: color,
  };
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

function recalculateRBTLayout(tree: TreeNodeData[], rootId: string | null): void {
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
  code: RBTCodeContext,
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

function* insertRBTInternal(
  currentTree: TreeNodeData[],
  value: number,
  nextId: () => string
): Generator<DSAnimationStep> {
  const tree = cloneTree(currentTree);
  resetNodeStates(tree);

  if (!isValidRBTValue(value)) {
    yield makeStep(
      tree,
      `Giá trị không hợp lệ. Vui lòng nhập số nguyên trong khoảng [${MIN_RBT_VALUE}, ${MAX_RBT_VALUE}].`,
      'INSERT'
    );
    return;
  }

  if (tree.length >= MAX_RBT_NODES) {
    yield makeStep(
      tree,
      `Cây Đỏ-Đen đã đạt giới hạn tối đa ${MAX_RBT_NODES} nút. Hãy Reset để tiếp tục thêm mới.`,
      'INSERT'
    );
    return;
  }

  let rootId = findRBTRootId(tree);

  if (!rootId) {
    yield makeStep(tree, `Cây đang rỗng. Tạo nút gốc mới ${value} (mặc định màu Đỏ).`, 'INSERT', 3);

    const rootNode: TreeNodeData = {
      id: nextId(),
      value,
      state: 'ACCESS',
      x: 50,
      y: 40,
      left: null,
      right: null,
      isVisible: true,
      auxiliary: { rbColor: 'RED' },
    };
    tree.push(rootNode);
    yield makeStep(tree, `Đã tạo nút ${value} màu Đỏ tại vị trí gốc.`, 'INSERT', 2);

    setColor(tree, rootNode.id, 'BLACK');
    yield makeStep(
      tree,
      `Tô màu Đen cho nút gốc ${value} để thỏa mãn Tính chất 2 (Gốc luôn Đen).`,
      'INSERT',
      4
    );

    resetNodeStates(tree);
    yield makeStep(tree, `Hoàn tất chèn ${value} làm nút gốc Đen của Cây Đỏ-Đen.`, 'INSERT', 5);
    return;
  }

  yield makeStep(tree, `Bắt đầu chèn khóa ${value} (nút mới mang màu Đỏ)...`, 'INSERT', 1);

  let currId: string | null = rootId;
  let parentId: string | null = null;
  let isLeft = false;

  while (currId) {
    const currNode = getNode(tree, currId);
    if (!currNode) break;

    currNode.state = 'SELECTED';
    yield makeStep(
      tree,
      `So sánh ${value} với nút ${currNode.value} (${getColor(tree, currNode.id) === 'RED' ? 'Đỏ' : 'Đen'}).`,
      'INSERT',
      7
    );

    if (value === currNode.value) {
      currNode.state = 'FOUND';
      yield makeStep(
        tree,
        `Khóa ${value} đã tồn tại trong Cây Đỏ-Đen — bỏ qua thao tác chèn trùng lặp.`,
        'INSERT',
        9
      );
      resetNodeStates(tree);
      yield makeStep(
        tree,
        `Không chèn vì khóa ${value} đã có sẵn trong cây.`,
        'INSERT',
        9
      );
      return;
    }

    parentId = currNode.id;
    if (value < (currNode.value as number)) {
      isLeft = true;
      yield makeStep(tree, `${value} < ${currNode.value} → đi sang nhánh trái.`, 'INSERT', 10);
      currNode.state = 'DEFAULT';
      currId = currNode.left ?? null;
    } else {
      isLeft = false;
      yield makeStep(tree, `${value} > ${currNode.value} → đi sang nhánh phải.`, 'INSERT', 11);
      currNode.state = 'DEFAULT';
      currId = currNode.right ?? null;
    }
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
    auxiliary: { rbColor: 'RED' },
  };

  if (isLeft) {
    parentNode.left = newNode.id;
  } else {
    parentNode.right = newNode.id;
  }

  tree.push(newNode);
  recalculateRBTLayout(tree, rootId);
  yield makeStep(
    tree,
    `Chèn nút Đỏ ${value} làm con ${isLeft ? 'trái' : 'phải'} của nút ${parentNode.value}.`,
    'INSERT',
    isLeft ? 12 : 13
  );

  // CLRS RB-INSERT-FIXUP
  let zId: string = newNode.id;
  const initParentMap = buildParentMap(tree, rootId);
  const initialParentId = initParentMap.get(zId) ?? null;

  if (initialParentId && getColor(tree, initialParentId) === 'RED') {
    yield makeStep(
      tree,
      `Phát hiện vi phạm Đỏ-Đỏ giữa nút ${value} và cha ${getNode(tree, initialParentId)?.value}! Chuyển sang cân bằng RB-Insert-Fixup.`,
      'INSERT',
      14
    );
  } else {
    yield makeStep(
      tree,
      `Cha ${parentNode.value} màu Đen nên không vi phạm quy tắc Đỏ-Đỏ. Không cần xoay hay tô lại màu.`,
      'INSERT',
      14
    );
  }

  while (zId !== rootId) {
    const parentMap = buildParentMap(tree, rootId);
    let pId = parentMap.get(zId) ?? null;
    if (!pId || getColor(tree, pId) !== 'RED') {
      break;
    }

    let gId = parentMap.get(pId) ?? null;
    if (!gId) {
      break;
    }

    let pNode = getNode(tree, pId);
    let gNode = getNode(tree, gId);
    const zNode = getNode(tree, zId);
    if (!pNode || !gNode || !zNode) break;

    resetNodeStates(tree);
    zNode.state = 'SELECTED';
    pNode.state = 'ACCESS';
    gNode.state = 'ACCESS';

    yield makeStep(
      tree,
      `Kiểm tra nút Đỏ ${zNode.value}: Cha ${pNode.value} (Đỏ), Ông nội ${gNode.value} (Đen).`,
      'FIXUP',
      3
    );

    if (pId === gNode.left) {
      // Parent is LEFT child of Grandparent
      const uId = gNode.right ?? null;
      const uNode = getNode(tree, uId);
      const uncleColor = getColor(tree, uId);

      if (uncleColor === 'RED' && uNode) {
        // Case 1: Uncle is RED
        uNode.state = 'ACCESS';
        yield makeStep(
          tree,
          `Case 1 (Chú Đỏ): Chú ${uNode.value} màu Đỏ → tô Cha ${pNode.value} & Chú ${uNode.value} thành Đen, Ông ${gNode.value} thành Đỏ.`,
          'FIXUP',
          6
        );

        setColor(tree, pId, 'BLACK');
        setColor(tree, uId, 'BLACK');
        yield makeStep(
          tree,
          `Đã tô Cha ${pNode.value} và Chú ${uNode.value} thành Đen.`,
          'FIXUP',
          7
        );

        setColor(tree, gId, 'RED');
        zId = gId;
        resetNodeStates(tree);
        gNode.state = 'SELECTED';
        yield makeStep(
          tree,
          `Tô Ông nội ${gNode.value} thành Đỏ và đẩy con trỏ z lên nút ${gNode.value} để kiểm tra tiếp.`,
          'FIXUP',
          8
        );
      } else {
        // Uncle is BLACK (or NIL)
        if (zId === pNode.right) {
          // Case 2: LR Triangle -> Left rotate on parent
          resetNodeStates(tree);
          pNode.state = 'SHIFTING';
          zNode.state = 'SHIFTING';
          yield makeStep(
            tree,
            `Case 2 (Tam giác LR, Chú ${uNode ? `${uNode.value} Đen` : 'NIL Đen'}): Xoay Trái tại Cha ${pNode.value} để chuyển về đường thẳng LL.`,
            'FIXUP',
            10
          );

          zId = pId;
          rootId = leftRotate(tree, rootId, zId);
          recalculateRBTLayout(tree, rootId);
          yield makeStep(
            tree,
            `Hoàn tất Xoay Trái tại ${pNode.value}. Đã chuyển về cấu hình đường thẳng LL (Case 3).`,
            'FIXUP',
            11
          );

          const updatedParents = buildParentMap(tree, rootId);
          pId = updatedParents.get(zId) ?? null;
          gId = pId ? (updatedParents.get(pId) ?? null) : null;
          pNode = getNode(tree, pId);
          gNode = getNode(tree, gId);
          if (!pId || !gId || !pNode || !gNode) break;
        }

        // Case 3: LL Line -> Recolor p=BLACK, g=RED, Right rotate on g
        resetNodeStates(tree);
        pNode.state = 'SHIFTING';
        gNode.state = 'SHIFTING';
        setColor(tree, pId, 'BLACK');
        setColor(tree, gId, 'RED');
        yield makeStep(
          tree,
          `Case 3 (Đường thẳng LL): Tô Cha ${pNode.value} → Đen, Ông ${gNode.value} → Đỏ rồi Xoay Phải tại Ông ${gNode.value}.`,
          'FIXUP',
          12
        );

        rootId = rightRotate(tree, rootId, gId);
        recalculateRBTLayout(tree, rootId);
        yield makeStep(
          tree,
          `Hoàn tất Xoay Phải tại ${gNode.value}! Nút Đen ${pNode.value} lên thay thế, khôi phục cân bằng Đỏ-Đen.`,
          'FIXUP',
          13
        );
      }
    } else {
      // Mirror symmetric: Parent is RIGHT child of Grandparent
      const uId = gNode.left ?? null;
      const uNode = getNode(tree, uId);
      const uncleColor = getColor(tree, uId);

      if (uncleColor === 'RED' && uNode) {
        // Case 1: Uncle is RED
        uNode.state = 'ACCESS';
        yield makeStep(
          tree,
          `Case 1 (Chú Đỏ): Chú ${uNode.value} màu Đỏ → tô Cha ${pNode.value} & Chú ${uNode.value} thành Đen, Ông ${gNode.value} thành Đỏ.`,
          'FIXUP',
          16
        );

        setColor(tree, pId, 'BLACK');
        setColor(tree, uId, 'BLACK');
        yield makeStep(
          tree,
          `Đã tô Cha ${pNode.value} và Chú ${uNode.value} thành Đen.`,
          'FIXUP',
          17
        );

        setColor(tree, gId, 'RED');
        zId = gId;
        resetNodeStates(tree);
        gNode.state = 'SELECTED';
        yield makeStep(
          tree,
          `Tô Ông nội ${gNode.value} thành Đỏ và đẩy con trỏ z lên nút ${gNode.value} để kiểm tra tiếp.`,
          'FIXUP',
          18
        );
      } else {
        // Uncle is BLACK (or NIL)
        if (zId === pNode.left) {
          // Case 2: RL Triangle -> Right rotate on parent
          resetNodeStates(tree);
          pNode.state = 'SHIFTING';
          zNode.state = 'SHIFTING';
          yield makeStep(
            tree,
            `Case 2 (Tam giác RL, Chú ${uNode ? `${uNode.value} Đen` : 'NIL Đen'}): Xoay Phải tại Cha ${pNode.value} để chuyển về đường thẳng RR.`,
            'FIXUP',
            20
          );

          zId = pId;
          rootId = rightRotate(tree, rootId, zId);
          recalculateRBTLayout(tree, rootId);
          yield makeStep(
            tree,
            `Hoàn tất Xoay Phải tại ${pNode.value}. Đã chuyển về cấu hình đường thẳng RR (Case 3).`,
            'FIXUP',
            21
          );

          const updatedParents = buildParentMap(tree, rootId);
          pId = updatedParents.get(zId) ?? null;
          gId = pId ? (updatedParents.get(pId) ?? null) : null;
          pNode = getNode(tree, pId);
          gNode = getNode(tree, gId);
          if (!pId || !gId || !pNode || !gNode) break;
        }

        // Case 3: RR Line -> Recolor p=BLACK, g=RED, Left rotate on g
        resetNodeStates(tree);
        pNode.state = 'SHIFTING';
        gNode.state = 'SHIFTING';
        setColor(tree, pId, 'BLACK');
        setColor(tree, gId, 'RED');
        yield makeStep(
          tree,
          `Case 3 (Đường thẳng RR): Tô Cha ${pNode.value} → Đen, Ông ${gNode.value} → Đỏ rồi Xoay Trái tại Ông ${gNode.value}.`,
          'FIXUP',
          22
        );

        rootId = leftRotate(tree, rootId, gId);
        recalculateRBTLayout(tree, rootId);
        yield makeStep(
          tree,
          `Hoàn tất Xoay Trái tại ${gNode.value}! Nút Đen ${pNode.value} lên thay thế, khôi phục cân bằng Đỏ-Đen.`,
          'FIXUP',
          23
        );
      }
    }
  }

  // Always enforce Root is BLACK
  if (getColor(tree, rootId) !== 'BLACK') {
    resetNodeStates(tree);
    const rootNode = getNode(tree, rootId);
    if (rootNode) {
      rootNode.state = 'ACCESS';
      setColor(tree, rootId, 'BLACK');
      yield makeStep(
        tree,
        `Đảm bảo Tính chất 2: Tô lại nút gốc ${rootNode.value} thành màu Đen (chiều cao đen tăng thêm 1).`,
        'FIXUP',
        24
      );
    }
  }

  recalculateRBTLayout(tree, rootId);
  resetNodeStates(tree);
  yield makeStep(
    tree,
    `Hoàn tất chèn ${value}! Mọi tính chất của Cây Đỏ-Đen đều được bảo toàn.`,
    'INSERT',
    15
  );
}

export function* generateRBTInsert(
  currentTree: TreeNodeData[],
  value: number
): Generator<DSAnimationStep> {
  yield* insertRBTInternal(currentTree, value, generateRBTId);
}

export function* generateRBTSearch(
  currentTree: TreeNodeData[],
  value: number
): Generator<DSAnimationStep> {
  const tree = cloneTree(currentTree);
  resetNodeStates(tree);

  if (!isValidRBTValue(value)) {
    yield makeStep(
      tree,
      `Giá trị không hợp lệ. Vui lòng nhập số nguyên trong khoảng [${MIN_RBT_VALUE}, ${MAX_RBT_VALUE}].`,
      'SEARCH'
    );
    return;
  }

  const rootId = findRBTRootId(tree);
  if (!rootId) {
    yield makeStep(tree, `Cây Đỏ-Đen đang rỗng — không tìm thấy khóa ${value}.`, 'SEARCH', 10);
    return;
  }

  yield makeStep(tree, `Bắt đầu tìm kiếm khóa ${value} từ nút gốc...`, 'SEARCH', 2);

  let currId: string | null = rootId;
  while (currId) {
    const currNode = getNode(tree, currId);
    if (!currNode) break;

    currNode.state = 'SELECTED';
    yield makeStep(
      tree,
      `Đang kiểm tra nút ${currNode.value} (${getColor(tree, currNode.id) === 'RED' ? 'Đỏ' : 'Đen'}).`,
      'SEARCH',
      3
    );

    if (value === currNode.value) {
      currNode.state = 'FOUND';
      yield makeStep(
        tree,
        `Đã tìm thấy nút ${value} (màu ${getColor(tree, currNode.id) === 'RED' ? 'Đỏ' : 'Đen'})!`,
        'SEARCH',
        5
      );
      resetNodeStates(tree);
      yield makeStep(
        tree,
        `Hoàn tất tìm kiếm: Khóa ${value} tồn tại trong Cây Đỏ-Đen.`,
        'SEARCH',
        5
      );
      return;
    }

    if (value < (currNode.value as number)) {
      yield makeStep(tree, `${value} < ${currNode.value} → tiếp tục tìm ở nhánh trái.`, 'SEARCH', 7);
      currNode.state = 'DEFAULT';
      currId = currNode.left ?? null;
    } else {
      yield makeStep(tree, `${value} > ${currNode.value} → tiếp tục tìm ở nhánh phải.`, 'SEARCH', 9);
      currNode.state = 'DEFAULT';
      currId = currNode.right ?? null;
    }
  }

  resetNodeStates(tree);
  yield makeStep(
    tree,
    `Đi tới lá NIL: Không tìm thấy khóa ${value} trong Cây Đỏ-Đen.`,
    'SEARCH',
    10
  );
}

export function createPresetRBTree(values: readonly number[] = PRESET_RBT_VALUES): TreeNodeData[] {
  let tree: TreeNodeData[] = [];
  let presetIdx = 0;
  for (const val of values) {
    let lastTree = tree;
    for (const step of insertRBTInternal(tree, val, () => `rbt-preset-${++presetIdx}`)) {
      if (step.treeState) {
        lastTree = step.treeState;
      }
    }
    tree = lastTree;
  }
  resetNodeStates(tree);
  return cloneTree(tree);
}

export function computeRBTBlackHeight(tree: TreeNodeData[]): number {
  const rootId = findRBTRootId(tree);
  if (!rootId) return 0;
  let bh = 0;
  let currId: string | null | undefined = rootId;
  const visited = new Set<string>();
  while (currId && !visited.has(currId)) {
    visited.add(currId);
    const node = getNode(tree, currId);
    if (!node) break;
    if (getColor(tree, currId) === 'BLACK') bh += 1;
    currId = node.left;
  }
  return bh;
}
