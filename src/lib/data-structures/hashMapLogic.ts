import type { ArrayNode, DSAnimationStep, MemoryState } from './types';

const generateId = (): string => Math.random().toString(36).slice(2, 11);
const START_ADDRESS = 0x6000;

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

export const createEmptyHashMap = (capacity: number): ArrayNode[] => {
  const safeCapacity = Number.isSafeInteger(capacity) && capacity > 0 ? capacity : 7;
  return Array.from({ length: safeCapacity }, (_, i) => ({
    id: `mnode-${i}-${generateId()}`,
    index: i,
    value: null,
    address: `0x${(START_ADDRESS + i * 4).toString(16).toUpperCase()}`,
    state: 'DEFAULT',
    isVisible: true,
    auxiliary: { key: null, isTombstone: false },
  }));
};

export function* generateHashMapPut(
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
      message: 'Invalid Hash Map capacity.',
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
        message: `Bucket ${index} is EMPTY — stopping probe.`,
        codeLine: 5,
      };
      arr[index].state = baseState(arr[index]);
      yield {
        arrayState: cloneArray(arr),
        message: `Reached empty boundary at bucket ${index}.`,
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
          message: `Bucket ${index} is TOMBSTONE — saving for reuse, continuing probe to ensure unique key.`,
          codeLine: 8,
        };
      } else {
        yield {
          arrayState: cloneArray(arr),
          message: `Bucket ${index} is TOMBSTONE — skipping and continuing probe.`,
          codeLine: 7,
        };
      }
      arr[index].state = baseState(arr[index]);
    } else if (arr[index].auxiliary?.key === key) {
      arr[index].state = 'SELECTED';
      yield {
        arrayState: cloneArray(arr),
        message: `Key ${key} already mapped at bucket ${index} — overwriting value.`,
        codeLine: 9,
      };
      arr[index].value = value;
      arr[index].auxiliary = { key, isTombstone: false };
      arr[index].state = 'FOUND';
      yield {
        arrayState: cloneArray(arr),
        message: `Updated mapping ${key} -> ${value} at bucket ${index}.`,
        codeLine: 10,
      };
      resetHighlights(arr);
      yield {
        arrayState: cloneArray(arr),
        message: `Done: Updated mapping ${key} -> ${value} at bucket ${index}.`,
        codeLine: 11,
      };
      return;
    } else {
      arr[index].state = 'ACCESS';
      yield {
        arrayState: cloneArray(arr),
        message: `Collision at bucket ${index} (occupied by key ${arr[index].auxiliary?.key}).`,
        codeLine: 4,
      };
      arr[index].state = baseState(arr[index]);
    }

    index = (index + 1) % capacity;
    if (step < capacity - 1) {
      yield {
        arrayState: cloneArray(arr),
        message: `Probing next bucket: ${index}.`,
        codeLine: 12,
      };
    }
  }

  const target = firstTombstone !== -1 ? firstTombstone : index;

  if (isOccupiedSlot(arr[target])) {
    resetHighlights(arr);
    yield {
      arrayState: cloneArray(arr),
      message: `Hash Map is Full! Cannot put key ${key}.`,
      codeLine: 15,
    };
    return;
  }

  arr[target].state = 'SELECTED';
  yield {
    arrayState: cloneArray(arr),
    message:
      firstTombstone !== -1
        ? `Reusing first tombstone at bucket ${target}.`
        : `Selected empty bucket ${target}.`,
    codeLine: 13,
  };

  arr[target].value = value;
  arr[target].auxiliary = { key, isTombstone: false };
  arr[target].state = 'FOUND';
  yield {
    arrayState: cloneArray(arr),
    message: `Put mapping ${key} -> ${value} at bucket ${target}.`,
    codeLine: 16,
  };

  resetHighlights(arr);
  yield {
    arrayState: cloneArray(arr),
    message: `Done: Put mapping ${key} -> ${value} at bucket ${target}.`,
    codeLine: 16,
  };
}

