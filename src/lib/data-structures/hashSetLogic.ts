import type { ArrayNode, DSAnimationStep, MemoryState } from './types';

const generateId = (): string => Math.random().toString(36).slice(2, 11);
const START_ADDRESS = 0x7000;

const hash = (val: number, cap: number): number => ((Math.trunc(val) % cap) + cap) % cap;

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

export const createEmptyHashSet = (capacity: number): ArrayNode[] => {
  const safeCapacity = Number.isSafeInteger(capacity) && capacity > 0 ? capacity : 7;
  return Array.from({ length: safeCapacity }, (_, i) => ({
    id: `snode-${i}-${generateId()}`,
    index: i,
    value: null,
    address: `0x${(START_ADDRESS + i * 4).toString(16).toUpperCase()}`,
    state: 'DEFAULT',
    isVisible: true,
    auxiliary: { isTombstone: false },
  }));
};

export function* generateHashSetAdd(
  currentArray: ArrayNode[],
  val: number,
  capacity: number
): Generator<DSAnimationStep> {
  const arr = cloneArray(currentArray);
  resetHighlights(arr);

  if (!Number.isSafeInteger(capacity) || capacity <= 0 || arr.length < capacity) {
    yield {
      arrayState: cloneArray(arr),
      message: 'Invalid Hash Set capacity.',
    };
    return;
  }
  if (!Number.isSafeInteger(val)) {
    yield {
      arrayState: cloneArray(arr),
      message: 'Invalid value: must be a safe integer.',
    };
    return;
  }

  let index = hash(val, capacity);
  let firstTombstone = -1;

  yield {
    arrayState: cloneArray(arr),
    message: `Hashing value ${val}: ((${val} % ${capacity}) + ${capacity}) % ${capacity} = ${index}`,
    codeLine: 2,
  };

  for (let step = 0; step < capacity; step++) {
    if (isEmptySlot(arr[index])) {
      arr[index].state = 'ACCESS';
      yield {
        arrayState: cloneArray(arr),
        message: `Slot ${index} is EMPTY — stopping probe.`,
        codeLine: 5,
      };
      arr[index].state = baseState(arr[index]);
      yield {
        arrayState: cloneArray(arr),
        message: `No duplicate found before empty boundary at index ${index}.`,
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
          message: `Slot ${index} is TOMBSTONE — saving as reusable slot, continuing probe to check duplicates.`,
          codeLine: 8,
        };
      } else {
        yield {
          arrayState: cloneArray(arr),
          message: `Slot ${index} is TOMBSTONE — skipping and continuing probe.`,
          codeLine: 7,
        };
      }
      arr[index].state = baseState(arr[index]);
    } else if (arr[index].value === val) {
      arr[index].state = 'FOUND';
      yield {
        arrayState: cloneArray(arr),
        message: `Element ${val} already exists at index ${index}!`,
        codeLine: 9,
      };
      resetHighlights(arr);
      yield {
        arrayState: cloneArray(arr),
        message: `Element ${val} already exists in Set (ignored).`,
        codeLine: 10,
      };
      return;
    } else {
      arr[index].state = 'ACCESS';
      yield {
        arrayState: cloneArray(arr),
        message: `Collision at index ${index} (occupied by ${arr[index].value}).`,
        codeLine: 4,
      };
      arr[index].state = baseState(arr[index]);
    }

    index = (index + 1) % capacity;
    if (step < capacity - 1) {
      yield {
        arrayState: cloneArray(arr),
        message: `Probing next index: ${index}.`,
        codeLine: 11,
      };
    }
  }

  const target = firstTombstone !== -1 ? firstTombstone : index;

  if (isOccupiedSlot(arr[target])) {
    resetHighlights(arr);
    yield {
      arrayState: cloneArray(arr),
      message: `Hash Set is Full! Cannot add element ${val}.`,
      codeLine: 14,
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
    codeLine: 12,
  };

  arr[target].value = val;
  arr[target].auxiliary = { isTombstone: false };
  arr[target].state = 'FOUND';
  yield {
    arrayState: cloneArray(arr),
    message: `Added element ${val} at index ${target}.`,
    codeLine: 15,
  };

  resetHighlights(arr);
  yield {
    arrayState: cloneArray(arr),
    message: `Done: Added ${val} to Hash Set at index ${target}.`,
    codeLine: 16,
  };
}

