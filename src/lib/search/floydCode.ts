export const floydSnippets = {
  javascript: `function floydWarshall(V, edges) {
  const dist = Array.from({ length: V }, () => Array(V).fill(Infinity));
  const next = Array.from({ length: V }, () => Array(V).fill(null));
  for (let i = 0; i < V; i++) { dist[i][i] = 0; next[i][i] = i; }
  for (const { u, v, w } of edges) { dist[u][v] = w; next[u][v] = v; }

  for (let k = 0; k < V; k++) {
    for (let i = 0; i < V; i++) {
      for (let j = 0; j < V; j++) {
        if (dist[i][k] !== Infinity && dist[k][j] !== Infinity) {
          if (dist[i][k] + dist[k][j] < dist[i][j]) {
            dist[i][j] = dist[i][k] + dist[k][j];
            next[i][j] = next[i][k];
          }
        }
      }
    }
  }

  for (let i = 0; i < V; i++) {
    if (dist[i][i] < 0) return { hasCycle: true, dist, next };
  }
  return { hasCycle: false, dist, next };
}`,
};
