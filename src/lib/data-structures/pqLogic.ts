import { ArrayNode, DSAnimationStep, TreeNodeData } from './types';

export const MIN_PQ_VALUE = -999;
export const MAX_PQ_VALUE = 999;
export const MIN_PQ_PRIORITY = 1;
export const MAX_PQ_PRIORITY = 99;

let idCounter = 0;
const generateId = (prefix = 'pq') =>
    `${prefix}-${++idCounter}-${Math.random().toString(36).slice(2, 8)}`;

const START_ADDRESS = 0x6000;

const cloneArray = (nodes: ArrayNode[]): ArrayNode[] =>
    nodes.map((node) => ({
        ...node,
        auxiliary: node.auxiliary ? { ...node.auxiliary } : undefined,
    }));

const getPriority = (node: ArrayNode): number =>
    typeof node.auxiliary?.priority === 'number'
        ? node.auxiliary.priority
        : Number.POSITIVE_INFINITY;

const getSeq = (node: ArrayNode): number =>
    typeof node.auxiliary?.seq === 'number'
        ? node.auxiliary.seq
        : Number.POSITIVE_INFINITY;

const formatItem = (node: ArrayNode): string => {
    const p = node.auxiliary?.priority;
    const s = node.auxiliary?.seq;
    if (p !== undefined && s !== undefined) {
        return `${node.value} (P:${p}, #${s})`;
    }
    if (p !== undefined) {
        return `${node.value} (P:${p})`;
    }
    return String(node.value);
};

export const hasHigherPriority = (a: ArrayNode, b: ArrayNode): boolean => {
    const pA = getPriority(a);
    const pB = getPriority(b);
    if (pA !== pB) return pA < pB; // Lower priority number = higher urgency
    return getSeq(a) < getSeq(b);  // FIFO tie-breaking via smaller seq
};

export const buildPQTreeState = (arr: ArrayNode[], size: number): TreeNodeData[] => {
    const safeSize = Math.max(0, Math.min(size, arr.length));
    const nodes: TreeNodeData[] = [];

    for (let i = 0; i < safeSize; i++) {
        const node = arr[i];
        if (node.value === null) continue;
        const level = Math.floor(Math.log2(i + 1));
        const nodesInLevel = Math.pow(2, level);
        const posInLevel = i - (nodesInLevel - 1);
        const x = ((posInLevel + 0.5) / nodesInLevel) * 100;
        const y = 24 + level * 68;
        const leftIdx = 2 * i + 1;
        const rightIdx = 2 * i + 2;

        nodes.push({
            id: node.id,
            value: `${node.value} (P:${node.auxiliary?.priority ?? '?'})`,
            state: node.state,
            x,
            y,
            left: leftIdx < safeSize && arr[leftIdx].value !== null ? arr[leftIdx].id : null,
            right: rightIdx < safeSize && arr[rightIdx].value !== null ? arr[rightIdx].id : null,
            isVisible: true,
            auxiliary: {
                priority: node.auxiliary?.priority,
                seq: node.auxiliary?.seq,
                rawValue: node.value,
                index: i,
            },
        });
    }

    return nodes;
};

const isValidValue = (value: number): boolean =>
    Number.isSafeInteger(value) && value >= MIN_PQ_VALUE && value <= MAX_PQ_VALUE;

const isValidPriority = (priority: number): boolean =>
    Number.isSafeInteger(priority) && priority >= MIN_PQ_PRIORITY && priority <= MAX_PQ_PRIORITY;

export const createEmptyPriorityQueue = (capacity: number): ArrayNode[] => {
    const safeCapacity = Math.max(0, Math.floor(capacity));
    return Array.from({ length: safeCapacity }, (_, i) => ({
        id: generateId(`pq-${i}`),
        index: i,
        value: null,
        address: `0x${(START_ADDRESS + i * 4).toString(16).toUpperCase()}`,
        state: 'DEFAULT',
        isVisible: true,
    }));
};

