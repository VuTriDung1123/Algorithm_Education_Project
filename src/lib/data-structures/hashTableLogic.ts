import type { ArrayNode, DSAnimationStep, MemoryState } from './types';

const generateId = (): string => Math.random().toString(36).slice(2, 11);
const START_ADDRESS = 0x5000;

const hash = (k: number, cap: number): number => ((Math.trunc(k) % cap) + cap) % cap;

const cloneArray = (nodes: ArrayNode[]): ArrayNode[] =>
  nodes.map((node) => ({
    ...node,
    auxiliary: node.auxiliary ? { ...node.auxiliary } : undefined,
  }));

const isTombstoneSlot = (node: ArrayNode): boolean =>
  node.auxiliary?.isTombstone === true;

const isEmptySlot = (node: ArrayNode): boolean =>
  node.value === null && !isTombstoneSlot(node);

const isOccupiedSlot = (node: ArrayNode): boolean =>
  node.value !== null && !isTombstoneSlot(node);

const baseState = (node: ArrayNode): MemoryState =>
  isTombstoneSlot(node) ? 'DELETED' : 'DEFAULT';

const resetHighlights = (nodes: ArrayNode[]): void => {
  for (const node of nodes) {
    node.state = baseState(node);
  }
};

export const createEmptyHashTable = (capacity: number): ArrayNode[] => {
  const safeCapacity = Number.isSafeInteger(capacity) && capacity > 0 ? capacity : 7;
  return Array.from({ length: safeCapacity }, (_, i) => ({
    id: `hnode-${i}-${generateId()}`,
    index: i,
    value: null,
    address: `0x${(START_ADDRESS + i * 4).toString(16).toUpperCase()}`,
    state: 'DEFAULT',
    isVisible: true,
    auxiliary: { key: null, isTombstone: false },
  }));
};

