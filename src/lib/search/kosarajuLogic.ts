import {
  DSAnimationStep,
  DSAuxiliary,
  GraphEdgeData,
  GraphNodeData,
  GraphStateData,
  MemoryState,
} from '../data-structures/types';

export type KosarajuPresetId = 'classic' | 'cross';

export type KosarajuPhase = 'PASS1' | 'TRANSPOSE' | 'PASS2' | 'DONE';

export interface KosarajuAuxiliary extends DSAuxiliary {
  phase: KosarajuPhase;
  isTransposed: boolean;
  finishStack: string[];
  finishOrder: Record<string, number>;
  visitedPass1: string[];
  visitedPass2: string[];
  sccs: string[][];
  currentNode?: string;
  activeSccIndex?: number;
  poppedNode?: string;
}

export interface KosarajuStep extends DSAnimationStep {
  graphState: GraphStateData;
  codeLine: number;
  auxiliary: KosarajuAuxiliary;
}

export interface KosarajuPresetMeta {
  id: KosarajuPresetId;
  label: string;
  description: string;
}

export const KOSARAJU_PRESETS: readonly KosarajuPresetMeta[] = [
  {
    id: 'classic',
    label: 'Đồ thị chuẩn (7 đỉnh · 3 SCC)',
    description: '7 đỉnh A–G với 3 SCC {A,B,C}, {D,E}, {F,G} — minh họa trọn vẹn 3 pha DFS1 → Gᵀ → DFS2.',
  },
  {
    id: 'cross',
    label: 'Đồ thị mở rộng (8 đỉnh · 4 SCC)',
    description: '8 đỉnh A–H với 4 SCC {A,B}, {C,D,E}, {F}, {G,H} và 2 gốc duyệt ở Pha 1.',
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

export const createKosarajuGraph = (
  preset: KosarajuPresetId = 'classic'
): GraphStateData => {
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
  activeEdgeId?: string;
  activeEdgeState?: MemoryState;
  highlightAllEdgesShifting?: boolean;
  highlightedSccIndex?: number;
  highlightAllSccs?: boolean;
  skippedNode?: string;
}

export function* generateKosarajuSCC(
  preset: KosarajuPresetId = 'classic'
): Generator<KosarajuStep> {
  const graph = createKosarajuGraph(preset);

  const adj = new Map<string, GraphEdgeData[]>();
  for (const node of graph.nodes) {
    adj.set(node.id, []);
  }
  for (const edge of graph.edges) {
    adj.get(edge.source)?.push(edge);
  }

  const visited1 = new Set<string>();
  const visited2 = new Set<string>();
  const finishStack: string[] = [];
  const finishOrder: Record<string, number> = {};
  const nodeScc = new Map<string, number>();
  const sccs: string[][] = [];

  let phase: KosarajuPhase = 'PASS1';
  let isTransposed = false;

  const syncGraphVisuals = (opts: VisualSyncOptions = {}) => {
    for (const node of graph.nodes) {
      const fOrder = finishOrder[node.id];
      const badge = fOrder !== undefined ? `#${fOrder}` : undefined;
      const sccIdx = nodeScc.get(node.id);

      let subLabel: string | undefined;
      let state: MemoryState = 'DEFAULT';

      if (phase === 'PASS1') {
        if (fOrder !== undefined) {
          subLabel = 'in stack';
        }
        if (opts.currentNode === node.id) {
          state = 'SELECTED';
        } else if (opts.inspectNode === node.id) {
          state = 'ACCESS';
        } else if (fOrder !== undefined) {
          state = 'SHIFTING';
        } else if (visited1.has(node.id)) {
          state = 'ACCESS';
        }
      } else if (phase === 'TRANSPOSE') {
        subLabel = isTransposed ? 'Gᵀ' : 'in stack';
        state = 'DEFAULT';
      } else {
        // PASS2 or DONE
        if (sccIdx !== undefined) {
          subLabel = `SCC #${sccIdx + 1}`;
        } else if (finishStack.includes(node.id)) {
          subLabel = 'stack';
        }

        if (opts.highlightAllSccs && sccIdx !== undefined) {
          state = 'FOUND';
        } else if (opts.skippedNode === node.id && sccIdx !== undefined) {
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
        } else {
          state = 'DEFAULT';
        }
      }

      node.state = state;
      node.auxiliary = {
        badge,
        subLabel,
        sccIndex: phase === 'PASS2' || phase === 'DONE' ? sccIdx : undefined,
      };
    }

    for (const edge of graph.edges) {
      if (opts.highlightAllEdgesShifting) {
        edge.state = 'SHIFTING';
        continue;
      }

      if (opts.activeEdgeId === edge.id) {
        edge.state = opts.activeEdgeState ?? 'SELECTED';
        continue;
      }

      if (phase === 'PASS2' || phase === 'DONE') {
        const srcScc = nodeScc.get(edge.source);
        const tgtScc = nodeScc.get(edge.target);
        if (srcScc !== undefined && srcScc === tgtScc) {
          edge.state = 'FOUND';
          continue;
        }
      }

      edge.state = 'DEFAULT';
    }
  };

  const buildStep = (
    message: string,
    codeLine: number,
    meta: {
      currentNode?: string;
      activeSccIndex?: number;
      poppedNode?: string;
    } = {}
  ): KosarajuStep => ({
    arrayState: [],
    graphState: cloneGraph(graph),
    message,
    codeLine,
    auxiliary: {
      phase,
      isTransposed,
      finishStack: [...finishStack],
      stack: [...finishStack],
      finishOrder: { ...finishOrder },
      visitedPass1: Array.from(visited1),
      visitedPass2: Array.from(visited2),
      sccs: sccs.map((group) => [...group]),
      currentNode: meta.currentNode,
      activeSccIndex: meta.activeSccIndex,
      poppedNode: meta.poppedNode,
    },
  });

  // ============================================================================
  // PHASE 1: Pass 1 DFS on original graph G -> record finish-time stack
  // ============================================================================
  syncGraphVisuals();
  yield buildStep(
    `Pha 1 (DFS trên G): Khởi tạo tập visited rỗng và Finish Stack. Duyệt DFS trên đồ thị gốc để ghi thứ tự hoàn tất (#1 → #${graph.nodes.length}).`,
    2
  );

  function* dfs1(u: string): Generator<KosarajuStep> {
    visited1.add(u);
    syncGraphVisuals({ currentNode: u });
    yield buildStep(
      `Pha 1 · dfs1(${u}): Đánh dấu đã thăm đỉnh ${u} và xét các cạnh ra từ ${u} trên đồ thị gốc G.`,
      6,
      { currentNode: u }
    );

    const outgoing = adj.get(u) ?? [];
    for (const edge of outgoing) {
      const v = edge.target;
      if (!visited1.has(v)) {
        syncGraphVisuals({
          currentNode: u,
          inspectNode: v,
          activeEdgeId: edge.id,
          activeEdgeState: 'SELECTED',
        });
        yield buildStep(
          `Pha 1 · Cạnh ${u} → ${v}: đỉnh ${v} chưa thăm, đệ quy xuống dfs1(${v}).`,
          8,
          { currentNode: u }
        );
        yield* dfs1(v);
      }
    }

    finishStack.push(u);
    const rank = finishStack.length;
    finishOrder[u] = rank;
    syncGraphVisuals({ currentNode: u });
    yield buildStep(
      `Pha 1 · Hoàn tất đỉnh ${u}: đẩy ${u} vào Finish Stack với thứ tự kết thúc #${rank}.`,
      10,
      { currentNode: u }
    );
  }

  for (const node of graph.nodes) {
    if (!visited1.has(node.id)) {
      syncGraphVisuals({ currentNode: node.id });
      yield buildStep(
        `Pha 1 · Vòng lặp ngoài: đỉnh ${node.id} chưa thăm → bắt đầu dfs1(${node.id}).`,
        13,
        { currentNode: node.id }
      );
      yield* dfs1(node.id);
    }
  }

  // ============================================================================
  // PHASE 2: Build Transpose Graph G^T by reversing EVERY directed edge u -> v
  // ============================================================================
  phase = 'TRANSPOSE';
  syncGraphVisuals();
  yield buildStep(
    `Hoàn tất Pha 1! Finish Stack (đáy → đỉnh): [${finishStack.join(', ')}]. Chuẩn bị Pha 2: đảo ngược toàn bộ ${graph.edges.length} cạnh để tạo đồ thị chuyển vị Gᵀ.`,
    16
  );

  // Reverse EVERY directed edge (u -> v) into (v -> u), keeping edge IDs so arrows morph smoothly
  graph.edges = graph.edges.map((edge) => ({
    ...edge,
    source: edge.target,
    target: edge.source,
    isDirected: true,
    state: 'SHIFTING',
    auxiliary: edge.auxiliary ? { ...edge.auxiliary } : undefined,
  }));
  isTransposed = true;

  const adjT = new Map<string, GraphEdgeData[]>();
  for (const node of graph.nodes) {
    adjT.set(node.id, []);
  }
  for (const edge of graph.edges) {
    adjT.get(edge.source)?.push(edge);
  }

  syncGraphVisuals({ highlightAllEdgesShifting: true });
  yield buildStep(
    `Pha 2 · Chuyển vị đồ thị G → Gᵀ: Đã đảo ngược chiều toàn bộ ${graph.edges.length} cạnh (u → v thành v → u)! Các SCC được bảo toàn nhưng cầu nối giữa các SCC đã đảo chiều.`,
    20
  );

  // ============================================================================
  // PHASE 3: Pass 2 DFS on G^T popping vertices from Finish Stack (top-down)
  // ============================================================================
  phase = 'PASS2';
  syncGraphVisuals();
  yield buildStep(
    `Pha 3 (DFS trên Gᵀ): Xóa tập visited. Lần lượt pop đỉnh từ đỉnh Finish Stack (thứ tự kết thúc cao nhất trước) để gom từng SCC trên Gᵀ.`,
    24
  );

  function* dfs2(
    u: string,
    component: string[],
    sccIdx: number
  ): Generator<KosarajuStep> {
    visited2.add(u);
    component.push(u);
    nodeScc.set(u, sccIdx);

    syncGraphVisuals({
      currentNode: u,
      highlightedSccIndex: sccIdx,
    });
    yield buildStep(
      `Pha 3 · dfs2(${u}): Gom đỉnh ${u} vào SCC #${sccIdx + 1} = {${component.join(', ')}}.`,
      28,
      { currentNode: u, activeSccIndex: sccIdx }
    );

    const outgoingT = adjT.get(u) ?? [];
    for (const edge of outgoingT) {
      const v = edge.target;
      if (!visited2.has(v)) {
        syncGraphVisuals({
          currentNode: u,
          inspectNode: v,
          activeEdgeId: edge.id,
          activeEdgeState: 'SELECTED',
          highlightedSccIndex: sccIdx,
        });
        yield buildStep(
          `Pha 3 · Cạnh đảo ${u} → ${v} trên Gᵀ: đỉnh ${v} chưa thăm, mở rộng SCC #${sccIdx + 1} sang ${v}.`,
          30,
          { currentNode: u, activeSccIndex: sccIdx }
        );
        yield* dfs2(v, component, sccIdx);
      }
    }
  }

  while (finishStack.length > 0) {
    const u = finishStack.pop();
    if (u === undefined) break;

    if (visited2.has(u)) {
      const existingScc = (nodeScc.get(u) ?? 0) + 1;
      syncGraphVisuals({ skippedNode: u });
      yield buildStep(
        `Pha 3 · Pop đỉnh ${u} (#${finishOrder[u]}) từ Finish Stack: đã thuộc SCC #${existingScc}, bỏ qua.`,
        35,
        { currentNode: u, poppedNode: u }
      );
      continue;
    }

    const nextSccIdx = sccs.length;
    syncGraphVisuals({ currentNode: u });
    yield buildStep(
      `Pha 3 · Pop đỉnh ${u} (#${finishOrder[u]}) chưa thăm từ Finish Stack → khởi chạy dfs2(${u}) trên Gᵀ cho SCC #${nextSccIdx + 1}.`,
      37,
      { currentNode: u, poppedNode: u, activeSccIndex: nextSccIdx }
    );

    const component: string[] = [];
    yield* dfs2(u, component, nextSccIdx);
    sccs.push(component);

    syncGraphVisuals({ highlightedSccIndex: nextSccIdx });
    yield buildStep(
      `Chốt SCC #${nextSccIdx + 1} = {${component.join(', ')}}! Mọi cạnh ra khỏi nhóm này trên Gᵀ chỉ trỏ về các SCC đã duyệt trước nên DFS dừng đúng ranh giới.`,
      38,
      { currentNode: u, activeSccIndex: nextSccIdx }
    );
  }

  phase = 'DONE';
  syncGraphVisuals({ highlightAllSccs: true });
  const summary = sccs.map((g, idx) => `#${idx + 1}{${g.join(',')}}`).join(' · ');
  yield buildStep(
    `Hoàn tất Kosaraju (2 lượt DFS + chuyển vị Gᵀ, O(V + E))! Tìm được ${sccs.length} SCC: ${summary}.`,
    41
  );
}
