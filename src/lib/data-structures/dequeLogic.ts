import type { ArrayNode, DSAnimationStep } from './types';

export const DEQUE_MIN_VALUE = -9999;
export const DEQUE_MAX_VALUE = 9999;

const generateId = () => Math.random().toString(36).slice(2, 11);
const START_ADDRESS = 0x4000;

const cloneArray = (arr: ArrayNode[], resetState = false): ArrayNode[] =>
    arr.map((node) => ({
        ...node,
        state: resetState ? 'DEFAULT' : node.state,
        auxiliary: node.auxiliary ? { ...node.auxiliary } : undefined,
    }));

const isValidDequeValue = (value: number): boolean =>
    Number.isSafeInteger(value) && value >= DEQUE_MIN_VALUE && value <= DEQUE_MAX_VALUE;

export const createEmptyDeque = (capacity: number): ArrayNode[] => {
    return Array.from({ length: capacity }, (_, i) => ({
        id: `dnode-${i}-${generateId()}`,
        index: i,
        value: null,
        address: `0x${(START_ADDRESS + i * 4).toString(16).toUpperCase()}`,
        state: 'DEFAULT',
        isVisible: true,
    }));
};

const isFull = (front: number, rear: number, capacity: number) => {
    return (front === 0 && rear === capacity - 1) || (front === rear + 1);
};

export function* generateDequeInsertFront(
    currentArray: ArrayNode[],
    value: number,
    front: number,
    rear: number,
    capacity: number
): Generator<DSAnimationStep> {
    const arr = cloneArray(currentArray, true);

    if (!isValidDequeValue(value)) {
        yield {
            arrayState: cloneArray(arr),
            message: `Invalid value! Enter an integer between ${DEQUE_MIN_VALUE} and ${DEQUE_MAX_VALUE}.`,
            auxiliary: { front, rear },
        };
        return;
    }

    yield {
        arrayState: cloneArray(arr),
        message: "Checking if deque is full...",
        codeLine: 2,
        auxiliary: { front, rear },
    };

    if (isFull(front, rear, capacity)) {
        yield {
            arrayState: cloneArray(arr),
            message: "Deque Overflow! Cannot insert.",
            codeLine: 3,
            auxiliary: { front, rear },
        };
        return;
    }

    let newFront = front;
    let newRear = rear;

    if (front === -1) {
        newFront = 0;
        newRear = 0;
        yield {
            arrayState: cloneArray(arr),
            message: "First element: setting front = 0, rear = 0.",
            codeLine: 6,
            auxiliary: { front: newFront, rear: newRear },
        };
    } else if (front === 0) {
        newFront = capacity - 1;
        yield {
            arrayState: cloneArray(arr),
            message: `Wrap around: setting front = ${newFront}.`,
            codeLine: 8,
            auxiliary: { front: newFront, rear: newRear },
        };
    } else {
        newFront = front - 1;
        yield {
            arrayState: cloneArray(arr),
            message: `Decrementing front to ${newFront}.`,
            codeLine: 10,
            auxiliary: { front: newFront, rear: newRear },
        };
    }

    arr[newFront].state = 'SELECTED';
    yield {
        arrayState: cloneArray(arr),
        message: `Accessing index ${newFront}.`,
        codeLine: 11,
        auxiliary: { front: newFront, rear: newRear },
    };

    arr[newFront].value = value;
    arr[newFront].state = 'ACCESS';
    arr[newFront].id = `dnode-${newFront}-${generateId()}`;
    yield {
        arrayState: cloneArray(arr),
        message: `Inserted ${value} at front = ${newFront}.`,
        codeLine: 11,
        auxiliary: { front: newFront, rear: newRear },
    };

    arr[newFront].state = 'DEFAULT';
    yield {
        arrayState: cloneArray(arr),
        message: `Inserted ${value} at front = ${newFront}. (front = ${newFront}, rear = ${newRear})`,
        auxiliary: { front: newFront, rear: newRear },
    };
}

