export type ActionType =
  | 'INIT'
  | 'COMPARE'
  | 'SWAP'
  | 'SORTED'
  | 'SHIFT'
  | 'INSERT'
  | 'DIVIDE'
  | 'MERGE'
  | 'OVERWRITE'
  | 'PIVOT'
  | 'COUNT'
  | 'ACCUMULATE'
  | 'PLACE'
  | 'GET_DIGIT'
  | 'BUCKET_PUSH'
  | 'BUCKET_POP'
  | 'BUCKET_SCATTER'
  | 'BUCKET_SORT_INTERNAL'
  | 'BUCKET_GATHER'
  | 'TIM_RUN_START'
  | 'TIM_MERGE_START';

export interface AnimationStep {
  type: ActionType;
  indices: number[];
  arrayState: number[];
  sortedIndices: number[];
  message: string;
  variables: {
    i?: number;
    j?: number;
    k?: number;
    left?: number;
    right?: number;
    mid?: number;
    minIdx?: number;
    keyVal?: number;
    keyIdx?: number;
    pivotIdx?: number;
    compareVal1?: number;
    compareVal2?: number;
    overwriteVal?: number;
    heapSize?: number;
    parent?: number;
    child?: number;
    isRootExtract?: boolean;
    val?: number;
    countIndex?: number;
    countArr?: number[];
    digitPlace?: number;
    digitVal?: number;
    buckets?: number[][];
    activeBucket?: number;
    bucketRanges?: string[];
    runStart?: number;
    runEnd?: number;
    phase?: 'INSERTION' | 'MERGE';
    gap?: number;
    tempVal?: number;
  };
  counts: {
    comparisons: number;
    swaps: number;
  };
}
