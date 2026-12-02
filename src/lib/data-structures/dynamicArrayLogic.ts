import { ArrayNode, DSAnimationStep } from './types';
import { dynamicArrayCodeSnippets } from './codeSnippets';

export const MAX_CAPACITY = 32;
const MIN_VALUE = -9999;
const MAX_VALUE = 9999;

const generateId = () => Math.random().toString(36).slice(2, 11);
const ADDRESS_BANKS = [0x1000, 0x2000, 0x3000, 0x4000, 0x5000, 0x6000, 0x7000, 0x8000];
const START_ADDRESS = ADDRESS_BANKS[0];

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

const getNextBaseAddress = (currentArray: ArrayNode[]): number => {
    const currentAddrStr = currentArray[0]?.address;
    const currentBase = currentAddrStr ? parseInt(currentAddrStr, 16) : START_ADDRESS;
    const currentIdx = ADDRESS_BANKS.findIndex((base) => base === currentBase);
    return ADDRESS_BANKS[(currentIdx + 1) % ADDRESS_BANKS.length];
};

const createNode = (index: number, value: number | null, startAddr: number = START_ADDRESS): ArrayNode => ({
    id: `dnode-${index}-${generateId()}`,
    index,
    value,
    address: `0x${(startAddr + index * 4).toString(16).toUpperCase()}`,
    state: 'DEFAULT',
    isVisible: true,
});

export const createDynamicArray = (capacity: number): ArrayNode[] => {
    const safeCap = Number.isSafeInteger(capacity) && capacity > 0 ? Math.min(capacity, MAX_CAPACITY) : 4;
    return Array.from({ length: safeCap }, (_, i) => createNode(i, null, START_ADDRESS));
};

// --- 1. PUSH BACK (With Resize) ---
export function* generatePushBackSteps(
    currentArray: ArrayNode[],
    value: number,
    size: number,
    capacity: number
): Generator<DSAnimationStep> {
    let arr = cloneNodes(currentArray);
    resetNodeStates(arr);

    if (!isValidValue(value)) {
        yield {
            arrayState: cloneNodes(arr),
            message: `Error: Value must be an integer between ${MIN_VALUE} and ${MAX_VALUE}.`,
            codeLine: 1,
            auxiliary: { code: dynamicArrayCodeSnippets.PUSH_BACK },
        };
        return;
    }

    if (!Number.isSafeInteger(size) || !Number.isSafeInteger(capacity) || size < 0 || capacity <= 0 || size > arr.length) {
        yield {
            arrayState: cloneNodes(arr),
            message: "Error: Invalid array state.",
            codeLine: 3,
            auxiliary: { code: dynamicArrayCodeSnippets.PUSH_BACK },
        };
        return;
    }

    // --- CASE 1: RESIZING NEEDED ---
    if (size >= capacity) {
        const newCapacity = capacity * 2;
        if (newCapacity > MAX_CAPACITY) {
            yield {
                arrayState: cloneNodes(arr),
                message: `Capacity limit reached (max ${MAX_CAPACITY})!`,
                codeLine: 3,
                auxiliary: { code: dynamicArrayCodeSnippets.PUSH_BACK },
            };
            return;
        }

        yield {
            arrayState: cloneNodes(arr),
            message: `Capacity full (${size}/${capacity}). Triggering RESIZE!`,
            codeLine: 3,
            auxiliary: { code: dynamicArrayCodeSnippets.PUSH_BACK },
        };

        yield {
            arrayState: cloneNodes(arr),
            message: `Calling resize(${newCapacity})...`,
            codeLine: 4,
            auxiliary: { code: dynamicArrayCodeSnippets.PUSH_BACK },
        };

        const nextBase = getNextBaseAddress(arr);
        const newArr = Array.from({ length: newCapacity }, (_, i) => createNode(i, null, nextBase));

        yield {
            arrayState: cloneNodes(arr),
            tempArrayState: cloneNodes(newArr),
            message: `Allocating new array at 0x${nextBase.toString(16).toUpperCase()} with double capacity (${newCapacity}).`,
            codeLine: 3,
            auxiliary: { code: dynamicArrayCodeSnippets.RESIZE, resizeDirection: 'GROW' },
        };

        // Copy loop
        for (let i = 0; i < size; i++) {
            arr[i].state = 'ACCESS';
            newArr[i].value = arr[i].value;
            newArr[i].state = 'SELECTED';

            yield {
                arrayState: cloneNodes(arr),
                tempArrayState: cloneNodes(newArr),
                message: `Copying index ${i}: ${arr[i].value} -> New Array.`,
                codeLine: 7,
                auxiliary: { code: dynamicArrayCodeSnippets.RESIZE, resizeDirection: 'GROW' },
            };

            arr[i].state = 'DEFAULT';
            newArr[i].state = 'DEFAULT';
        }

        // Switch reference
        arr = newArr;
        capacity = newCapacity;
        yield {
            arrayState: cloneNodes(arr),
            message: `Reference switched to new array (capacity ${capacity}). Old array discarded.`,
            codeLine: 10,
            auxiliary: { code: dynamicArrayCodeSnippets.RESIZE, resizeDirection: 'GROW' },
        };
    }

    // --- CASE 2: NORMAL INSERT ---
    arr[size].state = 'SELECTED';
    yield {
        arrayState: cloneNodes(arr),
        message: `Inserting ${value} at index ${size}.`,
        codeLine: 7,
        auxiliary: { code: dynamicArrayCodeSnippets.PUSH_BACK },
    };

    arr[size] = { ...arr[size], value, state: 'ACCESS' };
    yield {
        arrayState: cloneNodes(arr),
        message: `Assigned A[${size}] = ${value}.`,
        codeLine: 7,
        auxiliary: { code: dynamicArrayCodeSnippets.PUSH_BACK },
    };

    resetNodeStates(arr);
    yield {
        arrayState: cloneNodes(arr),
        message: `Inserted ${value}. Size is now ${size + 1}.`,
        codeLine: 8,
        auxiliary: { code: dynamicArrayCodeSnippets.PUSH_BACK },
    };
}

