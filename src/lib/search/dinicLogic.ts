import {
  DSAnimationStep,
  GraphEdgeData,
  GraphNodeData,
  GraphStateData,
  MemoryState,
} from '../data-structures/types';

export type DinicPresetId = 'clrs' | 'backward';

export interface DinicPresetMeta {
  id: DinicPresetId;
  label: string;
  subtitle: string;
  expectedMaxFlow: number;
}

export interface BlockingPushRecord {
  phase: number;
  pushIndex: number;
  pathNodes: string[];
  pathText: string;
  pushed: number;
  cumulativeFlow: number;
  usedBackwardEdge: boolean;
}

export interface DinicEdgeSummary {
  id: string;
  source: string;
  target: string;
  flow: number;
  capacity: number;
  isSaturated: boolean;
}

export type DinicStage = 'INIT' | 'BFS_LEVEL' | 'DFS_BLOCKING' | 'PHASE_DONE' | 'COMPLETE';

export interface DinicAuxData {
  stage: DinicStage;
  phase: number;
  maxFlow: number;
  phaseFlow: number;
  currentPushed: number | null;
  levels: Record<string, number>;
  pointers: Record<string, number>;
  bfsQueue: string[];
  dfsStack: string[];
  activePathText: string | null;
  usedBackwardEdge: boolean;
  pushHistory: BlockingPushRecord[];
  minCutSourceSide: string[];
  minCutSinkSide: string[];
  minCutEdges: string[];
  minCutCapacity: number | null;
  isComplete: boolean;
  edgeFlows: DinicEdgeSummary[];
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

interface PathArcStep {
  from: string;
  to: string;
  origEdgeIdx: number;
  isReverse: boolean;
}

export const DINIC_PRESETS: DinicPresetMeta[] = [
  {
    id: 'clrs',
    label: 'Mạng CLRS kinh điển (6 đỉnh · Max Flow = 23)',
    subtitle: 'Pha 1 (L[T]=3) đẩy 2 đường luồng chặn (+12, +4) trong 1 lần BFS · Pha 2 (L[T]=4) đẩy +7',
    expectedMaxFlow: 23,
  },
  {
    id: 'backward',
    label: 'Đa pha phân tầng + Đẩy ngược dư (Max Flow = 19)',
    subtitle: 'Pha 1 (L[T]=3) đẩy +10, +2 và cắt tỉa đỉnh cụt · Pha 2 (L[T]=5) đổi tầng qua cạnh ngược B↩A',
    expectedMaxFlow: 19,
  },
];

const PRESET_BLUEPRINTS: Record<
  DinicPresetId,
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

function addFlow(edge: FlowEdgeRuntime, isReverse: boolean, delta: number): void {
  if (isReverse) {
    edge.flow -= delta;
  } else {
    edge.flow += delta;
  }
}

function summarizeEdgeFlows(runtimeEdges: FlowEdgeRuntime[]): DinicEdgeSummary[] {
  return runtimeEdges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    flow: e.flow,
    capacity: e.capacity,
    isSaturated: e.flow === e.capacity,
  }));
}

function clonePushHistory(history: BlockingPushRecord[]): BlockingPushRecord[] {
  return history.map((item) => ({
    ...item,
    pathNodes: [...item.pathNodes],
  }));
}

function formatPathSteps(steps: PathArcStep[]): string {
  if (steps.length === 0) return '';
  let text = steps[0].from;
  for (const s of steps) {
    text += s.isReverse ? ` ↩ ${s.to}` : ` → ${s.to}`;
  }
  return text;
}

function toLevelRecord(
  nodeBlueprints: NodeBlueprint[],
  levelMap: Map<string, number>
): Record<string, number> {
  const rec: Record<string, number> = {};
  for (const n of nodeBlueprints) {
    rec[n.id] = levelMap.get(n.id) ?? -1;
  }
  return rec;
}

function toPointerRecord(
  nodeBlueprints: NodeBlueprint[],
  ptrMap: Map<string, number>
): Record<string, number> {
  const rec: Record<string, number> = {};
  for (const n of nodeBlueprints) {
    rec[n.id] = ptrMap.get(n.id) ?? 0;
  }
  return rec;
}

