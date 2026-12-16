// src/lib/data-structures/types.ts

export type MemoryState =
  | 'DEFAULT'
  | 'ACCESS'
  | 'SELECTED'
  | 'SHIFTING'
  | 'FOUND'
  | 'DELETED';

export interface ArrayNodeAuxiliary {
  key?: number | null;
  isTombstone?: boolean;
  next?: string | null;
  prev?: string | null;
  priority?: number;
  seq?: number;
  [key: string]: unknown;
}

export interface ArrayNode {
  id: string;
  index: number;
  value: number | null;
  address: string;
  state: MemoryState;
  isVisible: boolean;
  auxiliary?: ArrayNodeAuxiliary;
}

export type ArrayOperation =
  | 'ACCESS'
  | 'INSERT'
  | 'DELETE'
  | 'SEARCH'
  | 'UPDATE';

export interface TreeNodeAuxiliary {
  height?: number;
  balanceFactor?: number;
  isEnd?: boolean;
  rbColor?: 'RED' | 'BLACK';
  priority?: number;
  range?: string;
  edgeLabel?: string;
  [key: string]: unknown;
}

export interface TreeNodeData {
  id: string;
  value: number | string | null;
  state: MemoryState;
  x: number;
  y: number;
  left?: string | null;
  right?: string | null;
  children?: string[];
  isVisible: boolean;
  auxiliary?: TreeNodeAuxiliary;
}

export interface GraphNodeAuxiliary {
  dist?: number | string;
  rank?: number;
  badge?: string;
  subLabel?: string;
  sccIndex?: number;
  [key: string]: unknown;
}

export interface GraphNodeData {
  id: string;
  value: string | number;
  x: number;
  y: number;
  state: MemoryState;
  auxiliary?: GraphNodeAuxiliary;
}

export interface GraphEdgeData {
  id: string;
  source: string;
  target: string;
  weight?: number;
  isDirected?: boolean;
  state: MemoryState;
  auxiliary?: Record<string, unknown>;
}

export interface GraphStateData {
  nodes: GraphNodeData[];
  edges: GraphEdgeData[];
}

export interface SearchStateData {
  array: number[];
  target: number;
  left?: number;
  right?: number;
  mid?: number;
  mid1?: number;
  mid2?: number;
  current?: number;
  found?: boolean;
  foundIndex?: number;
}

export interface DPTableCell {
  value: string | number;
  state: 'DEFAULT' | 'SELECTED' | 'COMPARE' | 'FOUND' | 'DELETED';
}

export interface DPTableState {
  table: DPTableCell[][];
  rowLabels?: string[];
  colLabels?: string[];
}

export interface DSAuxiliary {
  code?: string;
  size?: number;
  front?: number;
  rear?: number;
  resizeDirection?: 'GROW' | 'SHRINK';
  visited?: (number | string)[];
  visitedOrder?: string[];
  queue?: string[];
  stack?: string[];
  pq?: { node: string; dist: number }[];
  distances?: Record<string, number | string>;
  inDegree?: Record<string, number>;
  result?: string[];
  mst?: string[];
  mstEdges?: string[];
  mstWeight?: number;
  hasCycle?: boolean;
  sortedEdges?: string[];
  root?: string;
  graphState?: GraphStateData;
  hashIndices?: number[];
  bloomResult?: 'DEFINITELY_NOT' | 'POSSIBLY_PRESENT';
  [key: string]: unknown;
}

export interface DSAnimationStep {
  arrayState: ArrayNode[];
  secondArrayState?: ArrayNode[];
  tempArrayState?: ArrayNode[];
  treeState?: TreeNodeData[];
  graphState?: GraphStateData;
  searchState?: SearchStateData;
  dpTableState?: DPTableState;
  message: string;
  codeLine?: number;
  auxiliary?: DSAuxiliary;
}
