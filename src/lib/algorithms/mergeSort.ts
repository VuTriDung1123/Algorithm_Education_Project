import { AnimationStep } from './types';

interface SortCounts {
  comparisons: number;
  writes: number;
}

function* merge(
  arr: number[],
  left: number,
  mid: number,
  right: number,
  sortedIndices: number[],
  counts: SortCounts
): Generator<AnimationStep> {
  const n1 = mid - left + 1;
  const n2 = right - mid;

  const L = arr.slice(left, mid + 1);
  const R = arr.slice(mid + 1, right + 1);

  let i = 0;
  let j = 0;
  let k = left;

  yield {
    type: 'MERGE',
    indices: [left, right],
    arrayState: [...arr],
    sortedIndices: [...sortedIndices],
    message: `Merge range [${left}...${mid}] and [${mid + 1}...${right}].`,
    variables: { left, right, mid, i, j, k },
    counts: { comparisons: counts.comparisons, swaps: counts.writes },
  };

  while (i < n1 && j < n2) {
    counts.comparisons++;
    yield {
      type: 'COMPARE',
      indices: [k, mid + 1 + j],
      arrayState: [...arr],
      sortedIndices: [...sortedIndices],
      message: `Compare: Left(${L[i]}) vs Right(${R[j]}).`,
      variables: { left, mid, right, i, j, k, compareVal1: L[i], compareVal2: R[j] },
      counts: { comparisons: counts.comparisons, swaps: counts.writes },
    };

    if (L[i] <= R[j]) {
      arr[k] = L[i];
      counts.writes++;
      yield {
        type: 'OVERWRITE',
        indices: [k],
        arrayState: [...arr],
        sortedIndices: [...sortedIndices],
        message: `Take Left(${L[i]}) -> Position ${k}.`,
        variables: { left, mid, right, i, j, k, overwriteVal: L[i] },
        counts: { comparisons: counts.comparisons, swaps: counts.writes },
      };
      i++;
    } else {
      arr[k] = R[j];
      counts.writes++;
      yield {
        type: 'OVERWRITE',
        indices: [k],
        arrayState: [...arr],
        sortedIndices: [...sortedIndices],
        message: `Take Right(${R[j]}) -> Position ${k}.`,
        variables: { left, mid, right, i, j, k, overwriteVal: R[j] },
        counts: { comparisons: counts.comparisons, swaps: counts.writes },
      };
      j++;
    }
    k++;
  }

  while (i < n1) {
    arr[k] = L[i];
    counts.writes++;
    yield {
      type: 'OVERWRITE',
      indices: [k],
      arrayState: [...arr],
      sortedIndices: [...sortedIndices],
      message: `Take remaining Left(${L[i]}) -> Position ${k}.`,
      variables: { left, mid, right, i, j, k, overwriteVal: L[i] },
      counts: { comparisons: counts.comparisons, swaps: counts.writes },
    };
    i++;
    k++;
  }

  while (j < n2) {
    arr[k] = R[j];
    counts.writes++;
    yield {
      type: 'OVERWRITE',
      indices: [k],
      arrayState: [...arr],
      sortedIndices: [...sortedIndices],
      message: `Take remaining Right(${R[j]}) -> Position ${k}.`,
      variables: { left, mid, right, i, j, k, overwriteVal: R[j] },
      counts: { comparisons: counts.comparisons, swaps: counts.writes },
    };
    j++;
    k++;
  }
}

function* mergeSortHelper(
  arr: number[],
  left: number,
  right: number,
  sortedIndices: number[],
  counts: SortCounts
): Generator<AnimationStep> {
  if (left >= right) return;

  const mid = Math.floor((left + right) / 2);

  yield {
    type: 'DIVIDE',
    indices: [left, mid],
    arrayState: [...arr],
    sortedIndices: [...sortedIndices],
    message: `Divide: Process left side [${left}...${mid}].`,
    variables: { left, right, mid },
    counts: { comparisons: counts.comparisons, swaps: counts.writes },
  };
  yield* mergeSortHelper(arr, left, mid, sortedIndices, counts);

  yield {
    type: 'DIVIDE',
    indices: [mid + 1, right],
    arrayState: [...arr],
    sortedIndices: [...sortedIndices],
    message: `Divide: Process right side [${mid + 1}...${right}].`,
    variables: { left, right, mid },
    counts: { comparisons: counts.comparisons, swaps: counts.writes },
  };
  yield* mergeSortHelper(arr, mid + 1, right, sortedIndices, counts);

  yield* merge(arr, left, mid, right, sortedIndices, counts);
}

export function generateMergeSortTimeline(initialArray: number[]): AnimationStep[] {
  const arr = [...initialArray];
  const counts: SortCounts = { comparisons: 0, writes: 0 };
  const timeline: AnimationStep[] = [];

  timeline.push({
    type: 'INIT',
    indices: [],
    arrayState: [...initialArray],
    sortedIndices: [],
    message: 'Ready to start Merge Sort...',
    variables: {},
    counts: { comparisons: 0, swaps: 0 },
  });

  if (arr.length > 1) {
    for (const step of mergeSortHelper(arr, 0, arr.length - 1, [], counts)) {
      timeline.push(step);
    }
  }

  timeline.push({
    type: 'SORTED',
    indices: [],
    arrayState: [...arr],
    sortedIndices: Array.from({ length: arr.length }, (_, i) => i),
    message: 'Merge Sort Completed!',
    variables: {},
    counts: { comparisons: counts.comparisons, swaps: counts.writes },
  });

  return timeline;
}
