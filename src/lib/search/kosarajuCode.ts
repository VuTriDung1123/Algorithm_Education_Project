export const kosarajuSnippets = {
  javascript: `function kosarajuSCC(nodes, adj) {
  const visited = new Set(), stack = [];

  // Pha 1: DFS trên G -> đẩy vào Finish Stack
  function dfs1(u) {
    visited.add(u);
    for (const v of adj[u]) {
      if (!visited.has(v)) dfs1(v);
    }
    stack.push(u);
  }
  for (const u of nodes) {
    if (!visited.has(u)) dfs1(u);
  }

  // Pha 2: Tạo đồ thị chuyển vị G^T (đảo cạnh)
  const adjT = {};
  for (const u of nodes) adjT[u] = [];
  for (const u of nodes) {
    for (const v of adj[u]) adjT[v].push(u);
  }

  // Pha 3: DFS trên G^T theo thứ tự Stack ngược
  visited.clear();
  const sccs = [];
  function dfs2(u, scc) {
    visited.add(u);
    scc.push(u);
    for (const v of adjT[u]) {
      if (!visited.has(v)) dfs2(v, scc);
    }
  }
  while (stack.length > 0) {
    const u = stack.pop();
    if (!visited.has(u)) {
      const scc = [];
      dfs2(u, scc);
      sccs.push(scc);
    }
  }
  return sccs;
}`,
};
