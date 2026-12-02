import { ArrayNode, DSAnimationStep } from './types';

const MIN_VALUE = -9999;
const MAX_VALUE = 9999;

const generateId = () => Math.random().toString(36).slice(2, 11);
const START_ADDRESS = 0x1000;
const SECOND_ADDRESS = 0x2000;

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

export const createArrayFromInput = (input: number[], capacity: number): ArrayNode[] => {
    const safeCap = Number.isSafeInteger(capacity) && capacity > 0 ? capacity : 0;
    const nodes = Array.from({ length: safeCap }, (_, i) => ({
      id: `node-${i}-${generateId()}`,
      index: i,
      value: i < input.length && isValidValue(input[i]) ? input[i] : null,
      address: `0x${(START_ADDRESS + i * 4).toString(16).toUpperCase()}`,
      state: 'DEFAULT' as const,
      isVisible: true,
    }));
    return nodes;
};

export const createEmptyArray = (capacity: number): ArrayNode[] => {
  return createArrayFromInput([], capacity);
};

// --- 1. INSERT OPERATION ---
export function* generateInsertSteps(
    currentArray: ArrayNode[],
    index: number,
    value: number,
    size: number,
    capacity: number,
    position?: 'HEAD' | 'TAIL' | 'INDEX'
): Generator<DSAnimationStep> {
    const arr = cloneNodes(currentArray);
    resetNodeStates(arr);

    const isTailSnippet = position === 'TAIL' || (position === undefined && index === size);

    if (!isValidValue(value)) {
        yield { arrayState: cloneNodes(arr), message: `Error: Value must be an integer between ${MIN_VALUE} and ${MAX_VALUE}.`, codeLine: 1 };
        return;
    }

    if (!Number.isSafeInteger(size) || !Number.isSafeInteger(capacity) || size < 0 || capacity < 0 || size > arr.length) {
        yield { arrayState: cloneNodes(arr), message: "Error: Invalid array state.", codeLine: 2 };
        return;
    }

    // Check Capacity
    if (size >= capacity) {
        yield { arrayState: cloneNodes(arr), message: "Error: Array is Full!", codeLine: 2 };
        return;
    }

    if (!Number.isSafeInteger(index) || index < 0 || index > size) {
        yield { arrayState: cloneNodes(arr), message: "Error: Index out of bounds!", codeLine: 2 };
        return;
    }

    if (index < size) {
        yield { arrayState: cloneNodes(arr), message: `Prepare to shift elements from index ${index} to right.`, codeLine: 3 };

        for (let i = size; i > index; i--) {
            // Swap ID instead of copying to prevent duplicate React keys
            const tempId = arr[i].id;
            arr[i].id = arr[i - 1].id;
            arr[i - 1].id = tempId;

            arr[i].value = arr[i - 1].value;
            arr[i].state = 'SHIFTING';
        }
        arr[index].value = null;
        arr[index].state = 'DEFAULT';

        yield { arrayState: cloneNodes(arr), message: `Shifted elements to make space at index ${index}.`, codeLine: 4 };
    }

    // Insert (Assign Value)
    resetNodeStates(arr);
    arr[index] = { ...arr[index], value, state: 'ACCESS' };
    yield { arrayState: cloneNodes(arr), message: `Inserted ${value} at index ${index}.`, codeLine: isTailSnippet ? 3 : 5 };

    // Final clean state
    resetNodeStates(arr);
    yield { arrayState: cloneNodes(arr), message: `Insertion complete. Size is now ${size + 1}.`, codeLine: isTailSnippet ? 4 : 6 };
}

