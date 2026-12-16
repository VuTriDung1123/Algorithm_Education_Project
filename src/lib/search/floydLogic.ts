import {
  DPTableCell,
  DPTableState,
  DSAnimationStep,
  GraphEdgeData,
  GraphNodeData,
  GraphStateData,
} from '../data-structures/types';

export const FLOYD_VERTICES = ['A', 'B', 'C', 'D'] as const;
export type FloydVertexId = (typeof FLOYD_VERTICES)[number];
export type FloydPreset = 'normal' | 'negative-cycle';

export type FloydPhase =
  | 'INIT'
  | 'SELECT_K'
  | 'COMPARE'
  | 'UPDATE'
  | 'CHECK_CYCLE'
  | 'NEGATIVE_CYCLE'
  | 'DONE';

export interface FloydStepMeta {
  vertices: string[];
  distMatrix: number[][];
  nextMatrix: (number | null)[][];
  currentK: string | null;
  currentI: string | null;
  currentJ: string | null;
  candidateDist: number | null;
  oldDist: number | null;
  improved: boolean;
  hasNegativeCycle: boolean;
  negativeCycleVertices: string[];
  phase: FloydPhase;
}

export interface FloydAnimationStep extends DSAnimationStep {
  graphState: GraphStateData;
  dpTableState: DPTableState;
  floyd: FloydStepMeta;
}

const cloneGraph = (graph: GraphStateData): GraphStateData => ({
  nodes: graph.nodes.map((node) => ({
    ...node,
    auxiliary: node.auxiliary ? { ...node.auxiliary } : undefined,
  })),
  edges: graph.edges.map((edge) => ({
    ...edge,
    auxiliary: edge.auxiliary ? { ...edge.auxiliary } : undefined,
  })),
});

const cloneDistMatrix = (dist: number[][]): number[][] =>
  dist.map((row) => [...row]);

const cloneNextMatrix = (next: (number | null)[][]): (number | null)[][] =>
  next.map((row) => [...row]);

const cloneDPTable = (dpState: DPTableState): DPTableState => ({
  rowLabels: dpState.rowLabels ? [...dpState.rowLabels] : undefined,
  colLabels: dpState.colLabels ? [...dpState.colLabels] : undefined,
  table: dpState.table.map((row) => row.map((cell) => ({ ...cell }))),
});

const formatDist = (val: number): string => {
  if (val === Infinity) return '∞';
  if (val === -Infinity) return '-∞';
  return String(val);
};

interface TableHighlightSpec {
  compareCells?: [number, number][];
  selectedCell?: [number, number] | null;
  foundCells?: [number, number][];
  deletedCells?: [number, number][];
}

const buildDPTableState = (
  dist: number[][],
  vertices: readonly string[],
  highlight: TableHighlightSpec = {}
): DPTableState => {
  const n = vertices.length;
  const table: DPTableCell[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (__, j) => ({
      value: dist[i][j],
      state: 'DEFAULT' as DPTableCell['state'],
    }))
  );

  if (highlight.compareCells) {
    for (const [r, c] of highlight.compareCells) {
      if (r >= 0 && r < n && c >= 0 && c < n) {
        table[r][c].state = 'COMPARE';
      }
    }
  }

  if (highlight.selectedCell) {
    const [r, c] = highlight.selectedCell;
    if (r >= 0 && r < n && c >= 0 && c < n) {
      table[r][c].state = 'SELECTED';
    }
  }

  if (highlight.foundCells) {
    for (const [r, c] of highlight.foundCells) {
      if (r >= 0 && r < n && c >= 0 && c < n) {
        table[r][c].state = 'FOUND';
      }
    }
  }

  if (highlight.deletedCells) {
    for (const [r, c] of highlight.deletedCells) {
      if (r >= 0 && r < n && c >= 0 && c < n) {
        table[r][c].state = 'DELETED';
      }
    }
  }

  return cloneDPTable({
    table,
    rowLabels: [...vertices],
    colLabels: [...vertices],
  });
};

const resetGraphHighlights = (graph: GraphStateData): void => {
  for (const node of graph.nodes) {
    node.state = 'DEFAULT';
    node.auxiliary = undefined;
  }
  for (const edge of graph.edges) {
    edge.state = 'DEFAULT';
  }
};

