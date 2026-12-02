import { ArrayNode, DSAnimationStep } from './types';
import { doublyLinkedListSnippets } from './doublyLinkedListCode';

export const MAX_DLL_SIZE = 15;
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

const createDLLNode = (
    value: number,
    existingAddrs: Set<string>,
    nextPtr: string = 'NULL',
    prevPtr: string = 'NULL'
): ArrayNode => {
    return {
        id: `dnode-${Math.random().toString(36).slice(2, 11)}`,
        index: 0,
        value,
        address: generateUniqueAddr(existingAddrs),
        state: 'DEFAULT',
        isVisible: true,
        auxiliary: { next: nextPtr, prev: prevPtr },
    };
};

export const initDoublyLinkedList = (values: number[]): ArrayNode[] => {
    const usedAddrs = new Set<string>();
    const safeValues = values.filter(isValidValue).slice(0, MAX_DLL_SIZE);
    const nodes = safeValues.map((v) => createDLLNode(v, usedAddrs));
    for (let i = 0; i < nodes.length; i++) {
        nodes[i].index = i;
        const nextAddr = i < nodes.length - 1 ? nodes[i + 1].address : 'NULL';
        const prevAddr = i > 0 ? nodes[i - 1].address : 'NULL';
        nodes[i].auxiliary = { next: nextAddr, prev: prevAddr };
    }
    return nodes;
};

// 1. SEARCH
export function* generateDLLSearch(nodes: ArrayNode[], value: number): Generator<DSAnimationStep> {
    const list = cloneNodes(nodes);
    resetNodeStates(list);

    if (!isValidValue(value)) {
        yield {
            arrayState: cloneNodes(list),
            message: `Error: Value must be an integer between ${MIN_VALUE} and ${MAX_VALUE}.`,
            codeLine: 1,
            auxiliary: { code: doublyLinkedListSnippets.SEARCH },
        };
        return;
    }

    if (list.length === 0) {
        yield {
            arrayState: cloneNodes(list),
            message: `List is empty. Value ${value} not found.`,
            codeLine: 9,
            auxiliary: { code: doublyLinkedListSnippets.SEARCH },
        };
        return;
    }

    for (let i = 0; i < list.length; i++) {
        list[i].state = 'ACCESS';
        yield {
            arrayState: cloneNodes(list),
            message: `Visiting Node at ${list[i].address}. Value: ${list[i].value}`,
            codeLine: 5,
            auxiliary: { code: doublyLinkedListSnippets.SEARCH },
        };
        if (list[i].value === value) {
            list[i].state = 'FOUND';
            yield {
                arrayState: cloneNodes(list),
                message: `Found value ${value} at index ${i}!`,
                codeLine: 6,
                auxiliary: { code: doublyLinkedListSnippets.SEARCH },
            };
            return;
        }
        list[i].state = 'DEFAULT';
    }

    yield {
        arrayState: cloneNodes(list),
        message: `Value ${value} not found.`,
        codeLine: 9,
        auxiliary: { code: doublyLinkedListSnippets.SEARCH },
    };
}

