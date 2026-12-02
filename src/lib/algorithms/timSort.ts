import { AnimationStep } from './types';

const MIN_MERGE = 4;

interface SortCounts {
  comparisons: number;
  writes: number;
}

function* insertionSort(
  arr: number[],
  left: number,
  right: number,
  sortedIndices: number[],
  counts: SortCounts
): Generator<AnimationStep> {
  for (let i = left + 1; i <= right; i++) {
    const key = arr[i];
    let j = i - 1;

    yield {
      type: 'INIT',
      indices: [i],
      arrayState: [...arr],
      sortedIndices: [...sortedIndices],
      message: `Run [${left}-${right}]: Pick ${key} as Key for Insertion.`,
      variables: { i, j, keyVal: key, keyIdx: i, runStart: left, runEnd: right, phase: 'INSERTION' },
      counts: { comparisons: counts.comparisons, swaps: counts.writes },
    };

    while (j >= left) {
      counts.comparisons++;
      yield {
        type: 'COMPARE',
        indices: [j, j + 1],
        arrayState: [...arr],
        sortedIndices: [...sortedIndices],
        message: `Compare: ${arr[j]} > Key (${key})?`,
        variables: {
          i,
          j,
          keyVal: key,
          keyIdx: j + 1,
          compareVal1: arr[j],
          compareVal2: key,
          runStart: left,
          runEnd: right,
          phase: 'INSERTION',
        },
        counts: { comparisons: counts.comparisons, swaps: counts.writes },
      };

      if (arr[j] > key) {
        arr[j + 1] = arr[j];
        counts.writes++;
        yield {
          type: 'SHIFT',
          indices: [j, j + 1],
          arrayState: [...arr],
          sortedIndices: [...sortedIndices],
          message: `Yes. Shift ${arr[j]} to right.`,
          variables: {
            i,
            j,
            keyVal: key,
            keyIdx: j,
            compareVal1: arr[j],
            compareVal2: key,
            runStart: left,
            runEnd: right,
            phase: 'INSERTION',
          },
          counts: { comparisons: counts.comparisons, swaps: counts.writes },
        };
        j--;
      } else {
        break;
      }
    }

    arr[j + 1] = key;
    counts.writes++;
    yield {
      type: 'INSERT',
      indices: [j + 1],
      arrayState: [...arr],
      sortedIndices: [...sortedIndices],
      message: `Insert Key (${key}) at position ${j + 1}.`,
      variables: { i, j: -1, keyVal: key, keyIdx: j + 1, runStart: left, runEnd: right, phase: 'INSERTION' },
      counts: { comparisons: counts.comparisons, swaps: counts.writes },
    };
  }
}

