import type { ArrayNode, DSAnimationStep } from './types';

export const BLOOM_BIT_SIZE = 16;
export const BLOOM_MAX_ITEM_LENGTH = 32;

const generateId = (): string => Math.random().toString(36).slice(2, 11);

const normalizeIndex = (hashValue: number, m: number): number => {
  const safeM = Number.isSafeInteger(m) && m > 0 ? m : BLOOM_BIT_SIZE;
  return (hashValue >>> 0) % safeM;
};

/** h1(s): Polynomial rolling hash (base 31) normalized to [0, m - 1] */
export const bloomHash1 = (input: string, m: number = BLOOM_BIT_SIZE): number => {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (Math.imul(h, 31) + input.charCodeAt(i)) >>> 0;
  }
  return normalizeIndex(h, m);
};

/** h2(s): djb2-style hash (base 37 + salt) normalized to [0, m - 1] */
export const bloomHash2 = (input: string, m: number = BLOOM_BIT_SIZE): number => {
  let h = 5381;
  for (let i = 0; i < input.length; i++) {
    h = (Math.imul(h, 37) + input.charCodeAt(i) + 17) >>> 0;
  }
  return normalizeIndex(h, m);
};

/** h3(s): FNV-1a-style 32-bit hash (prime 16777619) normalized to [0, m - 1] */
export const bloomHash3 = (input: string, m: number = BLOOM_BIT_SIZE): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return normalizeIndex(h, m);
};

export const computeBloomHashes = (
  input: string,
  m: number = BLOOM_BIT_SIZE
): [number, number, number] => [
  bloomHash1(input, m),
  bloomHash2(input, m),
  bloomHash3(input, m),
];

const cloneBits = (bits: ArrayNode[]): ArrayNode[] =>
  bits.map((node) => ({
    ...node,
    auxiliary: node.auxiliary ? { ...node.auxiliary } : undefined,
  }));

const resetHighlights = (bits: ArrayNode[]): void => {
  for (const bit of bits) {
    bit.state = 'DEFAULT';
  }
};

export const createEmptyBloomFilter = (size: number = BLOOM_BIT_SIZE): ArrayNode[] => {
  const safeSize = Number.isSafeInteger(size) && size > 0 ? size : BLOOM_BIT_SIZE;
  return Array.from({ length: safeSize }, (_, i) => ({
    id: `bit-${i}-${generateId()}`,
    index: i,
    value: 0,
    address: `bit[${i}]`,
    state: 'DEFAULT',
    isVisible: true,
  }));
};

export function* generateBloomInsert(
  currentBits: ArrayNode[],
  rawItem: string
): Generator<DSAnimationStep> {
  const bits = cloneBits(currentBits);
  resetHighlights(bits);

  const m = bits.length;
  const item = rawItem.trim();

  if (m <= 0) {
    yield {
      arrayState: cloneBits(bits),
      message: 'Invalid Bloom Filter bit array size.',
    };
    return;
  }

  if (item.length === 0) {
    yield {
      arrayState: cloneBits(bits),
      message: 'Please enter a non-empty item to insert.',
    };
    return;
  }

  if (item.length > BLOOM_MAX_ITEM_LENGTH) {
    yield {
      arrayState: cloneBits(bits),
      message: `Item must be at most ${BLOOM_MAX_ITEM_LENGTH} characters.`,
    };
    return;
  }

  const i1 = bloomHash1(item, m);
  yield {
    arrayState: cloneBits(bits),
    message: `h1("${item}") % ${m} = ${i1}`,
    codeLine: 2,
    auxiliary: { hashIndices: [i1] },
  };

  const i2 = bloomHash2(item, m);
  yield {
    arrayState: cloneBits(bits),
    message: `h2("${item}") % ${m} = ${i2}`,
    codeLine: 3,
    auxiliary: { hashIndices: [i1, i2] },
  };

  const i3 = bloomHash3(item, m);
  const hashIndices = [i1, i2, i3];
  yield {
    arrayState: cloneBits(bits),
    message: `h3("${item}") % ${m} = ${i3} -> bit indices [${i1}, ${i2}, ${i3}]`,
    codeLine: 4,
    auxiliary: { hashIndices },
  };

  const targets: ReadonlyArray<readonly [number, string]> = [
    [i1, 'h1'],
    [i2, 'h2'],
    [i3, 'h3'],
  ];

  for (const [idx, hashLabel] of targets) {
    bits[idx].state = 'SELECTED';
    yield {
      arrayState: cloneBits(bits),
      message: `${hashLabel}("${item}") -> selecting bit[${idx}] (currently ${bits[idx].value}).`,
      codeLine: 5,
      auxiliary: { hashIndices },
    };

    bits[idx].value = 1;
    bits[idx].state = 'ACCESS';
    yield {
      arrayState: cloneBits(bits),
      message: `Set bit[${idx}] = 1.`,
      codeLine: 6,
      auxiliary: { hashIndices },
    };

    bits[idx].state = 'DEFAULT';
  }

  resetHighlights(bits);
  yield {
    arrayState: cloneBits(bits),
    message: `Inserted "${item}" into Bloom Filter (bits [${i1}, ${i2}, ${i3}] set to 1).`,
    codeLine: 7,
    auxiliary: { hashIndices },
  };
}

