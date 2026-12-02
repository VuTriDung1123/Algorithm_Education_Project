import { ArrayNode, DSAnimationStep } from './types';

export const MIN_HEAP_VALUE = -999;
export const MAX_HEAP_VALUE = 999;

let idCounter = 0;
const generateId = (prefix = 'heap') =>
    `${prefix}-${++idCounter}-${Math.random().toString(36).slice(2, 8)}`;

const START_ADDRESS = 0x6000;

const cloneArray = (nodes: ArrayNode[]): ArrayNode[] =>
    nodes.map((node) => ({
        ...node,
        auxiliary: node.auxiliary ? { ...node.auxiliary } : undefined,
    }));

const isValidHeapValue = (value: number): boolean =>
    Number.isSafeInteger(value) && value >= MIN_HEAP_VALUE && value <= MAX_HEAP_VALUE;

export const createEmptyHeap = (capacity: number): ArrayNode[] => {
    const safeCapacity = Math.max(0, Math.floor(capacity));
    return Array.from({ length: safeCapacity }, (_, i) => ({
        id: generateId(`heap-${i}`),
        index: i,
        value: null,
        address: `0x${(START_ADDRESS + i * 4).toString(16).toUpperCase()}`,
        state: 'DEFAULT',
        isVisible: true,
    }));
};

