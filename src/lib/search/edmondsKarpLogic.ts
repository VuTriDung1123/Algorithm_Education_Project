import {
  DSAnimationStep,
  GraphEdgeData,
  GraphNodeData,
  GraphStateData,
  MemoryState,
} from '../data-structures/types';

export type EdmondsKarpPresetId = 'clrs' | 'backward';

export interface EdmondsKarpPresetMeta {
  id: EdmondsKarpPresetId;
  label: string;
  subtitle: string;
  expectedMaxFlow: number;
}

export interface AugmentingPathRecord {
  iteration: number;
  pathNodes: string[];
  pathText: string;
  bottleneck: number;
  cumulativeFlow: number;
  usedBackwardEdge: boolean;
}

export interface FlowEdgeSummary {
  id: string;
  source: string;
  target: string;
  flow: number;
  capacity: number;
  isSaturated: boolean;
}

export interface EdmondsKarpAuxData {
  maxFlow: number;
  currentBottleneck: number | null;
  bfsQueue: string[];
  bfsIteration: number;
  activePathNodes: string[];
  activePathText: string | null;
  usedBackwardEdge: boolean;
  pathHistory: AugmentingPathRecord[];
  minCutSourceSide: string[];
  minCutSinkSide: string[];
  minCutEdges: string[];
  minCutCapacity: number | null;
  isComplete: boolean;
  edgeFlows: FlowEdgeSummary[];
}

interface NodeBlueprint {
  id: string;
  value: string;
  x: number;
  y: number;
}

interface EdgeBlueprint {
  id: string;
  source: string;
  target: string;
  capacity: number;
}

interface FlowEdgeRuntime {
  id: string;
  source: string;
  target: string;
  capacity: number;
  flow: number;
}

interface ResidualArc {
  to: string;
  origEdgeIdx: number;
  isReverse: boolean;
}

interface ParentStep {
  from: string;
  origEdgeIdx: number;
  isReverse: boolean;
}

export const EDMONDS_KARP_PRESETS: EdmondsKarpPresetMeta[] = [
  {
    id: 'clrs',
    label: 'Mạng CLRS kinh điển (6 đỉnh · Max Flow = 23)',
    subtitle: 'S → {A, B, C, D} → T · 9 cạnh có hướng · Minh họa đa đường tăng luồng & Min-Cut',
    expectedMaxFlow: 23,
  },
  {
    id: 'backward',
    label: 'Mạng đẩy ngược dư (Backward Residual · Max Flow = 19)',
    subtitle: 'BFS chọn cầu A→B trước, sau đó phải đẩy ngược luồng B↩A trên đồ thị thặng dư để đạt tối ưu',
    expectedMaxFlow: 19,
  },
];

const PRESET_BLUEPRINTS: Record<
  EdmondsKarpPresetId,
  { sourceId: string; sinkId: string; nodes: NodeBlueprint[]; edges: EdgeBlueprint[] }
