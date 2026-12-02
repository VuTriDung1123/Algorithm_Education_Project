import { ArrayNode, DSAnimationStep } from './types';
import { linkedListSnippets } from './linkedListCode';

export const MAX_LL_SIZE = 15;
const MIN_VALUE = -9999;
const MAX_VALUE = 9999;

const isValidValue = (value: number): boolean =>
    Number.isSafeInteger(value) && value >= MIN_VALUE && value <= MAX_VALUE;

const cloneNodes = (nodes: ArrayNode[]): ArrayNode[] =>
    nodes.map((node) => ({
        ...node,
        auxiliary: node.auxiliary ? { ...node.auxiliary } : undefined,
    }));

const resetNodeStates = (nodes: ArrayNode[]): void => {
    for (const node of nodes) {
        node.state = 'DEFAULT';
    }
};

// Generate non-zero, non-colliding hex address in range 0x100..0xFFF
const generateUniqueAddr = (existingAddrs: Set<string>): string => {
    let addr: string;
    do {
        const num = Math.floor(Math.random() * 0xF00) + 0x100;
        addr = `0x${num.toString(16).toUpperCase().padStart(3, '0')}`;
    } while (existingAddrs.has(addr));
    existingAddrs.add(addr);
    return addr;
};

const createLLNode = (value: number, existingAddrs: Set<string>, nextPtr: string = 'NULL'): ArrayNode => {
    return {
        id: `node-${Math.random().toString(36).slice(2, 11)}`,
        index: 0,
        value,
        address: generateUniqueAddr(existingAddrs),
        state: 'DEFAULT',
        isVisible: true,
        auxiliary: { next: nextPtr },
    };
};

export const initLinkedList = (values: number[]): ArrayNode[] => {
    const usedAddrs = new Set<string>();
    const safeValues = values.filter(isValidValue).slice(0, MAX_LL_SIZE);
    const nodes = safeValues.map((v) => createLLNode(v, usedAddrs));
    for (let i = 0; i < nodes.length; i++) {
        nodes[i].index = i;
        const nextAddr = i < nodes.length - 1 ? nodes[i + 1].address : 'NULL';
        nodes[i].auxiliary = { next: nextAddr };
    }
    return nodes;
};

// --- 1. SEARCH ---
export function* generateLLSearch(nodes: ArrayNode[], value: number): Generator<DSAnimationStep> {
    const list = cloneNodes(nodes);
    resetNodeStates(list);

    if (!isValidValue(value)) {
        yield {
            arrayState: cloneNodes(list),
            message: `Error: Value must be an integer between ${MIN_VALUE} and ${MAX_VALUE}.`,
            codeLine: 1,
            auxiliary: { code: linkedListSnippets.SEARCH },
        };
        return;
    }

    if (list.length === 0) {
        yield {
            arrayState: cloneNodes(list),
            message: `List is empty. Value ${value} not found.`,
            codeLine: 9,
            auxiliary: { code: linkedListSnippets.SEARCH },
        };
        return;
    }

    for (let i = 0; i < list.length; i++) {
        list[i].state = 'ACCESS';
        yield {
            arrayState: cloneNodes(list),
            message: `Visiting Node at address ${list[i].address}. Value: ${list[i].value}`,
            codeLine: 5,
            auxiliary: { code: linkedListSnippets.SEARCH },
        };

        if (list[i].value === value) {
            list[i].state = 'FOUND';
            yield {
                arrayState: cloneNodes(list),
                message: `Found value ${value} at index ${i}!`,
                codeLine: 6,
                auxiliary: { code: linkedListSnippets.SEARCH },
            };
            return;
        }
        list[i].state = 'DEFAULT';
    }

    yield {
        arrayState: cloneNodes(list),
        message: `Value ${value} not found.`,
        codeLine: 9,
        auxiliary: { code: linkedListSnippets.SEARCH },
    };
}

