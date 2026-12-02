export const kruskalSnippets = {
    KRUSKAL: `function Kruskal(graph):
  edges = sort(graph.edges, by=weight)
  mst = []
  dsu = new DSU(graph.nodes)

  for edge in edges:
    u, v = edge.source, edge.target
    if dsu.find(u) != dsu.find(v):
      dsu.union(u, v)
      mst.push(edge)
      if mst.length == graph.nodes.length - 1:
        break
    else:
      // Forms a cycle, discard edge
      continue

  return mst`
};
