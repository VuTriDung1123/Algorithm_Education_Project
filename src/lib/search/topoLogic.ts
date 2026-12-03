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

const toInDegreeRecord = (
    inDegree: Map<string, number>,
    graph: GraphStateData
): Record<string, number> => {
    const record: Record<string, number> = {};
    for (const node of graph.nodes) {
        record[node.id] = inDegree.get(node.id) ?? 0;
    }
    return record;
};

export const createTopoGraph = (includeCycle = false): GraphStateData => {
    const edges: GraphEdgeData[] = [
        { id: 'e1', source: '1', target: '3', state: 'DEFAULT', isDirected: true },
        { id: 'e2', source: '2', target: '3', state: 'DEFAULT', isDirected: true },
        { id: 'e3', source: '3', target: '4', state: 'DEFAULT', isDirected: true },
        { id: 'e4', source: '3', target: '5', state: 'DEFAULT', isDirected: true },
        { id: 'e5', source: '4', target: '6', state: 'DEFAULT', isDirected: true },
        { id: 'e6', source: '5', target: '6', state: 'DEFAULT', isDirected: true },
    ];

    if (includeCycle) {
        edges.push({ id: 'e7', source: '6', target: '3', state: 'DEFAULT', isDirected: true });
    }

    return {
        nodes: [
            { id: '1', value: '1', x: 20, y: 30, state: 'DEFAULT' },
            { id: '2', value: '2', x: 20, y: 70, state: 'DEFAULT' },
            { id: '3', value: '3', x: 50, y: 30, state: 'DEFAULT' },
            { id: '4', value: '4', x: 50, y: 70, state: 'DEFAULT' },
            { id: '5', value: '5', x: 80, y: 30, state: 'DEFAULT' },
            { id: '6', value: '6', x: 80, y: 70, state: 'DEFAULT' },
        ],
        edges,
    };
};

export function* generateTopoSort(includeCycle = false): Generator<DSAnimationStep> {
    const graph = createTopoGraph(includeCycle);
    const inDegree = new Map<string, number>();

    for (const node of graph.nodes) {
        inDegree.set(node.id, 0);
    }

    for (const edge of graph.edges) {
        const current = inDegree.get(edge.target);
        if (current !== undefined) {
            inDegree.set(edge.target, current + 1);
        }
    }

    yield {
        arrayState: [],
        graphState: cloneGraph(graph),
        message: `Tính In-Degree (bậc vào) cho từng đỉnh`,
        codeLine: 4,
        auxiliary: {
            inDegree: toInDegreeRecord(inDegree, graph),
            queue: [],
            result: [],
            hasCycle: false,
        },
    };

    const queue: string[] = [];
    for (const node of graph.nodes) {
        if (inDegree.get(node.id) === 0) {
            queue.push(node.id);
            node.state = 'ACCESS';
        }
    }

    yield {
        arrayState: [],
        graphState: cloneGraph(graph),
        message:
            queue.length > 0
                ? `Thêm các đỉnh có In-Degree = 0 (${queue.join(', ')}) vào hàng đợi (Queue)`
                : `Không có đỉnh nào có In-Degree = 0!`,
        codeLine: 6,
        auxiliary: {
            inDegree: toInDegreeRecord(inDegree, graph),
            queue: [...queue],
            result: [],
            hasCycle: false,
        },
    };

    const result: string[] = [];
    const processed = new Set<string>();

    while (queue.length > 0) {
        const curr = queue.shift();
        if (curr === undefined) break;

        result.push(curr);
        processed.add(curr);

        const currIdx = graph.nodes.findIndex((n) => n.id === curr);
        if (currIdx !== -1) {
            graph.nodes[currIdx].state = 'SELECTED';
        }

        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Lấy đỉnh ${curr} ra khỏi Queue và thêm vào mảng kết quả`,
            codeLine: 11,
            auxiliary: {
                inDegree: toInDegreeRecord(inDegree, graph),
                queue: [...queue],
                result: [...result],
                hasCycle: false,
            },
        };

        for (const edge of graph.edges) {
            if (edge.source === curr && edge.state !== 'DELETED') {
                const edgeIdx = graph.edges.findIndex((e) => e.id === edge.id);
                if (edgeIdx === -1) continue;

                graph.edges[edgeIdx].state = 'DELETED';

                const targetDeg = inDegree.get(edge.target);
                if (targetDeg === undefined) continue;
                const nextDeg = targetDeg - 1;
                inDegree.set(edge.target, nextDeg);

                yield {
                    arrayState: [],
                    graphState: cloneGraph(graph),
                    message: `Xóa cạnh ${curr} -> ${edge.target}, giảm In-Degree của ${edge.target} xuống ${nextDeg}`,
                    codeLine: 15,
                    auxiliary: {
                        inDegree: toInDegreeRecord(inDegree, graph),
                        queue: [...queue],
                        result: [...result],
                        hasCycle: false,
                    },
                };

                if (nextDeg === 0) {
                    queue.push(edge.target);
                    const targetIdx = graph.nodes.findIndex((n) => n.id === edge.target);
                    if (targetIdx !== -1) {
                        graph.nodes[targetIdx].state = 'ACCESS';
                    }

                    yield {
                        arrayState: [],
                        graphState: cloneGraph(graph),
                        message: `In-Degree của ${edge.target} = 0, thêm vào Queue`,
                        codeLine: 16,
                        auxiliary: {
                            inDegree: toInDegreeRecord(inDegree, graph),
                            queue: [...queue],
                            result: [...result],
                            hasCycle: false,
                        },
                    };
                }
            }
        }

        if (currIdx !== -1) {
            graph.nodes[currIdx].state = 'FOUND';
        }
    }

    if (result.length !== graph.nodes.length) {
        for (const node of graph.nodes) {
            if (!processed.has(node.id)) {
                node.state = 'DELETED';
            }
        }

        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Phát hiện chu trình! Đồ thị không phải DAG — không thể sắp xếp Topo.`,
            codeLine: 21,
            auxiliary: {
                inDegree: toInDegreeRecord(inDegree, graph),
                queue: [...queue],
                result: [...result],
                hasCycle: true,
            },
        };
        return;
    }

    yield {
        arrayState: [],
        graphState: cloneGraph(graph),
        message: `Sắp xếp Topo hoàn tất!`,
        codeLine: 22,
        auxiliary: {
            inDegree: toInDegreeRecord(inDegree, graph),
            queue: [...queue],
            result: [...result],
            hasCycle: false,
        },
    };
}