export function* generateHashInsert(
  currentArray: ArrayNode[],
  key: number,
  value: number,
  capacity: number
): Generator<DSAnimationStep> {
  const arr = cloneArray(currentArray);
  resetHighlights(arr);

  if (!Number.isSafeInteger(capacity) || capacity <= 0 || arr.length < capacity) {
    yield {
      arrayState: cloneArray(arr),
      message: 'Invalid Hash Table capacity.',
    };
    return;
  }
  if (!Number.isSafeInteger(key)) {
    yield {
      arrayState: cloneArray(arr),
      message: 'Invalid key: must be a safe integer.',
    };
    return;
  }
  if (!Number.isSafeInteger(value)) {
    yield {
      arrayState: cloneArray(arr),
      message: 'Invalid value: must be a safe integer.',
    };
    return;
  }

  let index = hash(key, capacity);
  let firstTombstone = -1;

  yield {
    arrayState: cloneArray(arr),
    message: `Hashing key ${key}: ((${key} % ${capacity}) + ${capacity}) % ${capacity} = ${index}`,
    codeLine: 2,
  };

  for (let step = 0; step < capacity; step++) {
    if (isEmptySlot(arr[index])) {
      arr[index].state = 'ACCESS';
      yield {
        arrayState: cloneArray(arr),
        message: `Index ${index} is EMPTY — stopping probe.`,
        codeLine: 5,
      };
      arr[index].state = baseState(arr[index]);
      yield {
        arrayState: cloneArray(arr),
        message: `Found empty boundary at index ${index}.`,
        codeLine: 6,
      };
      break;
    }

    if (isTombstoneSlot(arr[index])) {
      arr[index].state = 'ACCESS';
      if (firstTombstone === -1) {
        firstTombstone = index;
        yield {
          arrayState: cloneArray(arr),
          message: `Index ${index} is TOMBSTONE — saving as reusable slot, continuing probe to check duplicates.`,
          codeLine: 8,
        };
      } else {
        yield {
          arrayState: cloneArray(arr),
          message: `Index ${index} is TOMBSTONE — skipping and continuing probe.`,
          codeLine: 7,
        };
      }
      arr[index].state = baseState(arr[index]);
    } else if (arr[index].auxiliary?.key === key) {
      arr[index].state = 'SELECTED';
      yield {
        arrayState: cloneArray(arr),
        message: `Key ${key} already exists at index ${index} — updating value in place.`,
        codeLine: 9,
      };
      arr[index].value = value;
      arr[index].auxiliary = { key, isTombstone: false };
      arr[index].state = 'FOUND';
      yield {
        arrayState: cloneArray(arr),
        message: `Updated key ${key} with value ${value} at index ${index}.`,
        codeLine: 10,
      };
      resetHighlights(arr);
      yield {
        arrayState: cloneArray(arr),
        message: `Done: Updated (${key}, ${value}) at index ${index}.`,
        codeLine: 11,
      };
      return;
    } else {
      arr[index].state = 'ACCESS';
      yield {
        arrayState: cloneArray(arr),
        message: `Collision at index ${index} (occupied by key ${arr[index].auxiliary?.key}).`,
        codeLine: 4,
      };
      arr[index].state = baseState(arr[index]);
    }

    index = (index + 1) % capacity;
    if (step < capacity - 1) {
      yield {
        arrayState: cloneArray(arr),
        message: `Probing next index: ${index}.`,
        codeLine: 12,
      };
    }
  }

  const target = firstTombstone !== -1 ? firstTombstone : index;

  if (isOccupiedSlot(arr[target])) {
    resetHighlights(arr);
    yield {
      arrayState: cloneArray(arr),
      message: `Hash Table is Full! Cannot insert key ${key}.`,
      codeLine: 15,
    };
    return;
  }

  arr[target].state = 'SELECTED';
  yield {
    arrayState: cloneArray(arr),
    message:
      firstTombstone !== -1
        ? `Reusing first tombstone slot at index ${target}.`
        : `Selected empty slot at index ${target}.`,
    codeLine: 13,
  };

  arr[target].value = value;
  arr[target].auxiliary = { key, isTombstone: false };
  arr[target].state = 'FOUND';
  yield {
    arrayState: cloneArray(arr),
    message: `Inserted (${key}, ${value}) at index ${target}.`,
    codeLine: 16,
  };

  resetHighlights(arr);
  yield {
    arrayState: cloneArray(arr),
    message: `Done: Inserted (${key}, ${value}) at index ${target}.`,
    codeLine: 16,
  };
}

export function* generateHashSearch(
  currentArray: ArrayNode[],
  key: number,
  capacity: number
): Generator<DSAnimationStep> {
  const arr = cloneArray(currentArray);
  resetHighlights(arr);

  if (!Number.isSafeInteger(capacity) || capacity <= 0 || arr.length < capacity) {
    yield {
      arrayState: cloneArray(arr),
      message: 'Invalid Hash Table capacity.',
    };
    return;
  }
  if (!Number.isSafeInteger(key)) {
    yield {
      arrayState: cloneArray(arr),
      message: 'Invalid key: must be a safe integer.',
    };
    return;
  }

  let index = hash(key, capacity);

  yield {
    arrayState: cloneArray(arr),
    message: `Hashing key ${key}: ((${key} % ${capacity}) + ${capacity}) % ${capacity} = ${index}`,
    codeLine: 2,
  };

  for (let step = 0; step < capacity; step++) {
    arr[index].state = 'ACCESS';

    if (isEmptySlot(arr[index])) {
      yield {
        arrayState: cloneArray(arr),
        message: `Index ${index} is EMPTY — key ${key} cannot exist further.`,
        codeLine: 4,
      };
      arr[index].state = baseState(arr[index]);
      yield {
        arrayState: cloneArray(arr),
        message: `Stopping probe early at empty slot ${index}.`,
        codeLine: 5,
      };
      break;
    }

    if (!isTombstoneSlot(arr[index]) && arr[index].auxiliary?.key === key) {
      yield {
        arrayState: cloneArray(arr),
        message: `Checking index ${index}: key ${key} matches!`,
        codeLine: 6,
      };
      const foundValue = arr[index].value;
      arr[index].state = 'FOUND';
      yield {
        arrayState: cloneArray(arr),
        message: `Found key ${key} with value ${foundValue} at index ${index}.`,
        codeLine: 7,
      };
      resetHighlights(arr);
      yield {
        arrayState: cloneArray(arr),
        message: `Search complete: Key ${key} -> Value ${foundValue} (index ${index}).`,
        codeLine: 7,
      };
      return;
    }

    const detail = isTombstoneSlot(arr[index])
      ? `Index ${index} is TOMBSTONE — preserving marker and continuing probe.`
      : `Index ${index} holds key ${arr[index].auxiliary?.key} != ${key}.`;

    yield {
      arrayState: cloneArray(arr),
      message: detail,
      codeLine: 6,
    };

    arr[index].state = baseState(arr[index]);
    index = (index + 1) % capacity;

    if (step < capacity - 1) {
      yield {
        arrayState: cloneArray(arr),
        message: `Probing next index: ${index}.`,
        codeLine: 8,
      };
    }
  }

  resetHighlights(arr);
  yield {
    arrayState: cloneArray(arr),
    message: `Key ${key} not found in Hash Table.`,
    codeLine: 9,
  };
}

