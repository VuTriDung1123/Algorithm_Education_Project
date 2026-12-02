import { AnimationStep } from './types';

const MAX_ALLOWED_VALUE = 100;

function sanitizeCountingArray(input: number[]): number[] {
  return input.map((v) => {
    if (!Number.isFinite(v)) return 0;
    return Math.min(MAX_ALLOWED_VALUE, Math.max(0, Math.trunc(v)));
  });
}

function* countingSortGenerator(rawArray: number[]): Generator<AnimationStep> {
  const array = sanitizeCountingArray(rawArray);
  const n = array.length;

  let max = 0;
  for (let i = 0; i < n; i++) {
    if (array[i] > max) max = array[i];
  }

  const count = new Array<number>(max + 1).fill(0);
  const output = new Array<number>(n).fill(0);
  const placed = new Array<boolean>(n).fill(false);

  let operations = 0;
  let writes = 0;

  if (n === 0) {
    yield {
      type: 'SORTED',
      indices: [],
      arrayState: [],
      sortedIndices: [],
      message: 'Array is empty. Nothing to sort.',
      variables: { countArr: [0] },
      counts: { comparisons: 0, swaps: 0 },
    };
    return;
  }

  yield {
    type: 'INIT',
    indices: [],
    arrayState: [...array],
    sortedIndices: [],
    message: 'Phase 1: Count frequencies of each element.',
    variables: { countArr: [...count] },
    counts: { comparisons: operations, swaps: writes },
  };

  for (let i = 0; i < n; i++) {
    const val = array[i];
    count[val]++;
    operations++;

    yield {
      type: 'COUNT',
      indices: [i],
      arrayState: [...array],
      sortedIndices: [],
      message: `Found value ${val}. Increment count at index ${val}.`,
      variables: { i, val, countIndex: val, countArr: [...count] },
      counts: { comparisons: operations, swaps: writes },
    };
  }

  yield {
    type: 'INIT',
    indices: [],
    arrayState: [...array],
    sortedIndices: [],
    message: 'Phase 2: Calculate cumulative counts (Prefix Sum) to determine positions.',
    variables: { countArr: [...count] },
    counts: { comparisons: operations, swaps: writes },
  };

  for (let i = 1; i <= max; i++) {
    count[i] += count[i - 1];
    operations++;

    yield {
      type: 'ACCUMULATE',
      indices: [],
      arrayState: [...array],
      sortedIndices: [],
      message: `Add Count[${i - 1}] to Count[${i}] -> New Count[${i}] = ${count[i]}.`,
      variables: { countIndex: i, countArr: [...count] },
      counts: { comparisons: operations, swaps: writes },
    };
  }

  for (let i = n - 1; i >= 0; i--) {
    const val = array[i];
    const position = count[val] - 1;

    output[position] = val;
    placed[position] = true;
    count[val]--;
    writes++;

    const placedIndices: number[] = [];
    for (let k = 0; k < n; k++) {
      if (placed[k]) placedIndices.push(k);
    }

    yield {
      type: 'PLACE',
      indices: [position],
      arrayState: [...output],
      sortedIndices: placedIndices,
      message: `Take value ${val} from Input[${i}]. Place it at Output[${position}]. Decrement Count[${val}].`,
      variables: { i, val, countIndex: val, overwriteVal: position, countArr: [...count] },
      counts: { comparisons: operations, swaps: writes },
    };
  }

  yield {
    type: 'SORTED',
    indices: [],
    arrayState: [...output],
    sortedIndices: Array.from({ length: n }, (_, k) => k),
    message: 'Counting Sort Completed!',
    variables: { countArr: [...count] },
    counts: { comparisons: operations, swaps: writes },
  };
}

export function generateCountingSortTimeline(initialArray: number[]): AnimationStep[] {
  const sanitized = sanitizeCountingArray(initialArray);
  let max = 0;
  for (const v of sanitized) {
    if (v > max) max = v;
  }
  const initialCount = new Array<number>(max + 1).fill(0);

  const generator = countingSortGenerator(sanitized);
  const timeline: AnimationStep[] = [];

  timeline.push({
    type: 'INIT',
    indices: [],
    arrayState: [...sanitized],
    sortedIndices: [],
    message: 'Ready to start Counting Sort...',
    variables: { countArr: initialCount },
    counts: { comparisons: 0, swaps: 0 },
  });

  for (const step of generator) {
    timeline.push(step);
  }

  return timeline;
}