// --- 2. INSERT AT INDEX (With Resize) ---
export function* generateInsertAtSteps(
    currentArray: ArrayNode[],
    index: number,
    value: number,
    size: number,
    capacity: number
): Generator<DSAnimationStep> {
    let arr = cloneNodes(currentArray);
    resetNodeStates(arr);

    if (!isValidValue(value)) {
        yield {
            arrayState: cloneNodes(arr),
            message: `Error: Value must be an integer between ${MIN_VALUE} and ${MAX_VALUE}.`,
            codeLine: 1,
            auxiliary: { code: dynamicArrayCodeSnippets.INSERT_AT },
        };
        return;
    }

    if (!Number.isSafeInteger(size) || !Number.isSafeInteger(capacity) || size < 0 || capacity <= 0 || size > arr.length) {
        yield {
            arrayState: cloneNodes(arr),
            message: "Error: Invalid array state.",
            codeLine: 1,
            auxiliary: { code: dynamicArrayCodeSnippets.INSERT_AT },
        };
        return;
    }

    if (!Number.isSafeInteger(index) || index < 0 || index > size) {
        yield {
            arrayState: cloneNodes(arr),
            message: "Error: Index out of bounds!",
            codeLine: 1,
            auxiliary: { code: dynamicArrayCodeSnippets.INSERT_AT },
        };
        return;
    }

    // Resize Logic
    if (size >= capacity) {
        const newCapacity = capacity * 2;
        if (newCapacity > MAX_CAPACITY) {
            yield {
                arrayState: cloneNodes(arr),
                message: `Capacity limit reached (max ${MAX_CAPACITY})!`,
                codeLine: 2,
                auxiliary: { code: dynamicArrayCodeSnippets.INSERT_AT },
            };
            return;
        }

        yield {
            arrayState: cloneNodes(arr),
            message: `Array Full (${size}/${capacity})! Resizing...`,
            codeLine: 2,
            auxiliary: { code: dynamicArrayCodeSnippets.INSERT_AT },
        };

        yield {
            arrayState: cloneNodes(arr),
            message: `Calling resize(${newCapacity})...`,
            codeLine: 3,
            auxiliary: { code: dynamicArrayCodeSnippets.INSERT_AT },
        };

        const nextBase = getNextBaseAddress(arr);
        const newArr = Array.from({ length: newCapacity }, (_, i) => createNode(i, null, nextBase));

        yield {
            arrayState: cloneNodes(arr),
            tempArrayState: cloneNodes(newArr),
            message: `Creating new array at 0x${nextBase.toString(16).toUpperCase()} (capacity ${newCapacity})...`,
            codeLine: 3,
            auxiliary: { code: dynamicArrayCodeSnippets.RESIZE, resizeDirection: 'GROW' },
        };

        for (let i = 0; i < size; i++) {
            arr[i].state = 'ACCESS';
            newArr[i].value = arr[i].value;
            newArr[i].state = 'SELECTED';
            yield {
                arrayState: cloneNodes(arr),
                tempArrayState: cloneNodes(newArr),
                message: `Copying index ${i}: ${arr[i].value} -> New Array.`,
                codeLine: 7,
                auxiliary: { code: dynamicArrayCodeSnippets.RESIZE, resizeDirection: 'GROW' },
            };
            arr[i].state = 'DEFAULT';
            newArr[i].state = 'DEFAULT';
        }

        arr = newArr;
        capacity = newCapacity;
        yield {
            arrayState: cloneNodes(arr),
            message: `Resize complete. Capacity is now ${capacity}.`,
            codeLine: 10,
            auxiliary: { code: dynamicArrayCodeSnippets.RESIZE, resizeDirection: 'GROW' },
        };
    }

    // Shift Right Logic
    if (index < size) {
        for (let i = index; i < size; i++) {
            arr[i].state = 'SHIFTING';
        }
        yield {
            arrayState: cloneNodes(arr),
            message: `Shifting elements from index ${index} to right.`,
            codeLine: 6,
            auxiliary: { code: dynamicArrayCodeSnippets.INSERT_AT },
        };

        for (let i = size; i > index; i--) {
            const tempId = arr[i].id;
            arr[i].id = arr[i - 1].id;
            arr[i - 1].id = tempId;

            arr[i].value = arr[i - 1].value;
            arr[i].state = 'SHIFTING';
        }
        arr[index].value = null;
        arr[index].state = 'DEFAULT';

        yield {
            arrayState: cloneNodes(arr),
            message: `Shifted elements right. Slot ${index} is now vacant.`,
            codeLine: 7,
            auxiliary: { code: dynamicArrayCodeSnippets.INSERT_AT },
        };
    }

    resetNodeStates(arr);
    arr[index] = { ...arr[index], value, state: 'ACCESS' };
    yield {
        arrayState: cloneNodes(arr),
        message: `Inserted ${value} at index ${index}.`,
        codeLine: 9,
        auxiliary: { code: dynamicArrayCodeSnippets.INSERT_AT },
    };

    resetNodeStates(arr);
    yield {
        arrayState: cloneNodes(arr),
        message: `Insert complete. Size is now ${size + 1}.`,
        codeLine: 10,
        auxiliary: { code: dynamicArrayCodeSnippets.INSERT_AT },
    };
}

