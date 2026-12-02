import { GraphStateData, DSAnimationStep } from './types';

function cloneGraph(graph: GraphStateData): GraphStateData {
    return JSON.parse(JSON.stringify(graph)) as GraphStateData;
}

export const createKruskalGraph = (): GraphStateData => {
    return {
        nodes: [
            { id: 'A', value: 'A', x: 20, y: 50, state: 'DEFAULT' },
            { id: 'B', value: 'B', x: 50, y: 20, state: 'DEFAULT' },
            { id: 'C', value: 'C', x: 80, y: 50, state: 'DEFAULT' },
            { id: 'D', value: 'D', x: 50, y: 80, state: 'DEFAULT' },
            { id: 'E', value: 'E', x: 50, y: 50, state: 'DEFAULT' },
        ],
        edges: [
            { id: 'e1', source: 'A', target: 'B', weight: 1, state: 'DEFAULT', isDirected: false },
            { id: 'e4', source: 'B', target: 'E', weight: 2, state: 'DEFAULT', isDirected: false },
            { id: 'e2', source: 'A', target: 'E', weight: 3, state: 'DEFAULT', isDirected: false },
            { id: 'e3', source: 'B', target: 'C', weight: 4, state: 'DEFAULT', isDirected: false },
            { id: 'e6', source: 'C', target: 'E', weight: 5, state: 'DEFAULT', isDirected: false },
            { id: 'e5', source: 'C', target: 'D', weight: 6, state: 'DEFAULT', isDirected: false },
            { id: 'e7', source: 'D', target: 'A', weight: 7, state: 'DEFAULT', isDirected: false },
            { id: 'e8', source: 'D', target: 'E', weight: 8, state: 'DEFAULT', isDirected: false },
        ]
    };
};

class DSU {
    private parent: Map<string, string>;
    private rank: Map<string, number>;

    constructor(nodes: string[]) {
        this.parent = new Map();
        this.rank = new Map();
        for (const node of nodes) {
            this.parent.set(node, node);
            this.rank.set(node, 0);
        }
    }

    find(i: string): string {
        const p = this.parent.get(i);
        if (p === undefined) {
            this.parent.set(i, i);
            this.rank.set(i, 0);
            return i;
        }
        if (p === i) return i;
        const root = this.find(p);
        this.parent.set(i, root); // Path Compression
        return root;
    }

    union(i: string, j: string): boolean {
        const rootI = this.find(i);
        const rootJ = this.find(j);
        if (rootI === rootJ) return false;

        const rankI = this.rank.get(rootI) ?? 0;
        const rankJ = this.rank.get(rootJ) ?? 0;

        if (rankI < rankJ) {
            this.parent.set(rootI, rootJ);
        } else if (rankI > rankJ) {
            this.parent.set(rootJ, rootI);
        } else {
            this.parent.set(rootJ, rootI);
            this.rank.set(rootI, rankI + 1);
        }
        return true;
    }
}

export function* generateKruskal(): Generator<DSAnimationStep> {
    const graph = createKruskalGraph();
    const sortedEdges = [...graph.edges].sort((a, b) => (a.weight ?? 0) - (b.weight ?? 0));
    const sortedEdgeIds = sortedEdges.map(e => e.id);

    const dsu = new DSU(graph.nodes.map(n => n.id));
    const mst: string[] = [];
    let mstWeight = 0;

    yield {
        arrayState: [],
        graphState: cloneGraph(graph),
        message: `Sort all ${sortedEdges.length} edges by ascending weight.`,
        codeLine: 2,
        auxiliary: { mst: [...mst], mstWeight, sortedEdges: [...sortedEdgeIds] }
    };

    for (const edge of sortedEdges) {
        const edgeIdx = graph.edges.findIndex(e => e.id === edge.id);
        if (edgeIdx === -1) continue;

        const u = edge.source;
        const v = edge.target;
        const weight = edge.weight ?? 0;

        graph.edges[edgeIdx].state = 'SELECTED';
        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Check edge ${u}-${v} (weight ${weight}).`,
            codeLine: 8,
            auxiliary: { mst: [...mst], mstWeight, sortedEdges: [...sortedEdgeIds] }
        };

        const rootU = dsu.find(u);
        const rootV = dsu.find(v);

        if (rootU !== rootV) {
            dsu.union(u, v);
            mst.push(edge.id);
            mstWeight += weight;

            graph.edges[edgeIdx].state = 'FOUND';
            const uNode = graph.nodes.find(n => n.id === u);
            const vNode = graph.nodes.find(n => n.id === v);
            if (uNode) uNode.state = 'FOUND';
            if (vNode) vNode.state = 'FOUND';

            yield {
                arrayState: [],
                graphState: cloneGraph(graph),
                message: `${u} and ${v} are in different sets (roots ${rootU} ≠ ${rootV}). Add to MST (total weight: ${mstWeight}).`,
                codeLine: 10,
                auxiliary: { mst: [...mst], mstWeight, sortedEdges: [...sortedEdgeIds] }
            };

            if (mst.length === graph.nodes.length - 1) {
                yield {
                    arrayState: [],
                    graphState: cloneGraph(graph),
                    message: `MST reached V - 1 (${mst.length}) edges! Stopping early.`,
                    codeLine: 12,
                    auxiliary: { mst: [...mst], mstWeight, sortedEdges: [...sortedEdgeIds] }
                };
                break;
            }
        } else {
            graph.edges[edgeIdx].state = 'DELETED'; // Forms a cycle
            yield {
                arrayState: [],
                graphState: cloneGraph(graph),
                message: `Cycle detected! ${u} and ${v} share root ${rootU}. Discard edge ${u}-${v}.`,
                codeLine: 15,
                auxiliary: { mst: [...mst], mstWeight, sortedEdges: [...sortedEdgeIds] }
            };
        }
    }

    // Preserve FOUND (MST) and DELETED (rejected cycle) edge states; reset only transient check states
    graph.edges.forEach(e => {
        if (e.state !== 'FOUND' && e.state !== 'DELETED') {
            e.state = 'DEFAULT';
        }
    });

    yield {
        arrayState: [],
        graphState: cloneGraph(graph),
        message: `Kruskal's Algorithm Complete! MST has ${mst.length} edges with total weight ${mstWeight}.`,
        codeLine: 17,
        auxiliary: { mst: [...mst], mstWeight, sortedEdges: [...sortedEdgeIds] }
    };
}
