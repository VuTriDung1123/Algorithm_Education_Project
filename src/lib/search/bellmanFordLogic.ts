import { GraphStateData, DSAnimationStep } from '../data-structures/types';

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

const toDistancesRecord = (
    distances: Map<string, number>,
    graph: GraphStateData
): Record<string, number> => {
    const record: Record<string, number> = {};
    for (const node of graph.nodes) {
        record[node.id] = distances.get(node.id) ?? Infinity;
    }
    return record;
};

export const createBellmanFordGraph = (includeNegativeCycle = false): GraphStateData => {
    return {
        nodes: [
            { id: 'S', value: 'S', x: 10, y: 50, state: 'DEFAULT' },
            { id: 'A', value: 'A', x: 40, y: 20, state: 'DEFAULT' },
            { id: 'B', value: 'B', x: 40, y: 80, state: 'DEFAULT' },
            { id: 'C', value: 'C', x: 70, y: 20, state: 'DEFAULT' },
            { id: 'D', value: 'D', x: 70, y: 80, state: 'DEFAULT' },
        ],
        edges: [
            { id: 'e1', source: 'S', target: 'A', weight: 6, state: 'DEFAULT', isDirected: true },
            { id: 'e2', source: 'S', target: 'B', weight: 7, state: 'DEFAULT', isDirected: true },
            { id: 'e3', source: 'A', target: 'C', weight: 5, state: 'DEFAULT', isDirected: true },
            { id: 'e4', source: 'A', target: 'D', weight: -4, state: 'DEFAULT', isDirected: true },
            { id: 'e5', source: 'A', target: 'B', weight: 8, state: 'DEFAULT', isDirected: true },
            { id: 'e6', source: 'B', target: 'C', weight: -3, state: 'DEFAULT', isDirected: true },
            { id: 'e7', source: 'B', target: 'D', weight: 9, state: 'DEFAULT', isDirected: true },
            {
                id: 'e8',
                source: 'C',
                target: 'A',
                weight: includeNegativeCycle ? -6 : -2,
                state: 'DEFAULT',
                isDirected: true,
            },
            { id: 'e9', source: 'C', target: 'D', weight: 7, state: 'DEFAULT', isDirected: true },
        ],
    };
};

export function* generateBellmanFord(
    startNodeId = 'S',
    includeNegativeCycle = false
): Generator<DSAnimationStep> {
    const graph = createBellmanFordGraph(includeNegativeCycle);
    const startIdx = graph.nodes.findIndex((n) => n.id === startNodeId);

    if (startIdx === -1) {
        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Không tìm thấy đỉnh bắt đầu "${startNodeId}" trong đồ thị.`,
            codeLine: 1,
            auxiliary: { distances: {}, hasCycle: false },
        };
        return;
    }

    const distances = new Map<string, number>();
    for (const node of graph.nodes) {
        distances.set(node.id, Infinity);
    }
    distances.set(startNodeId, 0);
    graph.nodes[startIdx].state = 'FOUND';

    yield {
        arrayState: [],
        graphState: cloneGraph(graph),
        message: `Khởi tạo khoảng cách: ${startNodeId} = 0, các đỉnh khác = ∞`,
        codeLine: 4,
        auxiliary: { distances: toDistancesRecord(distances, graph), hasCycle: false },
    };

    graph.nodes[startIdx].state = 'DEFAULT';

    for (let i = 0; i < graph.nodes.length - 1; i++) {
        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Lặp lần ${i + 1} / ${graph.nodes.length - 1} (Tối đa V - 1 lần)`,
            codeLine: 6,
            auxiliary: { distances: toDistancesRecord(distances, graph), hasCycle: false },
        };

        for (const edge of graph.edges) {
            const edgeIdx = graph.edges.findIndex((e) => e.id === edge.id);
            const uIdx = graph.nodes.findIndex((n) => n.id === edge.source);
            const vIdx = graph.nodes.findIndex((n) => n.id === edge.target);

            if (edgeIdx === -1 || uIdx === -1 || vIdx === -1) continue;

            const weight = edge.weight ?? 0;
            graph.edges[edgeIdx].state = 'ACCESS';
            graph.nodes[uIdx].state = 'SELECTED';
            graph.nodes[vIdx].state = 'SELECTED';

            yield {
                arrayState: [],
                graphState: cloneGraph(graph),
                message: `Xét cạnh ${edge.source} -> ${edge.target} (Trọng số: ${weight})`,
                codeLine: 7,
                auxiliary: { distances: toDistancesRecord(distances, graph), hasCycle: false },
            };

            const distU = distances.get(edge.source) ?? Infinity;
            const distV = distances.get(edge.target) ?? Infinity;

            if (distU !== Infinity && distU + weight < distV) {
                const nextDist = distU + weight;
                distances.set(edge.target, nextDist);
                graph.edges[edgeIdx].state = 'FOUND';
                graph.nodes[vIdx].state = 'FOUND';

                yield {
                    arrayState: [],
                    graphState: cloneGraph(graph),
                    message: `Cập nhật khoảng cách tới ${edge.target} = ${nextDist}`,
                    codeLine: 9,
                    auxiliary: { distances: toDistancesRecord(distances, graph), hasCycle: false },
                };
            }

            graph.edges[edgeIdx].state = 'DEFAULT';
            graph.nodes[uIdx].state = 'DEFAULT';
            graph.nodes[vIdx].state = 'DEFAULT';
        }
    }

    yield {
        arrayState: [],
        graphState: cloneGraph(graph),
        message: `Bắt đầu kiểm tra chu trình âm (lần duyệt thứ V)...`,
        codeLine: 15,
        auxiliary: { distances: toDistancesRecord(distances, graph), hasCycle: false },
    };

    for (const edge of graph.edges) {
        const edgeIdx = graph.edges.findIndex((e) => e.id === edge.id);
        const uIdx = graph.nodes.findIndex((n) => n.id === edge.source);
        const vIdx = graph.nodes.findIndex((n) => n.id === edge.target);

        if (edgeIdx === -1 || uIdx === -1 || vIdx === -1) continue;

        const weight = edge.weight ?? 0;
        const distU = distances.get(edge.source) ?? Infinity;
        const distV = distances.get(edge.target) ?? Infinity;

        if (distU !== Infinity && distU + weight < distV) {
            graph.edges[edgeIdx].state = 'DELETED';
            graph.nodes[uIdx].state = 'DELETED';
            graph.nodes[vIdx].state = 'DELETED';

            yield {
                arrayState: [],
                graphState: cloneGraph(graph),
                message: `Phát hiện chu trình âm qua cạnh ${edge.source} -> ${edge.target} (trọng số ${weight})!`,
                codeLine: 17,
                auxiliary: { distances: toDistancesRecord(distances, graph), hasCycle: true },
            };
            return;
        }
    }

    for (const node of graph.nodes) {
        if ((distances.get(node.id) ?? Infinity) !== Infinity) {
            node.state = 'FOUND';
        }
    }

    yield {
        arrayState: [],
        graphState: cloneGraph(graph),
        message: `Hoàn thành Bellman-Ford! Không phát hiện chu trình âm.`,
        codeLine: 20,
        auxiliary: { distances: toDistancesRecord(distances, graph), hasCycle: false },
    };
}