> = {
  clrs: {
    sourceId: 'S',
    sinkId: 'T',
    nodes: [
      { id: 'S', value: 'S', x: 10, y: 50 },
      { id: 'A', value: 'A', x: 36, y: 20 },
      { id: 'B', value: 'B', x: 36, y: 80 },
      { id: 'C', value: 'C', x: 66, y: 20 },
      { id: 'D', value: 'D', x: 66, y: 80 },
      { id: 'T', value: 'T', x: 90, y: 50 },
    ],
    edges: [
      { id: 'e1', source: 'S', target: 'A', capacity: 16 },
      { id: 'e2', source: 'S', target: 'B', capacity: 13 },
      { id: 'e3', source: 'A', target: 'C', capacity: 12 },
      { id: 'e4', source: 'B', target: 'A', capacity: 4 },
      { id: 'e5', source: 'B', target: 'D', capacity: 14 },
      { id: 'e6', source: 'C', target: 'B', capacity: 9 },
      { id: 'e7', source: 'C', target: 'T', capacity: 20 },
      { id: 'e8', source: 'D', target: 'C', capacity: 7 },
      { id: 'e9', source: 'D', target: 'T', capacity: 4 },
    ],
  },
  backward: {
    sourceId: 'S',
    sinkId: 'T',
    nodes: [
      { id: 'S', value: 'S', x: 10, y: 50 },
      { id: 'A', value: 'A', x: 36, y: 20 },
      { id: 'C', value: 'C', x: 36, y: 80 },
      { id: 'D', value: 'D', x: 64, y: 20 },
      { id: 'B', value: 'B', x: 64, y: 80 },
      { id: 'T', value: 'T', x: 90, y: 50 },
    ],
    edges: [
      { id: 'e1', source: 'S', target: 'A', capacity: 12 },
      { id: 'e2', source: 'S', target: 'C', capacity: 8 },
      { id: 'e3', source: 'A', target: 'B', capacity: 10 },
      { id: 'e4', source: 'A', target: 'D', capacity: 9 },
      { id: 'e5', source: 'C', target: 'B', capacity: 8 },
      { id: 'e6', source: 'B', target: 'T', capacity: 10 },
      { id: 'e7', source: 'D', target: 'T', capacity: 9 },
    ],
  },
};

function getResidualCap(edge: FlowEdgeRuntime, isReverse: boolean): number {
  return isReverse ? edge.flow : edge.capacity - edge.flow;
}

function buildSnapshot(
  nodeBlueprints: NodeBlueprint[],
  runtimeEdges: FlowEdgeRuntime[],
  sourceId: string,
  sinkId: string,
  nodeStates: Map<string, MemoryState>,
  edgeStates: Map<number, MemoryState>,
  nodeBadges?: Map<string, string>,
  nodeSubLabels?: Map<string, string>
): GraphStateData {
  const nodes: GraphNodeData[] = nodeBlueprints.map((nb) => {
    const defaultBadge = nb.id === sourceId ? 'SRC' : nb.id === sinkId ? 'SNK' : undefined;
    const badge = nodeBadges?.get(nb.id) ?? defaultBadge;
    const subLabel = nodeSubLabels?.get(nb.id);
    const aux: GraphNodeData['auxiliary'] = {};
    if (badge) aux.badge = badge;
    if (subLabel) aux.subLabel = subLabel;

    return {
      id: nb.id,
      value: nb.value,
      x: nb.x,
      y: nb.y,
      state: nodeStates.get(nb.id) ?? 'DEFAULT',
      auxiliary: Object.keys(aux).length > 0 ? aux : undefined,
    };
  });

  const edges: GraphEdgeData[] = runtimeEdges.map((edge, idx) => {
    const isSaturated = edge.flow === edge.capacity;
    const explicitState = edgeStates.get(idx);
    const state: MemoryState = explicitState ?? (isSaturated ? 'DELETED' : 'DEFAULT');
    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      weight: edge.capacity,
      isDirected: true,
      state,
      auxiliary: {
        label: `${edge.flow}/${edge.capacity}`,
        flow: edge.flow,
        capacity: edge.capacity,
        isSaturated,
      },
    };
  });

  return { nodes, edges };
}

function summarizeEdgeFlows(runtimeEdges: FlowEdgeRuntime[]): FlowEdgeSummary[] {
  return runtimeEdges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    flow: e.flow,
    capacity: e.capacity,
    isSaturated: e.flow === e.capacity,
  }));
}

function clonePathHistory(history: AugmentingPathRecord[]): AugmentingPathRecord[] {
  return history.map((item) => ({
    ...item,
    pathNodes: [...item.pathNodes],
  }));
}

function formatAugmentingPath(
  pathSteps: { from: string; to: string; isReverse: boolean }[]
): string {
  if (pathSteps.length === 0) return '';
  let result = pathSteps[0].from;
  for (const step of pathSteps) {
    result += step.isReverse ? ` ↩ ${step.to}` : ` → ${step.to}`;
  }
  return result;
}

