import type { ArrayNode, DSAnimationStep } from './types';

export const STACK_MIN_VALUE = -9999;
export const STACK_MAX_VALUE = 9999;

const generateId = () => Math.random().toString(36).slice(2, 11);
const START_ADDRESS = 0x2000;

const cloneArray = (arr: ArrayNode[], resetState = false): ArrayNode[] =>
    arr.map((node) => ({
        ...node,
        state: resetState ? 'DEFAULT' : node.state,
        auxiliary: node.auxiliary ? { ...node.auxiliary } : undefined,
    }));

const isValidStackValue = (value: number): boolean =>
    Number.isSafeInteger(value) && value >= STACK_MIN_VALUE && value <= STACK_MAX_VALUE;

export const createEmptyStack = (capacity: number): ArrayNode[] => {
    return Array.from({ length: capacity }, (_, i) => ({
        id: `snode-${i}-${generateId()}`,
        index: i,
        value: null,
        address: `0x${(START_ADDRESS + i * 4).toString(16).toUpperCase()}`,
        state: 'DEFAULT',
        isVisible: true,
    }));
};

export function* generateStackPush(
    currentArray: ArrayNode[],
    value: number,
    top: number,
    capacity: number
): Generator<DSAnimationStep> {
    const arr = cloneArray(currentArray, true);

    if (!isValidStackValue(value)) {
        yield {
            arrayState: cloneArray(arr),
            message: `Invalid value! Enter an integer between ${STACK_MIN_VALUE} and ${STACK_MAX_VALUE}.`,
            auxiliary: { top },
        };
        return;
    }

    yield {
        arrayState: cloneArray(arr),
        message: "Checking if stack is full...",
        codeLine: 2,
        auxiliary: { top },
    };

    if (top >= capacity - 1) {
        yield {
            arrayState: cloneArray(arr),
            message: "Stack Overflow! Cannot push.",
            codeLine: 3,
            auxiliary: { top },
        };
        return;
    }

    const newTop = top + 1;
    arr[newTop].state = 'SELECTED';
    yield {
        arrayState: cloneArray(arr),
        message: `Incrementing top pointer to ${newTop}.`,
        codeLine: 5,
        auxiliary: { top: newTop },
    };

    arr[newTop].value = value;
    arr[newTop].state = 'ACCESS';
    arr[newTop].id = `snode-${newTop}-${generateId()}`;
    yield {
        arrayState: cloneArray(arr),
        message: `Inserted ${value} at top = ${newTop}.`,
        codeLine: 6,
        auxiliary: { top: newTop },
    };

    arr[newTop].state = 'DEFAULT';
    yield {
        arrayState: cloneArray(arr),
        message: `Pushed ${value} onto stack (top = ${newTop}).`,
        auxiliary: { top: newTop },
    };
}

export function* generateStackPop(
    currentArray: ArrayNode[],
    top: number
): Generator<DSAnimationStep> {
    const arr = cloneArray(currentArray, true);

    yield {
        arrayState: cloneArray(arr),
        message: "Checking if stack is empty...",
        codeLine: 2,
        auxiliary: { top },
    };

    if (top < 0 || top >= arr.length || arr[top].value === null) {
        yield {
            arrayState: cloneArray(arr),
            message: "Stack Underflow! Cannot pop.",
            codeLine: 3,
            auxiliary: { top: -1 },
        };
        return;
    }

    const poppedValue = arr[top].value;
    arr[top].state = 'SELECTED';
    yield {
        arrayState: cloneArray(arr),
        message: `Accessing value at top = ${top}: ${poppedValue}.`,
        codeLine: 5,
        auxiliary: { top },
    };

    const newTop = top - 1;
    arr[top].state = 'DELETED';
    yield {
        arrayState: cloneArray(arr),
        message: `Popping value ${poppedValue} and decrementing top to ${newTop}...`,
        codeLine: 6,
        auxiliary: { top: newTop },
    };

    arr[top].value = null;
    arr[top].state = 'DEFAULT';
    yield {
        arrayState: cloneArray(arr),
        message: `Popped ${poppedValue}. Top is now ${newTop}.`,
        codeLine: 7,
        auxiliary: { top: newTop },
    };
}

export function* generateStackPeek(
    currentArray: ArrayNode[],
    top: number
): Generator<DSAnimationStep> {
    const arr = cloneArray(currentArray, true);

    yield {
        arrayState: cloneArray(arr),
        message: "Checking if stack is empty...",
        codeLine: 2,
        auxiliary: { top },
    };

    if (top < 0 || top >= arr.length || arr[top].value === null) {
        yield {
            arrayState: cloneArray(arr),
            message: "Stack is empty. Nothing to peek.",
            codeLine: 3,
            auxiliary: { top: -1 },
        };
        return;
    }

    const topValue = arr[top].value;
    arr[top].state = 'FOUND';
    yield {
        arrayState: cloneArray(arr),
        message: `Top element is ${topValue} at index ${top}.`,
        codeLine: 4,
        auxiliary: { top },
    };

    arr[top].state = 'DEFAULT';
    yield {
        arrayState: cloneArray(arr),
        message: `Peek complete: top element is ${topValue} (index ${top}).`,
        auxiliary: { top },
    };
}
