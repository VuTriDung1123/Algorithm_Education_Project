import type { ArrayNode, DSAnimationStep } from './types';

export const QUEUE_MIN_VALUE = -9999;
export const QUEUE_MAX_VALUE = 9999;

const generateId = () => Math.random().toString(36).slice(2, 11);
const START_ADDRESS = 0x3000;

const cloneArray = (arr: ArrayNode[], resetState = false): ArrayNode[] =>
    arr.map((node) => ({
        ...node,
        state: resetState ? 'DEFAULT' : node.state,
        auxiliary: node.auxiliary ? { ...node.auxiliary } : undefined,
    }));

const isValidQueueValue = (value: number): boolean =>
    Number.isSafeInteger(value) && value >= QUEUE_MIN_VALUE && value <= QUEUE_MAX_VALUE;

export const createEmptyQueue = (capacity: number): ArrayNode[] => {
    return Array.from({ length: capacity }, (_, i) => ({
        id: `qnode-${i}-${generateId()}`,
        index: i,
        value: null,
        address: `0x${(START_ADDRESS + i * 4).toString(16).toUpperCase()}`,
        state: 'DEFAULT',
        isVisible: true,
    }));
};

export function* generateQueueEnqueue(
    currentArray: ArrayNode[],
    value: number,
    front: number,
    rear: number,
    capacity: number
): Generator<DSAnimationStep> {
    const arr = cloneArray(currentArray, true);

    if (!isValidQueueValue(value)) {
        yield {
            arrayState: cloneArray(arr),
            message: `Invalid value! Enter an integer between ${QUEUE_MIN_VALUE} and ${QUEUE_MAX_VALUE}.`,
            auxiliary: { front, rear },
        };
        return;
    }

    yield {
        arrayState: cloneArray(arr),
        message: "Checking if queue is full...",
        codeLine: 2,
        auxiliary: { front, rear },
    };

    if (rear >= capacity - 1) {
        yield {
            arrayState: cloneArray(arr),
            message: "Queue Overflow! Cannot enqueue.",
            codeLine: 3,
            auxiliary: { front, rear },
        };
        return;
    }

    let newFront = front;
    if (front === -1) {
        newFront = 0;
        yield {
            arrayState: cloneArray(arr),
            message: "First element: setting front = 0.",
            codeLine: 6,
            auxiliary: { front: newFront, rear },
        };
    }

    const newRear = rear + 1;
    arr[newRear].state = 'SELECTED';
    yield {
        arrayState: cloneArray(arr),
        message: `Incrementing rear pointer to ${newRear}.`,
        codeLine: 7,
        auxiliary: { front: newFront, rear: newRear },
    };

    arr[newRear].value = value;
    arr[newRear].state = 'ACCESS';
    arr[newRear].id = `qnode-${newRear}-${generateId()}`;
    yield {
        arrayState: cloneArray(arr),
        message: `Inserted ${value} at rear = ${newRear}.`,
        codeLine: 8,
        auxiliary: { front: newFront, rear: newRear },
    };

    arr[newRear].state = 'DEFAULT';
    yield {
        arrayState: cloneArray(arr),
        message: `Enqueued ${value} at index ${newRear}. (front = ${newFront}, rear = ${newRear})`,
        auxiliary: { front: newFront, rear: newRear },
    };
}

export function* generateQueueDequeue(
    currentArray: ArrayNode[],
    front: number,
    rear: number
): Generator<DSAnimationStep> {
    const arr = cloneArray(currentArray, true);

    yield {
        arrayState: cloneArray(arr),
        message: "Checking if queue is empty...",
        codeLine: 2,
        auxiliary: { front, rear },
    };

    if (front === -1 || front > rear || front < 0 || front >= arr.length || arr[front].value === null) {
        yield {
            arrayState: cloneArray(arr),
            message: "Queue Underflow! Cannot dequeue.",
            codeLine: 3,
            auxiliary: { front: -1, rear: -1 },
        };
        return;
    }

    const dequeuedValue = arr[front].value;
    arr[front].state = 'SELECTED';
    yield {
        arrayState: cloneArray(arr),
        message: `Accessing value at front = ${front}: ${dequeuedValue}.`,
        codeLine: 5,
        auxiliary: { front, rear },
    };

    arr[front].state = 'DELETED';
    yield {
        arrayState: cloneArray(arr),
        message: `Dequeueing value ${dequeuedValue} from index ${front}...`,
        codeLine: 5,
        auxiliary: { front, rear },
    };

    arr[front].value = null;
    arr[front].state = 'DEFAULT';

    let newFront = front;
    let newRear = rear;

    if (front === rear) {
        newFront = -1;
        newRear = -1;
        yield {
            arrayState: cloneArray(arr),
            message: "Last element removed. Resetting front = -1 and rear = -1.",
            codeLine: 7,
            auxiliary: { front: newFront, rear: newRear },
        };
        yield {
            arrayState: cloneArray(arr),
            message: `Dequeued ${dequeuedValue}. Queue is now empty (front = -1, rear = -1).`,
            codeLine: 10,
            auxiliary: { front: newFront, rear: newRear },
        };
    } else {
        newFront = front + 1;
        yield {
            arrayState: cloneArray(arr),
            message: `Incrementing front pointer to ${newFront}.`,
            codeLine: 9,
            auxiliary: { front: newFront, rear: newRear },
        };
        yield {
            arrayState: cloneArray(arr),
            message: `Dequeued ${dequeuedValue}. (front = ${newFront}, rear = ${newRear})`,
            codeLine: 10,
            auxiliary: { front: newFront, rear: newRear },
        };
    }
}

export function* generateQueueFront(
    currentArray: ArrayNode[],
    front: number,
    rear: number
): Generator<DSAnimationStep> {
    const arr = cloneArray(currentArray, true);

    yield {
        arrayState: cloneArray(arr),
        message: "Checking if queue is empty...",
        codeLine: 2,
        auxiliary: { front, rear },
    };

    if (front === -1 || front > rear || front < 0 || front >= arr.length || arr[front].value === null) {
        yield {
            arrayState: cloneArray(arr),
            message: "Queue is empty. Nothing at front.",
            codeLine: 3,
            auxiliary: { front: -1, rear: -1 },
        };
        return;
    }

    const frontValue = arr[front].value;
    arr[front].state = 'FOUND';
    yield {
        arrayState: cloneArray(arr),
        message: `Front element is ${frontValue} at index ${front}.`,
        codeLine: 4,
        auxiliary: { front, rear },
    };

    arr[front].state = 'DEFAULT';
    yield {
        arrayState: cloneArray(arr),
        message: `Front peek complete: element is ${frontValue} (index ${front}).`,
        auxiliary: { front, rear },
    };
}