export function createEdmondsKarpGraph(presetId: EdmondsKarpPresetId = 'clrs'): GraphStateData {
  const blueprint = PRESET_BLUEPRINTS[presetId];
  const runtimeEdges: FlowEdgeRuntime[] = blueprint.edges.map((e) => ({
    ...e,
    flow: 0,
  }));
  return buildSnapshot(
    blueprint.nodes,
    runtimeEdges,
    blueprint.sourceId,
    blueprint.sinkId,
    new Map<string, MemoryState>(),
    new Map<number, MemoryState>()
  );
}

export function* generateEdmondsKarp(
  presetId: EdmondsKarpPresetId = 'clrs'
): Generator<DSAnimationStep> {
  const blueprint = PRESET_BLUEPRINTS[presetId];
  const { sourceId, sinkId, nodes: nodeBlueprints } = blueprint;

  const runtimeEdges: FlowEdgeRuntime[] = blueprint.edges.map((e) => ({
    ...e,
    flow: 0,
  }));

  // Build residual adjacency list: forward arcs first, then reverse arcs per node
  const residualAdj = new Map<string, ResidualArc[]>();
  for (const node of nodeBlueprints) {
    residualAdj.set(node.id, []);
  }
  runtimeEdges.forEach((edge, idx) => {
    residualAdj.get(edge.source)?.push({
      to: edge.target,
      origEdgeIdx: idx,
      isReverse: false,
    });
  });
  runtimeEdges.forEach((edge, idx) => {
    residualAdj.get(edge.target)?.push({
      to: edge.source,
      origEdgeIdx: idx,
      isReverse: true,
    });
  });

  let maxFlow = 0;
  let bfsIteration = 0;
  const pathHistory: AugmentingPathRecord[] = [];

  const makeStep = (
    message: string,
    codeLine: number,
    nodeStates: Map<string, MemoryState>,
    edgeStates: Map<number, MemoryState>,
    options?: {
      currentBottleneck?: number | null;
      bfsQueue?: string[];
      activePathNodes?: string[];
      activePathText?: string | null;
      usedBackwardEdge?: boolean;
      minCutSourceSide?: string[];
      minCutSinkSide?: string[];
      minCutEdges?: string[];
      minCutCapacity?: number | null;
      isComplete?: boolean;
      nodeBadges?: Map<string, string>;
      nodeSubLabels?: Map<string, string>;
    }
  ): DSAnimationStep => {
    const aux: EdmondsKarpAuxData = {
      maxFlow,
      currentBottleneck: options?.currentBottleneck ?? null,
      bfsQueue: options?.bfsQueue ? [...options.bfsQueue] : [],
      bfsIteration,
      activePathNodes: options?.activePathNodes ? [...options.activePathNodes] : [],
      activePathText: options?.activePathText ?? null,
      usedBackwardEdge: options?.usedBackwardEdge ?? false,
      pathHistory: clonePathHistory(pathHistory),
      minCutSourceSide: options?.minCutSourceSide ? [...options.minCutSourceSide] : [],
      minCutSinkSide: options?.minCutSinkSide ? [...options.minCutSinkSide] : [],
      minCutEdges: options?.minCutEdges ? [...options.minCutEdges] : [],
      minCutCapacity: options?.minCutCapacity ?? null,
      isComplete: options?.isComplete ?? false,
      edgeFlows: summarizeEdgeFlows(runtimeEdges),
    };

    return {
      arrayState: [],
      graphState: buildSnapshot(
        nodeBlueprints,
        runtimeEdges,
        sourceId,
        sinkId,
        nodeStates,
        edgeStates,
        options?.nodeBadges,
        options?.nodeSubLabels
      ),
      message,
      codeLine,
      auxiliary: {
        ...aux,
        queue: [...aux.bfsQueue],
      },
    };
  };

  // Step 0: Initialization
  const initNodeStates = new Map<string, MemoryState>([
    [sourceId, 'FOUND'],
    [sinkId, 'SELECTED'],
  ]);
  yield makeStep(
    `Khởi tạo mạng luồng (${blueprint.edges.length} cạnh): đặt flow = 0 trên mọi cạnh, maxFlow = 0. Nguồn ${sourceId} → Đích ${sinkId}.`,
    2,
    initNodeStates,
    new Map<number, MemoryState>()
  );

  while (true) {
    bfsIteration++;
    const parent = new Map<string, ParentStep>();
    const visited = new Set<string>([sourceId]);
    const queue: string[] = [sourceId];
    const bfsTreeEdges = new Map<number, MemoryState>();
    const subLabels = new Map<string, string>([[sourceId, 'gốc']]);

    const startNodeStates = new Map<string, MemoryState>([[sourceId, 'ACCESS']]);
    yield makeStep(
      `Lần BFS #${bfsIteration}: Bắt đầu từ đỉnh nguồn ${sourceId} để tìm đường tăng luồng ít cạnh nhất trên đồ thị thặng dư.`,
      6,
      startNodeStates,
      new Map<number, MemoryState>(),
      { bfsQueue: queue, nodeSubLabels: subLabels }
    );

    while (queue.length > 0 && !visited.has(sinkId)) {
      const u = queue.shift() as string;
      const popNodeStates = new Map<string, MemoryState>();
      for (const v of visited) {
        popNodeStates.set(v, v === u ? 'SELECTED' : 'ACCESS');
      }

      yield makeStep(
        `BFS #${bfsIteration}: Lấy đỉnh ${u} ra khỏi hàng đợi, duyệt các cạnh thặng dư còn dung lượng (res > 0).`,
        10,
        popNodeStates,
        new Map(bfsTreeEdges),
        { bfsQueue: queue, nodeSubLabels: subLabels }
      );

      const arcs = residualAdj.get(u) ?? [];
      for (const arc of arcs) {
        const origEdge = runtimeEdges[arc.origEdgeIdx];
        const resCap = getResidualCap(origEdge, arc.isReverse);
        if (visited.has(arc.to) || resCap <= 0) {
          continue;
        }

        visited.add(arc.to);
        parent.set(arc.to, {
          from: u,
          origEdgeIdx: arc.origEdgeIdx,
          isReverse: arc.isReverse,
        });
        queue.push(arc.to);
        subLabels.set(arc.to, arc.isReverse ? `↩${u}` : `←${u}`);
        bfsTreeEdges.set(arc.origEdgeIdx, arc.isReverse ? 'SHIFTING' : 'ACCESS');

        const discoverNodeStates = new Map<string, MemoryState>();
        for (const v of visited) {
          if (v === u) {
            discoverNodeStates.set(v, 'SELECTED');
          } else if (v === arc.to) {
            discoverNodeStates.set(v, arc.isReverse ? 'SHIFTING' : v === sinkId ? 'FOUND' : 'ACCESS');
          } else {
            discoverNodeStates.set(v, 'ACCESS');
          }
        }

        const edgeDesc = arc.isReverse
          ? `cạnh dư ngược ${u} ↩ ${arc.to} (có thể giảm luồng trên ${origEdge.source}→${origEdge.target}, dư = ${resCap})`
          : `cạnh xuôi ${u} → ${arc.to} (dư = ${resCap}/${origEdge.capacity})`;

        yield makeStep(
          `BFS #${bfsIteration}: Khám phá ${arc.to} qua ${edgeDesc}. Đẩy ${arc.to} vào hàng đợi.`,
          14,
          discoverNodeStates,
          new Map(bfsTreeEdges),
          {
            bfsQueue: queue,
            usedBackwardEdge: arc.isReverse,
            nodeSubLabels: subLabels,
          }
        );

        if (arc.to === sinkId) {
          break;
        }
      }
    }

    if (!visited.has(sinkId)) {
      const unreachableNodeStates = new Map<string, MemoryState>();
      for (const node of nodeBlueprints) {
        unreachableNodeStates.set(node.id, visited.has(node.id) ? 'ACCESS' : 'DELETED');
      }
      yield makeStep(
        `BFS #${bfsIteration}: Hàng đợi rỗng và không thể tới đích ${sinkId}! Không còn đường tăng luồng nào trên đồ thị thặng dư.`,
        19,
        unreachableNodeStates,
        new Map(bfsTreeEdges),
        { bfsQueue: [], nodeSubLabels: subLabels }
      );

      // Compute exact Min-Cut (S-reachable vs T-side)
      const sSide = nodeBlueprints.filter((n) => visited.has(n.id)).map((n) => n.id);
      const tSide = nodeBlueprints.filter((n) => !visited.has(n.id)).map((n) => n.id);
      const cutEdgeIndices = new Set<number>();
      const cutEdgeLabels: string[] = [];
      let cutCapacity = 0;

      runtimeEdges.forEach((edge, idx) => {
        if (visited.has(edge.source) && !visited.has(edge.target)) {
          cutEdgeIndices.add(idx);
          cutEdgeLabels.push(`${edge.source}→${edge.target} (${edge.flow}/${edge.capacity})`);
          cutCapacity += edge.capacity;
        }
      });

      const finalNodeStates = new Map<string, MemoryState>();
      const finalBadges = new Map<string, string>();
      const finalSubLabels = new Map<string, string>();
      for (const node of nodeBlueprints) {
        if (visited.has(node.id)) {
          finalNodeStates.set(node.id, 'FOUND');
          finalBadges.set(node.id, 'S-Cut');
          if (node.id === sourceId) finalSubLabels.set(node.id, 'Nguồn');
        } else {
          finalNodeStates.set(node.id, 'DELETED');
          finalBadges.set(node.id, 'T-Cut');
          if (node.id === sinkId) finalSubLabels.set(node.id, 'Đích');
        }
      }

      const finalEdgeStates = new Map<number, MemoryState>();
      runtimeEdges.forEach((edge, idx) => {
        if (cutEdgeIndices.has(idx)) {
          finalEdgeStates.set(idx, 'DELETED');
        } else if (edge.flow > 0) {
          finalEdgeStates.set(idx, 'FOUND');
        } else {
          finalEdgeStates.set(idx, 'DEFAULT');
        }
      });

      yield makeStep(
        `Hoàn thành Edmonds–Karp! Max Flow = ${maxFlow} = Min-Cut (${cutCapacity}) qua các cạnh cắt: ${cutEdgeLabels.join(', ')}.`,
        31,
        finalNodeStates,
        finalEdgeStates,
        {
          minCutSourceSide: sSide,
          minCutSinkSide: tSide,
          minCutEdges: cutEdgeLabels,
          minCutCapacity: cutCapacity,
          isComplete: true,
          nodeBadges: finalBadges,
          nodeSubLabels: finalSubLabels,
        }
      );
      return;
    }

    // Reconstruct shortest augmenting path S -> ... -> T
    const reversedSteps: { from: string; to: string; origEdgeIdx: number; isReverse: boolean }[] = [];
    let cur = sinkId;
    while (cur !== sourceId) {
      const p = parent.get(cur);
      if (!p) break;
      reversedSteps.push({
        from: p.from,
        to: cur,
        origEdgeIdx: p.origEdgeIdx,
        isReverse: p.isReverse,
      });
      cur = p.from;
    }
    const pathSteps = reversedSteps.reverse();
    const pathNodes = [sourceId, ...pathSteps.map((s) => s.to)];
    const pathText = formatAugmentingPath(pathSteps);
    const usedBackwardEdge = pathSteps.some((s) => s.isReverse);

    let bottleneck = Infinity;
    for (const step of pathSteps) {
      const res = getResidualCap(runtimeEdges[step.origEdgeIdx], step.isReverse);
      if (res < bottleneck) {
        bottleneck = res;
      }
    }

    const bottleneckNodeStates = new Map<string, MemoryState>();
    for (const nid of pathNodes) {
      bottleneckNodeStates.set(nid, nid === sinkId ? 'FOUND' : 'SELECTED');
    }
    const bottleneckEdgeStates = new Map<number, MemoryState>();
    for (const step of pathSteps) {
      bottleneckEdgeStates.set(step.origEdgeIdx, step.isReverse ? 'SHIFTING' : 'SELECTED');
    }

    yield makeStep(
      `Tìm thấy đường tăng luồng ngắn nhất (${pathSteps.length} cạnh): ${pathText}. Nút cổ chai Bottleneck Δ = ${bottleneck}${usedBackwardEdge ? ' (có sử dụng cạnh dư ngược!)' : ''}.`,
      23,
      bottleneckNodeStates,
      bottleneckEdgeStates,
      {
        currentBottleneck: bottleneck,
        bfsQueue: queue,
        activePathNodes: pathNodes,
        activePathText: pathText,
        usedBackwardEdge,
        nodeSubLabels: subLabels,
      }
    );

    // Augment flow along path (forward += bottleneck, reverse -= bottleneck)
    const backwardDetails: string[] = [];
    for (const step of pathSteps) {
      const edge = runtimeEdges[step.origEdgeIdx];
      if (step.isReverse) {
        const before = edge.flow;
        edge.flow -= bottleneck;
        backwardDetails.push(`${edge.source}→${edge.target}: ${before}→${edge.flow}/${edge.capacity}`);
      } else {
        edge.flow += bottleneck;
      }
    }

    const augmentNodeStates = new Map<string, MemoryState>();
    for (const nid of pathNodes) {
      augmentNodeStates.set(nid, 'FOUND');
    }
    const augmentEdgeStates = new Map<number, MemoryState>();
    for (const step of pathSteps) {
      augmentEdgeStates.set(step.origEdgeIdx, step.isReverse ? 'SHIFTING' : 'FOUND');
    }

    yield makeStep(
      usedBackwardEdge
        ? `Cập nhật luồng dọc ${pathText} với Δ = ${bottleneck} — Đẩy ngược cạnh dư (${backwardDetails.join(', ')}) để tái phân phối luồng!`
        : `Tăng luồng thêm Δ = ${bottleneck} dọc đường ${pathText} trên mọi cạnh xuôi.`,
      27,
      augmentNodeStates,
      augmentEdgeStates,
      {
        currentBottleneck: bottleneck,
        activePathNodes: pathNodes,
        activePathText: pathText,
        usedBackwardEdge,
      }
    );

    maxFlow += bottleneck;
    pathHistory.push({
      iteration: bfsIteration,
      pathNodes,
      pathText,
      bottleneck,
      cumulativeFlow: maxFlow,
      usedBackwardEdge,
    });

    const updatedEdgeStates = new Map<number, MemoryState>();
    for (const step of pathSteps) {
      const edge = runtimeEdges[step.origEdgeIdx];
      updatedEdgeStates.set(
        step.origEdgeIdx,
        step.isReverse ? 'SHIFTING' : edge.flow === edge.capacity ? 'DELETED' : 'FOUND'
      );
    }

    yield makeStep(
      `Cộng dồn tổng luồng: maxFlow = ${maxFlow - bottleneck} + ${bottleneck} = ${maxFlow}. Chuẩn bị lượt BFS tiếp theo.`,
      29,
      augmentNodeStates,
      updatedEdgeStates,
      {
        currentBottleneck: bottleneck,
        activePathNodes: pathNodes,
        activePathText: pathText,
        usedBackwardEdge,
      }
    );
  }
}