// --- 2. INSERT HEAD ---
export function* generateLLInsertHead(nodes: ArrayNode[], value: number): Generator<DSAnimationStep> {
    const list = cloneNodes(nodes);
    resetNodeStates(list);

    if (!isValidValue(value)) {
        yield {
            arrayState: cloneNodes(list),
            message: `Error: Value must be an integer between ${MIN_VALUE} and ${MAX_VALUE}.`,
            codeLine: 1,
            auxiliary: { code: linkedListSnippets.INSERT_HEAD },
        };
        return;
    }

    if (list.length >= MAX_LL_SIZE) {
        yield {
            arrayState: cloneNodes(list),
            message: `List size limit reached (max ${MAX_LL_SIZE} nodes)!`,
            codeLine: 1,
            auxiliary: { code: linkedListSnippets.INSERT_HEAD },
        };
        return;
    }

    const oldHead = list[0];
    const usedAddrs = new Set(list.map((n) => n.address));

    const newNode = createLLNode(value, usedAddrs, 'NULL');
    newNode.state = 'SELECTED';

    list.unshift(newNode);
    list.forEach((n: ArrayNode, i: number) => {
        n.index = i;
    });

    yield {
        arrayState: cloneNodes(list),
        message: `Created NewNode(${value}) at ${newNode.address}.`,
        codeLine: 2,
        auxiliary: { code: linkedListSnippets.INSERT_HEAD },
    };

    newNode.auxiliary = { next: oldHead ? oldHead.address : 'NULL' };
    yield {
        arrayState: cloneNodes(list),
        message: `Step 1: Link NewNode.next -> Old Head (${oldHead?.address || 'NULL'}).`,
        codeLine: 3,
        auxiliary: { code: linkedListSnippets.INSERT_HEAD },
    };

    newNode.state = 'ACCESS';
    yield {
        arrayState: cloneNodes(list),
        message: `Step 2: Update Head pointer to NewNode (${newNode.address}).`,
        codeLine: 4,
        auxiliary: { code: linkedListSnippets.INSERT_HEAD },
    };

    resetNodeStates(list);
    yield {
        arrayState: cloneNodes(list),
        message: "Insertion Complete.",
        codeLine: 4,
        auxiliary: { code: linkedListSnippets.INSERT_HEAD },
    };
}

// --- 3. INSERT TAIL ---
export function* generateLLInsertTail(nodes: ArrayNode[], value: number): Generator<DSAnimationStep> {
    const list = cloneNodes(nodes);
    resetNodeStates(list);

    if (!isValidValue(value)) {
        yield {
            arrayState: cloneNodes(list),
            message: `Error: Value must be an integer between ${MIN_VALUE} and ${MAX_VALUE}.`,
            codeLine: 1,
            auxiliary: { code: linkedListSnippets.INSERT_TAIL },
        };
        return;
    }

    if (list.length >= MAX_LL_SIZE) {
        yield {
            arrayState: cloneNodes(list),
            message: `List size limit reached (max ${MAX_LL_SIZE} nodes)!`,
            codeLine: 1,
            auxiliary: { code: linkedListSnippets.INSERT_TAIL },
        };
        return;
    }

    const usedAddrs = new Set(list.map((n) => n.address));

    if (list.length === 0) {
        yield {
            arrayState: cloneNodes(list),
            message: "Head is NULL. Inserting as first node...",
            codeLine: 2,
            auxiliary: { code: linkedListSnippets.INSERT_TAIL },
        };

        const newNode = createLLNode(value, usedAddrs, 'NULL');
        newNode.state = 'ACCESS';
        newNode.index = 0;
        list.push(newNode);

        yield {
            arrayState: cloneNodes(list),
            message: `Created Head Node(${value}) at ${newNode.address}.`,
            codeLine: 3,
            auxiliary: { code: linkedListSnippets.INSERT_TAIL },
        };

        resetNodeStates(list);
        yield {
            arrayState: cloneNodes(list),
            message: "Insertion Complete.",
            codeLine: 4,
            auxiliary: { code: linkedListSnippets.INSERT_TAIL },
        };
        return;
    }

    // Traverse to tail
    for (let i = 0; i < list.length; i++) {
        list[i].state = 'ACCESS';
        yield {
            arrayState: cloneNodes(list),
            message: `Traversing... Current: ${list[i].address}`,
            codeLine: i === 0 ? 5 : 7,
            auxiliary: { code: linkedListSnippets.INSERT_TAIL },
        };
        if (i < list.length - 1) list[i].state = 'DEFAULT';
    }

    const lastNode = list[list.length - 1];
    const newNode = createLLNode(value, usedAddrs, 'NULL');
    newNode.state = 'SELECTED';
    newNode.index = list.length;
    list.push(newNode);

    yield {
        arrayState: cloneNodes(list),
        message: `Reached Tail. Created NewNode(${value}) at ${newNode.address}.`,
        codeLine: 8,
        auxiliary: { code: linkedListSnippets.INSERT_TAIL },
    };

    lastNode.state = 'SHIFTING';
    yield {
        arrayState: cloneNodes(list),
        message: `Preparing to link LastNode (${lastNode.address}) -> NewNode (${newNode.address})...`,
        codeLine: 9,
        auxiliary: { code: linkedListSnippets.INSERT_TAIL },
    };

    lastNode.auxiliary = { next: newNode.address };
    lastNode.state = 'ACCESS';
    yield {
        arrayState: cloneNodes(list),
        message: `Linked: LastNode(${lastNode.address}).next is now ${newNode.address}.`,
        codeLine: 9,
        auxiliary: { code: linkedListSnippets.INSERT_TAIL },
    };

    resetNodeStates(list);
    yield {
        arrayState: cloneNodes(list),
        message: "Insertion Complete.",
        codeLine: 9,
        auxiliary: { code: linkedListSnippets.INSERT_TAIL },
    };
}

