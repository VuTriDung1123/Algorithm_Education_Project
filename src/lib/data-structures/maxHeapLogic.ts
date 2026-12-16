import { ArrayNode, DSAnimationStep, TreeNodeData } from './types';

export const MAX_HEAP_SIZE = 15;
export const MIN_MAX_HEAP_VALUE = -999;
export const MAX_MAX_HEAP_VALUE = 999;

let idCounter = 0;
const generateId = (prefix = 'maxHeap') =>
    `${prefix}-${++idCounter}-${Math.random().toString(36).slice(2, 8)}`;

const START_ADDRESS = 0x6000;

const cloneArray = (nodes: ArrayNode[]): ArrayNode[] =>
    nodes.map((node) => ({
        ...node,
        auxiliary: node.auxiliary ? { ...node.auxiliary } : undefined,
    }));

const isValidHeapValue = (value: number): boolean =>
    Number.isSafeInteger(value) && value >= MIN_MAX_HEAP_VALUE && value <= MAX_MAX_HEAP_VALUE;

const swapHeapNodes = (arr: ArrayNode[], i: number, j: number) => {
    const tempVal = arr[i].value;
    arr[i].value = arr[j].value;
    arr[j].value = tempVal;

    const tempId = arr[i].id;
    arr[i].id = arr[j].id;
    arr[j].id = tempId;

    const tempState = arr[i].state;
    arr[i].state = arr[j].state;
    arr[j].state = tempState;
};

export const buildMaxHeapTreeState = (arr: ArrayNode[], size: number): TreeNodeData[] => {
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
            value: node.value,
            state: node.state,
            x,
            y,
            left: leftIdx < safeSize && arr[leftIdx].value !== null ? arr[leftIdx].id : null,
            right: rightIdx < safeSize && arr[rightIdx].value !== null ? arr[rightIdx].id : null,
            isVisible: true,
            auxiliary: {
                index: i,
            },
        });
    }

    return nodes;
};

export const createEmptyMaxHeap = (capacity: number = MAX_HEAP_SIZE): ArrayNode[] => {
    const safeCapacity = Math.max(0, Math.floor(capacity));
    return Array.from({ length: safeCapacity }, (_, i) => ({
        id: generateId(`maxHeap-${i}`),
        index: i,
        value: null,
        address: `0x${(START_ADDRESS + i * 4).toString(16).toUpperCase()}`,
        state: 'DEFAULT',
        isVisible: true,
    }));
};

export function* generateMaxHeapInsert(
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
            treeState: buildMaxHeapTreeState(arr, safeSize),
            message: `Invalid value! Please enter an integer between ${MIN_MAX_HEAP_VALUE} and ${MAX_MAX_HEAP_VALUE}.`,
            codeLine: 1,
            auxiliary: { code: 'INSERT', size: safeSize },
        };
        return;
    }

    if (safeSize >= capacity || safeSize >= arr.length) {
        yield {
            arrayState: cloneArray(arr),
            treeState: buildMaxHeapTreeState(arr, safeSize),
            message: 'Heap is full!',
            codeLine: 3,
            auxiliary: { code: 'INSERT', size: safeSize },
        };
        return;
    }

    const newSize = safeSize + 1;
    arr[safeSize].value = value;
    arr[safeSize].state = 'ACCESS';
    arr[safeSize].id = generateId('maxHeap-item');
    yield {
        arrayState: cloneArray(arr),
        treeState: buildMaxHeapTreeState(arr, newSize),
        message: `Inserted ${value} at end (index ${safeSize}).`,
        codeLine: 4,
        auxiliary: { code: 'INSERT', size: newSize },
    };
    arr[safeSize].state = 'DEFAULT';

    let index = safeSize;
    let parent = Math.floor((index - 1) / 2);

    yield {
        arrayState: cloneArray(arr),
        treeState: buildMaxHeapTreeState(arr, newSize),
        message: `Starting Heapify-Up from index ${index}.`,
        codeLine: 6,
        auxiliary: { code: 'INSERT', size: newSize },
    };

    while (
        index > 0 &&
        arr[parent].value !== null &&
        arr[index].value !== null &&
        arr[parent].value! < arr[index].value!
    ) {
        arr[index].state = 'SELECTED';
        arr[parent].state = 'ACCESS';
        yield {
            arrayState: cloneArray(arr),
            treeState: buildMaxHeapTreeState(arr, newSize),
            message: `Comparing ${arr[index].value} (index ${index}) with parent ${arr[parent].value} (index ${parent}).`,
            codeLine: 3,
            auxiliary: { code: 'HEAPIFY_UP', size: newSize },
        };

        swapHeapNodes(arr, index, parent);

        yield {
            arrayState: cloneArray(arr),
            treeState: buildMaxHeapTreeState(arr, newSize),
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
            treeState: buildMaxHeapTreeState(arr, newSize),
            message: `Parent ${arr[parent].value} is greater or equal. Stop Heapify-Up.`,
            codeLine: 3,
            auxiliary: { code: 'HEAPIFY_UP', size: newSize },
        };
        arr[index].state = 'DEFAULT';
        arr[parent].state = 'DEFAULT';
    }

    yield {
        arrayState: cloneArray(arr),
        treeState: buildMaxHeapTreeState(arr, newSize),
        message: 'Insert Complete.',
        auxiliary: { code: 'INSERT', size: newSize },
    };
}

