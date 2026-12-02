import { AnimationStep } from './types';

interface SortCounts {
  comparisons: number;
  swaps: number;
}

function* partition(
  arr: number[],
  low: number,
  high: number,
  sortedIndices: number[],
  counts: SortCounts
): Generator<AnimationStep, number> {
  const pivot = arr[high];
  let i = low - 1;

  yield {
    type: 'PIVOT',
    indices: [high],
    arrayState: [...arr],
    sortedIndices: [...sortedIndices],
    message: `Partition [${low}...${high}]: Pick ${pivot} (at index ${high}) as PIVOT.`,
    variables: { left: low, right: high, pivotIdx: high, i, j: low },
    counts: { comparisons: counts.comparisons, swaps: counts.swaps },
  };

  for (let j = low; j < high; j++) {
    counts.comparisons++;

    yield {
      type: 'COMPARE',
      indices: [j, high],
      arrayState: [...arr],
      sortedIndices: [...sortedIndices],
      message: `Compare: Is ${arr[j]} < Pivot (${pivot})?`,
      variables: { left: low, right: high, pivotIdx: high, i, j, compareVal1: arr[j], compareVal2: pivot },
      counts: { comparisons: counts.comparisons, swaps: counts.swaps },
    };

    if (arr[j] < pivot) {
      i++;
      const movedVal = arr[j];
      const displacedVal = arr[i];
      arr[i] = movedVal;
      arr[j] = displacedVal;
      counts.swaps++;

      yield {
        type: 'SWAP',
        indices: [i, j],
        arrayState: [...arr],
        sortedIndices: [...sortedIndices],
        message: `Yes! ${movedVal} < ${pivot}. Move it to left partition (Swap index ${i} & ${j}).`,
        variables: { left: low, right: high, pivotIdx: high, i, j },
        counts: { comparisons: counts.comparisons, swaps: counts.swaps },
      };
    }
  }

  const temp = arr[i + 1];
  arr[i + 1] = arr[high];
  arr[high] = temp;
  counts.swaps++;

  yield {
    type: 'SWAP',
    indices: [i + 1, high],
    arrayState: [...arr],
    sortedIndices: [...sortedIndices],
    message: `Partition done. Move Pivot (${pivot}) to correct position ${i + 1}.`,
    variables: { left: low, right: high, pivotIdx: i + 1, i: i + 1 },
    counts: { comparisons: counts.comparisons, swaps: counts.swaps },
  };

  return i + 1;
}

function* quickSortHelper(
  arr: number[],
  low: number,
  high: number,
  sortedIndices: number[],
  counts: SortCounts
): Generator<AnimationStep> {
  if (low < high) {
    const pi = yield* partition(arr, low, high, sortedIndices, counts);
    sortedIndices.push(pi);

    yield* quickSortHelper(arr, low, pi - 1, sortedIndices, counts);
    yield* quickSortHelper(arr, pi + 1, high, sortedIndices, counts);
  } else if (low === high) {
    sortedIndices.push(low);
    yield {
      type: 'SORTED',
      indices: [low],
      arrayState: [...arr],
      sortedIndices: [...sortedIndices],
      message: `Element at ${low} is sorted (single element).`,
      variables: { left: low, right: high },
      counts: { comparisons: counts.comparisons, swaps: counts.swaps },
    };
  }
}

export function generateQuickSortTimeline(initialArray: number[]): AnimationStep[] {
  const arr = [...initialArray];
  const counts: SortCounts = { comparisons: 0, swaps: 0 };
  const timeline: AnimationStep[] = [];

  timeline.push({
    type: 'INIT',
    indices: [],
    arrayState: [...initialArray],
    sortedIndices: [],
    message: 'Ready to start Quick Sort...',
    variables: arr.length > 0 ? { left: 0, right: arr.length - 1 } : {},
    counts: { comparisons: 0, swaps: 0 },
  });

  if (arr.length > 0) {
    for (const step of quickSortHelper(arr, 0, arr.length - 1, [], counts)) {
      timeline.push(step);
    }
  }

  timeline.push({
    type: 'SORTED',
    indices: [],
    arrayState: [...arr],
    sortedIndices: Array.from({ length: arr.length }, (_, i) => i),
    message: 'Quick Sort Completed!',
    variables: {},
    counts: { comparisons: counts.comparisons, swaps: counts.swaps },
  });

  return timeline;
}
