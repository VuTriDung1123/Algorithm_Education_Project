import {
  DSAnimationStep,
  DSAuxiliary,
  GraphEdgeData,
  GraphNodeData,
  GraphStateData,
  MemoryState,
} from '../data-structures/types';

export type TarjanPresetId = 'classic' | 'cross';

export type TarjanEdgeKind = 'TREE' | 'BACK' | 'CROSS';

export interface TarjanActiveEdge {
  source: string;
  target: string;
  kind: TarjanEdgeKind;
}

export interface TarjanAuxiliary extends DSAuxiliary {
  disc: Record<string, number>;
  low: Record<string, number>;
  onStack: Record<string, boolean>;
  stack: string[];
  sccs: string[][];
  timer: number;
  currentNode?: string;
  activeEdge?: TarjanActiveEdge;
  poppingRoot?: string;
}

export interface TarjanStep extends DSAnimationStep {
  graphState: GraphStateData;
  codeLine: number;
  auxiliary: TarjanAuxiliary;
}

export interface TarjanPresetMeta {
  id: TarjanPresetId;
  label: string;
  description: string;
}

export const TARJAN_PRESETS: readonly TarjanPresetMeta[] = [
  {
    id: 'classic',
    label: 'Đồ thị chuẩn (7 đỉnh · 3 SCC)',
    description: '7 đỉnh A–G với 3 SCC {A,B,C}, {D,E}, {F,G} kèm back-edge và cross-edge C→F.',
  },
  {
    id: 'cross',
    label: 'Đồ thị mở rộng (8 đỉnh · 4 SCC)',
    description: '8 đỉnh A–H với 4 SCC {A,B}, {C,D,E}, {F}, {G,H}, nhiều cross-edge và 2 cây DFS.',
  },
];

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

