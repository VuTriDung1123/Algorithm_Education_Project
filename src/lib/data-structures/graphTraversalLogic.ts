import { GraphStateData, DSAnimationStep } from './types';

function cloneGraph(graph: GraphStateData): GraphStateData {
    return JSON.parse(JSON.stringify(graph)) as GraphStateData;
}

export const createSampleGraph = (): GraphStateData => {
    return {
        nodes: [
            { id: 'A', value: 'A', x: 20, y: 20, state: 'DEFAULT' },
            { id: 'B', value: 'B', x: 50, y: 20, state: 'DEFAULT' },
            { id: 'C', value: 'C', x: 80, y: 50, state: 'DEFAULT' },
            { id: 'D', value: 'D', x: 50, y: 80, state: 'DEFAULT' },
            { id: 'E', value: 'E', x: 20, y: 80, state: 'DEFAULT' },
            { id: 'F', value: 'F', x: 50, y: 50, state: 'DEFAULT' },
        ],
        edges: [
            { id: 'e1', source: 'A', target: 'B', state: 'DEFAULT', isDirected: false },
            { id: 'e2', source: 'A', target: 'E', state: 'DEFAULT', isDirected: false },
            { id: 'e3', source: 'B', target: 'F', state: 'DEFAULT', isDirected: false },
            { id: 'e4', source: 'B', target: 'C', state: 'DEFAULT', isDirected: false },
            { id: 'e5', source: 'F', target: 'E', state: 'DEFAULT', isDirected: false },
            { id: 'e6', source: 'F', target: 'D', state: 'DEFAULT', isDirected: false },
            { id: 'e7', source: 'C', target: 'D', state: 'DEFAULT', isDirected: false },
            { id: 'e8', source: 'E', target: 'D', state: 'DEFAULT', isDirected: false },
        ]
    };
};

function getNeighbors(graph: GraphStateData, nodeId: string): { nodeId: string; edgeId: string }[] {
    const neighbors: { nodeId: string; edgeId: string }[] = [];
    for (const edge of graph.edges) {
        if (edge.source === nodeId) neighbors.push({ nodeId: edge.target, edgeId: edge.id });
        else if (!edge.isDirected && edge.target === nodeId) neighbors.push({ nodeId: edge.source, edgeId: edge.id });
    }
    // Sort safely by string value for predictable alphabetical traversal
    return neighbors.sort((a, b) => {
        const valA = graph.nodes.find(n => n.id === a.nodeId)?.value ?? a.nodeId;
        const valB = graph.nodes.find(n => n.id === b.nodeId)?.value ?? b.nodeId;
        return String(valA).localeCompare(String(valB));
    });
}

