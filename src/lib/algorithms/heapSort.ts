import { AnimationStep } from './types';

interface SortCounts {
  comparisons: number;
  swaps: number;
}

function* heapify(
  arr: number[],
  n: number,
  i: number,
  sortedIndices: number[],
  counts: SortCounts
): Generator<AnimationStep> {
  let largest = i;
  const left = 2 * i + 1;
  const right = 2 * i + 2;

  if (left < n) {
    counts.comparisons++;
    yield {
      type: 'COMPARE',
      indices: [left, largest],
      arrayState: [...arr],
      sortedIndices: [...sortedIndices],
      message: `Heapify: Compare Current Max(${arr[largest]}) vs Left Child(${arr[left]}).`,
      variables: { heapSize: n, parent: largest, child: left, compareVal1: arr[largest], compareVal2: arr[left] },
      counts: { comparisons: counts.comparisons, swaps: counts.swaps },
    };

    if (arr[left] > arr[largest]) {
      largest = left;
    }
  }

  if (right < n) {
    counts.comparisons++;
    yield {
      type: 'COMPARE',
      indices: [right, largest],
      arrayState: [...arr],
      sortedIndices: [...sortedIndices],
      message: `Heapify: Compare Current Max(${arr[largest]}) vs Right Child(${arr[right]}).`,
      variables: { heapSize: n, parent: largest, child: right, compareVal1: arr[largest], compareVal2: arr[right] },
      counts: { comparisons: counts.comparisons, swaps: counts.swaps },
    };

    if (arr[right] > arr[largest]) {
      largest = right;
    }
  }

  if (largest !== i) {
    const temp = arr[i];
    arr[i] = arr[largest];
    arr[largest] = temp;
    counts.swaps++;

    yield {
      type: 'SWAP',
      indices: [i, largest],
      arrayState: [...arr],
      sortedIndices: [...sortedIndices],
      message: `Swap Parent(${temp}) with larger Child(${arr[i]}).`,
      variables: { heapSize: n, parent: i, child: largest, isRootExtract: false },
      counts: { comparisons: counts.comparisons, swaps: counts.swaps },
    };

    yield* heapify(arr, n, largest, sortedIndices, counts);
  }
}

function* heapSortGenerator(array: number[]): Generator<AnimationStep> {
  const arr = [...array];
  const n = arr.length;
  const sortedIndices: number[] = [];
  const counts: SortCounts = { comparisons: 0, swaps: 0 };

  if (n === 0) {
    yield {
      type: 'SORTED',
      indices: [],
      arrayState: [],
      sortedIndices: [],
      message: 'Array is empty. Nothing to sort.',
      variables: { heapSize: 0 },
      counts: { comparisons: 0, swaps: 0 },
    };
    return;
  }

  yield {
    type: 'INIT',
    indices: [],
    arrayState: [...arr],
    sortedIndices: [],
    message: 'Phase 1: Build Max Heap (Rearrange array).',
    variables: { heapSize: n },
    counts: { comparisons: counts.comparisons, swaps: counts.swaps },
  };

  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    yield* heapify(arr, n, i, sortedIndices, counts);
  }

  yield {
    type: 'INIT',
    indices: [],
    arrayState: [...arr],
    sortedIndices: [],
    message: 'Max Heap built! The root (index 0) is now the largest element.',
    variables: { heapSize: n },
    counts: { comparisons: counts.comparisons, swaps: counts.swaps },
  };

  for (let i = n - 1; i > 0; i--) {
    const temp = arr[0];
    arr[0] = arr[i];
    arr[i] = temp;
    counts.swaps++;

    sortedIndices.push(i);

    yield {
      type: 'SWAP',
      indices: [0, i],
      arrayState: [...arr],
      sortedIndices: [...sortedIndices],
      message: `Extract Max: Move root (${temp}) to sorted position ${i}.`,
      variables: { heapSize: i, parent: 0, child: i, isRootExtract: true },
      counts: { comparisons: counts.comparisons, swaps: counts.swaps },
    };

    yield* heapify(arr, i, 0, sortedIndices, counts);
  }

  sortedIndices.push(0);

  yield {
    type: 'SORTED',
    indices: [],
    arrayState: [...arr],
    sortedIndices: Array.from({ length: n }, (_, k) => k),
    message: 'Heap Sort Completed!',
    variables: { heapSize: 0 },
    counts: { comparisons: counts.comparisons, swaps: counts.swaps },
  };
}

export function generateHeapSortTimeline(initialArray: number[]): AnimationStep[] {
  const generator = heapSortGenerator(initialArray);
  const timeline: AnimationStep[] = [];

  timeline.push({
    type: 'INIT',
    indices: [],
    arrayState: [...initialArray],
    sortedIndices: [],
    message: 'Ready to start Heap Sort...',
    variables: { heapSize: initialArray.length },
    counts: { comparisons: 0, swaps: 0 },
  });

  for (const step of generator) {
    timeline.push(step);
  }

  return timeline;
}
