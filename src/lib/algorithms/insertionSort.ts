import { AnimationStep } from './types';

function* insertionSortGenerator(array: number[]): Generator<AnimationStep> {
  const arr = [...array];
  const n = arr.length;

  let comparisons = 0;
  let swaps = 0;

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

  let sortedIndices: number[] = [0];

  for (let i = 1; i < n; i++) {
    const key = arr[i];
    let j = i - 1;

    yield {
      type: 'INIT',
      indices: [i],
      arrayState: [...arr],
      sortedIndices: [...sortedIndices],
      message: `Pass ${i}: Pick element at index ${i} (Value: ${key}) as KEY.`,
      variables: { i, j, keyVal: key, keyIdx: i },
      counts: { comparisons, swaps },
    };

    while (j >= 0) {
      comparisons++;

      yield {
        type: 'COMPARE',
        indices: [j, j + 1],
        arrayState: [...arr],
        sortedIndices: [...sortedIndices],
        message: `Compare: Is ${arr[j]} > Key (${key})?`,
        variables: { i, j, keyVal: key, keyIdx: j + 1, compareVal1: arr[j], compareVal2: key },
        counts: { comparisons, swaps },
      };

      if (arr[j] > key) {
        arr[j + 1] = arr[j];
        swaps++;

        yield {
          type: 'SHIFT',
          indices: [j, j + 1],
          arrayState: [...arr],
          sortedIndices: [...sortedIndices],
          message: `Yes! ${arr[j]} > ${key}. Shift ${arr[j]} to the right (index ${j + 1}).`,
          variables: { i, j, keyVal: key, keyIdx: j, compareVal1: arr[j], compareVal2: key },
          counts: { comparisons, swaps },
        };

        j--;
      } else {
        yield {
          type: 'INIT',
          indices: [j],
          arrayState: [...arr],
          sortedIndices: [...sortedIndices],
          message: `No. ${arr[j]} <= ${key}. Found insertion point at index ${j + 1}.`,
          variables: { i, j, keyVal: key, keyIdx: j + 1 },
          counts: { comparisons, swaps },
        };
        break;
      }
    }

    arr[j + 1] = key;
    sortedIndices = Array.from({ length: i + 1 }, (_, k) => k);

    yield {
      type: 'INSERT',
      indices: [j + 1],
      arrayState: [...arr],
      sortedIndices: [...sortedIndices],
      message: `Insert Key (${key}) at index ${j + 1}.`,
      variables: { i: i + 1, j: -1, keyVal: key, keyIdx: j + 1 },
      counts: { comparisons, swaps },
    };
  }

  yield {
    type: 'SORTED',
    indices: [],
    arrayState: [...arr],
    sortedIndices: Array.from({ length: n }, (_, k) => k),
    message: 'Array is fully sorted!',
    variables: { i: n, j: -1 },
    counts: { comparisons, swaps },
  };
}

export function generateInsertionSortTimeline(initialArray: number[]): AnimationStep[] {
  const generator = insertionSortGenerator(initialArray);
  const timeline: AnimationStep[] = [];

  timeline.push({
    type: 'INIT',
    indices: [],
    arrayState: [...initialArray],
    sortedIndices: initialArray.length > 0 ? [0] : [],
    message: 'Ready to start Insertion Sort...',
    variables: { i: initialArray.length > 1 ? 1 : 0, j: 0 },
    counts: { comparisons: 0, swaps: 0 },
  });

  for (const step of generator) {
    timeline.push(step);
  }

  return timeline;
}
