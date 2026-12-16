import { TreeNodeData, DSAnimationStep } from './types';

function cloneTree(tree: TreeNodeData[]): TreeNodeData[] {
    return tree.map(node => ({
        ...node,
        children: node.children ? [...node.children] : undefined,
        auxiliary: node.auxiliary ? { ...node.auxiliary } : undefined,
    }));
}

// Hardcoded Tree for traversal visualization
export const createSampleBinaryTree = (): TreeNodeData[] => {
    return [
        { id: '1', value: 1, x: 50, y: 40, state: 'DEFAULT', isVisible: true, left: '2', right: '3' },
        { id: '2', value: 2, x: 25, y: 120, state: 'DEFAULT', isVisible: true, left: '4', right: '5' },
        { id: '3', value: 3, x: 75, y: 120, state: 'DEFAULT', isVisible: true, left: '6', right: '7' },
        { id: '4', value: 4, x: 12.5, y: 200, state: 'DEFAULT', isVisible: true },
        { id: '5', value: 5, x: 37.5, y: 200, state: 'DEFAULT', isVisible: true },
        { id: '6', value: 6, x: 62.5, y: 200, state: 'DEFAULT', isVisible: true },
        { id: '7', value: 7, x: 87.5, y: 200, state: 'DEFAULT', isVisible: true },
    ];
};

export type BinaryTreeTraversalType = 'PRE' | 'IN' | 'POST' | 'LEVELORDER';