export function* generateHashSetContains(
  currentArray: ArrayNode[],
  val: number,
  capacity: number
): Generator<DSAnimationStep> {
  const arr = cloneArray(currentArray);
  resetHighlights(arr);

  if (!Number.isSafeInteger(capacity) || capacity <= 0 || arr.length < capacity) {
    yield {
      arrayState: cloneArray(arr),
      message: 'Invalid Hash Set capacity.',
    };
    return;
  }
  if (!Number.isSafeInteger(val)) {
    yield {
      arrayState: cloneArray(arr),
      message: 'Invalid value: must be a safe integer.',
    };
    return;
  }

  let index = hash(val, capacity);

  yield {
    arrayState: cloneArray(arr),
    message: `Hashing value ${val}: ((${val} % ${capacity}) + ${capacity}) % ${capacity} = ${index}`,
    codeLine: 2,
  };

  for (let step = 0; step < capacity; step++) {
    arr[index].state = 'ACCESS';

    if (isEmptySlot(arr[index])) {
      yield {
        arrayState: cloneArray(arr),
        message: `Slot ${index} is EMPTY — element ${val} cannot exist further.`,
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

    if (!isTombstoneSlot(arr[index]) && arr[index].value === val) {
      yield {
        arrayState: cloneArray(arr),
        message: `Checking slot ${index}: value ${val} matches!`,
        codeLine: 6,
      };
      arr[index].state = 'FOUND';
      yield {
        arrayState: cloneArray(arr),
        message: `contains(${val}) = true (found at index ${index}).`,
        codeLine: 7,
      };
      resetHighlights(arr);
      yield {
        arrayState: cloneArray(arr),
        message: `Contains complete: Element ${val} is in Set (index ${index}).`,
        codeLine: 7,
      };
      return;
    }

    const detail = isTombstoneSlot(arr[index])
      ? `Slot ${index} is TOMBSTONE — preserving marker and continuing probe.`
      : `Slot ${index} holds ${arr[index].value} != ${val}.`;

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
    message: `contains(${val}) = false — element ${val} not found in Set.`,
    codeLine: 9,
  };
}

export function* generateHashSetRemove(
  currentArray: ArrayNode[],
  val: number,
  capacity: number
): Generator<DSAnimationStep> {
  const arr = cloneArray(currentArray);
  resetHighlights(arr);

  if (!Number.isSafeInteger(capacity) || capacity <= 0 || arr.length < capacity) {
    yield {
      arrayState: cloneArray(arr),
      message: 'Invalid Hash Set capacity.',
    };
    return;
  }
  if (!Number.isSafeInteger(val)) {
    yield {
      arrayState: cloneArray(arr),
      message: 'Invalid value: must be a safe integer.',
    };
    return;
  }

  let index = hash(val, capacity);

  yield {
    arrayState: cloneArray(arr),
    message: `Hashing value ${val}: ((${val} % ${capacity}) + ${capacity}) % ${capacity} = ${index}`,
    codeLine: 2,
  };

  for (let step = 0; step < capacity; step++) {
    arr[index].state = 'ACCESS';

    if (isEmptySlot(arr[index])) {
      yield {
        arrayState: cloneArray(arr),
        message: `Slot ${index} is EMPTY — element ${val} is not in Set.`,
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

    if (!isTombstoneSlot(arr[index]) && arr[index].value === val) {
      yield {
        arrayState: cloneArray(arr),
        message: `Found element ${val} at index ${index} — marking slot as TOMBSTONE.`,
        codeLine: 6,
      };
      arr[index].value = null;
      arr[index].auxiliary = { isTombstone: true };
      arr[index].state = 'DELETED';
      yield {
        arrayState: cloneArray(arr),
        message: `Removed element ${val}. Slot ${index} marked as TOMBSTONE (DEL).`,
        codeLine: 7,
      };
      resetHighlights(arr);
      yield {
        arrayState: cloneArray(arr),
        message: `Remove complete: Element ${val} removed from index ${index}.`,
        codeLine: 8,
      };
      return;
    }

    const detail = isTombstoneSlot(arr[index])
      ? `Slot ${index} is TOMBSTONE — preserving marker and continuing probe.`
      : `Slot ${index} holds ${arr[index].value} != ${val}.`;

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
    message: `Element ${val} not found in Set to remove.`,
    codeLine: 10,
  };
}