export const createTarjanGraph = (preset: TarjanPresetId = 'classic'): GraphStateData => {
  if (preset === 'cross') {
    const nodes: GraphNodeData[] = [
      { id: 'A', value: 'A', x: 13, y: 24, state: 'DEFAULT' },
      { id: 'B', value: 'B', x: 33, y: 24, state: 'DEFAULT' },
      { id: 'C', value: 'C', x: 18, y: 74, state: 'DEFAULT' },
      { id: 'D', value: 'D', x: 46, y: 74, state: 'DEFAULT' },
      { id: 'E', value: 'E', x: 32, y: 50, state: 'DEFAULT' },
      { id: 'F', value: 'F', x: 54, y: 24, state: 'DEFAULT' },
      { id: 'G', value: 'G', x: 74, y: 24, state: 'DEFAULT' },
      { id: 'H', value: 'H', x: 86, y: 62, state: 'DEFAULT' },
    ];

    // Adjacency order chosen intentionally so B->F finishes {F} before D->F (cross-edge),
    // and G starts a second DFS root with cross-edges G->F and H->D into already-finished SCCs.
    const edges: GraphEdgeData[] = [
      { id: 'e1', source: 'A', target: 'B', state: 'DEFAULT', isDirected: true },
      { id: 'e2', source: 'B', target: 'F', state: 'DEFAULT', isDirected: true },
      { id: 'e3', source: 'B', target: 'A', state: 'DEFAULT', isDirected: true },
      { id: 'e4', source: 'A', target: 'C', state: 'DEFAULT', isDirected: true },
      { id: 'e5', source: 'C', target: 'D', state: 'DEFAULT', isDirected: true },
      { id: 'e6', source: 'D', target: 'F', state: 'DEFAULT', isDirected: true },
      { id: 'e7', source: 'D', target: 'E', state: 'DEFAULT', isDirected: true },
      { id: 'e8', source: 'E', target: 'C', state: 'DEFAULT', isDirected: true },
      { id: 'e9', source: 'G', target: 'F', state: 'DEFAULT', isDirected: true },
      { id: 'e10', source: 'G', target: 'H', state: 'DEFAULT', isDirected: true },
      { id: 'e11', source: 'H', target: 'D', state: 'DEFAULT', isDirected: true },
      { id: 'e12', source: 'H', target: 'G', state: 'DEFAULT', isDirected: true },
    ];

    return { nodes, edges };
  }

  const nodes: GraphNodeData[] = [
    { id: 'A', value: 'A', x: 14, y: 24, state: 'DEFAULT' },
    { id: 'B', value: 'B', x: 34, y: 46, state: 'DEFAULT' },
    { id: 'C', value: 'C', x: 14, y: 76, state: 'DEFAULT' },
    { id: 'D', value: 'D', x: 58, y: 22, state: 'DEFAULT' },
    { id: 'E', value: 'E', x: 84, y: 24, state: 'DEFAULT' },
    { id: 'F', value: 'F', x: 58, y: 76, state: 'DEFAULT' },
    { id: 'G', value: 'G', x: 84, y: 76, state: 'DEFAULT' },
  ];

  // Adjacency order chosen so B visits D before C, finalizing {F,G} and {D,E} first;
  // then C inspects C->F (cross-edge to finished SCC with disc[F] < disc[C] -> ignored!)
  // before C->A (back-edge to stack root A -> lowers low[C] to 0!).
  const edges: GraphEdgeData[] = [
    { id: 'e1', source: 'A', target: 'B', state: 'DEFAULT', isDirected: true },
    { id: 'e2', source: 'B', target: 'D', state: 'DEFAULT', isDirected: true },
    { id: 'e3', source: 'B', target: 'C', state: 'DEFAULT', isDirected: true },
    { id: 'e4', source: 'C', target: 'F', state: 'DEFAULT', isDirected: true },
    { id: 'e5', source: 'C', target: 'A', state: 'DEFAULT', isDirected: true },
    { id: 'e6', source: 'D', target: 'E', state: 'DEFAULT', isDirected: true },
    { id: 'e7', source: 'E', target: 'D', state: 'DEFAULT', isDirected: true },
    { id: 'e8', source: 'E', target: 'F', state: 'DEFAULT', isDirected: true },
    { id: 'e9', source: 'F', target: 'G', state: 'DEFAULT', isDirected: true },
    { id: 'e10', source: 'G', target: 'F', state: 'DEFAULT', isDirected: true },
  ];

  return { nodes, edges };
};

interface VisualSyncOptions {
  currentNode?: string;
  inspectNode?: string;
  activeEdge?: { id: string; state: MemoryState };
  highlightedSccIndex?: number;
  highlightAllSccs?: boolean;
}

