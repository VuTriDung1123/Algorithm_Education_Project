import { TreeNodeData, DSAnimationStep } from './types';

export const MAX_WORD_LENGTH = 20;
export const MAX_TRIE_NODES = 60;

const generateId = () => Math.random().toString(36).slice(2, 11);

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

function buildNodeMap(tree: TreeNodeData[]): Map<string, TreeNodeData> {
    const map = new Map<string, TreeNodeData>();
    for (const node of tree) {
        map.set(node.id, node);
    }
    return map;
}

function findChildByChar(
    node: TreeNodeData,
    char: string,
    nodeMap: Map<string, TreeNodeData>
): TreeNodeData | undefined {
    const childrenIds = node.children ?? [];
    for (const childId of childrenIds) {
        const child = nodeMap.get(childId);
        if (child && child.value === char) {
            return child;
        }
    }
    return undefined;
}

function recalculateTrie(tree: TreeNodeData[], rootId: string): void {
    const nodeMap = buildNodeMap(tree);
    if (!nodeMap.has(rootId)) return;

    const leafCounts = new Map<string, number>();
    const countVisited = new Set<string>();

    function computeLeafCount(nodeId: string): number {
        if (countVisited.has(nodeId)) return 1;
        const node = nodeMap.get(nodeId);
        if (!node) return 0;
        countVisited.add(nodeId);

        const validChildren = (node.children ?? []).filter(cid => nodeMap.has(cid));
        validChildren.sort((a, b) => {
            const valA = String(nodeMap.get(a)?.value ?? '');
            const valB = String(nodeMap.get(b)?.value ?? '');
            return valA.localeCompare(valB);
        });
        node.children = validChildren;

        if (validChildren.length === 0) {
            leafCounts.set(nodeId, 1);
            return 1;
        }

        let total = 0;
        for (const childId of validChildren) {
            total += computeLeafCount(childId);
        }
        const result = Math.max(1, total);
        leafCounts.set(nodeId, result);
        return result;
    }

    computeLeafCount(rootId);

    const layoutVisited = new Set<string>();

    function assignCoordinates(nodeId: string, leftBound: number, rightBound: number, depth: number): void {
        if (layoutVisited.has(nodeId)) return;
        const node = nodeMap.get(nodeId);
        if (!node) return;
        layoutVisited.add(nodeId);

        node.x = (leftBound + rightBound) / 2;
        node.y = 40 + depth * 70;

        const children = node.children ?? [];
        if (children.length === 0) return;

        const totalWeight = children.reduce((sum, cid) => sum + (leafCounts.get(cid) ?? 1), 0);
        const safeTotal = totalWeight > 0 ? totalWeight : children.length;
        let cursor = leftBound;

        for (const childId of children) {
            const weight = leafCounts.get(childId) ?? 1;
            const span = ((rightBound - leftBound) * weight) / safeTotal;
            assignCoordinates(childId, cursor, cursor + span, depth + 1);
            cursor += span;
        }
    }

    assignCoordinates(rootId, 6, 94, 0);
}

function countNewNodesNeeded(tree: TreeNodeData[], chars: string[]): number {
    if (tree.length === 0) {
        // 1 for root + all characters in the word
        return 1 + chars.length;
    }

    const nodeMap = buildNodeMap(tree);
    let current = nodeMap.get('root');
    if (!current) {
        return 1 + chars.length;
    }

    for (let i = 0; i < chars.length; i++) {
        const next = findChildByChar(current, chars[i], nodeMap);
        if (!next) {
            return chars.length - i;
        }
        current = next;
    }

    return 0;
}