export function* generateDequeInsertRear(
    currentArray: ArrayNode[],
    value: number,
    front: number,
    rear: number,
    capacity: number
): Generator<DSAnimationStep> {
    const arr = cloneArray(currentArray, true);

    if (!isValidDequeValue(value)) {
        yield {
            arrayState: cloneArray(arr),
            message: `Invalid value! Enter an integer between ${DEQUE_MIN_VALUE} and ${DEQUE_MAX_VALUE}.`,
            auxiliary: { front, rear },
        };
        return;
    }

    yield {
        arrayState: cloneArray(arr),
        message: "Checking if deque is full...",
        codeLine: 2,
        auxiliary: { front, rear },
    };

    if (isFull(front, rear, capacity)) {
        yield {
            arrayState: cloneArray(arr),
            message: "Deque Overflow! Cannot insert.",
            codeLine: 3,
            auxiliary: { front, rear },
        };
        return;
    }

    let newFront = front;
    let newRear = rear;

    if (front === -1) {
        newFront = 0;
        newRear = 0;
        yield {
            arrayState: cloneArray(arr),
            message: "First element: setting front = 0, rear = 0.",
            codeLine: 6,
            auxiliary: { front: newFront, rear: newRear },
        };
    } else if (rear === capacity - 1) {
        newRear = 0;
        yield {
            arrayState: cloneArray(arr),
            message: "Wrap around: setting rear = 0.",
            codeLine: 8,
            auxiliary: { front: newFront, rear: newRear },
        };
    } else {
        newRear = rear + 1;
        yield {
            arrayState: cloneArray(arr),
            message: `Incrementing rear to ${newRear}.`,
            codeLine: 10,
            auxiliary: { front: newFront, rear: newRear },
        };
    }

    arr[newRear].state = 'SELECTED';
    yield {
        arrayState: cloneArray(arr),
        message: `Accessing index ${newRear}.`,
        codeLine: 11,
        auxiliary: { front: newFront, rear: newRear },
    };

    arr[newRear].value = value;
    arr[newRear].state = 'ACCESS';
    arr[newRear].id = `dnode-${newRear}-${generateId()}`;
    yield {
        arrayState: cloneArray(arr),
        message: `Inserted ${value} at rear = ${newRear}.`,
        codeLine: 11,
        auxiliary: { front: newFront, rear: newRear },
    };

    arr[newRear].state = 'DEFAULT';
    yield {
        arrayState: cloneArray(arr),
        message: `Inserted ${value} at rear = ${newRear}. (front = ${newFront}, rear = ${newRear})`,
        auxiliary: { front: newFront, rear: newRear },
    };
}

export function* generateDequeDeleteFront(
    currentArray: ArrayNode[],
    front: number,
    rear: number,
    capacity: number
): Generator<DSAnimationStep> {
    const arr = cloneArray(currentArray, true);

    yield {
        arrayState: cloneArray(arr),
        message: "Checking if deque is empty...",
        codeLine: 2,
        auxiliary: { front, rear },
    };

    if (front === -1 || front < 0 || front >= arr.length || arr[front].value === null) {
        yield {
            arrayState: cloneArray(arr),
            message: "Deque Underflow! Cannot delete.",
            codeLine: 3,
            auxiliary: { front: -1, rear: -1 },
        };
        return;
    }

    const deletedValue = arr[front].value;
    arr[front].state = 'SELECTED';
    yield {
        arrayState: cloneArray(arr),
        message: `Accessing value at front = ${front}: ${deletedValue}.`,
        codeLine: 5,
        auxiliary: { front, rear },
    };

    arr[front].state = 'DELETED';
    yield {
        arrayState: cloneArray(arr),
        message: `Deleting value ${deletedValue} from front...`,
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
            message: "Only one element was left. Resetting front = -1 and rear = -1.",
            codeLine: 7,
            auxiliary: { front: newFront, rear: newRear },
        };
    } else if (front === capacity - 1) {
        newFront = 0;
        yield {
            arrayState: cloneArray(arr),
            message: "Wrap around: setting front = 0.",
            codeLine: 9,
            auxiliary: { front: newFront, rear: newRear },
        };
    } else {
        newFront = front + 1;
        yield {
            arrayState: cloneArray(arr),
            message: `Incrementing front to ${newFront}.`,
            codeLine: 11,
            auxiliary: { front: newFront, rear: newRear },
        };
    }

    yield {
        arrayState: cloneArray(arr),
        message: newFront === -1
            ? `Deleted ${deletedValue} from front. Deque is now empty (front = -1, rear = -1).`
            : `Deleted ${deletedValue} from front. (front = ${newFront}, rear = ${newRear})`,
        codeLine: 12,
        auxiliary: { front: newFront, rear: newRear },
    };
}