// --- 2. DELETE OPERATION ---
export function* generateDeleteSteps(
    currentArray: ArrayNode[],
    index: number,
    size: number,
    isTailSnippet: boolean = false
): Generator<DSAnimationStep> {
    const arr = cloneNodes(currentArray);
    resetNodeStates(arr);

    if (!Number.isSafeInteger(size) || size <= 0 || size > arr.length) {
        yield { arrayState: cloneNodes(arr), message: "Error: Array is empty!", codeLine: 2 };
        return;
    }

    if (!Number.isSafeInteger(index) || index < 0 || index >= size) {
        yield { arrayState: cloneNodes(arr), message: "Error: Index out of bounds!", codeLine: 2 };
        return;
    }

    if (isTailSnippet) {
        arr[index].state = 'DELETED';
        yield { arrayState: cloneNodes(arr), message: `Deleting tail value at index ${index}.`, codeLine: 3 };

        arr[index].value = null;
        arr[index].state = 'DEFAULT';
        yield { arrayState: cloneNodes(arr), message: `Deleted tail. Size is now ${size - 1}.`, codeLine: 4 };
        return;
    }

    arr[index].state = 'DELETED';
    yield { arrayState: cloneNodes(arr), message: `Deleting value at index ${index}.`, codeLine: 3 };
    arr[index].value = null;
    arr[index].state = 'DEFAULT';

    // Shift Logic
    if (index < size - 1) {
        yield { arrayState: cloneNodes(arr), message: `Shifting elements from index ${index + 1} to left.`, codeLine: 4 };

        for (let i = index; i < size - 1; i++) {
            // Swap ID to prevent duplicate React keys
            const tempId = arr[i].id;
            arr[i].id = arr[i + 1].id;
            arr[i + 1].id = tempId;

            arr[i].value = arr[i + 1].value;
            arr[i].state = 'SHIFTING';
        }

        arr[size - 1].value = null;
        arr[size - 1].state = 'DEFAULT';

        yield { arrayState: cloneNodes(arr), message: "Shift complete.", codeLine: 5 };
    }

    resetNodeStates(arr);
    yield { arrayState: cloneNodes(arr), message: `Deleted. Size is now ${size - 1}.`, codeLine: 6 };
}

// --- 3. SEARCH LINEAR ---
export function* generateSearchSteps(currentArray: ArrayNode[], target: number, size: number): Generator<DSAnimationStep> {
    const arr = cloneNodes(currentArray);
    resetNodeStates(arr);

    if (!isValidValue(target)) {
        yield { arrayState: cloneNodes(arr), message: `Error: Target must be an integer between ${MIN_VALUE} and ${MAX_VALUE}.`, codeLine: 1 };
        return;
    }

    if (!Number.isSafeInteger(size) || size < 0 || size > arr.length) {
        yield { arrayState: cloneNodes(arr), message: "Error: Invalid array size.", codeLine: 1 };
        return;
    }

    for (let i = 0; i < size; i++) {
        arr[i].state = 'ACCESS';
        yield { arrayState: cloneNodes(arr), message: `Checking index ${i}...`, codeLine: 2 };

        yield { arrayState: cloneNodes(arr), message: `Is ${arr[i].value} == ${target}?`, codeLine: 3 };

        if (arr[i].value === target) {
            arr[i].state = 'FOUND';
            yield { arrayState: cloneNodes(arr), message: `Found ${target} at index ${i}!`, codeLine: 4 };
            return;
        }
        arr[i].state = 'DEFAULT';
    }
    yield { arrayState: cloneNodes(arr), message: `Value ${target} not found.`, codeLine: 5 };
}

// --- 4. UPDATE ---
export function* generateUpdateSteps(currentArray: ArrayNode[], index: number, newValue: number, size: number): Generator<DSAnimationStep> {
    const arr = cloneNodes(currentArray);
    resetNodeStates(arr);

    if (!isValidValue(newValue)) {
        yield { arrayState: cloneNodes(arr), message: `Error: Value must be an integer between ${MIN_VALUE} and ${MAX_VALUE}.`, codeLine: 1 };
        return;
    }

    if (!Number.isSafeInteger(size) || !Number.isSafeInteger(index) || index < 0 || index >= size || size > arr.length) {
        yield { arrayState: cloneNodes(arr), message: "Error: Index out of bounds!", codeLine: 2 };
        return;
    }

    arr[index].state = 'ACCESS';
    yield { arrayState: cloneNodes(arr), message: `Accessing index ${index}...`, codeLine: 2 };

    arr[index].value = newValue;
    arr[index].state = 'FOUND';
    yield { arrayState: cloneNodes(arr), message: `Updated index ${index} to ${newValue}.`, codeLine: 3 };

    arr[index].state = 'DEFAULT';
    yield { arrayState: cloneNodes(arr), message: `Update complete. A[${index}] = ${newValue}.`, codeLine: 3 };
}