export function* generateTrieInsert(
    currentTree: TreeNodeData[],
    word: string
): Generator<DSAnimationStep> {
    const tree = cloneTree(currentTree);
    resetNodeStates(tree);

    const cleanWord = word.trim().toLowerCase();
    const chars = Array.from(cleanWord);

    if (chars.length === 0) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: 'Please enter a non-empty word.',
            auxiliary: { succeeded: false },
        };
        return;
    }

    if (chars.length > MAX_WORD_LENGTH) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Word exceeds maximum length of ${MAX_WORD_LENGTH} characters.`,
            auxiliary: { succeeded: false },
        };
        return;
    }

    const neededNodes = countNewNodesNeeded(tree, chars);
    if (tree.length + neededNodes > MAX_TRIE_NODES) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Cannot insert "${cleanWord}": maximum limit of ${MAX_TRIE_NODES} Trie nodes would be exceeded.`,
            auxiliary: { succeeded: false },
        };
        return;
    }

    const nodeMap = buildNodeMap(tree);
    let rootNode = nodeMap.get('root');
    if (!rootNode) {
        rootNode = {
            id: 'root',
            value: '*',
            state: 'DEFAULT',
            x: 50,
            y: 40,
            children: [],
            isVisible: true,
        };
        tree.push(rootNode);
        nodeMap.set('root', rootNode);
    }

    rootNode.state = 'SELECTED';
    yield {
        arrayState: [],
        treeState: cloneTree(tree),
        message: `Starting at root to insert "${cleanWord}"...`,
        codeLine: 2,
    };

    let currentNode: TreeNodeData = rootNode;

    for (const char of chars) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Checking character '${char}'...`,
            codeLine: 4,
        };

        if (!currentNode.children) {
            currentNode.children = [];
        }

        const foundChild = findChildByChar(currentNode, char, nodeMap);
        currentNode.state = 'DEFAULT';

        if (foundChild) {
            currentNode = foundChild;
            currentNode.state = 'SELECTED';
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `'${char}' exists. Moving to node '${char}'.`,
                codeLine: 6,
            };
        } else {
            const newNode: TreeNodeData = {
                id: `node-${generateId()}`,
                value: char,
                state: 'ACCESS',
                x: currentNode.x,
                y: currentNode.y + 70,
                children: [],
                isVisible: true,
            };
            tree.push(newNode);
            nodeMap.set(newNode.id, newNode);
            currentNode.children.push(newNode.id);

            recalculateTrie(tree, 'root');
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `'${char}' not found. Created new node '${char}'.`,
                codeLine: 5,
            };

            newNode.state = 'SELECTED';
            currentNode = newNode;
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `Moved to newly created node '${char}'.`,
                codeLine: 6,
            };
        }
    }

    if (currentNode.id !== 'root') {
        currentNode.auxiliary = { ...currentNode.auxiliary, isEnd: true };
        currentNode.state = 'FOUND';
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Finished inserting "${cleanWord}". Marked '${currentNode.value}' as EndOfWord.`,
            codeLine: 7,
        };
    }

    resetNodeStates(tree);
    yield {
        arrayState: [],
        treeState: cloneTree(tree),
        message: `Inserted "${cleanWord}" successfully.`,
        auxiliary: { succeeded: true },
    };
}

export function* generateTrieSearch(
    currentTree: TreeNodeData[],
    word: string
): Generator<DSAnimationStep> {
    const tree = cloneTree(currentTree);
    resetNodeStates(tree);

    const cleanWord = word.trim().toLowerCase();
    const chars = Array.from(cleanWord);

    if (chars.length === 0) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: 'Please enter a non-empty word to search.',
        };
        return;
    }

    if (chars.length > MAX_WORD_LENGTH) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Word exceeds maximum length of ${MAX_WORD_LENGTH} characters.`,
        };
        return;
    }

    const nodeMap = buildNodeMap(tree);
    const rootNode = nodeMap.get('root');

    if (tree.length === 0 || !rootNode) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: 'Trie is empty.',
            codeLine: 2,
        };
        return;
    }

    rootNode.state = 'SELECTED';
    yield {
        arrayState: [],
        treeState: cloneTree(tree),
        message: `Starting search for word "${cleanWord}" at root...`,
        codeLine: 3,
    };

    let currentNode: TreeNodeData = rootNode;

    for (const char of chars) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Checking character '${char}'...`,
            codeLine: 5,
        };

        const foundChild = findChildByChar(currentNode, char, nodeMap);

        if (foundChild) {
            currentNode.state = 'DEFAULT';
            currentNode = foundChild;
            currentNode.state = 'SELECTED';
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `'${char}' found. Moving down to '${char}'.`,
                codeLine: 7,
            };
        } else {
            currentNode.state = 'DELETED';
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `'${char}' not found. Word "${cleanWord}" does not exist.`,
                codeLine: 6,
            };
            resetNodeStates(tree);
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `Search complete: Word "${cleanWord}" not found.`,
            };
            return;
        }
    }

    if (currentNode.auxiliary?.isEnd) {
        currentNode.state = 'FOUND';
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Found EndOfWord marker! Word "${cleanWord}" exists.`,
            codeLine: 8,
        };
        resetNodeStates(tree);
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Search complete: Word "${cleanWord}" exists in the Trie.`,
        };
    } else {
        currentNode.state = 'DELETED';
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Reached end of "${cleanWord}", but no EndOfWord marker. It is only a prefix.`,
            codeLine: 8,
        };
        resetNodeStates(tree);
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Search complete: "${cleanWord}" is only a prefix, not a complete word.`,
        };
    }
}