export function* generateDequeDeleteRear(
    currentArray: ArrayNode[],
    front: number,
    rear: number,
    capacity: number
): Generator<DSAnimationStep> {
    const arr = cloneArray(currentArray, true);

    yield {
        arrayState: cloneArray(arr),
        message: "Checking if deque is empty...",
        codeLine: 2,
        auxiliary: { front, rear },
    };

    if (front === -1 || rear < 0 || rear >= arr.length || arr[rear].value === null) {
        yield {
            arrayState: cloneArray(arr),
            message: "Deque Underflow! Cannot delete.",
            codeLine: 3,
            auxiliary: { front: -1, rear: -1 },
        };
        return;
    }

    const deletedValue = arr[rear].value;
    arr[rear].state = 'SELECTED';
    yield {
        arrayState: cloneArray(arr),
        message: `Accessing value at rear = ${rear}: ${deletedValue}.`,
        codeLine: 5,
        auxiliary: { front, rear },
    };

    arr[rear].state = 'DELETED';
    yield {
        arrayState: cloneArray(arr),
        message: `Deleting value ${deletedValue} from rear...`,
        codeLine: 5,
        auxiliary: { front, rear },
    };

    arr[rear].value = null;
    arr[rear].state = 'DEFAULT';

    let newFront = front;
    let newRear = rear;

    if (front === rear) {
        newFront = -1;
        newRear = -1;
        yield {
            arrayState: cloneArray(arr),
            message: "Only one element was left. Resetting front = -1 and rear = -1.",
            codeLine: 7,
            auxiliary: { front: newFront, rear: newRear },
        };
    } else if (rear === 0) {
        newRear = capacity - 1;
        yield {
            arrayState: cloneArray(arr),
            message: `Wrap around: setting rear = ${newRear}.`,
            codeLine: 9,
            auxiliary: { front: newFront, rear: newRear },
        };
    } else {
        newRear = rear - 1;
        yield {
            arrayState: cloneArray(arr),
            message: `Decrementing rear to ${newRear}.`,
            codeLine: 11,
            auxiliary: { front: newFront, rear: newRear },
        };
    }

    yield {
        arrayState: cloneArray(arr),
        message: newFront === -1
            ? `Deleted ${deletedValue} from rear. Deque is now empty (front = -1, rear = -1).`
            : `Deleted ${deletedValue} from rear. (front = ${newFront}, rear = ${newRear})`,
        codeLine: 12,
        auxiliary: { front: newFront, rear: newRear },
    };
}

export function* generateDequePeekFront(
    currentArray: ArrayNode[],
    front: number,
    rear: number
): Generator<DSAnimationStep> {
    const arr = cloneArray(currentArray, true);

    yield {
        arrayState: cloneArray(arr),
        message: "Checking if deque is empty...",
        codeLine: 2,
        auxiliary: { front, rear },
    };

    if (front === -1 || front < 0 || front >= arr.length || arr[front].value === null) {
        yield {
            arrayState: cloneArray(arr),
            message: "Deque is empty! Nothing to peek at front.",
            codeLine: 3,
            auxiliary: { front: -1, rear: -1, isEmpty: true },
        };
        yield {
            arrayState: cloneArray(arr),
            message: "Peek Front returned null (deque is empty).",
            codeLine: 4,
            auxiliary: { front: -1, rear: -1, isEmpty: true },
        };
        return;
    }

    const frontValue = arr[front].value;
    arr[front].state = 'SELECTED';
    yield {
        arrayState: cloneArray(arr),
        message: `Inspecting front index ${front}...`,
        codeLine: 5,
        auxiliary: { front, rear },
    };

    arr[front].state = 'FOUND';
    yield {
        arrayState: cloneArray(arr),
        message: `Front element is ${frontValue} at index ${front}.`,
        codeLine: 5,
        auxiliary: { front, rear },
    };

    arr[front].state = 'DEFAULT';
    yield {
        arrayState: cloneArray(arr),
        message: `Peek Front complete: element is ${frontValue} (index ${front}). Deque unchanged.`,
        auxiliary: { front, rear },
    };
}

export function* generateDequePeekRear(
    currentArray: ArrayNode[],
    front: number,
    rear: number
): Generator<DSAnimationStep> {
    const arr = cloneArray(currentArray, true);

    yield {
        arrayState: cloneArray(arr),
        message: "Checking if deque is empty...",
        codeLine: 2,
        auxiliary: { front, rear },
    };

    if (front === -1 || rear < 0 || rear >= arr.length || arr[rear].value === null) {
        yield {
            arrayState: cloneArray(arr),
            message: "Deque is empty! Nothing to peek at rear.",
            codeLine: 3,
            auxiliary: { front: -1, rear: -1, isEmpty: true },
        };
        yield {
            arrayState: cloneArray(arr),
            message: "Peek Rear returned null (deque is empty).",
            codeLine: 4,
            auxiliary: { front: -1, rear: -1, isEmpty: true },
        };
        return;
    }

    const rearValue = arr[rear].value;
    arr[rear].state = 'SELECTED';
    yield {
        arrayState: cloneArray(arr),
        message: `Inspecting rear index ${rear}...`,
        codeLine: 5,
        auxiliary: { front, rear },
    };

    arr[rear].state = 'FOUND';
    yield {
        arrayState: cloneArray(arr),
        message: `Rear element is ${rearValue} at index ${rear}.`,
        codeLine: 5,
        auxiliary: { front, rear },
    };

    arr[rear].state = 'DEFAULT';
    yield {
        arrayState: cloneArray(arr),
        message: `Peek Rear complete: element is ${rearValue} (index ${rear}). Deque unchanged.`,
        auxiliary: { front, rear },
    };
}