export function* generateBloomCheck(
  currentBits: ArrayNode[],
  rawItem: string
): Generator<DSAnimationStep> {
  const bits = cloneBits(currentBits);
  resetHighlights(bits);

  const m = bits.length;
  const item = rawItem.trim();

  if (m <= 0) {
    yield {
      arrayState: cloneBits(bits),
      message: 'Invalid Bloom Filter bit array size.',
    };
    return;
  }

  if (item.length === 0) {
    yield {
      arrayState: cloneBits(bits),
      message: 'Please enter a non-empty item to check.',
    };
    return;
  }

  if (item.length > BLOOM_MAX_ITEM_LENGTH) {
    yield {
      arrayState: cloneBits(bits),
      message: `Item must be at most ${BLOOM_MAX_ITEM_LENGTH} characters.`,
    };
    return;
  }

  const i1 = bloomHash1(item, m);
  yield {
    arrayState: cloneBits(bits),
    message: `h1("${item}") % ${m} = ${i1}`,
    codeLine: 2,
    auxiliary: { hashIndices: [i1] },
  };

  const i2 = bloomHash2(item, m);
  yield {
    arrayState: cloneBits(bits),
    message: `h2("${item}") % ${m} = ${i2}`,
    codeLine: 3,
    auxiliary: { hashIndices: [i1, i2] },
  };

  const i3 = bloomHash3(item, m);
  const hashIndices = [i1, i2, i3];
  yield {
    arrayState: cloneBits(bits),
    message: `h3("${item}") % ${m} = ${i3} -> checking bits [${i1}, ${i2}, ${i3}]`,
    codeLine: 4,
    auxiliary: { hashIndices },
  };

  const targets: ReadonlyArray<readonly [number, string]> = [
    [i1, 'h1'],
    [i2, 'h2'],
    [i3, 'h3'],
  ];

  for (const [idx, hashLabel] of targets) {
    bits[idx].state = 'ACCESS';
    yield {
      arrayState: cloneBits(bits),
      message: `Checking ${hashLabel} -> bit[${idx}] = ${bits[idx].value}...`,
      codeLine: 5,
      auxiliary: { hashIndices },
    };

    if (bits[idx].value === 0) {
      bits[idx].state = 'DELETED';
      yield {
        arrayState: cloneBits(bits),
        message: `bit[${idx}] is 0 — short-circuiting check!`,
        codeLine: 6,
        auxiliary: { hashIndices },
      };

      yield {
        arrayState: cloneBits(bits),
        message: `Definitely NOT in set! (Bit ${idx} is 0)`,
        codeLine: 7,
        auxiliary: { hashIndices, bloomResult: 'DEFINITELY_NOT' },
      };

      resetHighlights(bits);
      yield {
        arrayState: cloneBits(bits),
        message: `Definitely NOT in set! (Bit ${idx} is 0)`,
        codeLine: 7,
        auxiliary: { hashIndices, bloomResult: 'DEFINITELY_NOT' },
      };
      return;
    }

    bits[idx].state = 'FOUND';
    yield {
      arrayState: cloneBits(bits),
      message: `bit[${idx}] is 1 — continuing check...`,
      codeLine: 6,
      auxiliary: { hashIndices },
    };
  }

  for (const idx of hashIndices) {
    bits[idx].state = 'FOUND';
  }
  yield {
    arrayState: cloneBits(bits),
    message: `Possibly in set! (All 3 bits [${i1}, ${i2}, ${i3}] are 1 — may be a False Positive)`,
    codeLine: 8,
    auxiliary: { hashIndices, bloomResult: 'POSSIBLY_PRESENT' },
  };

  resetHighlights(bits);
  yield {
    arrayState: cloneBits(bits),
    message: `Possibly in set! (All 3 bits [${i1}, ${i2}, ${i3}] are 1 — may be a False Positive)`,
    codeLine: 8,
    auxiliary: { hashIndices, bloomResult: 'POSSIBLY_PRESENT' },
  };
}