function computeLevelEdgeStates(
  runtimeEdges: FlowEdgeRuntime[],
  levelMap: Map<string, number>
): Map<number, MemoryState> {
  const states = new Map<number, MemoryState>();
  runtimeEdges.forEach((edge, idx) => {
    const lu = levelMap.get(edge.source) ?? -1;
    const lv = levelMap.get(edge.target) ?? -1;
    const fwdValid = lu !== -1 && lv === lu + 1 && edge.capacity - edge.flow > 0;
    const revValid = lv !== -1 && lu === lv + 1 && edge.flow > 0;

    if (fwdValid) {
      states.set(idx, 'ACCESS');
    } else if (revValid) {
      states.set(idx, 'SHIFTING');
    } else if (edge.flow === edge.capacity) {
      states.set(idx, 'DELETED');
    } else {
      states.set(idx, 'DEFAULT');
    }
  });
  return states;
}

function buildSnapshot(
  nodeBlueprints: NodeBlueprint[],
  runtimeEdges: FlowEdgeRuntime[],
  sourceId: string,
  sinkId: string,
  nodeStates: Map<string, MemoryState>,
  edgeStates: Map<number, MemoryState>,
  levelMap?: Map<string, number>,
  showLevelBadges = false,
  nodeSubLabels?: Map<string, string>
): GraphStateData {
  const nodes: GraphNodeData[] = nodeBlueprints.map((nb) => {
    let badge: string | undefined;
    if (showLevelBadges && levelMap) {
      const lv = levelMap.get(nb.id) ?? -1;
      badge = lv >= 0 ? `L${lv}` : 'L∞';
    } else {
      badge = nb.id === sourceId ? 'SRC' : nb.id === sinkId ? 'SNK' : undefined;
    }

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

export function createDinicGraph(presetId: DinicPresetId = 'clrs'): GraphStateData {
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
    new Map<number, MemoryState>(),
    undefined,
    false
  );
}

export function* generateDinic(
  presetId: DinicPresetId = 'clrs'
): Generator<DSAnimationStep> {
  const blueprint = PRESET_BLUEPRINTS[presetId];
  const { sourceId, sinkId, nodes: nodeBlueprints } = blueprint;

  const runtimeEdges: FlowEdgeRuntime[] = blueprint.edges.map((e) => ({
    ...e,
    flow: 0,
  }));

  // Residual adjacency: forward arcs first, then reverse arcs per node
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
  let phase = 0;
  let phaseFlow = 0;
  let totalPushIndex = 0;
  const pushHistory: BlockingPushRecord[] = [];
  const levelMap = new Map<string, number>();
  const ptrMap = new Map<string, number>();

  for (const node of nodeBlueprints) {
    levelMap.set(node.id, -1);
    ptrMap.set(node.id, 0);
  }

  const makePointerSubLabels = (deadNodes: Set<string>): Map<string, string> => {
    const labels = new Map<string, string>();
    for (const node of nodeBlueprints) {
      if (node.id === sinkId) continue;
      const lv = levelMap.get(node.id) ?? -1;
      if (lv < 0) continue;
      const deg = (residualAdj.get(node.id) ?? []).length;
      const ptr = ptrMap.get(node.id) ?? 0;
      if (deadNodes.has(node.id) || ptr >= deg) {
        labels.set(node.id, 'Cụt');
      } else {
        labels.set(node.id, `ptr:${ptr}/${deg}`);
      }
    }
    return labels;
  };

  const makeStep = (
    stage: DinicStage,
    message: string,
    codeLine: number,
    nodeStates: Map<string, MemoryState>,
    edgeStates: Map<number, MemoryState>,
    options?: {
      showLevelBadges?: boolean;
      currentPushed?: number | null;
      bfsQueue?: string[];
      dfsStack?: string[];
      activePathText?: string | null;
      usedBackwardEdge?: boolean;
      minCutSourceSide?: string[];
      minCutSinkSide?: string[];
      minCutEdges?: string[];
      minCutCapacity?: number | null;
      isComplete?: boolean;
      nodeSubLabels?: Map<string, string>;
    }
  ): DSAnimationStep => {
    const aux: DinicAuxData = {
      stage,
      phase,
      maxFlow,
      phaseFlow,
      currentPushed: options?.currentPushed ?? null,
      levels: toLevelRecord(nodeBlueprints, levelMap),
      pointers: toPointerRecord(nodeBlueprints, ptrMap),
      bfsQueue: options?.bfsQueue ? [...options.bfsQueue] : [],
      dfsStack: options?.dfsStack ? [...options.dfsStack] : [],
      activePathText: options?.activePathText ?? null,
      usedBackwardEdge: options?.usedBackwardEdge ?? false,
      pushHistory: clonePushHistory(pushHistory),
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
        levelMap,
        options?.showLevelBadges ?? false,
        options?.nodeSubLabels
      ),
      message,
      codeLine,
      auxiliary: {
        ...aux,
        queue: [...aux.bfsQueue],
        stack: [...aux.dfsStack],
      },
    };
  };

  // Step 0: Initialization
  const initNodeStates = new Map<string, MemoryState>([
    [sourceId, 'FOUND'],
    [sinkId, 'SELECTED'],
  ]);
  yield makeStep(
    'INIT',
    `Khởi tạo thuật toán Dinic (${blueprint.edges.length} cạnh): flow = 0 trên mọi cạnh, maxFlow = 0. Chuẩn bị vòng lặp 2 pha: BFS phân tầng → DFS đẩy luồng chặn.`,
    2,
    initNodeStates,
    new Map<number, MemoryState>(),
    { showLevelBadges: false }
  );

  // Main Dinic 2-phase loop
  while (true) {
    const nextPhaseNumber = phase + 1;
    phaseFlow = 0;

    // Reset levels for Phase 1 (BFS Level Graph)
    for (const node of nodeBlueprints) {
      levelMap.set(node.id, -1);
    }
    levelMap.set(sourceId, 0);
    const queue: string[] = [sourceId];

    const bfsStartNodeStates = new Map<string, MemoryState>([[sourceId, 'SELECTED']]);
    yield makeStep(
      'BFS_LEVEL',
      `[Pha ${nextPhaseNumber} — Bước 1: BFS dựng Đồ thị Phân tầng] Đặt level[${sourceId}] = L0, các đỉnh khác = -1 (L∞).`,
      16,
      bfsStartNodeStates,
      new Map<number, MemoryState>(),
      { showLevelBadges: true, bfsQueue: queue }
    );

    const bfsDiscoveredEdges = new Map<number, MemoryState>();

    while (queue.length > 0) {
      const u = queue.shift() as string;
      const lu = levelMap.get(u) ?? 0;

      const popNodeStates = new Map<string, MemoryState>();
      for (const node of nodeBlueprints) {
        const lv = levelMap.get(node.id) ?? -1;
        if (node.id === u) {
          popNodeStates.set(node.id, 'SELECTED');
        } else if (lv >= 0) {
          popNodeStates.set(node.id, 'ACCESS');
        }
      }

      yield makeStep(
        'BFS_LEVEL',
        `[Pha ${nextPhaseNumber} · BFS] Lấy đỉnh ${u} (L${lu}) khỏi hàng đợi, tìm các đỉnh kề chưa gán tầng qua cạnh thặng dư (res > 0).`,
        19,
        popNodeStates,
        new Map(bfsDiscoveredEdges),
        { showLevelBadges: true, bfsQueue: queue }
      );

      const arcs = residualAdj.get(u) ?? [];
      for (const arc of arcs) {
        const origEdge = runtimeEdges[arc.origEdgeIdx];
        const resCap = getResidualCap(origEdge, arc.isReverse);
        if ((levelMap.get(arc.to) ?? -1) !== -1 || resCap <= 0) {
          continue;
        }

        const nextLevel = lu + 1;
        levelMap.set(arc.to, nextLevel);
        queue.push(arc.to);
        bfsDiscoveredEdges.set(arc.origEdgeIdx, arc.isReverse ? 'SHIFTING' : 'ACCESS');

        const discoverNodeStates = new Map<string, MemoryState>();
        for (const node of nodeBlueprints) {
          const lv = levelMap.get(node.id) ?? -1;
          if (node.id === u) {
            discoverNodeStates.set(node.id, 'SELECTED');
          } else if (node.id === arc.to) {
            discoverNodeStates.set(
              node.id,
              arc.isReverse ? 'SHIFTING' : node.id === sinkId ? 'FOUND' : 'ACCESS'
            );
          } else if (lv >= 0) {
            discoverNodeStates.set(node.id, 'ACCESS');
          }
        }

        const arcDesc = arc.isReverse
          ? `cạnh dư ngược ${u} ↩ ${arc.to} (res = ${resCap} từ ${origEdge.source}→${origEdge.target})`
          : `cạnh xuôi ${u} → ${arc.to} (res = ${resCap})`;

        yield makeStep(
          'BFS_LEVEL',
          `[Pha ${nextPhaseNumber} · BFS] Gán level[${arc.to}] = L${nextLevel} qua ${arcDesc}.`,
          22,
          discoverNodeStates,
          new Map(bfsDiscoveredEdges),
          {
            showLevelBadges: true,
            bfsQueue: queue,
            usedBackwardEdge: arc.isReverse,
          }
        );
      }
    }

    const sinkLevel = levelMap.get(sinkId) ?? -1;

    if (sinkLevel === -1) {
      // Terminating BFS: T is unreachable -> Min-Cut found!
      const stopNodeStates = new Map<string, MemoryState>();
      for (const node of nodeBlueprints) {
        const lv = levelMap.get(node.id) ?? -1;
        stopNodeStates.set(node.id, lv >= 0 ? 'ACCESS' : 'DELETED');
      }

      yield makeStep(
        'BFS_LEVEL',
        `[Pha ${nextPhaseNumber} · BFS kết thúc] Đích ${sinkId} không thể tới được (level[${sinkId}] = -1 / L∞). Thuật toán Dinic dừng!`,
        27,
        stopNodeStates,
        computeLevelEdgeStates(runtimeEdges, levelMap),
        { showLevelBadges: true }
      );

      // Compute exact Min-Cut
      const sSide = nodeBlueprints
        .filter((n) => (levelMap.get(n.id) ?? -1) >= 0)
        .map((n) => n.id);
      const tSide = nodeBlueprints
        .filter((n) => (levelMap.get(n.id) ?? -1) === -1)
        .map((n) => n.id);
      const cutEdgeIndices = new Set<number>();
      const cutEdgeLabels: string[] = [];
      let cutCapacity = 0;

      runtimeEdges.forEach((edge, idx) => {
        if (
          (levelMap.get(edge.source) ?? -1) >= 0 &&
          (levelMap.get(edge.target) ?? -1) === -1
        ) {
          cutEdgeIndices.add(idx);
          cutEdgeLabels.push(`${edge.source}→${edge.target} (${edge.flow}/${edge.capacity})`);
          cutCapacity += edge.capacity;
        }
      });

      const finalNodeStates = new Map<string, MemoryState>();
      const finalSubLabels = new Map<string, string>();
      for (const node of nodeBlueprints) {
        const reachable = (levelMap.get(node.id) ?? -1) >= 0;
        finalNodeStates.set(node.id, reachable ? 'FOUND' : 'DELETED');
        finalSubLabels.set(node.id, reachable ? 'S-Cut' : 'T-Cut');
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
        'COMPLETE',
        `Hoàn thành thuật toán Dinic sau ${phase} pha đẩy luồng! Max Flow = ${maxFlow} = Min-Cut (${cutCapacity}) qua: ${cutEdgeLabels.join(', ')}.`,
        11,
        finalNodeStates,
        finalEdgeStates,
        {
          showLevelBadges: true,
          minCutSourceSide: sSide,
          minCutSinkSide: tSide,
          minCutEdges: cutEdgeLabels,
          minCutCapacity: cutCapacity,
          isComplete: true,
          nodeSubLabels: finalSubLabels,
        }
      );
      return;
    }

    // Level graph ready — increment active phase counter
    phase = nextPhaseNumber;
    for (const node of nodeBlueprints) {
      ptrMap.set(node.id, 0);
    }
    const deadNodes = new Set<string>();

    const levelReadyNodeStates = new Map<string, MemoryState>();
    for (const node of nodeBlueprints) {
      const lv = levelMap.get(node.id) ?? -1;
      if (node.id === sinkId) {
        levelReadyNodeStates.set(node.id, 'FOUND');
      } else if (lv >= 0) {
        levelReadyNodeStates.set(node.id, 'ACCESS');
      } else {
        levelReadyNodeStates.set(node.id, 'DELETED');
      }
    }

    yield makeStep(
      'DFS_BLOCKING',
      `[Pha ${phase} — Đồ thị phân tầng hoàn tất] Đích ${sinkId} ở tầng L${sinkLevel}. Khởi tạo con trỏ cạnh hiện tại (ptr = 0) để đẩy Luồng chặn (Blocking Flow) bằng DFS!`,
      5,
      levelReadyNodeStates,
      computeLevelEdgeStates(runtimeEdges, levelMap),
      {
        showLevelBadges: true,
        nodeSubLabels: makePointerSubLabels(deadNodes),
      }
    );

    // Phase 2: Repeated DFS pushing blocking flow with Current-Arc Pointer
    let pushedSteps: PathArcStep[] = [];

    function* dfsBlockingFlow(
      u: string,
      incomingFlow: number,
      stackNodes: string[],
      stackArcs: PathArcStep[]
    ): Generator<DSAnimationStep, number> {
      if (u === sinkId) {
        const pathText = formatPathSteps(stackArcs);
        const usedBackward = stackArcs.some((a) => a.isReverse);
        const reachedNodeStates = new Map<string, MemoryState>();
        for (const nid of stackNodes) {
          reachedNodeStates.set(nid, nid === sinkId ? 'FOUND' : 'SELECTED');
        }
        const reachedEdgeStates = computeLevelEdgeStates(runtimeEdges, levelMap);
        for (const stepArc of stackArcs) {
          reachedEdgeStates.set(
            stepArc.origEdgeIdx,
            stepArc.isReverse ? 'SHIFTING' : 'SELECTED'
          );
        }

        yield makeStep(
          'DFS_BLOCKING',
          `[Pha ${phase} · DFS] Chạm đích ${sinkId} theo đường phân tầng ${pathText} với nút cổ chai pushed = ${incomingFlow}!`,
          31,
          reachedNodeStates,
          reachedEdgeStates,
          {
            showLevelBadges: true,
            currentPushed: incomingFlow,
            dfsStack: stackNodes,
            activePathText: pathText,
            usedBackwardEdge: usedBackward,
            nodeSubLabels: makePointerSubLabels(deadNodes),
          }
        );

        pushedSteps = [...stackArcs];
        return incomingFlow;
      }

      const arcs = residualAdj.get(u) ?? [];
      const lu = levelMap.get(u) ?? -1;

      while ((ptrMap.get(u) ?? 0) < arcs.length) {
        const arcIdx = ptrMap.get(u) ?? 0;
        const arc = arcs[arcIdx];
        const origEdge = runtimeEdges[arc.origEdgeIdx];
        const resCap = getResidualCap(origEdge, arc.isReverse);
        const lv = levelMap.get(arc.to) ?? -1;

        if (lv === lu + 1 && resCap > 0) {
          const nextStep: PathArcStep = {
            from: u,
            to: arc.to,
            origEdgeIdx: arc.origEdgeIdx,
            isReverse: arc.isReverse,
          };
          const nextStackNodes = [...stackNodes, arc.to];
          const nextStackArcs = [...stackArcs, nextStep];
          const nextFlow = Math.min(incomingFlow, resCap);

          const exploreNodeStates = new Map<string, MemoryState>();
          for (const nid of nextStackNodes) {
            exploreNodeStates.set(nid, nid === arc.to && arc.isReverse ? 'SHIFTING' : 'SELECTED');
          }
          const exploreEdgeStates = computeLevelEdgeStates(runtimeEdges, levelMap);
          for (const sArc of nextStackArcs) {
            exploreEdgeStates.set(sArc.origEdgeIdx, sArc.isReverse ? 'SHIFTING' : 'SELECTED');
          }

          yield makeStep(
            'DFS_BLOCKING',
            `[Pha ${phase} · DFS] Từ ${u} (L${lu}) đi theo cạnh phân tầng ${u} ${arc.isReverse ? '↩' : '→'} ${arc.to} (L${lv}, dư = ${resCap}) với luồng tạm = ${nextFlow}.`,
            35,
            exploreNodeStates,
            exploreEdgeStates,
            {
              showLevelBadges: true,
              currentPushed: nextFlow,
              dfsStack: nextStackNodes,
              activePathText: formatPathSteps(nextStackArcs),
              usedBackwardEdge: nextStackArcs.some((a) => a.isReverse),
              nodeSubLabels: makePointerSubLabels(deadNodes),
            }
          );

          const tr = yield* dfsBlockingFlow(arc.to, nextFlow, nextStackNodes, nextStackArcs);
          if (tr > 0) {
            addFlow(origEdge, arc.isReverse, tr);
            return tr;
          }

          // arc.to returned 0 => dead-end edge, advance current-arc pointer
          ptrMap.set(u, arcIdx + 1);
          const deadNodeStates = new Map<string, MemoryState>();
          for (const nid of stackNodes) {
            deadNodeStates.set(nid, 'SELECTED');
          }
          deadNodeStates.set(arc.to, 'DELETED');

          yield makeStep(
            'DFS_BLOCKING',
            `[Pha ${phase} · Cắt tỉa Current-Arc] Nhánh ${u} → ${arc.to} không thể đẩy thêm tới ${sinkId}! Tăng ptr[${u}] = ${arcIdx + 1} để không duyệt lại nhánh cụt này.`,
            43,
            deadNodeStates,
            computeLevelEdgeStates(runtimeEdges, levelMap),
            {
              showLevelBadges: true,
              dfsStack: stackNodes,
              nodeSubLabels: makePointerSubLabels(deadNodes),
            }
          );
        } else {
          // Non-level or saturated arc: advance current-arc pointer silently
          ptrMap.set(u, arcIdx + 1);
        }
      }

      deadNodes.add(u);
      return 0;
    }

    while (true) {
      pushedSteps = [];
      const pushed = yield* dfsBlockingFlow(sourceId, Infinity, [sourceId], []);
      if (pushed <= 0) {
        break;
      }

      const pathNodes = [sourceId, ...pushedSteps.map((s) => s.to)];
      const pathText = formatPathSteps(pushedSteps);
      const usedBackwardEdge = pushedSteps.some((s) => s.isReverse);

      const updatedNodeStates = new Map<string, MemoryState>();
      for (const nid of pathNodes) {
        updatedNodeStates.set(nid, 'FOUND');
      }
      const updatedEdgeStates = computeLevelEdgeStates(runtimeEdges, levelMap);
      for (const stepArc of pushedSteps) {
        updatedEdgeStates.set(
          stepArc.origEdgeIdx,
          stepArc.isReverse ? 'SHIFTING' : 'FOUND'
        );
      }

      yield makeStep(
        'DFS_BLOCKING',
        `[Pha ${phase} · Đẩy luồng] Cập nhật cạnh dọc ${pathText} với pushed = ${pushed}${usedBackwardEdge ? ' (đẩy ngược cạnh dư ↩)' : ''}.`,
        38,
        updatedNodeStates,
        updatedEdgeStates,
        {
          showLevelBadges: true,
          currentPushed: pushed,
          dfsStack: pathNodes,
          activePathText: pathText,
          usedBackwardEdge,
          nodeSubLabels: makePointerSubLabels(deadNodes),
        }
      );

      totalPushIndex++;
      maxFlow += pushed;
      phaseFlow += pushed;

      pushHistory.push({
        phase,
        pushIndex: totalPushIndex,
        pathNodes,
        pathText,
        pushed,
        cumulativeFlow: maxFlow,
        usedBackwardEdge,
      });

      yield makeStep(
        'DFS_BLOCKING',
        `[Pha ${phase} · Cộng dồn] maxFlow = ${maxFlow - pushed} + ${pushed} = ${maxFlow} (luồng pha ${phase} = ${phaseFlow}). Tiếp tục DFS trong cùng đồ thị phân tầng!`,
        8,
        updatedNodeStates,
        updatedEdgeStates,
        {
          showLevelBadges: true,
          currentPushed: pushed,
          dfsStack: pathNodes,
          activePathText: pathText,
          usedBackwardEdge,
          nodeSubLabels: makePointerSubLabels(deadNodes),
        }
      );
    }

    // Blocking flow for this phase is complete!
    const phaseDoneNodeStates = new Map<string, MemoryState>();
    for (const node of nodeBlueprints) {
      const lv = levelMap.get(node.id) ?? -1;
      phaseDoneNodeStates.set(node.id, lv >= 0 ? 'ACCESS' : 'DELETED');
    }

    yield makeStep(
      'PHASE_DONE',
      `[Hoàn tất Pha ${phase}] DFS trả về 0 — Đã đạt Luồng chặn (Blocking Flow = +${phaseFlow}) trên đồ thị phân tầng L[T]=L${sinkLevel}! Bắt đầu BFS dựng đồ thị phân tầng mới.`,
      7,
      phaseDoneNodeStates,
      computeLevelEdgeStates(runtimeEdges, levelMap),
      {
        showLevelBadges: true,
        nodeSubLabels: makePointerSubLabels(deadNodes),
      }
    );
  }
}