const swapNodes = (arr: ArrayNode[], i: number, j: number) => {
    const tempVal = arr[i].value;
    arr[i].value = arr[j].value;
    arr[j].value = tempVal;

    const tempAux = arr[i].auxiliary;
    arr[i].auxiliary = arr[j].auxiliary;
    arr[j].auxiliary = tempAux;

    const tempId = arr[i].id;
    arr[i].id = arr[j].id;
    arr[j].id = tempId;

    const tempState = arr[i].state;
    arr[i].state = arr[j].state;
    arr[j].state = tempState;
};

export function* generatePQEnqueue(
    currentArray: ArrayNode[],
    value: number,
    priority: number,
    seq: number,
    size: number,
    capacity: number
): Generator<DSAnimationStep> {
    const arr = cloneArray(currentArray);
    const safeSize = Math.max(0, Math.min(size, arr.length));

    if (!isValidValue(value)) {
        yield {
            arrayState: cloneArray(arr),
            treeState: buildPQTreeState(arr, safeSize),
            message: `Invalid value! Enter an integer between ${MIN_PQ_VALUE} and ${MAX_PQ_VALUE}.`,
            codeLine: 2,
            auxiliary: { code: 'ENQUEUE', size: safeSize },
        };
        return;
    }

    if (!isValidPriority(priority)) {
        yield {
            arrayState: cloneArray(arr),
            treeState: buildPQTreeState(arr, safeSize),
            message: `Invalid priority! Enter an integer between ${MIN_PQ_PRIORITY} and ${MAX_PQ_PRIORITY}.`,
            codeLine: 2,
            auxiliary: { code: 'ENQUEUE', size: safeSize },
        };
        return;
    }

    if (!Number.isSafeInteger(seq) || seq < 0) {
        yield {
            arrayState: cloneArray(arr),
            treeState: buildPQTreeState(arr, safeSize),
            message: 'Invalid sequence number!',
            codeLine: 2,
            auxiliary: { code: 'ENQUEUE', size: safeSize },
        };
        return;
    }

    if (safeSize >= capacity || safeSize >= arr.length) {
        yield {
            arrayState: cloneArray(arr),
            treeState: buildPQTreeState(arr, safeSize),
            message: 'Priority Queue is full!',
            codeLine: 4,
            auxiliary: { code: 'ENQUEUE', size: safeSize },
        };
        return;
    }

    const newSize = safeSize + 1;
    arr[safeSize].value = value;
    arr[safeSize].auxiliary = { priority, seq };
    arr[safeSize].state = 'ACCESS';
    arr[safeSize].id = generateId('pq-item');

    yield {
        arrayState: cloneArray(arr),
        treeState: buildPQTreeState(arr, newSize),
        message: `Enqueued ${formatItem(arr[safeSize])} at index ${safeSize}.`,
        codeLine: 5,
        auxiliary: { code: 'ENQUEUE', size: newSize },
    };
    arr[safeSize].state = 'DEFAULT';

    let index = safeSize;
    let parent = Math.floor((index - 1) / 2);

    yield {
        arrayState: cloneArray(arr),
        treeState: buildPQTreeState(arr, newSize),
        message: `Starting Heapify-Up from index ${index}.`,
        codeLine: 7,
        auxiliary: { code: 'ENQUEUE', size: newSize },
    };

    while (
        index > 0 &&
        arr[parent].value !== null &&
        arr[index].value !== null &&
        hasHigherPriority(arr[index], arr[parent])
    ) {
        arr[index].state = 'SELECTED';
        arr[parent].state = 'ACCESS';
        const isTie = getPriority(arr[index]) === getPriority(arr[parent]);
        yield {
            arrayState: cloneArray(arr),
            treeState: buildPQTreeState(arr, newSize),
            message: isTie
                ? `Tie on P:${getPriority(arr[index])}! Comparing ${formatItem(arr[index])} with parent ${formatItem(arr[parent])} — earlier seq wins (FIFO).`
                : `Comparing ${formatItem(arr[index])} (index ${index}) with parent ${formatItem(arr[parent])} (index ${parent}). Higher priority!`,
            codeLine: 4,
            auxiliary: { code: 'HEAPIFY_UP', size: newSize },
        };

        swapNodes(arr, index, parent);

        yield {
            arrayState: cloneArray(arr),
            treeState: buildPQTreeState(arr, newSize),
            message: `Swapped! ${formatItem(arr[parent])} moves up to index ${parent}.`,
            codeLine: 5,
            auxiliary: { code: 'HEAPIFY_UP', size: newSize },
        };

        arr[index].state = 'DEFAULT';
        arr[parent].state = 'DEFAULT';

        index = parent;
        parent = Math.floor((index - 1) / 2);
    }

    if (index > 0 && arr[parent].value !== null) {
        arr[index].state = 'SELECTED';
        arr[parent].state = 'ACCESS';
        const isTie = getPriority(arr[index]) === getPriority(arr[parent]);
        yield {
            arrayState: cloneArray(arr),
            treeState: buildPQTreeState(arr, newSize),
            message: isTie
                ? `Tie on P:${getPriority(arr[parent])}: parent ${formatItem(arr[parent])} arrived earlier (FIFO). Stop Heapify-Up.`
                : `Parent ${formatItem(arr[parent])} has higher priority. Stop Heapify-Up.`,
            codeLine: 4,
            auxiliary: { code: 'HEAPIFY_UP', size: newSize },
        };
        arr[index].state = 'DEFAULT';
        arr[parent].state = 'DEFAULT';
    }

    yield {
        arrayState: cloneArray(arr),
        treeState: buildPQTreeState(arr, newSize),
        message: `Enqueue Complete: ${value} (P:${priority}, #${seq}).`,
        auxiliary: { code: 'ENQUEUE', size: newSize },
    };
}