export function* generateMaxHeapExtractMax(
    currentArray: ArrayNode[],
    size: number
): Generator<DSAnimationStep> {
    const arr = cloneArray(currentArray);

    if (size <= 0 || arr.length === 0 || arr[0].value === null) {
        yield {
            arrayState: cloneArray(arr),
            treeState: buildMaxHeapTreeState(arr, 0),
            message: 'Heap is empty!',
            codeLine: 3,
            auxiliary: { code: 'EXTRACT_MAX', size: 0 },
        };
        return;
    }

    const safeSize = Math.min(size, arr.length);
    const max = arr[0].value;
    arr[0].state = 'DELETED';
    yield {
        arrayState: cloneArray(arr),
        treeState: buildMaxHeapTreeState(arr, safeSize),
        message: `Extracting Max: ${max} at root.`,
        codeLine: 4,
        auxiliary: { code: 'EXTRACT_MAX', size: safeSize },
    };

    if (safeSize === 1) {
        arr[0].value = null;
        arr[0].state = 'DEFAULT';
        yield {
            arrayState: cloneArray(arr),
            treeState: buildMaxHeapTreeState(arr, 0),
            message: 'Removed the sole root element. Heap is now empty.',
            codeLine: 6,
            auxiliary: { code: 'EXTRACT_MAX', size: 0 },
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
        treeState: buildMaxHeapTreeState(arr, newSize),
        message: `Moved last element ${arr[0].value} to root.`,
        codeLine: 7,
        auxiliary: { code: 'EXTRACT_MAX', size: newSize },
    };
    arr[0].state = 'DEFAULT';

    let index = 0;

    yield {
        arrayState: cloneArray(arr),
        treeState: buildMaxHeapTreeState(arr, newSize),
        message: 'Starting Heapify-Down from root.',
        codeLine: 10,
        auxiliary: { code: 'EXTRACT_MAX', size: newSize },
    };

    while (true) {
        let largest = index;
        const left = 2 * index + 1;
        const right = 2 * index + 2;

        if (left >= newSize) {
            arr[index].state = 'SELECTED';
            yield {
                arrayState: cloneArray(arr),
                treeState: buildMaxHeapTreeState(arr, newSize),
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
            treeState: buildMaxHeapTreeState(arr, newSize),
            message: `Checking children of index ${index}...`,
            codeLine: 6,
            auxiliary: { code: 'HEAPIFY_DOWN', size: newSize },
        };

        if (
            left < newSize &&
            arr[left].value !== null &&
            arr[largest].value !== null &&
            arr[left].value! > arr[largest].value!
        ) {
            largest = left;
        }
        if (
            right < newSize &&
            arr[right].value !== null &&
            arr[largest].value !== null &&
            arr[right].value! > arr[largest].value!
        ) {
            largest = right;
        }

        arr[left].state = 'DEFAULT';
        if (right < newSize) arr[right].state = 'DEFAULT';
        arr[index].state = 'DEFAULT';

        if (largest === index) {
            yield {
                arrayState: cloneArray(arr),
                treeState: buildMaxHeapTreeState(arr, newSize),
                message: 'Node is greater than or equal to its children. Stop.',
                codeLine: 11,
                auxiliary: { code: 'HEAPIFY_DOWN', size: newSize },
            };
            break;
        }

        arr[index].state = 'SELECTED';
        arr[largest].state = 'ACCESS';
        yield {
            arrayState: cloneArray(arr),
            treeState: buildMaxHeapTreeState(arr, newSize),
            message: `Largest child is ${arr[largest].value} at index ${largest}. Swapping...`,
            codeLine: 12,
            auxiliary: { code: 'HEAPIFY_DOWN', size: newSize },
        };

        swapHeapNodes(arr, index, largest);

        yield {
            arrayState: cloneArray(arr),
            treeState: buildMaxHeapTreeState(arr, newSize),
            message: 'Swapped.',
            codeLine: 12,
            auxiliary: { code: 'HEAPIFY_DOWN', size: newSize },
        };

        arr[index].state = 'DEFAULT';
        arr[largest].state = 'DEFAULT';
        index = largest;
    }

    yield {
        arrayState: cloneArray(arr),
        treeState: buildMaxHeapTreeState(arr, newSize),
        message: 'Extract Max Complete.',
        codeLine: 11,
        auxiliary: { code: 'EXTRACT_MAX', size: newSize },
    };
}

export function* generateMaxHeapPeek(
    currentArray: ArrayNode[],
    size: number
): Generator<DSAnimationStep> {
    const arr = cloneArray(currentArray);

    if (size <= 0 || arr.length === 0 || arr[0].value === null) {
        yield {
            arrayState: cloneArray(arr),
            treeState: buildMaxHeapTreeState(arr, 0),
            message: 'Heap is empty! Nothing to peek.',
            codeLine: 3,
            auxiliary: { code: 'PEEK', size: 0 },
        };
        return;
    }

    const safeSize = Math.min(size, arr.length);
    const maxVal = arr[0].value;

    arr[0].state = 'FOUND';
    yield {
        arrayState: cloneArray(arr),
        treeState: buildMaxHeapTreeState(arr, safeSize),
        message: `Peeking root (index 0): Max value is ${maxVal} — O(1), no mutation.`,
        codeLine: 4,
        auxiliary: { code: 'PEEK', size: safeSize },
    };

    arr[0].state = 'DEFAULT';
    yield {
        arrayState: cloneArray(arr),
        treeState: buildMaxHeapTreeState(arr, safeSize),
        message: `Peek Complete: Max element is ${maxVal}.`,
        codeLine: 4,
        auxiliary: { code: 'PEEK', size: safeSize },
    };
}

export function* generateBuildMaxHeap(
    rawValues: number[],
    capacity: number = MAX_HEAP_SIZE
): Generator<DSAnimationStep> {
    const safeCapacity = Math.max(1, Math.min(Math.floor(capacity), MAX_HEAP_SIZE));

    if (!Array.isArray(rawValues) || rawValues.length === 0) {
        const emptyArr = createEmptyMaxHeap(safeCapacity);
        yield {
            arrayState: cloneArray(emptyArr),
            treeState: [],
            message: `Invalid input! Please enter between 1 and ${safeCapacity} integers.`,
            codeLine: 1,
            auxiliary: { code: 'BUILD_HEAP', size: 0 },
        };
        return;
    }

    if (rawValues.length > safeCapacity) {
        const emptyArr = createEmptyMaxHeap(safeCapacity);
        yield {
            arrayState: cloneArray(emptyArr),
            treeState: [],
            message: `Too many elements! Maximum heap capacity is ${safeCapacity}.`,
            codeLine: 1,
            auxiliary: { code: 'BUILD_HEAP', size: 0 },
        };
        return;
    }

    for (const val of rawValues) {
        if (!isValidHeapValue(val)) {
            const emptyArr = createEmptyMaxHeap(safeCapacity);
            yield {
                arrayState: cloneArray(emptyArr),
                treeState: [],
                message: `Invalid value! All values must be integers between ${MIN_MAX_HEAP_VALUE} and ${MAX_MAX_HEAP_VALUE}.`,
                codeLine: 1,
                auxiliary: { code: 'BUILD_HEAP', size: 0 },
            };
            return;
        }
    }

    const n = rawValues.length;
    const arr = createEmptyMaxHeap(safeCapacity);

    for (let k = 0; k < n; k++) {
        arr[k].value = rawValues[k];
        arr[k].id = generateId('maxHeap-item');
        arr[k].state = 'ACCESS';
    }

    yield {
        arrayState: cloneArray(arr),
        treeState: buildMaxHeapTreeState(arr, n),
        message: `Loaded ${n} unsorted element${n === 1 ? '' : 's'}: [${rawValues.join(', ')}].`,
        codeLine: 2,
        auxiliary: { code: 'BUILD_HEAP', size: n },
    };

    for (let k = 0; k < n; k++) {
        arr[k].state = 'DEFAULT';
    }

    const lastNonLeaf = Math.floor(n / 2) - 1;

    if (lastNonLeaf >= 0) {
        yield {
            arrayState: cloneArray(arr),
            treeState: buildMaxHeapTreeState(arr, n),
            message: `Floyd's O(n) Build Heap: leaves (${lastNonLeaf + 1}..${n - 1}) are already valid. Sifting down from index ${lastNonLeaf} to 0.`,
            codeLine: 4,
            auxiliary: { code: 'BUILD_HEAP', size: n },
        };
    }

    for (let startIdx = lastNonLeaf; startIdx >= 0; startIdx--) {
        arr[startIdx].state = 'SELECTED';
        yield {
            arrayState: cloneArray(arr),
            treeState: buildMaxHeapTreeState(arr, n),
            message: `Sifting down subtree root at index ${startIdx} (value ${arr[startIdx].value}).`,
            codeLine: 5,
            auxiliary: { code: 'BUILD_HEAP', size: n },
        };
        arr[startIdx].state = 'DEFAULT';

        let index = startIdx;

        while (true) {
            let largest = index;
            const left = 2 * index + 1;
            const right = 2 * index + 2;

            if (left >= n) {
                break;
            }

            arr[index].state = 'SELECTED';
            arr[left].state = 'ACCESS';
            if (right < n) arr[right].state = 'ACCESS';

            const rightDesc = right < n ? ` and right ${arr[right].value} (idx ${right})` : '';
            yield {
                arrayState: cloneArray(arr),
                treeState: buildMaxHeapTreeState(arr, n),
                message: `Comparing node ${arr[index].value} (idx ${index}) with left ${arr[left].value} (idx ${left})${rightDesc}.`,
                codeLine: 6,
                auxiliary: { code: 'HEAPIFY_DOWN', size: n },
            };

            if (
                arr[left].value !== null &&
                arr[largest].value !== null &&
                arr[left].value! > arr[largest].value!
            ) {
                largest = left;
            }
            if (
                right < n &&
                arr[right].value !== null &&
                arr[largest].value !== null &&
                arr[right].value! > arr[largest].value!
            ) {
                largest = right;
            }

            arr[left].state = 'DEFAULT';
            if (right < n) arr[right].state = 'DEFAULT';
            arr[index].state = 'DEFAULT';

            if (largest === index) {
                arr[index].state = 'FOUND';
                yield {
                    arrayState: cloneArray(arr),
                    treeState: buildMaxHeapTreeState(arr, n),
                    message: `Node ${arr[index].value} (idx ${index}) ≥ children. Subtree is valid.`,
                    codeLine: 11,
                    auxiliary: { code: 'HEAPIFY_DOWN', size: n },
                };
                arr[index].state = 'DEFAULT';
                break;
            }

            arr[index].state = 'SELECTED';
            arr[largest].state = 'ACCESS';
            yield {
                arrayState: cloneArray(arr),
                treeState: buildMaxHeapTreeState(arr, n),
                message: `Largest child is ${arr[largest].value} (idx ${largest}) > ${arr[index].value} (idx ${index}). Swapping...`,
                codeLine: 12,
                auxiliary: { code: 'HEAPIFY_DOWN', size: n },
            };

            swapHeapNodes(arr, index, largest);

            yield {
                arrayState: cloneArray(arr),
                treeState: buildMaxHeapTreeState(arr, n),
                message: `Swapped! ${arr[index].value} moved up to idx ${index}, ${arr[largest].value} sifted down to idx ${largest}.`,
                codeLine: 12,
                auxiliary: { code: 'HEAPIFY_DOWN', size: n },
            };

            arr[index].state = 'DEFAULT';
            arr[largest].state = 'DEFAULT';
            index = largest;

            if (2 * index + 1 >= n) {
                arr[index].state = 'FOUND';
                yield {
                    arrayState: cloneArray(arr),
                    treeState: buildMaxHeapTreeState(arr, n),
                    message: `Reached leaf at index ${index}. Subtree rooted at ${startIdx} is now a valid Max-Heap.`,
                    codeLine: 11,
                    auxiliary: { code: 'HEAPIFY_DOWN', size: n },
                };
                arr[index].state = 'DEFAULT';
                break;
            }
        }
    }

    for (let k = 0; k < n; k++) {
        arr[k].state = 'FOUND';
    }
    yield {
        arrayState: cloneArray(arr),
        treeState: buildMaxHeapTreeState(arr, n),
        message: `Build Max-Heap Complete (O(n))! Valid Max-Heap with Root Max = ${arr[0].value}.`,
        codeLine: 6,
        auxiliary: { code: 'BUILD_HEAP', size: n },
    };

    for (let k = 0; k < n; k++) {
        arr[k].state = 'DEFAULT';
    }
    yield {
        arrayState: cloneArray(arr),
        treeState: buildMaxHeapTreeState(arr, n),
        message: `Build Max-Heap Complete (O(n))! Root Max = ${arr[0].value}.`,
        codeLine: 6,
        auxiliary: { code: 'BUILD_HEAP', size: n },
    };
}