// --- 5. SEARCH BINARY ---
export function* generateBinarySearchSteps(currentArray: ArrayNode[], target: number, size: number): Generator<DSAnimationStep> {
    const arr = cloneNodes(currentArray);
    resetNodeStates(arr);

    if (!isValidValue(target)) {
        yield { arrayState: cloneNodes(arr), message: `Error: Target must be an integer between ${MIN_VALUE} and ${MAX_VALUE}.`, codeLine: 1 };
        return;
    }

    if (!Number.isSafeInteger(size) || size < 0 || size > arr.length) {
        yield { arrayState: cloneNodes(arr), message: "Error: Invalid array size.", codeLine: 1 };
        return;
    }

    let left = 0;
    let right = size - 1;

    yield { arrayState: cloneNodes(arr), message: "Starting Binary Search...", codeLine: 2 };

    while (left <= right) {
        const mid = Math.floor((left + right) / 2);

        for (let i = 0; i < size; i++) {
            arr[i].state = (i >= left && i <= right) ? 'SHIFTING' : 'DEFAULT';
        }
        arr[mid].state = 'SELECTED';

        yield { arrayState: cloneNodes(arr), message: `Range [${left}, ${right}]. Mid: ${mid} (${arr[mid].value})`, codeLine: 4 };

        if (arr[mid].value === target) {
            resetNodeStates(arr);
            arr[mid].state = 'FOUND';
            yield { arrayState: cloneNodes(arr), message: `Found ${target} at index ${mid}!`, codeLine: 5 };
            return;
        }

        if (arr[mid].value! < target) {
            left = mid + 1;
            yield { arrayState: cloneNodes(arr), message: `${arr[mid].value} < ${target}. Search Right.`, codeLine: 6 };
        } else {
            right = mid - 1;
            yield { arrayState: cloneNodes(arr), message: `${arr[mid].value} > ${target}. Search Left.`, codeLine: 7 };
        }
    }

    resetNodeStates(arr);
    yield { arrayState: cloneNodes(arr), message: `${target} not found.`, codeLine: 8 };
}

// --- 6. INSERT SORTED ---
export function* generateSortedInsertSteps(currentArray: ArrayNode[], value: number, size: number, capacity: number): Generator<DSAnimationStep> {
    const arr = cloneNodes(currentArray);
    resetNodeStates(arr);

    if (!isValidValue(value)) {
        yield { arrayState: cloneNodes(arr), message: `Error: Value must be an integer between ${MIN_VALUE} and ${MAX_VALUE}.`, codeLine: 1 };
        return;
    }

    if (!Number.isSafeInteger(size) || !Number.isSafeInteger(capacity) || size < 0 || capacity < 0 || size > arr.length) {
        yield { arrayState: cloneNodes(arr), message: "Error: Invalid array state.", codeLine: 2 };
        return;
    }

    if (size >= capacity) {
        yield { arrayState: cloneNodes(arr), message: "Error: Array is Full!", codeLine: 2 };
        return;
    }

    let i = size - 1;
    yield { arrayState: cloneNodes(arr), message: `Start checking from end (index ${i}).`, codeLine: 3 };

    while (i >= 0) {
        arr[i].state = 'ACCESS';
        yield { arrayState: cloneNodes(arr), message: `Comparing ${value} vs ${arr[i].value}...`, codeLine: 4 };

        if (arr[i].value! > value) {
            // Swap IDs so no two slots ever share the same React key
            const tempId = arr[i + 1].id;
            arr[i + 1].id = arr[i].id;
            arr[i].id = tempId;

            arr[i + 1].value = arr[i].value;
            arr[i + 1].state = 'SHIFTING';
            arr[i].value = null;
            arr[i].state = 'DEFAULT';

            yield { arrayState: cloneNodes(arr), message: `${arr[i + 1].value} > ${value}, Shift Right.`, codeLine: 5 };

            i = i - 1;
        } else {
            arr[i].state = 'DEFAULT';
            break;
        }
    }

    resetNodeStates(arr);
    arr[i + 1] = { ...arr[i + 1], value, state: 'ACCESS' };
    yield { arrayState: cloneNodes(arr), message: `Found position. Insert ${value} at index ${i + 1}.`, codeLine: 7 };

    resetNodeStates(arr);
    yield { arrayState: cloneNodes(arr), message: `Insertion complete. Size is now ${size + 1}.`, codeLine: 8 };
}

// --- 7. RANGE QUERY & HELPERS ---
export const createPrefixArrayEmpty = (capacity: number): ArrayNode[] => {
    const safeCap = Number.isSafeInteger(capacity) && capacity > 0 ? capacity : 0;
    return Array.from({ length: safeCap }, (_, i) => ({
        id: `prefix-${i}-${generateId()}`,
        index: i,
        value: null,
        address: `0x${(SECOND_ADDRESS + i * 4).toString(16).toUpperCase()}`,
        state: 'DEFAULT',
        isVisible: true,
    }));
};

