import { GraphNodeData, GraphStateData, DSAnimationStep } from './types';

function cloneGraph(graph: GraphStateData): GraphStateData {
    return JSON.parse(JSON.stringify(graph)) as GraphStateData;
}

function resetHighlights(graph: GraphStateData): void {
    graph.nodes.forEach(n => {
        n.state = 'DEFAULT';
    });
    graph.edges.forEach(e => {
        e.state = 'DEFAULT';
    });
}

function getRank(node: GraphNodeData): number {
    return typeof node.auxiliary?.rank === 'number' ? node.auxiliary.rank : 0;
}

function setRank(node: GraphNodeData, rank: number): void {
    node.auxiliary = { ...node.auxiliary, rank };
}

export const createDSUGraph = (): GraphStateData => {
    return {
        nodes: [
            { id: '0', value: '0', x: 50, y: 20, state: 'DEFAULT', auxiliary: { rank: 0 } },
            { id: '1', value: '1', x: 80, y: 40, state: 'DEFAULT', auxiliary: { rank: 0 } },
            { id: '2', value: '2', x: 70, y: 80, state: 'DEFAULT', auxiliary: { rank: 0 } },
            { id: '3', value: '3', x: 30, y: 80, state: 'DEFAULT', auxiliary: { rank: 0 } },
            { id: '4', value: '4', x: 20, y: 40, state: 'DEFAULT', auxiliary: { rank: 0 } },
        ],
        edges: []
    };
};

export function* generateDSUFind(
    currentGraph: GraphStateData,
    i: string
): Generator<DSAnimationStep> {
    const graph = cloneGraph(currentGraph);
    resetHighlights(graph);

    const startNode = graph.nodes.find(n => n.id === i);
    if (!startNode) {
        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Node ${i} does not exist in the DSU graph.`,
            auxiliary: { graphState: cloneGraph(graph) }
        };
        return;
    }

    yield {
        arrayState: [],
        graphState: cloneGraph(graph),
        message: `Finding root of ${i}...`,
        codeLine: 1
    };

    let current = i;
    const path: string[] = [];
    const visited = new Set<string>();
    let cycleDetected = false;

    while (true) {
        if (visited.has(current)) {
            cycleDetected = true;
            yield {
                arrayState: [],
                graphState: cloneGraph(graph),
                message: `Cycle detected at node ${current}! Aborting find safely.`,
                codeLine: 2
            };
            break;
        }

        const currentNode = graph.nodes.find(n => n.id === current);
        if (!currentNode) {
            resetHighlights(graph);
            yield {
                arrayState: [],
                graphState: cloneGraph(graph),
                message: `Invalid parent reference: node ${current} not found. Aborting find.`,
                auxiliary: { graphState: cloneGraph(graph) }
            };
            return;
        }

        visited.add(current);
        currentNode.state = 'SELECTED';
        path.push(current);

        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Visiting node ${current}...`,
            codeLine: 2
        };

        const edge = graph.edges.find(e => e.source === current); // Directed edge goes from child to parent
        if (edge) {
            edge.state = 'SELECTED';
            if (edge.target === current) {
                cycleDetected = true;
                yield {
                    arrayState: [],
                    graphState: cloneGraph(graph),
                    message: `Cycle detected (self-loop on node ${current})! Aborting find safely.`,
                    codeLine: 2
                };
                break;
            }
            current = edge.target;
        } else {
            break; // No outgoing parent edge means it's the root
        }
    }

    if (cycleDetected) {
        resetHighlights(graph);
        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Find aborted safely: cycle detected at node ${current}.`,
            auxiliary: { graphState: cloneGraph(graph) }
        };
        return;
    }

    const rootNode = graph.nodes.find(n => n.id === current);
    if (rootNode) {
        rootNode.state = 'FOUND';
    }
    yield {
        arrayState: [],
        graphState: cloneGraph(graph),
        message: `Root of ${i} is ${current} (rank ${rootNode ? getRank(rootNode) : 0}).`,
        codeLine: 3
    };

    // Path Compression
    let didCompress = false;
    if (path.length > 2) {
        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Performing Path Compression toward root ${current}...`,
            codeLine: 6
        };

        for (let idx = 0; idx < path.length - 1; idx++) {
            const child = path[idx];
            if (child === current) continue;

            const edgeIdx = graph.edges.findIndex(e => e.source === child);
            if (edgeIdx !== -1 && graph.edges[edgeIdx].target !== current) {
                graph.edges[edgeIdx].target = current;
                graph.edges[edgeIdx].id = `e-${child}-${current}`;
                graph.edges[edgeIdx].state = 'FOUND';
                didCompress = true;
                yield {
                    arrayState: [],
                    graphState: cloneGraph(graph),
                    message: `Path Compression: redirecting ${child} directly to root ${current}.`,
                    codeLine: 6
                };
            }
        }
    }

    resetHighlights(graph);

    yield {
        arrayState: [],
        graphState: cloneGraph(graph),
        message: `Find complete. Root of ${i} is ${current}.`,
        codeLine: didCompress ? 7 : 3,
        auxiliary: { root: current, graphState: cloneGraph(graph) }
    };
}