const findEdge = (
  edges: GraphEdgeData[],
  source: string,
  target: string
): GraphEdgeData | undefined =>
  edges.find((e) => e.source === source && e.target === target);

const findNode = (
  nodes: GraphNodeData[],
  id: string
): GraphNodeData | undefined => nodes.find((n) => n.id === id);

/**
 * Tạo đồ thị mẫu 4 đỉnh (A–D) cho Floyd–Warshall:
 * - Preset chuẩn (`includeNegativeCycle = false`): có cạnh âm B → C (-2),
 *   không có chu trình âm, tạo ra các bước giãn (relaxation) nhiều chặng qua cả 4 đỉnh k = A, B, C, D.
 * - Preset chu trình âm (`includeNegativeCycle = true`): đổi cạnh C → D thành -6
 *   tạo chu trình âm A → B → C → D → A (3 - 2 - 6 + 4 = -1 < 0), làm xuất hiện dist[i][i] < 0.
 */
export const createFloydGraph = (
  includeNegativeCycle = false
): GraphStateData => ({
  nodes: [
    { id: 'A', value: 'A', x: 22, y: 24, state: 'DEFAULT' },
    { id: 'B', value: 'B', x: 78, y: 24, state: 'DEFAULT' },
    { id: 'C', value: 'C', x: 78, y: 78, state: 'DEFAULT' },
    { id: 'D', value: 'D', x: 22, y: 78, state: 'DEFAULT' },
  ],
  edges: [
    { id: 'e-ab', source: 'A', target: 'B', weight: 3, state: 'DEFAULT', isDirected: true },
    { id: 'e-ad', source: 'A', target: 'D', weight: 8, state: 'DEFAULT', isDirected: true },
    { id: 'e-ba', source: 'B', target: 'A', weight: 6, state: 'DEFAULT', isDirected: true },
    { id: 'e-bc', source: 'B', target: 'C', weight: -2, state: 'DEFAULT', isDirected: true },
    { id: 'e-ca', source: 'C', target: 'A', weight: 6, state: 'DEFAULT', isDirected: true },
    {
      id: 'e-cd',
      source: 'C',
      target: 'D',
      weight: includeNegativeCycle ? -6 : 1,
      state: 'DEFAULT',
      isDirected: true,
    },
    { id: 'e-da', source: 'D', target: 'A', weight: 4, state: 'DEFAULT', isDirected: true },
  ],
});

const initializeMatrices = (
  graph: GraphStateData
): {
  vertices: string[];
  dist: number[][];
  next: (number | null)[][];
} => {
  const vertices = graph.nodes.map((n) => n.id);
  const n = vertices.length;
  const indexMap = new Map<string, number>();
  vertices.forEach((v, idx) => indexMap.set(v, idx));

  const dist: number[][] = Array.from({ length: n }, () =>
    Array<number>(n).fill(Infinity)
  );
  const next: (number | null)[][] = Array.from({ length: n }, () =>
    Array<number | null>(n).fill(null)
  );

  for (let i = 0; i < n; i++) {
    dist[i][i] = 0;
    next[i][i] = i;
  }

  for (const edge of graph.edges) {
    const u = indexMap.get(edge.source);
    const v = indexMap.get(edge.target);
    const w = edge.weight ?? 0;
    if (u !== undefined && v !== undefined && w < dist[u][v]) {
      dist[u][v] = w;
      next[u][v] = v;
    }
  }

  return { vertices, dist, next };
};

export const createInitialFloydDPTable = (
  includeNegativeCycle = false
): DPTableState => {
  const graph = createFloydGraph(includeNegativeCycle);
  const { vertices, dist } = initializeMatrices(graph);
  return buildDPTableState(dist, vertices);
};

/**
 * Truy vết đường đi ngắn nhất từ `startId` đến `endId` dựa trên ma trận `next[i][j]`.
 * Trả về danh sách tên đỉnh theo thứ tự (ví dụ ['A', 'B', 'C', 'D']),
 * hoặc `null` nếu không có đường đi hoặc phát hiện vòng lặp.
 */
