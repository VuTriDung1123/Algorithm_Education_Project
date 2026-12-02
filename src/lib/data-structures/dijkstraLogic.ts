import { GraphStateData, DSAnimationStep } from './types';

function cloneGraph(graph: GraphStateData): GraphStateData {
    return JSON.parse(JSON.stringify(graph)) as GraphStateData;
}

function sortPQ(pq: { node: string; dist: number }[]): void {
    pq.sort((a, b) => a.dist - b.dist || a.node.localeCompare(b.node));
}

function clonePQ(pq: { node: string; dist: number }[]): { node: string; dist: number }[] {
    return pq.map(item => ({ node: item.node, dist: item.dist }));
}

function serializeDistances(distances: Map<string, number>): Record<string, number> {
    const obj: Record<string, number> = {};
    for (const [nodeId, dist] of distances.entries()) {
        obj[nodeId] = dist;
    }
    return obj;
}

function isSptEdge(prevEdge: Map<string, string>, edgeId: string): boolean {
    for (const id of prevEdge.values()) {
        if (id === edgeId) return true;
    }
    return false;
}

export const createWeightedGraph = (): GraphStateData => {
    return {
        nodes: [
            { id: 'A', value: 'A', x: 20, y: 50, state: 'DEFAULT', auxiliary: { dist: '∞' } },
            { id: 'B', value: 'B', x: 50, y: 20, state: 'DEFAULT', auxiliary: { dist: '∞' } },
            { id: 'C', value: 'C', x: 80, y: 50, state: 'DEFAULT', auxiliary: { dist: '∞' } },
            { id: 'D', value: 'D', x: 50, y: 80, state: 'DEFAULT', auxiliary: { dist: '∞' } },
            { id: 'E', value: 'E', x: 80, y: 80, state: 'DEFAULT', auxiliary: { dist: '∞' } },
        ],
        edges: [
            { id: 'e1', source: 'A', target: 'B', weight: 4, state: 'DEFAULT', isDirected: false },
            { id: 'e2', source: 'A', target: 'D', weight: 2, state: 'DEFAULT', isDirected: false },
            { id: 'e3', source: 'B', target: 'C', weight: 3, state: 'DEFAULT', isDirected: false },
            { id: 'e4', source: 'B', target: 'D', weight: 1, state: 'DEFAULT', isDirected: false },
            { id: 'e5', source: 'D', target: 'C', weight: 5, state: 'DEFAULT', isDirected: false },
            { id: 'e6', source: 'D', target: 'E', weight: 4, state: 'DEFAULT', isDirected: false },
            { id: 'e7', source: 'C', target: 'E', weight: 1, state: 'DEFAULT', isDirected: false },
        ]
    };
};

function getNeighbors(
    graph: GraphStateData,
    nodeId: string
): { nodeId: string; edgeId: string; weight: number }[] {
    const neighbors: { nodeId: string; edgeId: string; weight: number }[] = [];
    for (const edge of graph.edges) {
        const weight = edge.weight ?? 1;
        if (edge.source === nodeId) {
            neighbors.push({ nodeId: edge.target, edgeId: edge.id, weight });
        } else if (!edge.isDirected && edge.target === nodeId) {
            neighbors.push({ nodeId: edge.source, edgeId: edge.id, weight });
        }
    }
    return neighbors.sort((a, b) => a.weight - b.weight || a.nodeId.localeCompare(b.nodeId));
}