export function* generatePQDequeue(
    currentArray: ArrayNode[],
    size: number
): Generator<DSAnimationStep> {
    const arr = cloneArray(currentArray);

    if (size <= 0 || arr.length === 0 || arr[0].value === null) {
        yield {
            arrayState: cloneArray(arr),
            treeState: buildPQTreeState(arr, 0),
            message: 'Priority Queue is empty!',
            codeLine: 3,
            auxiliary: { code: 'DEQUEUE', size: 0 },
        };
        return;
    }

    const safeSize = Math.min(size, arr.length);
    const topLabel = formatItem(arr[0]);
    arr[0].state = 'DELETED';
    yield {
        arrayState: cloneArray(arr),
        treeState: buildPQTreeState(arr, safeSize),
        message: `Dequeuing highest-priority item: ${topLabel} at root.`,
        codeLine: 4,
        auxiliary: { code: 'DEQUEUE', size: safeSize },
    };

    if (safeSize === 1) {
        arr[0].value = null;
        arr[0].auxiliary = undefined;
        arr[0].state = 'DEFAULT';
        yield {
            arrayState: cloneArray(arr),
            treeState: buildPQTreeState(arr, 0),
            message: 'Removed the sole root element. Priority Queue is now empty.',
            codeLine: 6,
            auxiliary: { code: 'DEQUEUE', size: 0 },
        };
        return;
    }

    const lastIdx = safeSize - 1;
    const newSize = safeSize - 1;

    arr[0].value = arr[lastIdx].value;
    arr[0].auxiliary = arr[lastIdx].auxiliary ? { ...arr[lastIdx].auxiliary } : undefined;
    arr[lastIdx].value = null;
    arr[lastIdx].auxiliary = undefined;

    const tempId = arr[0].id;
    arr[0].id = arr[lastIdx].id;
    arr[lastIdx].id = tempId;

    arr[0].state = 'ACCESS';
    arr[lastIdx].state = 'DEFAULT';
    yield {
        arrayState: cloneArray(arr),
        treeState: buildPQTreeState(arr, newSize),
        message: `Moved last element ${formatItem(arr[0])} to root.`,
        codeLine: 7,
        auxiliary: { code: 'DEQUEUE', size: newSize },
    };
    arr[0].state = 'DEFAULT';

    let index = 0;

    yield {
        arrayState: cloneArray(arr),
        treeState: buildPQTreeState(arr, newSize),
        message: 'Starting Heapify-Down from root.',
        codeLine: 10,
        auxiliary: { code: 'DEQUEUE', size: newSize },
    };

    while (true) {
        let best = index;
        const left = 2 * index + 1;
        const right = 2 * index + 2;

        if (left >= newSize) {
            arr[index].state = 'SELECTED';
            yield {
                arrayState: cloneArray(arr),
                treeState: buildPQTreeState(arr, newSize),
                message: `Index ${index} has no children. Stop.`,
                codeLine: 12,
                auxiliary: { code: 'HEAPIFY_DOWN', size: newSize },
            };
            arr[index].state = 'DEFAULT';
            break;
        }

        arr[left].state = 'ACCESS';
        if (right < newSize) arr[right].state = 'ACCESS';
        arr[index].state = 'SELECTED';

        yield {
            arrayState: cloneArray(arr),
            treeState: buildPQTreeState(arr, newSize),
            message: `Checking children of index ${index}...`,
            codeLine: 7,
            auxiliary: { code: 'HEAPIFY_DOWN', size: newSize },
        };

        if (
            left < newSize &&
            arr[left].value !== null &&
            arr[best].value !== null &&
            hasHigherPriority(arr[left], arr[best])
        ) {
            best = left;
        }
        if (
            right < newSize &&
            arr[right].value !== null &&
            arr[best].value !== null &&
            hasHigherPriority(arr[right], arr[best])
        ) {
            best = right;
        }

        arr[left].state = 'DEFAULT';
        if (right < newSize) arr[right].state = 'DEFAULT';
        arr[index].state = 'DEFAULT';

        if (best === index) {
            yield {
                arrayState: cloneArray(arr),
                treeState: buildPQTreeState(arr, newSize),
                message: `Node ${formatItem(arr[index])} already has higher priority than its children. Stop.`,
                codeLine: 12,
                auxiliary: { code: 'HEAPIFY_DOWN', size: newSize },
            };
            break;
        }

        arr[index].state = 'SELECTED';
        arr[best].state = 'ACCESS';
        yield {
            arrayState: cloneArray(arr),
            treeState: buildPQTreeState(arr, newSize),
            message: `Highest-priority child is ${formatItem(arr[best])} at index ${best}. Swapping...`,
            codeLine: 13,
            auxiliary: { code: 'HEAPIFY_DOWN', size: newSize },
        };

        swapNodes(arr, index, best);

        yield {
            arrayState: cloneArray(arr),
            treeState: buildPQTreeState(arr, newSize),
            message: 'Swapped.',
            codeLine: 13,
            auxiliary: { code: 'HEAPIFY_DOWN', size: newSize },
        };

        arr[index].state = 'DEFAULT';
        arr[best].state = 'DEFAULT';
        index = best;
    }

    yield {
        arrayState: cloneArray(arr),
        treeState: buildPQTreeState(arr, newSize),
        message: `Dequeue Complete. Removed: ${topLabel}.`,
        codeLine: 11,
        auxiliary: { code: 'DEQUEUE', size: newSize },
    };
}

export function* generatePQPeek(
    currentArray: ArrayNode[],
    size: number
): Generator<DSAnimationStep> {
    const arr = cloneArray(currentArray);

    if (size <= 0 || arr.length === 0 || arr[0].value === null) {
        yield {
            arrayState: cloneArray(arr),
            treeState: buildPQTreeState(arr, 0),
            message: 'Priority Queue is empty! Nothing to peek.',
            codeLine: 3,
            auxiliary: { code: 'PEEK', size: 0 },
        };
        return;
    }

    const safeSize = Math.min(size, arr.length);
    const topLabel = formatItem(arr[0]);
    arr[0].state = 'FOUND';
    yield {
        arrayState: cloneArray(arr),
        treeState: buildPQTreeState(arr, safeSize),
        message: `Peeking root (highest priority): ${topLabel}.`,
        codeLine: 4,
        auxiliary: { code: 'PEEK', size: safeSize },
    };

    arr[0].state = 'DEFAULT';
    yield {
        arrayState: cloneArray(arr),
        treeState: buildPQTreeState(arr, safeSize),
        message: `Peek Complete: Front item is ${topLabel}.`,
        codeLine: 4,
        auxiliary: { code: 'PEEK', size: safeSize },
    };
}
