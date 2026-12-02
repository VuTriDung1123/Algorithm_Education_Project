import { AnimationStep } from './types';

function* selectionSortGenerator(array: number[]): Generator<AnimationStep> {
  const arr = [...array];
  const n = arr.length;
  const sortedIndices: number[] = [];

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

  for (let i = 0; i < n; i++) {
    let minIdx = i;

    yield {
      type: 'INIT',
      indices: [i],
      arrayState: [...arr],
      sortedIndices: [...sortedIndices],
      message: `Pass ${i + 1}: Start with index ${i} (${arr[i]}) as current minimum.`,
      variables: { i, j: i + 1, minIdx: i },
      counts: { comparisons, swaps },
    };

    for (let j = i + 1; j < n; j++) {
      comparisons++;

      const currentVal = arr[j];
      const currentMin = arr[minIdx];

      yield {
        type: 'COMPARE',
        indices: [j, minIdx],
        arrayState: [...arr],
        sortedIndices: [...sortedIndices],
        message: `Check: Is ${currentVal} < ${currentMin} (Current Min)?`,
        variables: { i, j, minIdx, compareVal1: currentVal, compareVal2: currentMin },
        counts: { comparisons, swaps },
      };

      if (arr[j] < arr[minIdx]) {
        minIdx = j;

        yield {
          type: 'INIT',
          indices: [minIdx],
          arrayState: [...arr],
          sortedIndices: [...sortedIndices],
          message: `Yes! New minimum found at index ${minIdx} (${arr[minIdx]}).`,
          variables: { i, j, minIdx },
          counts: { comparisons, swaps },
        };
      }
    }

    if (minIdx !== i) {
      const valI = arr[i];
      const valMin = arr[minIdx];

      arr[i] = valMin;
      arr[minIdx] = valI;
      swaps++;

      yield {
        type: 'SWAP',
        indices: [i, minIdx],
        arrayState: [...arr],
        sortedIndices: [...sortedIndices],
        message: `End of pass: Swap minimum (${valMin}) with position ${i} (${valI}).`,
        variables: { i, j: n, minIdx, compareVal1: valI, compareVal2: valMin },
        counts: { comparisons, swaps },
      };
    }

    sortedIndices.push(i);

    yield {
      type: 'SORTED',
      indices: [i],
      arrayState: [...arr],
      sortedIndices: [...sortedIndices],
      message: i === n - 1 ? 'Selection Sort Completed!' : `Position ${i} is sorted.`,
      variables: { i: i + 1, j: i + 2, minIdx: -1 },
      counts: { comparisons, swaps },
    };
  }
}

export function generateSelectionSortTimeline(initialArray: number[]): AnimationStep[] {
  const generator = selectionSortGenerator(initialArray);
  const timeline: AnimationStep[] = [];

  timeline.push({
    type: 'INIT',
    indices: [],
    arrayState: [...initialArray],
    sortedIndices: [],
    message: 'Ready to start Selection Sort...',
    variables: { i: 0, j: 1, minIdx: -1 },
    counts: { comparisons: 0, swaps: 0 },
  });

  for (const step of generator) {
    timeline.push(step);
  }

  return timeline;
}