export function* generateDijkstra(
    startNodeId: string
): Generator<DSAnimationStep> {
    const graph = createWeightedGraph();

    const startNode = graph.nodes.find(n => n.id === startNodeId);
    if (!startNode) {
        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Start node ${startNodeId} not found in graph.`,
            auxiliary: { pq: [], distances: {} }
        };
        return;
    }

    const negativeEdge = graph.edges.find(e => (e.weight ?? 1) < 0);
    if (negativeEdge) {
        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Error: Negative edge weight (${negativeEdge.weight}) detected on ${negativeEdge.source}-${negativeEdge.target}. Dijkstra requires non-negative edge weights.`,
            auxiliary: { pq: [], distances: {} }
        };
        return;
    }

    const distances = new Map<string, number>();
    for (const node of graph.nodes) {
        distances.set(node.id, Infinity);
    }

    distances.set(startNodeId, 0);
    const pq: { node: string; dist: number }[] = [{ node: startNodeId, dist: 0 }];
    const visited = new Set<string>();
    const prevEdge = new Map<string, string>();

    startNode.auxiliary = { ...startNode.auxiliary, dist: 0 };
    sortPQ(pq);

    yield {
        arrayState: [],
        graphState: cloneGraph(graph),
        message: `Initialize dist[${startNodeId}] = 0 and enqueue (${startNodeId}: 0).`,
        codeLine: 5,
        auxiliary: { pq: clonePQ(pq), distances: serializeDistances(distances) }
    };

    while (pq.length > 0) {
        sortPQ(pq);
        const top = pq.shift();
        if (!top) break;
        const { node: current, dist: currentDist } = top;

        const knownDist = distances.get(current) ?? Infinity;
        if (visited.has(current) || currentDist > knownDist) {
            yield {
                arrayState: [],
                graphState: cloneGraph(graph),
                message: `Skip stale PQ entry (${current}: ${currentDist} > best ${knownDist}).`,
                codeLine: 11,
                auxiliary: { pq: clonePQ(pq), distances: serializeDistances(distances) }
            };
            continue;
        }

        visited.add(current);

        const currNodeIdx = graph.nodes.findIndex(n => n.id === current);
        if (currNodeIdx === -1) continue;

        graph.nodes[currNodeIdx].state = 'SELECTED';
        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Dequeue ${current} with shortest distance ${currentDist}.`,
            codeLine: 8,
            auxiliary: { pq: clonePQ(pq), distances: serializeDistances(distances) }
        };

        const neighbors = getNeighbors(graph, current);

        for (const { nodeId: neighbor, edgeId, weight } of neighbors) {
            if (visited.has(neighbor)) continue;

            const edgeIdx = graph.edges.findIndex(e => e.id === edgeId);
            const neighborIdx = graph.nodes.findIndex(n => n.id === neighbor);
            if (edgeIdx === -1 || neighborIdx === -1) continue;

            const newDist = currentDist + weight;
            graph.edges[edgeIdx].state = 'SELECTED';
            yield {
                arrayState: [],
                graphState: cloneGraph(graph),
                message: `Check neighbor ${neighbor} via edge weight ${weight} (candidate: ${newDist}).`,
                codeLine: 14,
                auxiliary: { pq: clonePQ(pq), distances: serializeDistances(distances) }
            };

            const bestNeighborDist = distances.get(neighbor) ?? Infinity;
            if (newDist < bestNeighborDist) {
                const previousEdgeId = prevEdge.get(neighbor);
                if (previousEdgeId && previousEdgeId !== edgeId) {
                    const prevEdgeIdx = graph.edges.findIndex(e => e.id === previousEdgeId);
                    if (prevEdgeIdx !== -1) {
                        graph.edges[prevEdgeIdx].state = 'DEFAULT';
                    }
                }

                prevEdge.set(neighbor, edgeId);
                distances.set(neighbor, newDist);
                graph.nodes[neighborIdx].auxiliary = {
                    ...graph.nodes[neighborIdx].auxiliary,
                    dist: newDist
                };
                graph.nodes[neighborIdx].state = 'ACCESS';
                graph.edges[edgeIdx].state = 'FOUND';

                pq.push({ node: neighbor, dist: newDist });
                sortPQ(pq);

                yield {
                    arrayState: [],
                    graphState: cloneGraph(graph),
                    message: `Relaxed ${neighbor}: shorter path ${newDist} found! Enqueued (${neighbor}: ${newDist}).`,
                    codeLine: 18,
                    auxiliary: { pq: clonePQ(pq), distances: serializeDistances(distances) }
                };

                graph.nodes[neighborIdx].state = 'DEFAULT';
            } else {
                graph.edges[edgeIdx].state = isSptEdge(prevEdge, edgeId) ? 'FOUND' : 'DEFAULT';
                yield {
                    arrayState: [],
                    graphState: cloneGraph(graph),
                    message: `Path to ${neighbor} is not shorter (${newDist} >= ${bestNeighborDist}).`,
                    codeLine: 16,
                    auxiliary: { pq: clonePQ(pq), distances: serializeDistances(distances) }
                };
            }
        }

        // Mark finalized node as FOUND (blue) rather than DELETED (red)
        graph.nodes[currNodeIdx].state = 'FOUND';
        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Finalized ${current}. Shortest distance (${currentDist}) is permanent.`,
            codeLine: 7,
            auxiliary: { pq: clonePQ(pq), distances: serializeDistances(distances) }
        };
    }

    // Preserve Shortest-Path Tree edges and finalized nodes at completion
    const sptEdgeIds = new Set(prevEdge.values());
    graph.edges.forEach(e => {
        e.state = sptEdgeIds.has(e.id) ? 'FOUND' : 'DEFAULT';
    });
    graph.nodes.forEach(n => {
        n.state = visited.has(n.id) ? 'FOUND' : 'DEFAULT';
    });

    yield {
        arrayState: [],
        graphState: cloneGraph(graph),
        message: `Dijkstra Complete! Shortest-path tree from ${startNodeId} highlighted.`,
        auxiliary: { pq: clonePQ(pq), distances: serializeDistances(distances) }
    };
}