// --- 4. INSERT INDEX ---
export function* generateLLInsertIndex(nodes: ArrayNode[], index: number, value: number): Generator<DSAnimationStep> {
    const list = cloneNodes(nodes);
    resetNodeStates(list);

    if (!isValidValue(value)) {
        yield {
            arrayState: cloneNodes(list),
            message: `Error: Value must be an integer between ${MIN_VALUE} and ${MAX_VALUE}.`,
            codeLine: 1,
            auxiliary: { code: linkedListSnippets.INSERT_INDEX },
        };
        return;
    }

    if (!Number.isSafeInteger(index) || index < 0 || index > list.length) {
        yield {
            arrayState: cloneNodes(list),
            message: "Error: Index out of bounds!",
            codeLine: 1,
            auxiliary: { code: linkedListSnippets.INSERT_INDEX },
        };
        return;
    }

    if (list.length >= MAX_LL_SIZE) {
        yield {
            arrayState: cloneNodes(list),
            message: `List size limit reached (max ${MAX_LL_SIZE} nodes)!`,
            codeLine: 1,
            auxiliary: { code: linkedListSnippets.INSERT_INDEX },
        };
        return;
    }

    if (index === 0) {
        yield* generateLLInsertHead(list, value);
        return;
    }
    if (index === list.length) {
        yield* generateLLInsertTail(list, value);
        return;
    }

    // Traverse to (index - 1)
    for (let i = 0; i < index - 1; i++) {
        list[i].state = 'ACCESS';
        yield {
            arrayState: cloneNodes(list),
            message: `Traversing to find index ${index - 1}...`,
            codeLine: i === 0 ? 4 : 6,
            auxiliary: { code: linkedListSnippets.INSERT_INDEX },
        };
        list[i].state = 'DEFAULT';
    }

    const prevNode = list[index - 1];
    const nextNode = list[index];
    prevNode.state = 'SELECTED';

    yield {
        arrayState: cloneNodes(list),
        message: `Stopped at PrevNode (Addr: ${prevNode.address}).`,
        codeLine: index === 1 ? 4 : 6,
        auxiliary: { code: linkedListSnippets.INSERT_INDEX },
    };

    const usedAddrs = new Set(list.map((n) => n.address));
    const newNode = createLLNode(value, usedAddrs, 'NULL');
    newNode.state = 'SHIFTING';

    list.splice(index, 0, newNode);
    list.forEach((n: ArrayNode, i: number) => {
        n.index = i;
    });

    yield {
        arrayState: cloneNodes(list),
        message: `Created NewNode(${value}) at ${newNode.address}.`,
        codeLine: 7,
        auxiliary: { code: linkedListSnippets.INSERT_INDEX },
    };

    yield {
        arrayState: cloneNodes(list),
        message: `Step 1: Set NewNode.next = ${nextNode.address}.`,
        codeLine: 8,
        auxiliary: { code: linkedListSnippets.INSERT_INDEX },
    };

    newNode.auxiliary = { next: nextNode.address };
    yield {
        arrayState: cloneNodes(list),
        message: `NewNode now points to ${nextNode.address}.`,
        codeLine: 8,
        auxiliary: { code: linkedListSnippets.INSERT_INDEX },
    };

    prevNode.state = 'SHIFTING';
    yield {
        arrayState: cloneNodes(list),
        message: `Step 2: Point PrevNode.next to NewNode (${newNode.address}).`,
        codeLine: 9,
        auxiliary: { code: linkedListSnippets.INSERT_INDEX },
    };

    prevNode.auxiliary = { next: newNode.address };
    prevNode.state = 'ACCESS';
    newNode.state = 'ACCESS';
    yield {
        arrayState: cloneNodes(list),
        message: `Link established: ${prevNode.address} -> ${newNode.address} -> ${nextNode.address}.`,
        codeLine: 9,
        auxiliary: { code: linkedListSnippets.INSERT_INDEX },
    };

    resetNodeStates(list);
    yield {
        arrayState: cloneNodes(list),
        message: "Insertion Complete.",
        codeLine: 9,
        auxiliary: { code: linkedListSnippets.INSERT_INDEX },
    };
}

