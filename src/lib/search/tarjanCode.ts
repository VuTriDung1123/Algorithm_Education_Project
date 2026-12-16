export const tarjanSnippets = {
  javascript: `function tarjanSCC(nodes, adj) {
  let timer = 0, stack = [], sccs = [];
  const disc = {}, low = {}, onStack = {};
  for (const u of nodes) disc[u] = -1;

  function dfs(u) {
    disc[u] = low[u] = timer++;
    stack.push(u);
    onStack[u] = true;

    for (const v of adj[u]) {
      if (disc[v] === -1) {
        dfs(v);
        low[u] = Math.min(low[u], low[v]);
      } else if (onStack[v]) {
        low[u] = Math.min(low[u], disc[v]);
      } else {
        // Cross-edge tới SCC cũ: bỏ qua
      }
    }

    if (low[u] === disc[u]) {
      const scc = [];
      let w;
      do {
        w = stack.pop();
        onStack[w] = false;
        scc.push(w);
      } while (w !== u);
      sccs.push(scc);
    }
  }

  for (const u of nodes) {
    if (disc[u] === -1) dfs(u);
  }
  return sccs;
}`,
};