// 2. INSERT HEAD
export function* generateDLLInsertHead(nodes: ArrayNode[], value: number): Generator<DSAnimationStep> {
    const list = cloneNodes(nodes);
    resetNodeStates(list);

    if (!isValidValue(value)) {
        yield {
            arrayState: cloneNodes(list),
            message: `Error: Value must be an integer between ${MIN_VALUE} and ${MAX_VALUE}.`,
            codeLine: 1,
            auxiliary: { code: doublyLinkedListSnippets.INSERT_HEAD },
        };
        return;
    }

    if (list.length >= MAX_DLL_SIZE) {
        yield {
            arrayState: cloneNodes(list),
            message: `List size limit reached (max ${MAX_DLL_SIZE} nodes)!`,
            codeLine: 1,
            auxiliary: { code: doublyLinkedListSnippets.INSERT_HEAD },
        };
        return;
    }

    const oldHead = list.length > 0 ? list[0] : null;
    const usedAddrs = new Set(list.map((n) => n.address));

    const newNode = createDLLNode(value, usedAddrs, oldHead ? oldHead.address : 'NULL', 'NULL');
    newNode.state = 'SELECTED';

    list.unshift(newNode);
    list.forEach((n: ArrayNode, i: number) => {
        n.index = i;
    });

    yield {
        arrayState: cloneNodes(list),
        message: `Create NewNode(${value}) at ${newNode.address}. next -> Old Head (${oldHead?.address || 'NULL'}).`,
        codeLine: 3,
        auxiliary: { code: doublyLinkedListSnippets.INSERT_HEAD },
    };

    if (oldHead) {
        oldHead.state = 'SHIFTING';
        oldHead.auxiliary = { ...oldHead.auxiliary, prev: newNode.address };
        yield {
            arrayState: cloneNodes(list),
            message: `Update Old Head's prev pointer -> NewNode (${newNode.address}).`,
            codeLine: 5,
            auxiliary: { code: doublyLinkedListSnippets.INSERT_HEAD },
        };
        oldHead.state = 'DEFAULT';
    }

    newNode.state = 'ACCESS';
    yield {
        arrayState: cloneNodes(list),
        message: `Update Head to NewNode (${newNode.address}).`,
        codeLine: 6,
        auxiliary: { code: doublyLinkedListSnippets.INSERT_HEAD },
    };

    resetNodeStates(list);
    yield {
        arrayState: cloneNodes(list),
        message: "Insertion Complete.",
        codeLine: 6,
        auxiliary: { code: doublyLinkedListSnippets.INSERT_HEAD },
    };
}

// 3. INSERT TAIL
export function* generateDLLInsertTail(nodes: ArrayNode[], value: number): Generator<DSAnimationStep> {
    const list = cloneNodes(nodes);
    resetNodeStates(list);

    if (!isValidValue(value)) {
        yield {
            arrayState: cloneNodes(list),
            message: `Error: Value must be an integer between ${MIN_VALUE} and ${MAX_VALUE}.`,
            codeLine: 1,
            auxiliary: { code: doublyLinkedListSnippets.INSERT_TAIL },
        };
        return;
    }

    if (list.length >= MAX_DLL_SIZE) {
        yield {
            arrayState: cloneNodes(list),
            message: `List size limit reached (max ${MAX_DLL_SIZE} nodes)!`,
            codeLine: 1,
            auxiliary: { code: doublyLinkedListSnippets.INSERT_TAIL },
        };
        return;
    }

    const usedAddrs = new Set(list.map((n) => n.address));

    if (list.length === 0) {
        yield {
            arrayState: cloneNodes(list),
            message: "Head is NULL. Inserting as first node...",
            codeLine: 2,
            auxiliary: { code: doublyLinkedListSnippets.INSERT_TAIL },
        };

        const newNode = createDLLNode(value, usedAddrs, 'NULL', 'NULL');
        newNode.state = 'ACCESS';
        newNode.index = 0;
        list.push(newNode);

        yield {
            arrayState: cloneNodes(list),
            message: `Created Head Node(${value}) at ${newNode.address}.`,
            codeLine: 3,
            auxiliary: { code: doublyLinkedListSnippets.INSERT_TAIL },
        };

        resetNodeStates(list);
        yield {
            arrayState: cloneNodes(list),
            message: "Insertion Complete.",
            codeLine: 4,
            auxiliary: { code: doublyLinkedListSnippets.INSERT_TAIL },
        };
        return;
    }

    for (let i = 0; i < list.length; i++) {
        list[i].state = 'ACCESS';
        yield {
            arrayState: cloneNodes(list),
            message: `Traversing... Current: ${list[i].address}`,
            codeLine: i === 0 ? 5 : 7,
            auxiliary: { code: doublyLinkedListSnippets.INSERT_TAIL },
        };
        if (i < list.length - 1) list[i].state = 'DEFAULT';
    }

    const lastNode = list[list.length - 1];
    const newNode = createDLLNode(value, usedAddrs, 'NULL', lastNode.address);
    newNode.state = 'SELECTED';
    list.push(newNode);
    list.forEach((n: ArrayNode, i: number) => {
        n.index = i;
    });

    yield {
        arrayState: cloneNodes(list),
        message: `Created NewNode(${value}) at ${newNode.address}. Prev -> ${lastNode.address}.`,
        codeLine: 9,
        auxiliary: { code: doublyLinkedListSnippets.INSERT_TAIL },
    };

    lastNode.state = 'SHIFTING';
    lastNode.auxiliary = { ...lastNode.auxiliary, next: newNode.address };
    yield {
        arrayState: cloneNodes(list),
        message: `LastNode.next -> NewNode (${newNode.address}).`,
        codeLine: 10,
        auxiliary: { code: doublyLinkedListSnippets.INSERT_TAIL },
    };

    resetNodeStates(list);
    yield {
        arrayState: cloneNodes(list),
        message: "Insertion Complete.",
        codeLine: 10,
        auxiliary: { code: doublyLinkedListSnippets.INSERT_TAIL },
    };
}