export function* generateTreeTraversal(
    currentTree: TreeNodeData[],
    type: BinaryTreeTraversalType,
    startNodeId: string | undefined | null = '1'
): Generator<DSAnimationStep> {
    if (!startNodeId) {
        if (type === 'LEVELORDER') {
            yield {
                arrayState: [],
                treeState: cloneTree(currentTree),
                message: 'Tree is empty. Nothing to traverse.',
                codeLine: 2,
                auxiliary: { code: 'LEVELORDER', visited: [], result: [], queue: [] },
            };
        }
        return;
    }

    const tree = cloneTree(currentTree);
    for (const node of tree) {
        node.state = 'DEFAULT';
    }

    const visited: (number | string)[] = [];

    if (type === 'LEVELORDER') {
        const nodeMap = new Map<string, TreeNodeData>();
        for (const node of tree) {
            nodeMap.set(node.id, node);
        }

        const rootNode = nodeMap.get(startNodeId);
        if (!rootNode) {
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: 'Tree is empty. Nothing to traverse.',
                codeLine: 2,
                auxiliary: { code: 'LEVELORDER', visited: [], result: [], queue: [] },
            };
            return;
        }

        const queue: TreeNodeData[] = [];
        const enqueued = new Set<string>();
        const queueSnapshot = (): string[] =>
            queue.map((n) => (n.value === null ? n.id : String(n.value)));

        queue.push(rootNode);
        enqueued.add(rootNode.id);
        rootNode.state = 'SELECTED';

        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Enqueued Root Node ${rootNode.value} into FIFO queue.`,
            codeLine: 3,
            auxiliary: {
                code: 'LEVELORDER',
                visited: [...visited],
                result: visited.map(String),
                queue: queueSnapshot(),
            },
        };

        while (queue.length > 0) {
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `Queue has ${queue.length} node${queue.length > 1 ? 's' : ''}. Dequeueing front node...`,
                codeLine: 4,
                auxiliary: {
                    code: 'LEVELORDER',
                    visited: [...visited],
                    result: visited.map(String),
                    queue: queueSnapshot(),
                },
            };

            const current = queue.shift();
            if (!current) break;

            current.state = 'ACCESS';
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `Dequeued Node ${current.value} from front of queue.`,
                codeLine: 5,
                auxiliary: {
                    code: 'LEVELORDER',
                    visited: [...visited],
                    result: visited.map(String),
                    queue: queueSnapshot(),
                },
            };

            current.state = 'FOUND';
            if (current.value !== null) {
                visited.push(current.value);
            }
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `Visited Node ${current.value}.`,
                codeLine: 6,
                auxiliary: {
                    code: 'LEVELORDER',
                    visited: [...visited],
                    result: visited.map(String),
                    queue: queueSnapshot(),
                },
            };

            if (current.left) {
                const leftChild = nodeMap.get(current.left);
                if (leftChild && !enqueued.has(leftChild.id)) {
                    queue.push(leftChild);
                    enqueued.add(leftChild.id);
                    leftChild.state = 'SELECTED';
                    yield {
                        arrayState: [],
                        treeState: cloneTree(tree),
                        message: `Enqueued left child Node ${leftChild.value} of Node ${current.value}.`,
                        codeLine: 8,
                        auxiliary: {
                            code: 'LEVELORDER',
                            visited: [...visited],
                            result: visited.map(String),
                            queue: queueSnapshot(),
                        },
                    };
                }
            }

            if (current.right) {
                const rightChild = nodeMap.get(current.right);
                if (rightChild && !enqueued.has(rightChild.id)) {
                    queue.push(rightChild);
                    enqueued.add(rightChild.id);
                    rightChild.state = 'SELECTED';
                    yield {
                        arrayState: [],
                        treeState: cloneTree(tree),
                        message: `Enqueued right child Node ${rightChild.value} of Node ${current.value}.`,
                        codeLine: 10,
                        auxiliary: {
                            code: 'LEVELORDER',
                            visited: [...visited],
                            result: visited.map(String),
                            queue: queueSnapshot(),
                        },
                    };
                }
            }
        }

        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: 'Level-Order (BFS) Traversal Complete!',
            auxiliary: {
                code: 'LEVELORDER',
                visited: [...visited],
                result: visited.map(String),
                queue: [],
            },
        };
        return;
    }

    const seen = new Set<string>();

    function* traverse(
        nodeId: string | undefined | null,
        parentId: string | null
    ): Generator<DSAnimationStep> {
        if (!nodeId || seen.has(nodeId)) return;
        const node = tree.find(n => n.id === nodeId);
        if (!node) return;
        seen.add(nodeId);

        node.state = 'ACCESS';
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Arrived at Node ${node.value}`,
            codeLine: 2,
            auxiliary: { visited: [...visited] },
        };

        if (type === 'PRE') {
            node.state = 'FOUND';
            if (node.value !== null) visited.push(node.value);
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `Visited Node ${node.value}`,
                codeLine: 3,
                auxiliary: { visited: [...visited] },
            };
        } else {
            node.state = 'DEFAULT';
        }

        if (node.left) {
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `Going Left from Node ${node.value}`,
                codeLine: type === 'PRE' ? 4 : 3,
                auxiliary: { visited: [...visited] },
            };
            yield* traverse(node.left, node.id);
        }

        if (type === 'IN') {
            node.state = 'FOUND';
            if (node.value !== null) visited.push(node.value);
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `Visited Node ${node.value}`,
                codeLine: 4,
                auxiliary: { visited: [...visited] },
            };
        }

        if (node.right) {
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `Going Right from Node ${node.value}`,
                codeLine: type === 'POST' ? 4 : 5,
                auxiliary: { visited: [...visited] },
            };
            yield* traverse(node.right, node.id);
        }

        if (type === 'POST') {
            node.state = 'FOUND';
            if (node.value !== null) visited.push(node.value);
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `Visited Node ${node.value}`,
                codeLine: 5,
                auxiliary: { visited: [...visited] },
            };
        }

        const exitMessage =
            parentId === null
                ? `Finished traversal at Root Node ${node.value}`
                : `Returning to Parent of Node ${node.value}`;

        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: exitMessage,
            auxiliary: { visited: [...visited] },
        };
    }

    yield* traverse(startNodeId, null);
    yield {
        arrayState: [],
        treeState: cloneTree(tree),
        message: 'Traversal Complete!',
        auxiliary: { visited: [...visited] },
    };
}

export function* generatePreOrder(
    currentTree: TreeNodeData[],
    nodeId: string | undefined | null
): Generator<DSAnimationStep> {
    if (!nodeId) return;
    yield* generateTreeTraversal(currentTree, 'PRE', nodeId);
}

export function* generateTraversal(
    type: BinaryTreeTraversalType
): Generator<DSAnimationStep> {
    yield* generateTreeTraversal(createSampleBinaryTree(), type, '1');
}
