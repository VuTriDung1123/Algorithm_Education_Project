export const dinicSnippets = {
  javascript: `function dinic(graph, S, T) {
  let maxFlow = 0, phase = 0;
  while (bfsBuildLevelGraph(S, T)) {
    phase++;
    const ptr = initCurrentArcPointers();
    let pushed;
    while ((pushed = dfsBlockingFlow(S, T, Infinity, ptr)) > 0) {
      maxFlow += pushed;
    }
  }
  return maxFlow;
}

function bfsBuildLevelGraph(S, T) {
  level.fill(-1);
  level[S] = 0;
  const queue = [S];
  while (queue.length > 0) {
    const u = queue.shift();
    for (const arc of residualAdj[u]) {
      if (level[arc.to] === -1 && arc.residualCap() > 0) {
        level[arc.to] = level[u] + 1;
        queue.push(arc.to);
      }
    }
  }
  return level[T] !== -1;
}

function dfsBlockingFlow(u, T, pushed, ptr) {
  if (u === T) return pushed;
  for (; ptr[u] < residualAdj[u].length; ptr[u]++) {
    const arc = residualAdj[u][ptr[u]];
    const res = arc.residualCap();
    if (level[arc.to] === level[u] + 1 && res > 0) {
      const tr = dfsBlockingFlow(arc.to, T, Math.min(pushed, res), ptr);
      if (tr > 0) {
        arc.pushFlow(tr);
        return tr;
      }
    }
  }
  return 0; // Đỉnh cụt: cắt tỉa qua con trỏ ptr[u]
}`,
};