export function reconstructFloydPath(
  startId: string,
  endId: string,
  nextMatrix: (number | null)[][],
  vertices: readonly string[] = FLOYD_VERTICES
): string[] | null {
  const startIdx = vertices.indexOf(startId);
  const endIdx = vertices.indexOf(endId);
  if (startIdx === -1 || endIdx === -1) return null;
  if (
    startIdx >= nextMatrix.length ||
    endIdx >= (nextMatrix[startIdx]?.length ?? 0)
  ) {
    return null;
  }

  if (nextMatrix[startIdx][endIdx] === null) return null;

  const path: string[] = [vertices[startIdx]];
  if (startIdx === endIdx) return path;

  const visited = new Set<number>([startIdx]);
  let curr: number | null = startIdx;

  while (curr !== endIdx) {
    const nextIdx: number | null = nextMatrix[curr]?.[endIdx] ?? null;
    if (nextIdx === null || visited.has(nextIdx)) {
      return null;
    }
    visited.add(nextIdx);
    path.push(vertices[nextIdx]);
    curr = nextIdx;
  }

  return path;
}

/**
 * Tạo bản sao đồ thị có tô nổi đường đi ngắn nhất vừa truy vết (dùng khi hoàn thành).
 */
export function highlightFloydPathOnGraph(
  baseGraph: GraphStateData,
  path: string[] | null
): GraphStateData {
  const graph = cloneGraph(baseGraph);
  resetGraphHighlights(graph);
  if (!path || path.length === 0) return graph;

  const startId = path[0];
  const endId = path[path.length - 1];

  for (let idx = 0; idx < path.length; idx++) {
    const node = findNode(graph.nodes, path[idx]);
    if (!node) continue;
    node.state = idx === 0 || idx === path.length - 1 ? 'SELECTED' : 'FOUND';
    if (startId === endId) {
      node.auxiliary = { badge: 'S=T' };
    } else if (idx === 0) {
      node.auxiliary = { badge: 'Start' };
    } else if (idx === path.length - 1) {
      node.auxiliary = { badge: 'End' };
    } else {
      node.auxiliary = { badge: `#${idx}` };
    }
  }

  for (let idx = 0; idx < path.length - 1; idx++) {
    const edge = findEdge(graph.edges, path[idx], path[idx + 1]);
    if (edge) {
      edge.state = 'SELECTED';
    }
  }

  return graph;
}

