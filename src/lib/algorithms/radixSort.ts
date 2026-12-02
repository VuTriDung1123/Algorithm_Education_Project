import { AnimationStep } from './types';

const MAX_RADIX_VALUE = 9999;

function sanitizeRadixArray(input: number[]): number[] {
  return input.map((v) => {
    if (!Number.isFinite(v)) return 0;
    return Math.min(MAX_RADIX_VALUE, Math.max(0, Math.trunc(v)));
  });
}

function getMax(arr: number[]): number {
  let max = 0;
  for (const item of arr) {
    if (item > max) max = item;
  }
  return max;
}

function* radixSortGenerator(rawArray: number[]): Generator<AnimationStep> {
  const arr = sanitizeRadixArray(rawArray);
  const buckets: number[][] = Array.from({ length: 10 }, () => []);

  let operations = 0;
  let moves = 0;

  if (arr.length === 0) {
    yield {
      type: 'SORTED',
      indices: [],
      arrayState: [],
      sortedIndices: [],
      message: 'Array is empty. Nothing to sort.',
      variables: { buckets: Array.from({ length: 10 }, () => []), digitPlace: 1 },
      counts: { comparisons: 0, swaps: 0 },
    };
    return;
  }

  const max = getMax(arr);
  const maxExp = max === 0 ? 1 : max;

  for (let exp = 1; Math.floor(maxExp / exp) > 0; exp *= 10) {
    for (let i = 0; i < arr.length; i++) {
      const val = arr[i];
      const digit = Math.floor(val / exp) % 10;
      operations++;

      yield {
        type: 'GET_DIGIT',
        indices: [i],
        arrayState: [...arr],
        sortedIndices: [],
        message: `Check number ${val} at place ${exp}s. Digit is ${digit}.`,
        variables: { digitPlace: exp, digitVal: digit, buckets: buckets.map((b) => [...b]) },
        counts: { comparisons: operations, swaps: moves },
      };

      buckets[digit].push(val);
      moves++;

      yield {
        type: 'BUCKET_PUSH',
        indices: [i],
        arrayState: [...arr],
        sortedIndices: [],
        message: `Push ${val} into Bucket ${digit}.`,
        variables: {
          digitPlace: exp,
          digitVal: digit,
          buckets: buckets.map((b) => [...b]),
          activeBucket: digit,
        },
        counts: { comparisons: operations, swaps: moves },
      };
    }

    let idx = 0;
    for (let b = 0; b < 10; b++) {
      while (buckets[b].length > 0) {
        const val = buckets[b].shift()!;
        arr[idx] = val;
        moves++;

        yield {
          type: 'BUCKET_POP',
          indices: [idx],
          arrayState: [...arr],
          sortedIndices: [],
          message: `Pop ${val} from Bucket ${b} back to Array index ${idx}.`,
          variables: {
            digitPlace: exp,
            buckets: buckets.map((bk) => [...bk]),
            activeBucket: b,
          },
          counts: { comparisons: operations, swaps: moves },
        };
        idx++;
      }
    }
  }

  yield {
    type: 'SORTED',
    indices: [],
    arrayState: [...arr],
    sortedIndices: Array.from({ length: arr.length }, (_, k) => k),
    message: 'Radix Sort Completed!',
    variables: { buckets: Array.from({ length: 10 }, () => []) },
    counts: { comparisons: operations, swaps: moves },
  };
}

export function generateRadixSortTimeline(initialArray: number[]): AnimationStep[] {
  const sanitized = sanitizeRadixArray(initialArray);
  const generator = radixSortGenerator(sanitized);
  const timeline: AnimationStep[] = [];

  timeline.push({
    type: 'INIT',
    indices: [],
    arrayState: [...sanitized],
    sortedIndices: [],
    message: 'Ready to start Radix Sort...',
    variables: { buckets: Array.from({ length: 10 }, () => []), digitPlace: 1 },
    counts: { comparisons: 0, swaps: 0 },
  });

  for (const step of generator) {
    timeline.push(step);
  }

  return timeline;
}