// --- 3. POP BACK (With Shrink) ---
export function* generatePopBackSteps(currentArray: ArrayNode[], size: number, capacity: number): Generator<DSAnimationStep> {
    let arr = cloneNodes(currentArray);
    resetNodeStates(arr);

    if (!Number.isSafeInteger(size) || !Number.isSafeInteger(capacity) || size < 0 || capacity <= 0 || size > arr.length) {
        yield {
            arrayState: cloneNodes(arr),
            message: "Error: Invalid array state.",
            codeLine: 2,
            auxiliary: { code: dynamicArrayCodeSnippets.POP_BACK },
        };
        return;
    }

    if (size === 0) {
        yield {
            arrayState: cloneNodes(arr),
            message: "Array is empty!",
            codeLine: 2,
            auxiliary: { code: dynamicArrayCodeSnippets.POP_BACK },
        };
        return;
    }

    arr[size - 1].state = 'DELETED';
    yield {
        arrayState: cloneNodes(arr),
        message: `Removing last element at index ${size - 1}.`,
        codeLine: 4,
        auxiliary: { code: dynamicArrayCodeSnippets.POP_BACK },
    };

    arr[size - 1].value = null;
    arr[size - 1].state = 'DEFAULT';
    size--;

    yield {
        arrayState: cloneNodes(arr),
        message: `Element removed. Size is now ${size}.`,
        codeLine: 5,
        auxiliary: { code: dynamicArrayCodeSnippets.POP_BACK },
    };

    // Shrink check (Min capacity 4)
    if (size > 0 && size <= capacity / 4 && capacity > 4) {
        const newCapacity = Math.floor(capacity / 2);

        yield {
            arrayState: cloneNodes(arr),
            message: `Size (${size}) <= 1/4 of Capacity (${capacity}). Triggering shrink...`,
            codeLine: 8,
            auxiliary: { code: dynamicArrayCodeSnippets.POP_BACK },
        };

        yield {
            arrayState: cloneNodes(arr),
            message: `Calling resize(${newCapacity})...`,
            codeLine: 9,
            auxiliary: { code: dynamicArrayCodeSnippets.POP_BACK },
        };

        const nextBase = getNextBaseAddress(arr);
        const newArr = Array.from({ length: newCapacity }, (_, i) => createNode(i, null, nextBase));

        yield {
            arrayState: cloneNodes(arr),
            tempArrayState: cloneNodes(newArr),
            message: `Allocating smaller array at 0x${nextBase.toString(16).toUpperCase()} (capacity ${newCapacity}).`,
            codeLine: 3,
            auxiliary: { code: dynamicArrayCodeSnippets.RESIZE, resizeDirection: 'SHRINK' },
        };

        for (let i = 0; i < size; i++) {
            arr[i].state = 'ACCESS';
            newArr[i].value = arr[i].value;
            newArr[i].state = 'SELECTED';
            yield {
                arrayState: cloneNodes(arr),
                tempArrayState: cloneNodes(newArr),
                message: `Copying index ${i}: ${arr[i].value} -> Smaller Array.`,
                codeLine: 7,
                auxiliary: { code: dynamicArrayCodeSnippets.RESIZE, resizeDirection: 'SHRINK' },
            };
            arr[i].state = 'DEFAULT';
            newArr[i].state = 'DEFAULT';
        }

        arr = newArr;
        yield {
            arrayState: cloneNodes(arr),
            message: `Shrink complete. Capacity is now ${newCapacity}.`,
            codeLine: 11,
            auxiliary: { code: dynamicArrayCodeSnippets.RESIZE, resizeDirection: 'SHRINK' },
        };
    }
}