export function* generateFloydWarshall(
  includeNegativeCycle = false
): Generator<FloydAnimationStep> {
  const graph = createFloydGraph(includeNegativeCycle);
  const { vertices, dist, next } = initializeMatrices(graph);
  const n = vertices.length;

  const makeStep = (
    dpTableState: DPTableState,
    message: string,
    codeLine: number,
    meta: Omit<FloydStepMeta, 'vertices' | 'distMatrix' | 'nextMatrix'>
  ): FloydAnimationStep => ({
    arrayState: [],
    graphState: cloneGraph(graph),
    dpTableState: cloneDPTable(dpTableState),
    message,
    codeLine,
    auxiliary: {
      hasCycle: meta.hasNegativeCycle,
    },
    floyd: {
      vertices: [...vertices],
      distMatrix: cloneDistMatrix(dist),
      nextMatrix: cloneNextMatrix(next),
      ...meta,
    },
  });

  // Bước 1: Khởi tạo ma trận khoảng cách dist[i][j] và ma trận truy vết next[i][j]
  yield makeStep(
    buildDPTableState(dist, vertices, {
      foundCells: vertices.map((_, idx) => [idx, idx] as [number, number]),
    }),
    'Khởi tạo ma trận dist[i][j]: đường chéo chính = 0, các cạnh trực tiếp theo trọng số, cặp chưa nối = ∞.',
    5,
    {
      currentK: null,
      currentI: null,
      currentJ: null,
      candidateDist: null,
      oldDist: null,
      improved: false,
      hasNegativeCycle: false,
      negativeCycleVertices: [],
      phase: 'INIT',
    }
  );

  // Vòng lặp chính Floyd–Warshall: k -> i -> j
  for (let k = 0; k < n; k++) {
    const kLabel = vertices[k];
    resetGraphHighlights(graph);
    const kNode = findNode(graph.nodes, kLabel);
    if (kNode) {
      kNode.state = 'SELECTED';
      kNode.auxiliary = { badge: 'k' };
    }

    // Đánh dấu hàng k và cột k trong bảng khi chọn đỉnh trung gian k
    const kRowColCells: [number, number][] = [];
    for (let idx = 0; idx < n; idx++) {
      kRowColCells.push([k, idx], [idx, k]);
    }

    yield makeStep(
      buildDPTableState(dist, vertices, {
        compareCells: kRowColCells,
        selectedCell: [k, k],
      }),
      `Vòng k = ${kLabel} (${k + 1}/${n}): Cho phép đi qua đỉnh trung gian ${kLabel} để tối ưu mọi cặp (i, j).`,
      7,
      {
        currentK: kLabel,
        currentI: null,
        currentJ: null,
        candidateDist: null,
        oldDist: null,
        improved: false,
        hasNegativeCycle: false,
        negativeCycleVertices: [],
        phase: 'SELECT_K',
      }
    );

    for (let i = 0; i < n; i++) {
      if (dist[i][k] === Infinity) continue;

      for (let j = 0; j < n; j++) {
        if (dist[k][j] === Infinity) continue;

        const candidate = dist[i][k] + dist[k][j];
        const currentBest = dist[i][j];
        const willImprove = candidate < currentBest;

        // Bỏ qua các phép thử tầm thường đi qua chính k hoặc tự nối không cải thiện
        if ((i === k || j === k || i === j) && !willImprove) {
          continue;
        }

        const iLabel = vertices[i];
        const jLabel = vertices[j];

        // Tô màu đồ thị: k = SELECTED (vàng), i & j = FOUND (xanh dương), cạnh liên quan = ACCESS (cyan)
        resetGraphHighlights(graph);
        const nodeK = findNode(graph.nodes, kLabel);
        const nodeI = findNode(graph.nodes, iLabel);
        const nodeJ = findNode(graph.nodes, jLabel);

        if (nodeI) {
          nodeI.state = 'FOUND';
          nodeI.auxiliary = { badge: i === j ? 'i=j' : 'i' };
        }
        if (nodeJ && j !== i) {
          nodeJ.state = 'FOUND';
          nodeJ.auxiliary = { badge: 'j' };
        }
        if (nodeK) {
          nodeK.state = 'SELECTED';
          nodeK.auxiliary = {
            badge: k === i ? 'k=i' : k === j ? 'k=j' : 'k',
          };
        }

        const edgeIK = findEdge(graph.edges, iLabel, kLabel);
        const edgeKJ = findEdge(graph.edges, kLabel, jLabel);
        const edgeIJ = findEdge(graph.edges, iLabel, jLabel);
        if (edgeIK) edgeIK.state = 'ACCESS';
        if (edgeKJ) edgeKJ.state = 'ACCESS';
        if (edgeIJ) edgeIJ.state = 'SHIFTING';

        // Bước so sánh dist[i][k] + dist[k][j] với dist[i][j]
        yield makeStep(
          buildDPTableState(dist, vertices, {
            compareCells: [
              [i, k],
              [k, j],
            ],
            selectedCell: [i, j],
          }),
          `Xét (${iLabel} → ${kLabel} → ${jLabel}): dist[${iLabel}][${kLabel}] (${formatDist(dist[i][k])}) + dist[${kLabel}][${jLabel}] (${formatDist(dist[k][j])}) = ${candidate} vs dist[${iLabel}][${jLabel}] = ${formatDist(currentBest)}.`,
          11,
          {
            currentK: kLabel,
            currentI: iLabel,
            currentJ: jLabel,
            candidateDist: candidate,
            oldDist: currentBest,
            improved: false,
            hasNegativeCycle: false,
            negativeCycleVertices: [],
            phase: 'COMPARE',
          }
        );

        if (willImprove) {
          dist[i][j] = candidate;
          next[i][j] = next[i][k];

          if (edgeIK) edgeIK.state = 'SELECTED';
          if (edgeKJ) edgeKJ.state = 'SELECTED';
          if (edgeIJ) edgeIJ.state = 'DEFAULT';

          const isNegativeDiag = i === j && candidate < 0;
          if (isNegativeDiag && nodeI) {
            nodeI.state = 'DELETED';
            nodeI.auxiliary = { badge: `${candidate}<0` };
          }

          yield makeStep(
            buildDPTableState(dist, vertices, {
              compareCells: [
                [i, k],
                [k, j],
              ],
              foundCells: isNegativeDiag ? undefined : [[i, j]],
              deletedCells: isNegativeDiag ? [[i, j]] : undefined,
            }),
            isNegativeDiag
              ? `Cập nhật dist[${iLabel}][${iLabel}] = ${candidate} < 0 (giảm từ ${formatDist(currentBest)})! Dấu hiệu chu trình âm qua ${kLabel}!`
              : `Cải thiện! Cập nhật dist[${iLabel}][${jLabel}] = ${candidate} (tốt hơn ${formatDist(currentBest)}) qua đỉnh trung gian ${kLabel}.`,
            12,
            {
              currentK: kLabel,
              currentI: iLabel,
              currentJ: jLabel,
              candidateDist: candidate,
              oldDist: currentBest,
              improved: true,
              hasNegativeCycle: false,
              negativeCycleVertices: [],
              phase: 'UPDATE',
            }
          );
        }
      }
    }
  }

  // Kiểm tra đường chéo chính để phát hiện chu trình âm: dist[i][i] < 0
  resetGraphHighlights(graph);
  const diagCells: [number, number][] = vertices.map((_, idx) => [idx, idx]);

  yield makeStep(
    buildDPTableState(dist, vertices, {
      compareCells: diagCells,
    }),
    'Kiểm tra đường chéo chính dist[i][i] < 0 để phát hiện chu trình âm...',
    20,
    {
      currentK: null,
      currentI: null,
      currentJ: null,
      candidateDist: null,
      oldDist: null,
      improved: false,
      hasNegativeCycle: false,
      negativeCycleVertices: [],
      phase: 'CHECK_CYCLE',
    }
  );

  const negDiagIndices: number[] = [];
  for (let i = 0; i < n; i++) {
    if (dist[i][i] < 0) {
      negDiagIndices.push(i);
    }
  }

  if (negDiagIndices.length > 0) {
    const negVerts = negDiagIndices.map((idx) => vertices[idx]);
    const negSet = new Set(negVerts);

    for (const node of graph.nodes) {
      if (negSet.has(node.id)) {
        const idx = vertices.indexOf(node.id);
        node.state = 'DELETED';
        node.auxiliary = { badge: `${dist[idx][idx]}` };
      }
    }
    for (const edge of graph.edges) {
      if (negSet.has(edge.source) && negSet.has(edge.target)) {
        edge.state = 'DELETED';
      }
    }

    yield makeStep(
      buildDPTableState(dist, vertices, {
        deletedCells: negDiagIndices.map((idx) => [idx, idx] as [number, number]),
      }),
      `Phát hiện chu trình âm! Các phần tử trên đường chéo chính âm: ${negDiagIndices
        .map((idx) => `dist[${vertices[idx]}][${vertices[idx]}] = ${dist[idx][idx]}`)
        .join(', ')}.`,
      21,
      {
        currentK: null,
        currentI: negVerts[0] ?? null,
        currentJ: negVerts[0] ?? null,
        candidateDist: null,
        oldDist: null,
        improved: false,
        hasNegativeCycle: true,
        negativeCycleVertices: negVerts,
        phase: 'NEGATIVE_CYCLE',
      }
    );
    return;
  }

  for (const node of graph.nodes) {
    node.state = 'FOUND';
  }

  yield makeStep(
    buildDPTableState(dist, vertices, {
      foundCells: diagCells,
    }),
    'Hoàn thành Floyd–Warshall! Đã tìm được đường đi ngắn nhất giữa mọi cặp đỉnh (không có chu trình âm).',
    23,
    {
      currentK: null,
      currentI: null,
      currentJ: null,
      candidateDist: null,
      oldDist: null,
      improved: false,
      hasNegativeCycle: false,
      negativeCycleVertices: [],
      phase: 'DONE',
    }
  );
}