function* merge(
  arr: number[],
  l: number,
  m: number,
  r: number,
  sortedIndices: number[],
  counts: SortCounts
): Generator<AnimationStep> {
  const len1 = m - l + 1;
  const len2 = r - m;
  const leftArr = arr.slice(l, m + 1);
  const rightArr = arr.slice(m + 1, r + 1);

  let i = 0;
  let j = 0;
  let k = l;

  yield {
    type: 'TIM_MERGE_START',
    indices: [l, r],
    arrayState: [...arr],
    sortedIndices: [...sortedIndices],
    message: `Merge Phase: Merging run [${l}-${m}] and [${m + 1}-${r}].`,
    variables: { left: l, mid: m, right: r, phase: 'MERGE' },
    counts: { comparisons: counts.comparisons, swaps: counts.writes },
  };

  while (i < len1 && j < len2) {
    counts.comparisons++;
    yield {
      type: 'COMPARE',
      indices: [k, m + 1 + j],
      arrayState: [...arr],
      sortedIndices: [...sortedIndices],
      message: `Compare L(${leftArr[i]}) vs R(${rightArr[j]}).`,
      variables: {
        left: l,
        mid: m,
        right: r,
        compareVal1: leftArr[i],
        compareVal2: rightArr[j],
        i,
        j,
        k,
        phase: 'MERGE',
      },
      counts: { comparisons: counts.comparisons, swaps: counts.writes },
    };

    if (leftArr[i] <= rightArr[j]) {
      arr[k] = leftArr[i];
      counts.writes++;
      yield {
        type: 'OVERWRITE',
        indices: [k],
        arrayState: [...arr],
        sortedIndices: [...sortedIndices],
        message: `Take L(${leftArr[i]}) -> Position ${k}.`,
        variables: { left: l, mid: m, right: r, overwriteVal: leftArr[i], k, phase: 'MERGE' },
        counts: { comparisons: counts.comparisons, swaps: counts.writes },
      };
      i++;
    } else {
      arr[k] = rightArr[j];
      counts.writes++;
      yield {
        type: 'OVERWRITE',
        indices: [k],
        arrayState: [...arr],
        sortedIndices: [...sortedIndices],
        message: `Take R(${rightArr[j]}) -> Position ${k}.`,
        variables: { left: l, mid: m, right: r, overwriteVal: rightArr[j], k, phase: 'MERGE' },
        counts: { comparisons: counts.comparisons, swaps: counts.writes },
      };
      j++;
    }
    k++;
  }

  while (i < len1) {
    arr[k] = leftArr[i];
    counts.writes++;
    yield {
      type: 'OVERWRITE',
      indices: [k],
      arrayState: [...arr],
      sortedIndices: [...sortedIndices],
      message: `Take remaining L(${leftArr[i]}) -> Position ${k}.`,
      variables: { left: l, mid: m, right: r, overwriteVal: leftArr[i], k, phase: 'MERGE' },
      counts: { comparisons: counts.comparisons, swaps: counts.writes },
    };
    i++;
    k++;
  }

  while (j < len2) {
    arr[k] = rightArr[j];
    counts.writes++;
    yield {
      type: 'OVERWRITE',
      indices: [k],
      arrayState: [...arr],
      sortedIndices: [...sortedIndices],
      message: `Take remaining R(${rightArr[j]}) -> Position ${k}.`,
      variables: { left: l, mid: m, right: r, overwriteVal: rightArr[j], k, phase: 'MERGE' },
      counts: { comparisons: counts.comparisons, swaps: counts.writes },
    };
    j++;
    k++;
  }
}

function* timSortGenerator(array: number[]): Generator<AnimationStep> {
  const arr = [...array];
  const n = arr.length;
  const counts: SortCounts = { comparisons: 0, writes: 0 };

  if (n === 0) {
    yield {
      type: 'SORTED',
      indices: [],
      arrayState: [],
      sortedIndices: [],
      message: 'Array is empty. Nothing to sort.',
      variables: {},
      counts: { comparisons: 0, swaps: 0 },
    };
    return;
  }

  for (let i = 0; i < n; i += MIN_MERGE) {
    const end = Math.min(i + MIN_MERGE - 1, n - 1);
    yield {
      type: 'TIM_RUN_START',
      indices: [i, end],
      arrayState: [...arr],
      sortedIndices: [],
      message: `Processing Run from index ${i} to ${end}. Applying Insertion Sort.`,
      variables: { runStart: i, runEnd: end, phase: 'INSERTION' },
      counts: { comparisons: counts.comparisons, swaps: counts.writes },
    };
    yield* insertionSort(arr, i, end, [], counts);
  }

  for (let size = MIN_MERGE; size < n; size = 2 * size) {
    for (let left = 0; left < n; left += 2 * size) {
      const mid = left + size - 1;
      const right = Math.min(left + 2 * size - 1, n - 1);

      if (mid < right) {
        yield* merge(arr, left, mid, right, [], counts);
      }
    }
  }

  yield {
    type: 'SORTED',
    indices: [],
    arrayState: [...arr],
    sortedIndices: Array.from({ length: n }, (_, k) => k),
    message: 'Tim Sort Completed!',
    variables: {},
    counts: { comparisons: counts.comparisons, swaps: counts.writes },
  };
}

export function generateTimSortTimeline(initialArray: number[]): AnimationStep[] {
  const generator = timSortGenerator(initialArray);
  const timeline: AnimationStep[] = [];

  timeline.push({
    type: 'INIT',
    indices: [],
    arrayState: [...initialArray],
    sortedIndices: [],
    message: 'Ready to start Tim Sort (Min Run = 4)...',
    variables: {},
    counts: { comparisons: 0, swaps: 0 },
  });

  for (const step of generator) {
    timeline.push(step);
  }

  return timeline;
}