// --- 5. DELETE INDEX ---
export function* generateLLDeleteIndex(nodes: ArrayNode[], index: number): Generator<DSAnimationStep> {
    const list = cloneNodes(nodes);
    resetNodeStates(list);

    if (list.length === 0) {
        yield {
            arrayState: cloneNodes(list),
            message: "Error: List is empty!",
            codeLine: 2,
            auxiliary: { code: linkedListSnippets.DELETE_HEAD },
        };
        return;
    }

    if (!Number.isSafeInteger(index) || index < 0 || index >= list.length) {
        yield {
            arrayState: cloneNodes(list),
            message: "Error: Index out of bounds!",
            codeLine: 1,
            auxiliary: { code: linkedListSnippets.DELETE_INDEX },
        };
        return;
    }

    if (index === 0) {
        const head = list[0];
        const next = list[1];
        head.state = 'DELETED';
        yield {
            arrayState: cloneNodes(list),
            message: "Mark Head node for deletion.",
            codeLine: 3,
            auxiliary: { code: linkedListSnippets.DELETE_HEAD },
        };

        yield {
            arrayState: cloneNodes(list),
            message: `Head pointer moved to ${next ? next.address : 'NULL'}.`,
            codeLine: 4,
            auxiliary: { code: linkedListSnippets.DELETE_HEAD },
        };

        list.shift();
        list.forEach((n: ArrayNode, i: number) => {
            n.index = i;
        });
        resetNodeStates(list);

        yield {
            arrayState: cloneNodes(list),
            message: "Old Head deleted.",
            codeLine: 5,
            auxiliary: { code: linkedListSnippets.DELETE_HEAD },
        };
        return;
    }

    // Traverse to (index - 1)
    for (let i = 0; i < index - 1; i++) {
        list[i].state = 'ACCESS';
        yield {
            arrayState: cloneNodes(list),
            message: `Traversing to index ${index - 1}...`,
            codeLine: i === 0 ? 3 : 5,
            auxiliary: { code: linkedListSnippets.DELETE_INDEX },
        };
        list[i].state = 'DEFAULT';
    }

    const prevNode = list[index - 1];
    const nodeToDelete = list[index];
    const nodeAfter = list[index + 1];

    prevNode.state = 'SELECTED';
    nodeToDelete.state = 'DELETED';

    yield {
        arrayState: cloneNodes(list),
        message: `Found Node to delete at ${nodeToDelete.address}. PrevNode is ${prevNode.address}.`,
        codeLine: 7,
        auxiliary: { code: linkedListSnippets.DELETE_INDEX },
    };

    prevNode.state = 'SHIFTING';
    yield {
        arrayState: cloneNodes(list),
        message: `Bypassing: Change PrevNode.next to skip ${nodeToDelete.address}.`,
        codeLine: 8,
        auxiliary: { code: linkedListSnippets.DELETE_INDEX },
    };

    prevNode.auxiliary = { next: nodeAfter ? nodeAfter.address : 'NULL' };
    yield {
        arrayState: cloneNodes(list),
        message: `PrevNode now points to ${nodeAfter ? nodeAfter.address : 'NULL'}. Link broken.`,
        codeLine: 8,
        auxiliary: { code: linkedListSnippets.DELETE_INDEX },
    };

    list.splice(index, 1);
    list.forEach((n: ArrayNode, i: number) => {
        n.index = i;
    });
    prevNode.state = 'ACCESS';

    yield {
        arrayState: cloneNodes(list),
        message: "Node removed from memory.",
        codeLine: 9,
        auxiliary: { code: linkedListSnippets.DELETE_INDEX },
    };

    resetNodeStates(list);
    yield {
        arrayState: cloneNodes(list),
        message: "Deletion Complete.",
        codeLine: 9,
        auxiliary: { code: linkedListSnippets.DELETE_INDEX },
    };
}