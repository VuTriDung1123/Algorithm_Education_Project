import { GraphEdgeData, GraphStateData, DSAnimationStep } from '../data-structures/types';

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

export const createPrimGraph = (disconnected = false): GraphStateData => {
    const edges: GraphEdgeData[] = [
        { id: 'e1', source: 'A', target: 'B', weight: 4, state: 'DEFAULT', isDirected: false },
        { id: 'e2', source: 'A', target: 'D', weight: 2, state: 'DEFAULT', isDirected: false },
        { id: 'e4', source: 'B', target: 'D', weight: 1, state: 'DEFAULT', isDirected: false },
        { id: 'e7', source: 'C', target: 'E', weight: 1, state: 'DEFAULT', isDirected: false },
    ];

    if (!disconnected) {
        edges.splice(
            2,
            0,
            { id: 'e3', source: 'B', target: 'C', weight: 3, state: 'DEFAULT', isDirected: false }
        );
        edges.splice(
            4,
            0,
            { id: 'e5', source: 'D', target: 'C', weight: 5, state: 'DEFAULT', isDirected: false },
            { id: 'e6', source: 'D', target: 'E', weight: 4, state: 'DEFAULT', isDirected: false }
        );
    }

    return {
        nodes: [
            { id: 'A', value: 'A', x: 20, y: 50, state: 'DEFAULT' },
            { id: 'B', value: 'B', x: 50, y: 20, state: 'DEFAULT' },
            { id: 'C', value: 'C', x: 80, y: 50, state: 'DEFAULT' },
            { id: 'D', value: 'D', x: 50, y: 80, state: 'DEFAULT' },
            { id: 'E', value: 'E', x: 80, y: 80, state: 'DEFAULT' },
        ],
        edges,
    };
};

export function* generatePrim(
    startNodeId = 'A',
    customGraph?: GraphStateData
): Generator<DSAnimationStep> {
    const graph = customGraph ? cloneGraph(customGraph) : createPrimGraph();
    const mstEdgeLabels: string[] = [];
    let totalWeight = 0;

    const startNodeIdx = graph.nodes.findIndex((n) => n.id === startNodeId);
    if (startNodeIdx === -1) {
        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Không tìm thấy đỉnh bắt đầu "${startNodeId}" trong đồ thị.`,
            codeLine: 1,
            auxiliary: { mstEdges: [], mstWeight: 0 },
        };
        return;
    }

    const visited = new Set<string>([startNodeId]);
    graph.nodes[startNodeIdx].state = 'FOUND';

    yield {
        arrayState: [],
        graphState: cloneGraph(graph),
        message: `Bắt đầu với đỉnh ${startNodeId}`,
        codeLine: 2,
        auxiliary: { mstEdges: [...mstEdgeLabels], mstWeight: totalWeight },
    };

    while (visited.size < graph.nodes.length) {
        let minEdgeObj: GraphEdgeData | null = null;

        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Tìm cạnh có trọng số nhỏ nhất nối từ cây MST ra ngoài...`,
            codeLine: 5,
            auxiliary: { mstEdges: [...mstEdgeLabels], mstWeight: totalWeight },
        };

        for (const edge of graph.edges) {
            if (edge.state === 'FOUND') continue;

            const hasU = visited.has(edge.source);
            const hasV = visited.has(edge.target);

            if ((hasU && !hasV) || (!hasU && hasV)) {
                const edgeIdx = graph.edges.findIndex((e) => e.id === edge.id);
                if (edgeIdx === -1) continue;

                const weight = edge.weight ?? 0;
                graph.edges[edgeIdx].state = 'ACCESS';
                yield {
                    arrayState: [],
                    graphState: cloneGraph(graph),
                    message: `Kiểm tra cạnh ${edge.source}-${edge.target} (Trọng số: ${weight})`,
                    codeLine: 9,
                    auxiliary: { mstEdges: [...mstEdgeLabels], mstWeight: totalWeight },
                };
                graph.edges[edgeIdx].state = 'DEFAULT';

                if (!minEdgeObj || weight < (minEdgeObj.weight ?? 0)) {
                    minEdgeObj = edge;
                }
            }
        }

        if (!minEdgeObj) break;

        const edgeIdx = graph.edges.findIndex((e) => e.id === minEdgeObj.id);
        const uIdx = graph.nodes.findIndex((n) => n.id === minEdgeObj.source);
        const vIdx = graph.nodes.findIndex((n) => n.id === minEdgeObj.target);
        if (edgeIdx === -1 || uIdx === -1 || vIdx === -1) break;

        visited.add(minEdgeObj.source);
        visited.add(minEdgeObj.target);

        const weight = minEdgeObj.weight ?? 0;
        totalWeight += weight;
        mstEdgeLabels.push(`${minEdgeObj.source}-${minEdgeObj.target} (${weight})`);

        graph.edges[edgeIdx].state = 'FOUND';
        graph.nodes[uIdx].state = 'FOUND';
        graph.nodes[vIdx].state = 'FOUND';

        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Thêm cạnh ${minEdgeObj.source}-${minEdgeObj.target} (trọng số ${weight}) vào MST`,
            codeLine: 18,
            auxiliary: { mstEdges: [...mstEdgeLabels], mstWeight: totalWeight },
        };
    }

    if (visited.size < graph.nodes.length) {
        for (const node of graph.nodes) {
            if (!visited.has(node.id)) {
                node.state = 'DELETED';
            }
        }

        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Đồ thị không liên thông — chỉ tìm được cây khung bộ phận!`,
            codeLine: 15,
            auxiliary: { mstEdges: [...mstEdgeLabels], mstWeight: totalWeight },
        };
        return;
    }

    yield {
        arrayState: [],
        graphState: cloneGraph(graph),
        message: `Hoàn thành thuật toán Prim! Tổng trọng số MST = ${totalWeight}.`,
        codeLine: 20,
        auxiliary: { mstEdges: [...mstEdgeLabels], mstWeight: totalWeight },
    };
}
