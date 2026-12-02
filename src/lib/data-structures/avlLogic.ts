import { TreeNodeData, DSAnimationStep } from './types';

export const MIN_AVL_VALUE = -999;
export const MAX_AVL_VALUE = 999;
export const MAX_AVL_NODES = 15;

const generateId = () => Math.random().toString(36).slice(2, 11);

function isValidAVLValue(value: number): boolean {
    return Number.isSafeInteger(value) && value >= MIN_AVL_VALUE && value <= MAX_AVL_VALUE;
}

function cloneTree(tree: TreeNodeData[]): TreeNodeData[] {
    return tree.map(node => ({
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

function findRootId(tree: TreeNodeData[]): string | null {
    if (tree.length === 0) return null;
    const childIds = new Set<string>();
    for (const node of tree) {
        if (node.left) childIds.add(node.left);
        if (node.right) childIds.add(node.right);
    }
    const root =
        tree.find(n => n.isVisible && !childIds.has(n.id)) ??
        tree.find(n => !childIds.has(n.id));
    return root ? root.id : tree[0].id;
}

function recalculateCoordinates(tree: TreeNodeData[], rootId: string | null): void {
    if (!rootId || tree.length === 0) return;

    const nodeMap = new Map<string, TreeNodeData>();
    for (const node of tree) {
        nodeMap.set(node.id, node);
    }

    const ordered: { node: TreeNodeData; depth: number }[] = [];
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
        ordered[i].node.x = startX + i * step;
        ordered[i].node.y = 40 + ordered[i].depth * 70;
    }
}

function getHeight(tree: TreeNodeData[], nodeId: string | undefined | null): number {
    if (!nodeId) return 0;
    const node = tree.find(n => n.id === nodeId);
    if (!node) return 0;
    const h = node.auxiliary?.height;
    return typeof h === 'number' && Number.isFinite(h) ? h : 1;
}

function getBalance(tree: TreeNodeData[], nodeId: string | undefined | null): number {
    if (!nodeId) return 0;
    const node = tree.find(n => n.id === nodeId);
    if (!node) return 0;
    return getHeight(tree, node.left) - getHeight(tree, node.right);
}

function updateHeight(tree: TreeNodeData[], nodeId: string | undefined | null): void {
    if (!nodeId) return;
    const node = tree.find(n => n.id === nodeId);
    if (!node) return;
    const leftHeight = getHeight(tree, node.left);
    const rightHeight = getHeight(tree, node.right);
    node.auxiliary = {
        ...node.auxiliary,
        height: 1 + Math.max(leftHeight, rightHeight),
        balanceFactor: leftHeight - rightHeight,
    };
}

function rightRotate(tree: TreeNodeData[], yId: string): string {
    const yNode = tree.find(n => n.id === yId);
    if (!yNode || !yNode.left) return yId;
    const xId = yNode.left;
    const xNode = tree.find(n => n.id === xId);
    if (!xNode) return yId;

    const T2Id = xNode.right ?? null;

    xNode.right = yId;
    yNode.left = T2Id;

    updateHeight(tree, yId);
    updateHeight(tree, xId);

    return xId;
}

function leftRotate(tree: TreeNodeData[], xId: string): string {
    const xNode = tree.find(n => n.id === xId);
    if (!xNode || !xNode.right) return xId;
    const yId = xNode.right;
    const yNode = tree.find(n => n.id === yId);
    if (!yNode) return xId;

    const T2Id = yNode.left ?? null;

    yNode.left = xId;
    xNode.right = T2Id;

    updateHeight(tree, xId);
    updateHeight(tree, yId);

    return yId;
}

function attachRotatedRoot(
    tree: TreeNodeData[],
    parentId: string | null,
    oldNodeId: string,
    newRootId: string
): void {
    if (!parentId) return;
    const parentNode = tree.find(n => n.id === parentId);
    if (!parentNode) return;
    if (parentNode.left === oldNodeId) {
        parentNode.left = newRootId;
    } else if (parentNode.right === oldNodeId) {
        parentNode.right = newRootId;
    }
}

export function* generateAVLInsert(
    currentTree: TreeNodeData[],
    value: number
): Generator<DSAnimationStep> {
    const tree = cloneTree(currentTree);
    resetNodeStates(tree);

    if (!isValidAVLValue(value)) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Invalid value. Please enter an integer between ${MIN_AVL_VALUE} and ${MAX_AVL_VALUE}.`,
            auxiliary: { code: 'INSERT' },
        };
        return;
    }

    if (tree.length >= MAX_AVL_NODES) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `AVL Tree has reached the maximum capacity of ${MAX_AVL_NODES} nodes. Reset to insert more.`,
            auxiliary: { code: 'INSERT' },
        };
        return;
    }

    let rootId = findRootId(tree);

    if (!rootId) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: 'Tree is empty. Creating root node.',
            codeLine: 2,
            auxiliary: { code: 'INSERT' },
        };
        const newNode: TreeNodeData = {
            id: `root-${generateId()}`,
            value,
            state: 'ACCESS',
            x: 50,
            y: 40,
            left: null,
            right: null,
            isVisible: true,
            auxiliary: { height: 1, balanceFactor: 0 },
        };
        tree.push(newNode);
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Created root node ${value} (height = 1).`,
            codeLine: 3,
            auxiliary: { code: 'INSERT' },
        };
        resetNodeStates(tree);
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Inserted ${value} as root.`,
            codeLine: 25,
            auxiliary: { code: 'INSERT' },
        };
        return;
    }

    const path: string[] = [];
    let currentId: string | null | undefined = rootId;

    yield {
        arrayState: [],
        treeState: cloneTree(tree),
        message: `Starting insertion of ${value}...`,
        codeLine: 1,
        auxiliary: { code: 'INSERT' },
    };

    // Step 1: Standard BST Insert
    while (currentId) {
        const currNode = tree.find(n => n.id === currentId);
        if (!currNode) break;

        currNode.state = 'SELECTED';
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Comparing ${value} with ${currNode.value}...`,
            codeLine: 4,
            auxiliary: { code: 'INSERT' },
        };

        path.push(currentId);

        if (value === currNode.value) {
            currNode.state = 'FOUND';
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `Value ${value} already exists in AVL Tree!`,
                codeLine: 9,
                auxiliary: { code: 'INSERT' },
            };
            resetNodeStates(tree);
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `Skipped insert: ${value} already exists in AVL Tree.`,
                codeLine: 9,
                auxiliary: { code: 'INSERT' },
            };
            return;
        }

        if (value < (currNode.value as number)) {
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `${value} < ${currNode.value}. Going left.`,
                codeLine: 5,
                auxiliary: { code: 'INSERT' },
            };
            currNode.state = 'DEFAULT';

            if (!currNode.left) {
                const newNode: TreeNodeData = {
                    id: `node-${generateId()}`,
                    value,
                    state: 'ACCESS',
                    x: currNode.x,
                    y: currNode.y + 70,
                    left: null,
                    right: null,
                    isVisible: true,
                    auxiliary: { height: 1, balanceFactor: 0 },
                };
                currNode.left = newNode.id;
                tree.push(newNode);
                path.push(newNode.id);
                break;
            }
            currentId = currNode.left;
        } else {
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `${value} > ${currNode.value}. Going right.`,
                codeLine: 7,
                auxiliary: { code: 'INSERT' },
            };
            currNode.state = 'DEFAULT';

            if (!currNode.right) {
                const newNode: TreeNodeData = {
                    id: `node-${generateId()}`,
                    value,
                    state: 'ACCESS',
                    x: currNode.x,
                    y: currNode.y + 70,
                    left: null,
                    right: null,
                    isVisible: true,
                    auxiliary: { height: 1, balanceFactor: 0 },
                };
                currNode.right = newNode.id;
                tree.push(newNode);
                path.push(newNode.id);
                break;
            }
            currentId = currNode.right;
        }
    }

    recalculateCoordinates(tree, rootId);

    const insertedId = path[path.length - 1];
    yield {
        arrayState: [],
        treeState: cloneTree(tree),
        message: `Inserted ${value}. Now backtracking to update heights and rebalance...`,
        codeLine: 3,
        auxiliary: { code: 'INSERT' },
    };

    const insertedNode = tree.find(n => n.id === insertedId);
    if (insertedNode) insertedNode.state = 'DEFAULT';

    // Step 2: Backtrack and Rebalance
    for (let i = path.length - 2; i >= 0; i--) {
        const nodeId = path[i];
        const parentId = i > 0 ? path[i - 1] : null;
        const currNode = tree.find(n => n.id === nodeId);
        if (!currNode) continue;

        updateHeight(tree, nodeId);
        const balance = getBalance(tree, nodeId);
        const nodeHeight = getHeight(tree, nodeId);

        currNode.state = 'ACCESS';
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Checking Node ${currNode.value}: height = ${nodeHeight}, balance = ${balance}.`,
            codeLine: 12,
            auxiliary: { code: 'INSERT' },
        };

        if (balance > 1) {
            const leftChild = tree.find(n => n.id === currNode.left);
            if (leftChild && value < (leftChild.value as number)) {
                // Left-Left (LL) -> Single Right Rotation
                yield {
                    arrayState: [],
                    treeState: cloneTree(tree),
                    message: `Left-Left (LL) imbalance at Node ${currNode.value} (balance = ${balance}). Performing Right Rotation...`,
                    codeLine: 15,
                    auxiliary: { code: 'INSERT' },
                };

                const newRootId = rightRotate(tree, nodeId);
                if (parentId === null) rootId = newRootId;
                else attachRotatedRoot(tree, parentId, nodeId, newRootId);

                recalculateCoordinates(tree, rootId);
                yield {
                    arrayState: [],
                    treeState: cloneTree(tree),
                    message: 'Right Rotation complete (Left-Left case).',
                    codeLine: 8,
                    auxiliary: { code: 'ROTATE_RIGHT' },
                };
            } else if (leftChild) {
                // Left-Right (LR) -> Left Rotate left child, then Right Rotate node
                yield {
                    arrayState: [],
                    treeState: cloneTree(tree),
                    message: `Left-Right (LR) imbalance at Node ${currNode.value} (balance = ${balance}). Step 1: Left Rotating Node ${leftChild.value}...`,
                    codeLine: 19,
                    auxiliary: { code: 'INSERT' },
                };

                currNode.left = leftRotate(tree, leftChild.id);
                recalculateCoordinates(tree, rootId);
                yield {
                    arrayState: [],
                    treeState: cloneTree(tree),
                    message: `Left-Right (LR) Step 1 complete: Left Rotation on Node ${leftChild.value} done.`,
                    codeLine: 8,
                    auxiliary: { code: 'ROTATE_LEFT' },
                };

                yield {
                    arrayState: [],
                    treeState: cloneTree(tree),
                    message: `Left-Right (LR) Step 2: Right Rotating Node ${currNode.value}...`,
                    codeLine: 20,
                    auxiliary: { code: 'INSERT' },
                };

                const newRootId = rightRotate(tree, nodeId);
                if (parentId === null) rootId = newRootId;
                else attachRotatedRoot(tree, parentId, nodeId, newRootId);

                recalculateCoordinates(tree, rootId);
                yield {
                    arrayState: [],
                    treeState: cloneTree(tree),
                    message: 'Left-Right (LR) Rotation complete.',
                    codeLine: 8,
                    auxiliary: { code: 'ROTATE_RIGHT' },
                };
            }
        } else if (balance < -1) {
            const rightChild = tree.find(n => n.id === currNode.right);
            if (rightChild && value > (rightChild.value as number)) {
                // Right-Right (RR) -> Single Left Rotation
                yield {
                    arrayState: [],
                    treeState: cloneTree(tree),
                    message: `Right-Right (RR) imbalance at Node ${currNode.value} (balance = ${balance}). Performing Left Rotation...`,
                    codeLine: 17,
                    auxiliary: { code: 'INSERT' },
                };

                const newRootId = leftRotate(tree, nodeId);
                if (parentId === null) rootId = newRootId;
                else attachRotatedRoot(tree, parentId, nodeId, newRootId);

                recalculateCoordinates(tree, rootId);
                yield {
                    arrayState: [],
                    treeState: cloneTree(tree),
                    message: 'Left Rotation complete (Right-Right case).',
                    codeLine: 8,
                    auxiliary: { code: 'ROTATE_LEFT' },
                };
            } else if (rightChild) {
                // Right-Left (RL) -> Right Rotate right child, then Left Rotate node
                yield {
                    arrayState: [],
                    treeState: cloneTree(tree),
                    message: `Right-Left (RL) imbalance at Node ${currNode.value} (balance = ${balance}). Step 1: Right Rotating Node ${rightChild.value}...`,
                    codeLine: 22,
                    auxiliary: { code: 'INSERT' },
                };

                currNode.right = rightRotate(tree, rightChild.id);
                recalculateCoordinates(tree, rootId);
                yield {
                    arrayState: [],
                    treeState: cloneTree(tree),
                    message: `Right-Left (RL) Step 1 complete: Right Rotation on Node ${rightChild.value} done.`,
                    codeLine: 8,
                    auxiliary: { code: 'ROTATE_RIGHT' },
                };

                yield {
                    arrayState: [],
                    treeState: cloneTree(tree),
                    message: `Right-Left (RL) Step 2: Left Rotating Node ${currNode.value}...`,
                    codeLine: 23,
                    auxiliary: { code: 'INSERT' },
                };

                const newRootId = leftRotate(tree, nodeId);
                if (parentId === null) rootId = newRootId;
                else attachRotatedRoot(tree, parentId, nodeId, newRootId);

                recalculateCoordinates(tree, rootId);
                yield {
                    arrayState: [],
                    treeState: cloneTree(tree),
                    message: 'Right-Left (RL) Rotation complete.',
                    codeLine: 8,
                    auxiliary: { code: 'ROTATE_LEFT' },
                };
            }
        }

        currNode.state = 'DEFAULT';
    }

    resetNodeStates(tree);
    yield {
        arrayState: [],
        treeState: cloneTree(tree),
        message: `Inserted ${value} and balanced AVL Tree.`,
        codeLine: 25,
        auxiliary: { code: 'INSERT' },
    };
}