export function* generateTarjanSCC(
  preset: TarjanPresetId = 'classic'
): Generator<TarjanStep> {
  const graph = createTarjanGraph(preset);
  const disc: Record<string, number> = {};
  const low: Record<string, number> = {};
  const onStack: Record<string, boolean> = {};
  const nodeScc = new Map<string, number>();

  for (const node of graph.nodes) {
    disc[node.id] = -1;
    low[node.id] = -1;
    onStack[node.id] = false;
  }

  const adj = new Map<string, GraphEdgeData[]>();
  for (const node of graph.nodes) {
    adj.set(node.id, []);
  }
  for (const edge of graph.edges) {
    adj.get(edge.source)?.push(edge);
  }

  const stack: string[] = [];
  const sccs: string[][] = [];
  let timer = 0;

  const syncGraphVisuals = (opts: VisualSyncOptions = {}) => {
    for (const node of graph.nodes) {
      const sccIdx = nodeScc.get(node.id);
      const isDiscovered = disc[node.id] !== -1;
      const badge = isDiscovered ? `${disc[node.id]}/${low[node.id]}` : undefined;
      const subLabel =
        sccIdx !== undefined
          ? `SCC #${sccIdx + 1}`
          : onStack[node.id]
            ? 'onStack'
            : undefined;

      let state: MemoryState = 'DEFAULT';
      if (opts.highlightAllSccs && sccIdx !== undefined) {
        state = 'FOUND';
      } else if (
        opts.highlightedSccIndex !== undefined &&
        sccIdx === opts.highlightedSccIndex
      ) {
        state = 'FOUND';
      } else if (opts.currentNode === node.id) {
        state = 'SELECTED';
      } else if (opts.inspectNode === node.id) {
        state = 'ACCESS';
      } else if (onStack[node.id]) {
        state = 'SHIFTING';
      }

      node.state = state;
      node.auxiliary = {
        badge,
        subLabel,
        sccIndex: sccIdx,
      };
    }

    for (const edge of graph.edges) {
      if (opts.activeEdge && opts.activeEdge.id === edge.id) {
        edge.state = opts.activeEdge.state;
        continue;
      }

      const srcScc = nodeScc.get(edge.source);
      const tgtScc = nodeScc.get(edge.target);
      if (srcScc !== undefined && srcScc === tgtScc) {
        edge.state = 'FOUND';
      } else {
        edge.state = 'DEFAULT';
      }
    }
  };

  const buildStep = (
    message: string,
    codeLine: number,
    meta: {
      currentNode?: string;
      activeEdge?: TarjanActiveEdge;
      poppingRoot?: string;
    } = {}
  ): TarjanStep => ({
    arrayState: [],
    graphState: cloneGraph(graph),
    message,
    codeLine,
    auxiliary: {
      disc: { ...disc },
      low: { ...low },
      onStack: { ...onStack },
      stack: [...stack],
      sccs: sccs.map((group) => [...group]),
      timer,
      currentNode: meta.currentNode,
      activeEdge: meta.activeEdge ? { ...meta.activeEdge } : undefined,
      poppingRoot: meta.poppingRoot,
    },
  });

  syncGraphVisuals();
  yield buildStep(
    `Khởi tạo Tarjan SCC: đặt disc[u] = -1 cho cả ${graph.nodes.length} đỉnh, timer = 0, Stack rỗng.`,
    4
  );

  function* dfs(u: string): Generator<TarjanStep> {
    disc[u] = timer;
    low[u] = timer;
    timer += 1;
    stack.push(u);
    onStack[u] = true;

    syncGraphVisuals({ currentNode: u });
    yield buildStep(
      `Thăm đỉnh ${u}: gán disc[${u}] = low[${u}] = ${disc[u]}, đẩy ${u} vào Tarjan Stack (onStack[${u}] = true).`,
      8,
      { currentNode: u }
    );

    const outgoing = adj.get(u) ?? [];
    for (const edge of outgoing) {
      const v = edge.target;

      if (disc[v] === -1) {
        syncGraphVisuals({
          currentNode: u,
          inspectNode: v,
          activeEdge: { id: edge.id, state: 'SELECTED' },
        });
        yield buildStep(
          `Cạnh cây (Tree Edge) ${u} → ${v}: đỉnh ${v} chưa thăm (disc[${v}] = -1), gọi đệ quy dfs(${v}).`,
          13,
          {
            currentNode: u,
            activeEdge: { source: u, target: v, kind: 'TREE' },
          }
        );

        yield* dfs(v);

        const prevLow = low[u];
        low[u] = Math.min(low[u], low[v]);
        syncGraphVisuals({
          currentNode: u,
          activeEdge: { id: edge.id, state: 'ACCESS' },
        });
        yield buildStep(
          prevLow !== low[u]
            ? `Quay lui từ ${v} về ${u} (Tree Edge): cập nhật low[${u}] = min(${prevLow}, low[${v}]=${low[v]}) = ${low[u]}.`
            : `Quay lui từ ${v} về ${u} (Tree Edge): giữ nguyên low[${u}] = min(${prevLow}, low[${v}]=${low[v]}) = ${low[u]}.`,
          14,
          {
            currentNode: u,
            activeEdge: { source: u, target: v, kind: 'TREE' },
          }
        );
      } else if (onStack[v]) {
        const prevLow = low[u];
        low[u] = Math.min(low[u], disc[v]);
        syncGraphVisuals({
          currentNode: u,
          inspectNode: v,
          activeEdge: { id: edge.id, state: 'SHIFTING' },
        });
        yield buildStep(
          prevLow !== low[u]
            ? `Cạnh ngược (Back-Edge) ${u} → ${v}: đỉnh ${v} đang trên Stack → cập nhật low[${u}] = min(${prevLow}, disc[${v}]=${disc[v]}) = ${low[u]}!`
            : `Cạnh ngược (Back-Edge) ${u} → ${v}: đỉnh ${v} đang trên Stack → low[${u}] = min(${prevLow}, disc[${v}]=${disc[v]}) = ${low[u]}.`,
          16,
          {
            currentNode: u,
            activeEdge: { source: u, target: v, kind: 'BACK' },
          }
        );
      } else {
        const targetScc = (nodeScc.get(v) ?? 0) + 1;
        syncGraphVisuals({
          currentNode: u,
          activeEdge: { id: edge.id, state: 'DELETED' },
        });
        yield buildStep(
          `Cạnh chéo (Cross-Edge) ${u} → ${v}: đỉnh ${v} đã chốt vào SCC #${targetScc} (onStack[${v}] = false, disc[${v}] = ${disc[v]}) → BỎ QUA để không làm sai lệch low[${u}] = ${low[u]}!`,
          18,
          {
            currentNode: u,
            activeEdge: { source: u, target: v, kind: 'CROSS' },
          }
        );
      }
    }

    if (low[u] === disc[u]) {
      const nextSccIdx = sccs.length;
      syncGraphVisuals({ currentNode: u });
      yield buildStep(
        `Phát hiện gốc SCC! low[${u}] === disc[${u}] === ${disc[u]} → Bắt đầu pop các đỉnh khỏi Stack cho tới ${u} để chốt SCC #${nextSccIdx + 1}.`,
        22,
        { currentNode: u, poppingRoot: u }
      );

      const component: string[] = [];
      let popped: string | undefined;
      do {
        popped = stack.pop();
        if (popped === undefined) break;
        onStack[popped] = false;
        component.push(popped);
        nodeScc.set(popped, nextSccIdx);

        syncGraphVisuals({ highlightedSccIndex: nextSccIdx });
        yield buildStep(
          `Pop đỉnh ${popped} khỏi Stack (onStack[${popped}] = false) → gán vào SCC #${nextSccIdx + 1}: {${component.join(', ')}}.`,
          26,
          { currentNode: popped, poppingRoot: u }
        );
      } while (popped !== u);

      sccs.push(component);
      syncGraphVisuals({ highlightedSccIndex: nextSccIdx });
      yield buildStep(
        `Chốt thành công SCC #${nextSccIdx + 1} = {${component.join(', ')}} (gốc ${u}, kích thước ${component.length}).`,
        30,
        { currentNode: u }
      );
    }
  }

  for (const node of graph.nodes) {
    if (disc[node.id] === -1) {
      syncGraphVisuals({ currentNode: node.id });
      yield buildStep(
        `Vòng lặp ngoài: đỉnh ${node.id} chưa thăm (disc[${node.id}] = -1) → khởi chạy dfs(${node.id}).`,
        35,
        { currentNode: node.id }
      );
      yield* dfs(node.id);
    }
  }

  syncGraphVisuals({ highlightAllSccs: true });
  const summary = sccs.map((g, idx) => `#${idx + 1}{${g.join(',')}}`).join(' · ');
  yield buildStep(
    `Hoàn tất Tarjan trong đúng 1 lượt DFS O(V + E)! Tìm được ${sccs.length} SCC: ${summary}.`,
    37
  );
}