export function* generateTrieStartsWith(
    currentTree: TreeNodeData[],
    prefix: string
): Generator<DSAnimationStep> {
    const tree = cloneTree(currentTree);
    resetNodeStates(tree);

    const cleanPrefix = prefix.trim().toLowerCase();
    const chars = Array.from(cleanPrefix);

    if (chars.length === 0) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: 'Please enter a non-empty prefix.',
        };
        return;
    }

    if (chars.length > MAX_WORD_LENGTH) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Prefix exceeds maximum length of ${MAX_WORD_LENGTH} characters.`,
        };
        return;
    }

    const nodeMap = buildNodeMap(tree);
    const rootNode = nodeMap.get('root');

    if (tree.length === 0 || !rootNode) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: 'Trie is empty.',
            codeLine: 2,
        };
        return;
    }

    rootNode.state = 'SELECTED';
    yield {
        arrayState: [],
        treeState: cloneTree(tree),
        message: `Checking prefix "${cleanPrefix}" starting at root...`,
        codeLine: 3,
    };

    let currentNode: TreeNodeData = rootNode;

    for (const char of chars) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Checking character '${char}'...`,
            codeLine: 5,
        };

        const foundChild = findChildByChar(currentNode, char, nodeMap);

        if (foundChild) {
            currentNode.state = 'DEFAULT';
            currentNode = foundChild;
            currentNode.state = 'SELECTED';
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `'${char}' found. Moving down to '${char}'.`,
                codeLine: 7,
            };
        } else {
            currentNode.state = 'DELETED';
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `'${char}' not found. No words start with "${cleanPrefix}".`,
                codeLine: 6,
            };
            resetNodeStates(tree);
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `Prefix "${cleanPrefix}" not found in the Trie.`,
            };
            return;
        }
    }

    currentNode.state = 'FOUND';
    yield {
        arrayState: [],
        treeState: cloneTree(tree),
        message: `All characters matched! Prefix "${cleanPrefix}" exists.`,
        codeLine: 8,
    };

    resetNodeStates(tree);
    yield {
        arrayState: [],
        treeState: cloneTree(tree),
        message: `Prefix "${cleanPrefix}" exists in the Trie.`,
    };
}