export function* generateDSUUnion(
    currentGraph: GraphStateData,
    i: string,
    j: string
): Generator<DSAnimationStep> {
    const graph = cloneGraph(currentGraph);
    resetHighlights(graph);

    const startNodeI = graph.nodes.find(n => n.id === i);
    const startNodeJ = graph.nodes.find(n => n.id === j);
    if (!startNodeI || !startNodeJ) {
        const missing = !startNodeI ? i : j;
        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Node ${missing} does not exist in the DSU graph.`,
            auxiliary: { graphState: cloneGraph(graph) }
        };
        return;
    }

    yield {
        arrayState: [],
        graphState: cloneGraph(graph),
        message: `Union(${i}, ${j})`,
        codeLine: 1
    };

    // Find root of i (with cycle guard & path compression)
    let rootI = i;
    const pathI: string[] = [];
    const visitedI = new Set<string>();

    while (true) {
        if (visitedI.has(rootI)) {
            resetHighlights(graph);
            yield {
                arrayState: [],
                graphState: cloneGraph(graph),
                message: `Cycle detected while finding root of ${i} (at node ${rootI})! Aborting union safely.`,
                codeLine: 2,
                auxiliary: { graphState: cloneGraph(graph) }
            };
            return;
        }

        const nodeObj = graph.nodes.find(n => n.id === rootI);
        if (!nodeObj) {
            resetHighlights(graph);
            yield {
                arrayState: [],
                graphState: cloneGraph(graph),
                message: `Invalid parent reference: node ${rootI} not found. Aborting union.`,
                auxiliary: { graphState: cloneGraph(graph) }
            };
            return;
        }

        visitedI.add(rootI);
        pathI.push(rootI);
        nodeObj.state = 'SELECTED';

        const edge = graph.edges.find(e => e.source === rootI);
        if (edge) {
            edge.state = 'SELECTED';
            if (edge.target === rootI) {
                resetHighlights(graph);
                yield {
                    arrayState: [],
                    graphState: cloneGraph(graph),
                    message: `Cycle detected (self-loop on node ${rootI})! Aborting union safely.`,
                    codeLine: 2,
                    auxiliary: { graphState: cloneGraph(graph) }
                };
                return;
            }
            rootI = edge.target;
        } else {
            break;
        }
    }

    const rootNodeI = graph.nodes.find(n => n.id === rootI);
    if (!rootNodeI) {
        resetHighlights(graph);
        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Root node ${rootI} not found. Aborting union.`,
            auxiliary: { graphState: cloneGraph(graph) }
        };
        return;
    }

    rootNodeI.state = 'FOUND';
    yield {
        arrayState: [],
        graphState: cloneGraph(graph),
        message: `Root of ${i} is ${rootI} (rank ${getRank(rootNodeI)}).`,
        codeLine: 2
    };

    // Compress pathI directly to rootI
    if (pathI.length > 2) {
        for (let idx = 0; idx < pathI.length - 1; idx++) {
            const child = pathI[idx];
            if (child === rootI) continue;
            const edgeIdx = graph.edges.findIndex(e => e.source === child);
            if (edgeIdx !== -1 && graph.edges[edgeIdx].target !== rootI) {
                graph.edges[edgeIdx].target = rootI;
                graph.edges[edgeIdx].id = `e-${child}-${rootI}`;
                graph.edges[edgeIdx].state = 'FOUND';
                yield {
                    arrayState: [],
                    graphState: cloneGraph(graph),
                    message: `Path Compression: redirecting ${child} directly to root ${rootI}.`,
                    codeLine: 2
                };
            }
        }
    }

    // Find root of j (with cycle guard & path compression)
    let rootJ = j;
    const pathJ: string[] = [];
    const visitedJ = new Set<string>();

    while (true) {
        if (visitedJ.has(rootJ)) {
            resetHighlights(graph);
            yield {
                arrayState: [],
                graphState: cloneGraph(graph),
                message: `Cycle detected while finding root of ${j} (at node ${rootJ})! Aborting union safely.`,
                codeLine: 3,
                auxiliary: { graphState: cloneGraph(graph) }
            };
            return;
        }

        const nodeObj = graph.nodes.find(n => n.id === rootJ);
        if (!nodeObj) {
            resetHighlights(graph);
            yield {
                arrayState: [],
                graphState: cloneGraph(graph),
                message: `Invalid parent reference: node ${rootJ} not found. Aborting union.`,
                auxiliary: { graphState: cloneGraph(graph) }
            };
            return;
        }

        visitedJ.add(rootJ);
        pathJ.push(rootJ);
        if (nodeObj.state !== 'FOUND') {
            nodeObj.state = 'SELECTED';
        }

        const edge = graph.edges.find(e => e.source === rootJ);
        if (edge) {
            edge.state = 'SELECTED';
            if (edge.target === rootJ) {
                resetHighlights(graph);
                yield {
                    arrayState: [],
                    graphState: cloneGraph(graph),
                    message: `Cycle detected (self-loop on node ${rootJ})! Aborting union safely.`,
                    codeLine: 3,
                    auxiliary: { graphState: cloneGraph(graph) }
                };
                return;
            }
            rootJ = edge.target;
        } else {
            break;
        }
    }

    const rootNodeJ = graph.nodes.find(n => n.id === rootJ);
    if (!rootNodeJ) {
        resetHighlights(graph);
        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Root node ${rootJ} not found. Aborting union.`,
            auxiliary: { graphState: cloneGraph(graph) }
        };
        return;
    }

    rootNodeJ.state = 'FOUND';
    yield {
        arrayState: [],
        graphState: cloneGraph(graph),
        message: `Root of ${j} is ${rootJ} (rank ${getRank(rootNodeJ)}).`,
        codeLine: 3
    };

    // Compress pathJ directly to rootJ
    if (pathJ.length > 2) {
        for (let idx = 0; idx < pathJ.length - 1; idx++) {
            const child = pathJ[idx];
            if (child === rootJ) continue;
            const edgeIdx = graph.edges.findIndex(e => e.source === child);
            if (edgeIdx !== -1 && graph.edges[edgeIdx].target !== rootJ) {
                graph.edges[edgeIdx].target = rootJ;
                graph.edges[edgeIdx].id = `e-${child}-${rootJ}`;
                graph.edges[edgeIdx].state = 'FOUND';
                yield {
                    arrayState: [],
                    graphState: cloneGraph(graph),
                    message: `Path Compression: redirecting ${child} directly to root ${rootJ}.`,
                    codeLine: 3
                };
            }
        }
    }

    if (rootI === rootJ) {
        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Roots match (${rootI} == ${rootJ}). ${i} and ${j} are already in the same set!`,
            codeLine: 6
        };

        resetHighlights(graph);
        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Union complete. ${i} and ${j} are already in set ${rootI}.`,
            codeLine: 6,
            auxiliary: { root: rootI, graphState: cloneGraph(graph) }
        };
        return;
    }

    const rankI = getRank(rootNodeI);
    const rankJ = getRank(rootNodeJ);
    let mergedRoot = rootI;
    let finalCodeLine = 12;

    if (rankI < rankJ) {
        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `rank[${rootI}] (${rankI}) < rank[${rootJ}] (${rankJ}): attaching ${rootI} under ${rootJ}.`,
            codeLine: 9
        };

        graph.edges.push({
            id: `e-${rootI}-${rootJ}`,
            source: rootI,
            target: rootJ,
            isDirected: true,
            state: 'FOUND'
        });
        mergedRoot = rootJ;
        finalCodeLine = 10;

        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `parent[${rootI}] = ${rootJ}. Root of merged set is ${rootJ} (rank ${rankJ}).`,
            codeLine: 10
        };
    } else if (rankI > rankJ) {
        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `rank[${rootI}] (${rankI}) > rank[${rootJ}] (${rankJ}): attaching ${rootJ} under ${rootI}.`,
            codeLine: 11
        };

        graph.edges.push({
            id: `e-${rootJ}-${rootI}`,
            source: rootJ,
            target: rootI,
            isDirected: true,
            state: 'FOUND'
        });
        mergedRoot = rootI;
        finalCodeLine = 12;

        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `parent[${rootJ}] = ${rootI}. Root of merged set is ${rootI} (rank ${rankI}).`,
            codeLine: 12
        };
    } else {
        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `rank[${rootI}] (${rankI}) == rank[${rootJ}] (${rankJ}): attaching ${rootJ} under ${rootI}.`,
            codeLine: 13
        };

        graph.edges.push({
            id: `e-${rootJ}-${rootI}`,
            source: rootJ,
            target: rootI,
            isDirected: true,
            state: 'FOUND'
        });
        mergedRoot = rootI;

        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `parent[${rootJ}] = ${rootI}.`,
            codeLine: 14
        };

        const newRank = rankI + 1;
        setRank(rootNodeI, newRank);
        finalCodeLine = 15;

        yield {
            arrayState: [],
            graphState: cloneGraph(graph),
            message: `Equal ranks — incremented rank[${rootI}] to ${newRank}.`,
            codeLine: 15
        };
    }

    resetHighlights(graph);
    const mergedRootNode = graph.nodes.find(n => n.id === mergedRoot);
    const mergedRank = mergedRootNode ? getRank(mergedRootNode) : 0;

    yield {
        arrayState: [],
        graphState: cloneGraph(graph),
        message: `Union(${i}, ${j}) complete. Merged root: ${mergedRoot} (rank ${mergedRank}).`,
        codeLine: finalCodeLine,
        auxiliary: { root: mergedRoot, graphState: cloneGraph(graph) }
    };
}
