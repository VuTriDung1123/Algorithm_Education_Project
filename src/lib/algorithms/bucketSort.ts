import { AnimationStep } from './types';

const BUCKET_COUNT = 5;
const MAX_VAL = 100;
const BUCKET_WIDTH = 20;
const BUCKET_RANGES = ['0-19', '20-39', '40-59', '60-79', '80-100'];

function sanitizeBucketArray(input: number[]): number[] {
  return input.map((v) => {
    if (!Number.isFinite(v)) return 0;
    return Math.min(MAX_VAL, Math.max(0, Math.trunc(v)));
  });
}

function getBucketIndex(value: number): number {
  const clamped = Math.min(MAX_VAL, Math.max(0, Number.isFinite(value) ? value : 0));
  return Math.min(Math.floor(clamped / BUCKET_WIDTH), BUCKET_COUNT - 1);
}

function* bucketSortGenerator(rawArray: number[]): Generator<AnimationStep> {
  const arr = sanitizeBucketArray(rawArray);
  const n = arr.length;
  const buckets: number[][] = Array.from({ length: BUCKET_COUNT }, () => []);

  let moves = 0;
  let comparisons = 0;

  if (n === 0) {
    yield {
      type: 'SORTED',
      indices: [],
      arrayState: [],
      sortedIndices: [],
      message: 'Array is empty. Nothing to sort.',
      variables: { buckets: buckets.map((b) => [...b]), bucketRanges: BUCKET_RANGES },
      counts: { comparisons: 0, swaps: 0 },
    };
    return;
  }

  yield {
    type: 'INIT',
    indices: [],
    arrayState: [...arr],
    sortedIndices: [],
    message: 'Phase 1: Scatter elements into buckets based on ranges.',
    variables: { buckets: buckets.map((b) => [...b]), bucketRanges: BUCKET_RANGES },
    counts: { comparisons, swaps: moves },
  };

  for (let i = 0; i < n; i++) {
    const val = arr[i];
    const bIdx = getBucketIndex(val);

    buckets[bIdx].push(val);
    moves++;

    yield {
      type: 'BUCKET_SCATTER',
      indices: [i],
      arrayState: [...arr],
      sortedIndices: [],
      message: `Value ${val} falls into range [${BUCKET_RANGES[bIdx]}] -> Bucket ${bIdx}.`,
      variables: {
        val,
        activeBucket: bIdx,
        buckets: buckets.map((b) => [...b]),
        bucketRanges: BUCKET_RANGES,
      },
      counts: { comparisons, swaps: moves },
    };
  }

  for (let i = 0; i < BUCKET_COUNT; i++) {
    if (buckets[i].length > 1) {
      buckets[i].sort((a, b) => {
        comparisons++;
        return a - b;
      });

      yield {
        type: 'BUCKET_SORT_INTERNAL',
        indices: [],
        arrayState: [...arr],
        sortedIndices: [],
        message: `Phase 2: Sort Bucket ${i} (Insertion Sort internally).`,
        variables: {
          activeBucket: i,
          buckets: buckets.map((b) => [...b]),
          bucketRanges: BUCKET_RANGES,
        },
        counts: { comparisons, swaps: moves },
      };
    }
  }

  let k = 0;
  for (let i = 0; i < BUCKET_COUNT; i++) {
    while (buckets[i].length > 0) {
      const val = buckets[i].shift()!;
      arr[k] = val;
      moves++;

      yield {
        type: 'BUCKET_GATHER',
        indices: [k],
        arrayState: [...arr],
        sortedIndices: Array.from({ length: k + 1 }, (_, x) => x),
        message: `Phase 3: Gather ${val} from Bucket ${i} back to Array index ${k}.`,
        variables: {
          val,
          activeBucket: i,
          buckets: buckets.map((b) => [...b]),
          bucketRanges: BUCKET_RANGES,
        },
        counts: { comparisons, swaps: moves },
      };
      k++;
    }
  }

  yield {
    type: 'SORTED',
    indices: [],
    arrayState: [...arr],
    sortedIndices: Array.from({ length: n }, (_, x) => x),
    message: 'Bucket Sort Completed!',
    variables: {
      buckets: Array.from({ length: BUCKET_COUNT }, () => []),
      bucketRanges: BUCKET_RANGES,
    },
    counts: { comparisons, swaps: moves },
  };
}

export function generateBucketSortTimeline(initialArray: number[]): AnimationStep[] {
  const sanitized = sanitizeBucketArray(initialArray);
  const generator = bucketSortGenerator(sanitized);
  const timeline: AnimationStep[] = [];

  timeline.push({
    type: 'INIT',
    indices: [],
    arrayState: [...sanitized],
    sortedIndices: [],
    message: 'Ready to start Bucket Sort...',
    variables: {
      buckets: Array.from({ length: BUCKET_COUNT }, () => []),
      bucketRanges: BUCKET_RANGES,
    },
    counts: { comparisons: 0, swaps: 0 },
  });

  for (const step of generator) {
    timeline.push(step);
  }

  return timeline;
}