export function* generateBFS(
    startNodeId: string
): Generator<DSAnimationStep> {
    const graph = createSampleGraph();
    const startNode = graph.nodes.find(n => n.id === startNodeId);
    if (!startNode) {
        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Start node ${startNodeId} not found in graph.`,
            auxiliary: { queue: [], visitedOrder: [] }
        };
        return;
    }

    const visited = new Set<string>();
    const treeEdges = new Set<string>();
    const queue = [startNodeId];
    visited.add(startNodeId);

    const visitedOrder: string[] = [];

    startNode.state = 'SELECTED';
    yield {
        arrayState: [],
        graphState: cloneGraph(graph),
        message: `Start BFS from ${startNodeId}. Enqueue and mark visited.`,
        codeLine: 3,
        auxiliary: { queue: [...queue], visitedOrder: [...visitedOrder] }
    };

    while (queue.length > 0) {
        const current = queue.shift();
        if (current === undefined) break;

        const currNodeIdx = graph.nodes.findIndex(n => n.id === current);
        if (currNodeIdx === -1) continue;

        graph.nodes[currNodeIdx].state = 'ACCESS';
        visitedOrder.push(current);

        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Dequeue and visit ${current}.`,
            codeLine: 6,
            auxiliary: { queue: [...queue], visitedOrder: [...visitedOrder] }
        };

        const neighbors = getNeighbors(graph, current);

        for (const { nodeId: neighbor, edgeId } of neighbors) {
            const edgeIdx = graph.edges.findIndex(e => e.id === edgeId);
            const neighborIdx = graph.nodes.findIndex(n => n.id === neighbor);
            if (edgeIdx === -1 || neighborIdx === -1) continue;

            graph.edges[edgeIdx].state = 'SELECTED';
            yield {
                arrayState: [],
                graphState: cloneGraph(graph),
                message: `Check neighbor ${neighbor} of ${current}.`,
                codeLine: 9,
                auxiliary: { queue: [...queue], visitedOrder: [...visitedOrder] }
            };

            if (!visited.has(neighbor)) {
                visited.add(neighbor);
                queue.push(neighbor);
                treeEdges.add(edgeId);
                graph.nodes[neighborIdx].state = 'SELECTED';
                graph.edges[edgeIdx].state = 'FOUND';
                yield {
                    arrayState: [],
                    graphState: cloneGraph(graph),
                    message: `${neighbor} not visited. Mark visited and enqueue.`,
                    codeLine: 12,
                    auxiliary: { queue: [...queue], visitedOrder: [...visitedOrder] }
                };
            } else {
                // Preserve BFS tree edge highlight if this edge discovered a node earlier
                graph.edges[edgeIdx].state = treeEdges.has(edgeId) ? 'FOUND' : 'DEFAULT';
                yield {
                    arrayState: [],
                    graphState: cloneGraph(graph),
                    message: `${neighbor} already visited.`,
                    codeLine: 10,
                    auxiliary: { queue: [...queue], visitedOrder: [...visitedOrder] }
                };
            }
        }

        // Mark completed node as FOUND (blue) rather than DELETED (red)
        graph.nodes[currNodeIdx].state = 'FOUND';
        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Finished processing ${current}.`,
            codeLine: 5,
            auxiliary: { queue: [...queue], visitedOrder: [...visitedOrder] }
        };
    }

    yield {
        arrayState: [],
        graphState: cloneGraph(graph),
        message: `BFS Complete! Order: ${visitedOrder.join(' → ')}`,
        auxiliary: { queue: [...queue], visitedOrder: [...visitedOrder] }
    };
}

export function* generateDFS(
    startNodeId: string
): Generator<DSAnimationStep> {
    const graph = createSampleGraph();
    const startNode = graph.nodes.find(n => n.id === startNodeId);
    if (!startNode) {
        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Start node ${startNodeId} not found in graph.`,
            auxiliary: { stack: [], visitedOrder: [] }
        };
        return;
    }

    const visited = new Set<string>();
    const treeEdges = new Set<string>();
    const stack: { nodeId: string; parentEdgeId: string | null }[] = [
        { nodeId: startNodeId, parentEdgeId: null }
    ];
    const visitedOrder: string[] = [];

    const serializeStack = () => stack.map(entry => entry.nodeId);

    startNode.state = 'SELECTED';
    yield {
        arrayState: [],
        graphState: cloneGraph(graph),
        message: `Start DFS from ${startNodeId}. Push ${startNodeId} onto stack.`,
        codeLine: 2,
        auxiliary: { stack: serializeStack(), visitedOrder: [...visitedOrder] }
    };

    while (stack.length > 0) {
        const entry = stack.pop();
        if (!entry) break;
        const { nodeId: current, parentEdgeId } = entry;

        if (visited.has(current)) {
            yield {
                arrayState: [],
                graphState: cloneGraph(graph),
                message: `Pop ${current} — already visited, skipping.`,
                codeLine: 8,
                auxiliary: { stack: serializeStack(), visitedOrder: [...visitedOrder] }
            };
            continue;
        }

        const currNodeIdx = graph.nodes.findIndex(n => n.id === current);
        if (currNodeIdx === -1) continue;

        visited.add(current);
        visitedOrder.push(current);

        if (parentEdgeId) {
            treeEdges.add(parentEdgeId);
            const parentEdgeIdx = graph.edges.findIndex(e => e.id === parentEdgeId);
            if (parentEdgeIdx !== -1) {
                graph.edges[parentEdgeIdx].state = 'FOUND';
            }
        }

        graph.nodes[currNodeIdx].state = 'ACCESS';
        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Pop and visit ${current}.`,
            codeLine: 9,
            auxiliary: { stack: serializeStack(), visitedOrder: [...visitedOrder] }
        };

        // Reverse neighbors so alphabetical order is popped first from LIFO stack
        const neighbors = getNeighbors(graph, current).reverse();

        for (const { nodeId: neighbor, edgeId } of neighbors) {
            const edgeIdx = graph.edges.findIndex(e => e.id === edgeId);
            const neighborIdx = graph.nodes.findIndex(n => n.id === neighbor);
            if (edgeIdx === -1 || neighborIdx === -1) continue;

            graph.edges[edgeIdx].state = 'SELECTED';
            yield {
                arrayState: [],
                graphState: cloneGraph(graph),
                message: `Check neighbor ${neighbor} of ${current}.`,
                codeLine: 12,
                auxiliary: { stack: serializeStack(), visitedOrder: [...visitedOrder] }
            };

            if (!visited.has(neighbor)) {
                stack.push({ nodeId: neighbor, parentEdgeId: edgeId });
                if (graph.nodes[neighborIdx].state === 'DEFAULT') {
                    graph.nodes[neighborIdx].state = 'SELECTED';
                }
                yield {
                    arrayState: [],
                    graphState: cloneGraph(graph),
                    message: `${neighbor} not visited. Push to stack.`,
                    codeLine: 14,
                    auxiliary: { stack: serializeStack(), visitedOrder: [...visitedOrder] }
                };
                // Restore edge state; DFS tree edge will be marked FOUND when neighbor is popped
                graph.edges[edgeIdx].state = treeEdges.has(edgeId) ? 'FOUND' : 'DEFAULT';
            } else {
                // Preserve DFS tree edge highlight if this edge discovered a node earlier
                graph.edges[edgeIdx].state = treeEdges.has(edgeId) ? 'FOUND' : 'DEFAULT';
                yield {
                    arrayState: [],
                    graphState: cloneGraph(graph),
                    message: `${neighbor} already visited.`,
                    codeLine: 13,
                    auxiliary: { stack: serializeStack(), visitedOrder: [...visitedOrder] }
                };
            }
        }

        // Mark completed node as FOUND (blue) rather than DELETED (red)
        graph.nodes[currNodeIdx].state = 'FOUND';
        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Finished processing ${current}.`,
            codeLine: 5,
            auxiliary: { stack: serializeStack(), visitedOrder: [...visitedOrder] }
        };
    }

    yield {
        arrayState: [],
        graphState: cloneGraph(graph),
        message: `DFS Complete! Order: ${visitedOrder.join(' → ')}`,
        auxiliary: { stack: serializeStack(), visitedOrder: [...visitedOrder] }
    };
}