export function* generateHashMapGet(
  currentArray: ArrayNode[],
  key: number,
  capacity: number
): Generator<DSAnimationStep> {
  const arr = cloneArray(currentArray);
  resetHighlights(arr);

  if (!Number.isSafeInteger(capacity) || capacity <= 0 || arr.length < capacity) {
    yield {
      arrayState: cloneArray(arr),
      message: 'Invalid Hash Map capacity.',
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
        message: `Bucket ${index} is EMPTY — key ${key} is not in Hash Map.`,
        codeLine: 4,
      };
      arr[index].state = baseState(arr[index]);
      yield {
        arrayState: cloneArray(arr),
        message: `Stopping lookup early at empty bucket ${index}.`,
        codeLine: 5,
      };
      break;
    }

    if (!isTombstoneSlot(arr[index]) && arr[index].auxiliary?.key === key) {
      yield {
        arrayState: cloneArray(arr),
        message: `Checking bucket ${index}: key ${key} matches!`,
        codeLine: 6,
      };
      const foundValue = arr[index].value;
      arr[index].state = 'FOUND';
      yield {
        arrayState: cloneArray(arr),
        message: `get(${key}) = ${foundValue} (found at bucket ${index}).`,
        codeLine: 7,
      };
      resetHighlights(arr);
      yield {
        arrayState: cloneArray(arr),
        message: `Lookup complete: get(${key}) -> ${foundValue} (bucket ${index}).`,
        codeLine: 7,
      };
      return;
    }

    const detail = isTombstoneSlot(arr[index])
      ? `Bucket ${index} is TOMBSTONE — preserving marker and continuing probe.`
      : `Bucket ${index} holds key ${arr[index].auxiliary?.key} != ${key}.`;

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
        message: `Probing next bucket: ${index}.`,
        codeLine: 8,
      };
    }
  }

  resetHighlights(arr);
  yield {
    arrayState: cloneArray(arr),
    message: `get(${key}) = undefined — key not found in Hash Map.`,
    codeLine: 9,
  };
}

export function* generateHashMapRemove(
  currentArray: ArrayNode[],
  key: number,
  capacity: number
): Generator<DSAnimationStep> {
  const arr = cloneArray(currentArray);
  resetHighlights(arr);

  if (!Number.isSafeInteger(capacity) || capacity <= 0 || arr.length < capacity) {
    yield {
      arrayState: cloneArray(arr),
      message: 'Invalid Hash Map capacity.',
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
        message: `Bucket ${index} is EMPTY — key ${key} is not in Hash Map.`,
        codeLine: 4,
      };
      arr[index].state = baseState(arr[index]);
      yield {
        arrayState: cloneArray(arr),
        message: `Stopping probe early at empty bucket ${index}.`,
        codeLine: 5,
      };
      break;
    }

    if (!isTombstoneSlot(arr[index]) && arr[index].auxiliary?.key === key) {
      yield {
        arrayState: cloneArray(arr),
        message: `Found key ${key} at bucket ${index} — marking as TOMBSTONE.`,
        codeLine: 6,
      };
      arr[index].value = null;
      arr[index].auxiliary = { key: null, isTombstone: true };
      arr[index].state = 'DELETED';
      yield {
        arrayState: cloneArray(arr),
        message: `Removed key ${key}. Bucket ${index} marked as TOMBSTONE (DEL).`,
        codeLine: 7,
      };
      resetHighlights(arr);
      yield {
        arrayState: cloneArray(arr),
        message: `Remove complete: Key ${key} removed from bucket ${index}.`,
        codeLine: 8,
      };
      return;
    }

    const detail = isTombstoneSlot(arr[index])
      ? `Bucket ${index} is TOMBSTONE — preserving marker and continuing probe.`
      : `Bucket ${index} holds key ${arr[index].auxiliary?.key} != ${key}.`;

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
        message: `Probing next bucket: ${index}.`,
        codeLine: 9,
      };
    }
  }

  resetHighlights(arr);
  yield {
    arrayState: cloneArray(arr),
    message: `Key ${key} not found to remove.`,
    codeLine: 10,
  };
}