export function* generateHeapInsert(
    currentArray: ArrayNode[],
    value: number,
    size: number,
    capacity: number
): Generator<DSAnimationStep> {
    const arr = cloneArray(currentArray);
    const safeSize = Math.max(0, Math.min(size, arr.length));

    if (!isValidHeapValue(value)) {
        yield {
            arrayState: cloneArray(arr),
            message: `Invalid value! Please enter an integer between ${MIN_HEAP_VALUE} and ${MAX_HEAP_VALUE}.`,
            codeLine: 1,
            auxiliary: { code: 'INSERT', size: safeSize },
        };
        return;
    }

    if (safeSize >= capacity || safeSize >= arr.length) {
        yield {
            arrayState: cloneArray(arr),
            message: 'Heap is full!',
            codeLine: 3,
            auxiliary: { code: 'INSERT', size: safeSize },
        };
        return;
    }

    const newSize = safeSize + 1;
    arr[safeSize].value = value;
    arr[safeSize].state = 'ACCESS';
    arr[safeSize].id = generateId('heap-item');
    yield {
        arrayState: cloneArray(arr),
        message: `Inserted ${value} at end (index ${safeSize}).`,
        codeLine: 4,
        auxiliary: { code: 'INSERT', size: newSize },
    };
    arr[safeSize].state = 'DEFAULT';

    let index = safeSize;
    let parent = Math.floor((index - 1) / 2);

    yield {
        arrayState: cloneArray(arr),
        message: `Starting Heapify-Up from index ${index}.`,
        codeLine: 6,
        auxiliary: { code: 'INSERT', size: newSize },
    };

    while (
        index > 0 &&
        arr[parent].value !== null &&
        arr[index].value !== null &&
        arr[parent].value! > arr[index].value!
    ) {
        arr[index].state = 'SELECTED';
        arr[parent].state = 'ACCESS';
        yield {
            arrayState: cloneArray(arr),
            message: `Comparing ${arr[index].value} (index ${index}) with parent ${arr[parent].value} (index ${parent}).`,
            codeLine: 3,
            auxiliary: { code: 'HEAPIFY_UP', size: newSize },
        };

        // Swap value, id, and state so blocks glide cleanly
        const tempVal = arr[index].value;
        arr[index].value = arr[parent].value;
        arr[parent].value = tempVal;

        const tempId = arr[index].id;
        arr[index].id = arr[parent].id;
        arr[parent].id = tempId;

        const tempState = arr[index].state;
        arr[index].state = arr[parent].state;
        arr[parent].state = tempState;

        yield {
            arrayState: cloneArray(arr),
            message: `Swapped! ${arr[parent].value} goes up.`,
            codeLine: 4,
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
        yield {
            arrayState: cloneArray(arr),
            message: `Parent ${arr[parent].value} is smaller or equal. Stop Heapify-Up.`,
            codeLine: 3,
            auxiliary: { code: 'HEAPIFY_UP', size: newSize },
        };
        arr[index].state = 'DEFAULT';
        arr[parent].state = 'DEFAULT';
    }

    yield {
        arrayState: cloneArray(arr),
        message: 'Insert Complete.',
        auxiliary: { code: 'INSERT', size: newSize },
    };
}

export function* generateHeapExtractMin(
    currentArray: ArrayNode[],
    size: number
): Generator<DSAnimationStep> {
    const arr = cloneArray(currentArray);

    if (size <= 0 || arr.length === 0 || arr[0].value === null) {
        yield {
            arrayState: cloneArray(arr),
            message: 'Heap is empty!',
            codeLine: 3,
            auxiliary: { code: 'EXTRACT_MIN', size: 0 },
        };
        return;
    }

    const safeSize = Math.min(size, arr.length);
    const min = arr[0].value;
    arr[0].state = 'DELETED';
    yield {
        arrayState: cloneArray(arr),
        message: `Extracting Min: ${min} at root.`,
        codeLine: 4,
        auxiliary: { code: 'EXTRACT_MIN', size: safeSize },
    };

    if (safeSize === 1) {
        arr[0].value = null;
        arr[0].state = 'DEFAULT';
        yield {
            arrayState: cloneArray(arr),
            message: 'Removed the sole root element. Heap is now empty.',
            codeLine: 6,
            auxiliary: { code: 'EXTRACT_MIN', size: 0 },
        };
        return;
    }

    const lastIdx = safeSize - 1;
    const newSize = safeSize - 1;

    arr[0].value = arr[lastIdx].value;
    arr[lastIdx].value = null;

    const tempId = arr[0].id;
    arr[0].id = arr[lastIdx].id;
    arr[lastIdx].id = tempId;

    arr[0].state = 'ACCESS';
    arr[lastIdx].state = 'DEFAULT';
    yield {
        arrayState: cloneArray(arr),
        message: `Moved last element ${arr[0].value} to root.`,
        codeLine: 7,
        auxiliary: { code: 'EXTRACT_MIN', size: newSize },
    };
    arr[0].state = 'DEFAULT';

    let index = 0;

    yield {
        arrayState: cloneArray(arr),
        message: 'Starting Heapify-Down from root.',
        codeLine: 10,
        auxiliary: { code: 'EXTRACT_MIN', size: newSize },
    };

    while (true) {
        let smallest = index;
        const left = 2 * index + 1;
        const right = 2 * index + 2;

        if (left >= newSize) {
            arr[index].state = 'SELECTED';
            yield {
                arrayState: cloneArray(arr),
                message: `Index ${index} has no children. Stop.`,
                codeLine: 11,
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
            message: `Checking children of index ${index}...`,
            codeLine: 6,
            auxiliary: { code: 'HEAPIFY_DOWN', size: newSize },
        };

        if (
            left < newSize &&
            arr[left].value !== null &&
            arr[smallest].value !== null &&
            arr[left].value! < arr[smallest].value!
        ) {
            smallest = left;
        }
        if (
            right < newSize &&
            arr[right].value !== null &&
            arr[smallest].value !== null &&
            arr[right].value! < arr[smallest].value!
        ) {
            smallest = right;
        }

        arr[left].state = 'DEFAULT';
        if (right < newSize) arr[right].state = 'DEFAULT';
        arr[index].state = 'DEFAULT';

        if (smallest === index) {
            yield {
                arrayState: cloneArray(arr),
                message: 'Node is smaller than or equal to its children. Stop.',
                codeLine: 11,
                auxiliary: { code: 'HEAPIFY_DOWN', size: newSize },
            };
            break;
        }

        arr[index].state = 'SELECTED';
        arr[smallest].state = 'ACCESS';
        yield {
            arrayState: cloneArray(arr),
            message: `Smallest child is ${arr[smallest].value} at index ${smallest}. Swapping...`,
            codeLine: 12,
            auxiliary: { code: 'HEAPIFY_DOWN', size: newSize },
        };

        // Swap value, id, and state
        const tempVal = arr[index].value;
        arr[index].value = arr[smallest].value;
        arr[smallest].value = tempVal;

        const swapId = arr[index].id;
        arr[index].id = arr[smallest].id;
        arr[smallest].id = swapId;

        const swapState = arr[index].state;
        arr[index].state = arr[smallest].state;
        arr[smallest].state = swapState;

        yield {
            arrayState: cloneArray(arr),
            message: 'Swapped.',
            codeLine: 12,
            auxiliary: { code: 'HEAPIFY_DOWN', size: newSize },
        };

        arr[index].state = 'DEFAULT';
        arr[smallest].state = 'DEFAULT';
        index = smallest;
    }

    yield {
        arrayState: cloneArray(arr),
        message: 'Extract Min Complete.',
        codeLine: 11,
        auxiliary: { code: 'EXTRACT_MIN', size: newSize },
    };
}