// 4. INSERT INDEX
export function* generateDLLInsertIndex(nodes: ArrayNode[], index: number, value: number): Generator<DSAnimationStep> {
    const list = cloneNodes(nodes);
    resetNodeStates(list);

    if (!isValidValue(value)) {
        yield {
            arrayState: cloneNodes(list),
            message: `Error: Value must be an integer between ${MIN_VALUE} and ${MAX_VALUE}.`,
            codeLine: 1,
            auxiliary: { code: doublyLinkedListSnippets.INSERT_INDEX },
        };
        return;
    }

    if (!Number.isSafeInteger(index) || index < 0 || index > list.length) {
        yield {
            arrayState: cloneNodes(list),
            message: "Error: Index out of bounds!",
            codeLine: 1,
            auxiliary: { code: doublyLinkedListSnippets.INSERT_INDEX },
        };
        return;
    }

    if (list.length >= MAX_DLL_SIZE) {
        yield {
            arrayState: cloneNodes(list),
            message: `List size limit reached (max ${MAX_DLL_SIZE} nodes)!`,
            codeLine: 1,
            auxiliary: { code: doublyLinkedListSnippets.INSERT_INDEX },
        };
        return;
    }

    if (index === 0) {
        yield* generateDLLInsertHead(list, value);
        return;
    }
    if (index === list.length) {
        yield* generateDLLInsertTail(list, value);
        return;
    }

    for (let i = 0; i < index - 1; i++) {
        list[i].state = 'ACCESS';
        yield {
            arrayState: cloneNodes(list),
            message: `Traversing to index ${index - 1}...`,
            codeLine: i === 0 ? 4 : 6,
            auxiliary: { code: doublyLinkedListSnippets.INSERT_INDEX },
        };
        list[i].state = 'DEFAULT';
    }

    const current = list[index - 1];
    const nextNode = list[index];
    current.state = 'SELECTED';

    const usedAddrs = new Set(list.map((n) => n.address));
    const newNode = createDLLNode(value, usedAddrs, nextNode.address, current.address);
    newNode.state = 'SHIFTING';
    list.splice(index, 0, newNode);
    list.forEach((n: ArrayNode, i: number) => {
        n.index = i;
    });

    yield {
        arrayState: cloneNodes(list),
        message: `NewNode(${value}) wired: next -> ${nextNode.address}, prev -> ${current.address}.`,
        codeLine: 9,
        auxiliary: { code: doublyLinkedListSnippets.INSERT_INDEX },
    };

    if (nextNode) {
        nextNode.state = 'SHIFTING';
        nextNode.auxiliary = { ...nextNode.auxiliary, prev: newNode.address };
        yield {
            arrayState: cloneNodes(list),
            message: `NextNode.prev -> NewNode (${newNode.address}).`,
            codeLine: 10,
            auxiliary: { code: doublyLinkedListSnippets.INSERT_INDEX },
        };
        nextNode.state = 'DEFAULT';
    }

    current.state = 'SHIFTING';
    current.auxiliary = { ...current.auxiliary, next: newNode.address };
    yield {
        arrayState: cloneNodes(list),
        message: `Current.next -> NewNode (${newNode.address}).`,
        codeLine: 11,
        auxiliary: { code: doublyLinkedListSnippets.INSERT_INDEX },
    };

    resetNodeStates(list);
    yield {
        arrayState: cloneNodes(list),
        message: "Insertion Complete.",
        codeLine: 11,
        auxiliary: { code: doublyLinkedListSnippets.INSERT_INDEX },
    };
}

