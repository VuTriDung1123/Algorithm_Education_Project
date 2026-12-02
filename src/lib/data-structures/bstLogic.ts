import { TreeNodeData, DSAnimationStep } from './types';

export const MIN_BST_VALUE = -999;
export const MAX_BST_VALUE = 999;
export const MAX_BST_NODES = 15;

const generateId = () => Math.random().toString(36).slice(2, 11);

function isValidBSTValue(value: number): boolean {
    return Number.isSafeInteger(value) && value >= MIN_BST_VALUE && value <= MAX_BST_VALUE;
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

function recalculateBSTLayout(tree: TreeNodeData[], rootId: string | null): void {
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

export function* generateBSTInsert(
    currentTree: TreeNodeData[],
    value: number
): Generator<DSAnimationStep> {
    const tree = cloneTree(currentTree);
    resetNodeStates(tree);

    if (!isValidBSTValue(value)) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Invalid value. Please enter an integer between ${MIN_BST_VALUE} and ${MAX_BST_VALUE}.`,
        };
        return;
    }

    if (tree.length >= MAX_BST_NODES) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Tree has reached the maximum capacity of ${MAX_BST_NODES} nodes. Delete a node or reset to insert more.`,
        };
        return;
    }

    const rootId = findRootId(tree);

    if (!rootId) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: 'Tree is empty. Creating root node.',
            codeLine: 2,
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
        };
        tree.push(newNode);
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Created root node ${value}.`,
            codeLine: 3,
        };
        resetNodeStates(tree);
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Inserted ${value} as root.`,
            codeLine: 8,
        };
        return;
    }

    let currentId: string | null = rootId;
    let parentId: string | null = null;
    let isLeft = false;

    yield {
        arrayState: [],
        treeState: cloneTree(tree),
        message: `Starting insertion of ${value}...`,
        codeLine: 1,
    };

    while (currentId) {
        const currNode = tree.find(n => n.id === currentId);
        if (!currNode) break;

        currNode.state = 'SELECTED';
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Comparing ${value} with ${currNode.value}...`,
            codeLine: 4,
        };

        if (value === currNode.value) {
            currNode.state = 'FOUND';
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `Value ${value} already exists in BST!`,
                codeLine: 8,
            };
            resetNodeStates(tree);
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `Skipped insert: ${value} already exists in BST.`,
                codeLine: 8,
            };
            return;
        }

        parentId = currNode.id;
        let nextId: string | null | undefined;

        if (value < (currNode.value as number)) {
            nextId = currNode.left;
            isLeft = true;
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `${value} < ${currNode.value}. Going left.`,
                codeLine: 5,
            };
        } else {
            nextId = currNode.right;
            isLeft = false;
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `${value} > ${currNode.value}. Going right.`,
                codeLine: 7,
            };
        }

        currNode.state = 'DEFAULT';
        currentId = nextId ?? null;
    }

    const parentNode = tree.find(n => n.id === parentId);
    if (!parentNode) return;

    const newNode: TreeNodeData = {
        id: `node-${generateId()}`,
        value,
        state: 'ACCESS',
        x: parentNode.x,
        y: parentNode.y + 70,
        left: null,
        right: null,
        isVisible: true,
    };

    if (isLeft) {
        parentNode.left = newNode.id;
    } else {
        parentNode.right = newNode.id;
    }

    tree.push(newNode);
    recalculateBSTLayout(tree, rootId);

    yield {
        arrayState: [],
        treeState: cloneTree(tree),
        message: `Created and inserted node ${value}.`,
        codeLine: 3,
    };

    resetNodeStates(tree);
    yield {
        arrayState: [],
        treeState: cloneTree(tree),
        message: `Inserted ${value} into BST.`,
        codeLine: 8,
    };
}

export function* generateBSTSearch(
    currentTree: TreeNodeData[],
    value: number
): Generator<DSAnimationStep> {
    const tree = cloneTree(currentTree);
    resetNodeStates(tree);

    if (!isValidBSTValue(value)) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Invalid value. Please enter an integer between ${MIN_BST_VALUE} and ${MAX_BST_VALUE}.`,
        };
        return;
    }

    const rootId = findRootId(tree);

    if (!rootId) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: 'Tree is empty.',
            codeLine: 2,
        };
        return;
    }

    let currentId: string | null = rootId;

    yield {
        arrayState: [],
        treeState: cloneTree(tree),
        message: `Starting search for ${value}...`,
        codeLine: 1,
    };

    while (currentId) {
        const currNode = tree.find(n => n.id === currentId);
        if (!currNode) break;

        currNode.state = 'ACCESS';
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Checking node ${currNode.value}...`,
            codeLine: 4,
        };

        if (value === currNode.value) {
            currNode.state = 'FOUND';
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `Found ${value}!`,
                codeLine: 5,
            };
            resetNodeStates(tree);
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `Search complete: Found ${value} in BST.`,
                codeLine: 5,
            };
            return;
        }

        currNode.state = 'SELECTED';
        let nextId: string | null | undefined;

        if (value < (currNode.value as number)) {
            nextId = currNode.left;
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `${value} < ${currNode.value}. Going left.`,
                codeLine: 7,
            };
        } else {
            nextId = currNode.right;
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `${value} > ${currNode.value}. Going right.`,
                codeLine: 8,
            };
        }

        currNode.state = 'DEFAULT';
        currentId = nextId ?? null;
    }

    resetNodeStates(tree);
    yield {
        arrayState: [],
        treeState: cloneTree(tree),
        message: `Value ${value} not found in BST.`,
        codeLine: 3,
    };
}

export function* generateBSTDelete(
    currentTree: TreeNodeData[],
    value: number
): Generator<DSAnimationStep> {
    let tree = cloneTree(currentTree);
    resetNodeStates(tree);

    if (!isValidBSTValue(value)) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Invalid value. Please enter an integer between ${MIN_BST_VALUE} and ${MAX_BST_VALUE}.`,
        };
        return;
    }

    let rootId = findRootId(tree);

    if (!rootId) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: 'Tree is empty. Nothing to delete.',
            codeLine: 2,
        };
        return;
    }

    yield {
        arrayState: [],
        treeState: cloneTree(tree),
        message: `Starting deletion of ${value}...`,
        codeLine: 1,
    };

    let currentId: string | null = rootId;
    let parentId: string | null = null;
    let isLeft = false;
    let targetId: string | null = null;

    while (currentId) {
        const currNode = tree.find(n => n.id === currentId);
        if (!currNode) break;

        currNode.state = 'SELECTED';
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Comparing ${value} with ${currNode.value}...`,
            codeLine: 3,
        };

        if (value === currNode.value) {
            targetId = currNode.id;
            break;
        }

        if (value < (currNode.value as number)) {
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `${value} < ${currNode.value}. Going left.`,
                codeLine: 4,
            };
            currNode.state = 'DEFAULT';
            parentId = currNode.id;
            isLeft = true;
            currentId = currNode.left ?? null;
        } else {
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `${value} > ${currNode.value}. Going right.`,
                codeLine: 6,
            };
            currNode.state = 'DEFAULT';
            parentId = currNode.id;
            isLeft = false;
            currentId = currNode.right ?? null;
        }
    }

    if (!targetId) {
        resetNodeStates(tree);
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Value ${value} not found in BST.`,
            codeLine: 2,
        };
        return;
    }

    const targetNode = tree.find(n => n.id === targetId);
    if (!targetNode) return;

    targetNode.state = 'DELETED';
    yield {
        arrayState: [],
        treeState: cloneTree(tree),
        message: `Found node ${value} to delete.`,
        codeLine: 7,
    };

    // Case 1 & 2a: No left child (leaf or right child only)
    if (!targetNode.left) {
        const replacementId = targetNode.right ?? null;
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: replacementId
                ? `Node ${value} has no left child. Replacing with right child.`
                : `Node ${value} is a leaf. Removing it.`,
            codeLine: 8,
        };

        if (parentId === null) {
            rootId = replacementId;
        } else {
            const parentNode = tree.find(n => n.id === parentId);
            if (parentNode) {
                if (isLeft) parentNode.left = replacementId;
                else parentNode.right = replacementId;
            }
        }

        tree = tree.filter(n => n.id !== targetId);
        recalculateBSTLayout(tree, rootId);
        resetNodeStates(tree);
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Deleted ${value} from BST.`,
            codeLine: 13,
        };
        return;
    }

    // Case 2b: No right child (left child only)
    if (!targetNode.right) {
        const replacementId = targetNode.left;
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Node ${value} has no right child. Replacing with left child.`,
            codeLine: 9,
        };

        if (parentId === null) {
            rootId = replacementId;
        } else {
            const parentNode = tree.find(n => n.id === parentId);
            if (parentNode) {
                if (isLeft) parentNode.left = replacementId;
                else parentNode.right = replacementId;
            }
        }

        tree = tree.filter(n => n.id !== targetId);
        recalculateBSTLayout(tree, rootId);
        resetNodeStates(tree);
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Deleted ${value} from BST.`,
            codeLine: 13,
        };
        return;
    }

    // Case 3: Two children - find inorder successor (minimum in right subtree)
    let succParentId: string = targetNode.id;
    let succId: string = targetNode.right;

    while (true) {
        const succNode = tree.find(n => n.id === succId);
        if (!succNode) break;
        if (!succNode.left) break;

        succNode.state = 'ACCESS';
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Finding inorder successor: visiting ${succNode.value}, going left...`,
            codeLine: 10,
        };
        succNode.state = 'DEFAULT';
        succParentId = succNode.id;
        succId = succNode.left;
    }

    const succNode = tree.find(n => n.id === succId);
    if (!succNode) return;

    succNode.state = 'FOUND';
    yield {
        arrayState: [],
        treeState: cloneTree(tree),
        message: `Found inorder successor ${succNode.value}.`,
        codeLine: 10,
    };

    const successorValue = succNode.value;
    targetNode.value = successorValue;
    targetNode.state = 'ACCESS';
    yield {
        arrayState: [],
        treeState: cloneTree(tree),
        message: `Replaced ${value} with inorder successor ${successorValue}.`,
        codeLine: 11,
    };

    succNode.state = 'DELETED';
    yield {
        arrayState: [],
        treeState: cloneTree(tree),
        message: `Removing original successor node ${successorValue} from right subtree.`,
        codeLine: 12,
    };

    const succParent = tree.find(n => n.id === succParentId);
    if (succParent) {
        const succRight = succNode.right ?? null;
        if (succParentId === targetNode.id) {
            succParent.right = succRight;
        } else {
            succParent.left = succRight;
        }
    }

    tree = tree.filter(n => n.id !== succId);
    recalculateBSTLayout(tree, rootId);
    resetNodeStates(tree);
    yield {
        arrayState: [],
        treeState: cloneTree(tree),
        message: `Deleted ${value} from BST.`,
        codeLine: 13,
    };
}