export function* generateBuildPrefixSumSteps(currentArray: ArrayNode[], size: number, capacity: number): Generator<DSAnimationStep> {
    const arr = cloneNodes(currentArray);
    resetNodeStates(arr);
    const prefixArr: ArrayNode[] = createPrefixArrayEmpty(capacity);

    if (!Number.isSafeInteger(size) || size < 0 || size > arr.length) {
        yield { arrayState: cloneNodes(arr), secondArrayState: cloneNodes(prefixArr), message: "Error: Invalid array size." };
        return;
    }

    yield { arrayState: cloneNodes(arr), secondArrayState: cloneNodes(prefixArr), message: "Building Prefix Sum..." };

    let runningSum = 0;
    for (let i = 0; i < size; i++) {
        arr[i].state = 'ACCESS';
        runningSum += arr[i].value ?? 0;
        prefixArr[i].value = runningSum;
        prefixArr[i].state = 'SELECTED';
        yield { arrayState: cloneNodes(arr), secondArrayState: cloneNodes(prefixArr), message: `P[${i}] = ${runningSum}` };
        arr[i].state = 'DEFAULT';
        prefixArr[i].state = 'DEFAULT';
    }
    yield { arrayState: cloneNodes(arr), secondArrayState: cloneNodes(prefixArr), message: "Prefix Sum Built." };
}

export function* generatePrefixSumQuerySteps(
    currentArray: ArrayNode[],
    prefixArray: ArrayNode[],
    start: number,
    end: number,
    size: number
): Generator<DSAnimationStep> {
    const arr = cloneNodes(currentArray);
    const prefix = cloneNodes(prefixArray);
    resetNodeStates(arr);
    resetNodeStates(prefix);

    if (
        !Number.isSafeInteger(start) ||
        !Number.isSafeInteger(end) ||
        !Number.isSafeInteger(size) ||
        start < 0 ||
        end >= size ||
        start > end ||
        size > arr.length
    ) {
        yield { arrayState: cloneNodes(arr), secondArrayState: cloneNodes(prefix), message: "Invalid Range!", codeLine: 1 };
        return;
    }

    if (
        prefix[end]?.value === null ||
        prefix[end]?.value === undefined ||
        (start > 0 && (prefix[start - 1]?.value === null || prefix[start - 1]?.value === undefined))
    ) {
        yield {
            arrayState: cloneNodes(arr),
            secondArrayState: cloneNodes(prefix),
            message: "Prefix Sum array is not built yet. Please create an array first.",
            codeLine: 2,
        };
        return;
    }

    for (let i = start; i <= end; i++) {
        arr[i].state = 'SHIFTING';
    }

    yield {
        arrayState: cloneNodes(arr),
        secondArrayState: cloneNodes(prefix),
        message: `Checking range [${start}, ${end}]...`,
        codeLine: 3,
    };

    if (start === 0) {
        prefix[end].state = 'FOUND';
        yield {
            arrayState: cloneNodes(arr),
            secondArrayState: cloneNodes(prefix),
            message: `L=0. Result = P[${end}] = ${prefix[end].value}`,
            codeLine: 4,
        };
    } else {
        prefix[end].state = 'FOUND';
        prefix[start - 1].state = 'DELETED';
        const res = prefix[end].value - prefix[start - 1].value!;
        yield {
            arrayState: cloneNodes(arr),
            secondArrayState: cloneNodes(prefix),
            message: `Result = P[${end}] - P[${start - 1}] = ${res}`,
            codeLine: 6,
        };
    }
}

// --- 8. FIND MIN / MAX ---
export function* generateMinMaxSteps(currentArray: ArrayNode[], size: number, type: 'MIN' | 'MAX'): Generator<DSAnimationStep> {
    const arr = cloneNodes(currentArray);
    resetNodeStates(arr);

    if (!Number.isSafeInteger(size) || size <= 0 || size > arr.length) {
        yield { arrayState: cloneNodes(arr), message: "Array is empty!", codeLine: 2 };
        return;
    }

    let best = 0;
    arr[0].state = 'SELECTED';
    yield { arrayState: cloneNodes(arr), message: `Start ${type} at index 0 (${arr[0].value}).`, codeLine: 3 };

    for (let i = 1; i < size; i++) {
        arr[i].state = 'ACCESS';
        yield {
            arrayState: cloneNodes(arr),
            message: `Comparing A[${i}] (${arr[i].value}) with current ${type} A[${best}] (${arr[best].value})...`,
            codeLine: 5,
        };

        const better = type === 'MIN' ? arr[i].value! < arr[best].value! : arr[i].value! > arr[best].value!;
        if (better) {
            arr[best].state = 'DEFAULT';
            best = i;
            arr[best].state = 'SELECTED';
            yield {
                arrayState: cloneNodes(arr),
                message: `New ${type} found at index ${best} (${arr[best].value})!`,
                codeLine: 6,
            };
        } else {
            arr[i].state = 'DEFAULT';
        }
    }

    resetNodeStates(arr);
    arr[best].state = 'FOUND';
    yield { arrayState: cloneNodes(arr), message: `Found ${type}: ${arr[best].value} at index ${best}!`, codeLine: 7 };
}