// 5. DELETE INDEX
export function* generateDLLDeleteIndex(nodes: ArrayNode[], index: number): Generator<DSAnimationStep> {
    const list = cloneNodes(nodes);
    resetNodeStates(list);

    if (list.length === 0) {
        yield {
            arrayState: cloneNodes(list),
            message: "Error: List is empty!",
            codeLine: 2,
            auxiliary: { code: doublyLinkedListSnippets.DELETE_HEAD },
        };
        return;
    }

    if (!Number.isSafeInteger(index) || index < 0 || index >= list.length) {
        yield {
            arrayState: cloneNodes(list),
            message: "Error: Index out of bounds!",
            codeLine: 1,
            auxiliary: { code: doublyLinkedListSnippets.DELETE_INDEX },
        };
        return;
    }

    if (index === 0) {
        const head = list[0];
        const next = list[1];
        head.state = 'DELETED';
        yield {
            arrayState: cloneNodes(list),
            message: "Mark Head for deletion.",
            codeLine: 3,
            auxiliary: { code: doublyLinkedListSnippets.DELETE_HEAD },
        };

        if (next) {
            next.state = 'SHIFTING';
            next.auxiliary = { ...next.auxiliary, prev: 'NULL' };
            yield {
                arrayState: cloneNodes(list),
                message: "New Head's prev -> NULL.",
                codeLine: 6,
                auxiliary: { code: doublyLinkedListSnippets.DELETE_HEAD },
            };
            next.state = 'DEFAULT';
        }
        list.shift();
        list.forEach((n: ArrayNode, i: number) => {
            n.index = i;
        });
        resetNodeStates(list);
        yield {
            arrayState: cloneNodes(list),
            message: "Old Head deleted.",
            codeLine: 7,
            auxiliary: { code: doublyLinkedListSnippets.DELETE_HEAD },
        };
        return;
    }

    const isTail = index === list.length - 1;
    const snippet = isTail ? doublyLinkedListSnippets.DELETE_TAIL : doublyLinkedListSnippets.DELETE_INDEX;

    for (let i = 0; i <= index; i++) {
        list[i].state = 'ACCESS';
        yield {
            arrayState: cloneNodes(list),
            message: `Traversing... Current: ${list[i].address}`,
            codeLine: i === 0 ? 3 : 5,
            auxiliary: { code: snippet },
        };
        if (i < index) list[i].state = 'DEFAULT';
    }

    const current = list[index];
    const prevNode = list[index - 1];
    const nextNode = list[index + 1];

    current.state = 'DELETED';
    yield {
        arrayState: cloneNodes(list),
        message: `Node to delete found at index ${index} (${current.address}).`,
        codeLine: 6,
        auxiliary: { code: snippet },
    };

    prevNode.state = 'SHIFTING';
    prevNode.auxiliary = { ...prevNode.auxiliary, next: nextNode ? nextNode.address : 'NULL' };
    yield {
        arrayState: cloneNodes(list),
        message: `PrevNode.next -> ${nextNode ? nextNode.address : 'NULL'}.`,
        codeLine: 7,
        auxiliary: { code: snippet },
    };
    prevNode.state = 'DEFAULT';

    if (nextNode) {
        nextNode.state = 'SHIFTING';
        nextNode.auxiliary = { ...nextNode.auxiliary, prev: prevNode.address };
        yield {
            arrayState: cloneNodes(list),
            message: `NextNode.prev -> ${prevNode.address}.`,
            codeLine: 9,
            auxiliary: { code: snippet },
        };
        nextNode.state = 'DEFAULT';
    }

    list.splice(index, 1);
    list.forEach((n: ArrayNode, i: number) => {
        n.index = i;
    });
    resetNodeStates(list);
    yield {
        arrayState: cloneNodes(list),
        message: "Node deleted.",
        codeLine: 10,
        auxiliary: { code: snippet },
    };
}