export function* generateTrieDelete(
    currentTree: TreeNodeData[],
    word: string
): Generator<DSAnimationStep> {
    const tree = cloneTree(currentTree);
    resetNodeStates(tree);

    const cleanWord = word.trim().toLowerCase();
    const chars = Array.from(cleanWord);

    if (chars.length === 0) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: 'Please enter a non-empty word to delete.',
            auxiliary: { succeeded: false },
        };
        return;
    }

    if (chars.length > MAX_WORD_LENGTH) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Word exceeds maximum length of ${MAX_WORD_LENGTH} characters.`,
            auxiliary: { succeeded: false },
        };
        return;
    }

    const nodeMap = buildNodeMap(tree);
    const rootNode = nodeMap.get('root');

    if (tree.length === 0 || !rootNode) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: 'Trie is empty. Nothing to delete.',
            codeLine: 2,
            auxiliary: { succeeded: false },
        };
        return;
    }

    rootNode.state = 'SELECTED';
    const path: TreeNodeData[] = [rootNode];
    yield {
        arrayState: [],
        treeState: cloneTree(tree),
        message: `Starting delete for word "${cleanWord}" at root...`,
        codeLine: 3,
    };

    let currentNode: TreeNodeData = rootNode;

    for (const char of chars) {
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Checking character '${char}'...`,
            codeLine: 5,
        };

        const foundChild = findChildByChar(currentNode, char, nodeMap);

        if (foundChild) {
            currentNode.state = 'DEFAULT';
            currentNode = foundChild;
            currentNode.state = 'SELECTED';
            path.push(currentNode);
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `'${char}' found. Moving down to '${char}' and pushing to path.`,
                codeLine: 7,
            };
        } else {
            currentNode.state = 'DELETED';
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `'${char}' not found. Word "${cleanWord}" does not exist.`,
                codeLine: 6,
            };
            resetNodeStates(tree);
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `Delete failed: Word "${cleanWord}" not found in the Trie.`,
                auxiliary: { succeeded: false },
            };
            return;
        }
    }

    if (!currentNode.auxiliary?.isEnd) {
        currentNode.state = 'DELETED';
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Reached end of "${cleanWord}", but no EndOfWord marker. Word does not exist.`,
            codeLine: 8,
        };
        resetNodeStates(tree);
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Delete failed: "${cleanWord}" is only a prefix, not a complete word.`,
            auxiliary: { succeeded: false },
        };
        return;
    }

    currentNode.auxiliary = { ...currentNode.auxiliary, isEnd: false };
    currentNode.state = 'SHIFTING';
    yield {
        arrayState: [],
        treeState: cloneTree(tree),
        message: `Found "${cleanWord}". Unmarked EndOfWord on '${currentNode.value}'.`,
        codeLine: 9,
    };

    let prunedCount = 0;

    while (path.length > 1) {
        const curr = path.pop();
        const parent = path[path.length - 1];
        if (!curr || !parent || curr.id === 'root') break;

        resetNodeStates(tree);
        curr.state = 'SELECTED';
        const remainingChildren = (curr.children ?? []).filter(cid => nodeMap.has(cid));
        curr.children = remainingChildren;

        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Checking node '${curr.value}' for pruning...`,
            codeLine: 11,
        };

        if (curr.auxiliary?.isEnd || remainingChildren.length > 0) {
            curr.state = 'FOUND';
            const reason = curr.auxiliary?.isEnd
                ? 'marks the end of another word'
                : `is shared by ${remainingChildren.length} child branch${remainingChildren.length > 1 ? 'es' : ''}`;
            yield {
                arrayState: [],
                treeState: cloneTree(tree),
                message: `Keeping node '${curr.value}' because it ${reason}. Stopping prune.`,
                codeLine: 13,
            };
            break;
        }

        curr.state = 'DELETED';
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Node '${curr.value}' has no children and is not EndOfWord. Pruning from '${parent.value}'...`,
            codeLine: 14,
        };

        parent.children = (parent.children ?? []).filter(cid => cid !== curr.id);
        const removeIdx = tree.findIndex(n => n.id === curr.id);
        if (removeIdx !== -1) {
            tree.splice(removeIdx, 1);
        }
        nodeMap.delete(curr.id);
        prunedCount += 1;

        recalculateTrie(tree, 'root');
        parent.state = 'ACCESS';
        yield {
            arrayState: [],
            treeState: cloneTree(tree),
            message: `Pruned leaf node '${curr.value}' and recalculated Trie layout.`,
            codeLine: 14,
        };
    }

    resetNodeStates(tree);
    yield {
        arrayState: [],
        treeState: cloneTree(tree),
        message:
            prunedCount > 0
                ? `Deleted "${cleanWord}" and pruned ${prunedCount} unused node${prunedCount > 1 ? 's' : ''}.`
                : `Deleted "${cleanWord}" (shared prefix nodes preserved).`,
        codeLine: 15,
        auxiliary: { succeeded: true },
    };
}