export function* generateHashDelete(
  currentArray: ArrayNode[],
  key: number,
  capacity: number
): Generator<DSAnimationStep> {
  const arr = cloneArray(currentArray);
  resetHighlights(arr);

  if (!Number.isSafeInteger(capacity) || capacity <= 0 || arr.length < capacity) {
    yield {
      arrayState: cloneArray(arr),
      message: 'Invalid Hash Table capacity.',
    };
    return;
  }
  if (!Number.isSafeInteger(key)) {
    yield {
      arrayState: cloneArray(arr),
      message: 'Invalid key: must be a safe integer.',
    };
    return;
  }

  let index = hash(key, capacity);

  yield {
    arrayState: cloneArray(arr),
    message: `Hashing key ${key}: ((${key} % ${capacity}) + ${capacity}) % ${capacity} = ${index}`,
    codeLine: 2,
  };

  for (let step = 0; step < capacity; step++) {
    arr[index].state = 'ACCESS';

    if (isEmptySlot(arr[index])) {
      yield {
        arrayState: cloneArray(arr),
        message: `Index ${index} is EMPTY — key ${key} is not in Hash Table.`,
        codeLine: 4,
      };
      arr[index].state = baseState(arr[index]);
      yield {
        arrayState: cloneArray(arr),
        message: `Stopping probe early at empty slot ${index}.`,
        codeLine: 5,
      };
      break;
    }

    if (!isTombstoneSlot(arr[index]) && arr[index].auxiliary?.key === key) {
      yield {
        arrayState: cloneArray(arr),
        message: `Found key ${key} at index ${index} — preparing to mark as TOMBSTONE.`,
        codeLine: 6,
      };
      arr[index].value = null;
      arr[index].auxiliary = { key: null, isTombstone: true };
      arr[index].state = 'DELETED';
      yield {
        arrayState: cloneArray(arr),
        message: `Deleted key ${key}. Slot ${index} marked as TOMBSTONE (DEL).`,
        codeLine: 7,
      };
      resetHighlights(arr);
      yield {
        arrayState: cloneArray(arr),
        message: `Delete complete: Key ${key} removed from index ${index}.`,
        codeLine: 8,
      };
      return;
    }

    const detail = isTombstoneSlot(arr[index])
      ? `Index ${index} is TOMBSTONE — preserving marker and continuing probe.`
      : `Index ${index} holds key ${arr[index].auxiliary?.key} != ${key}.`;

    yield {
      arrayState: cloneArray(arr),
      message: detail,
      codeLine: 6,
    };

    arr[index].state = baseState(arr[index]);
    index = (index + 1) % capacity;

    if (step < capacity - 1) {
      yield {
        arrayState: cloneArray(arr),
        message: `Probing next index: ${index}.`,
        codeLine: 9,
      };
    }
  }

  resetHighlights(arr);
  yield {
    arrayState: cloneArray(arr),
    message: `Key ${key} not found to delete.`,
    codeLine: 10,
  };
}
