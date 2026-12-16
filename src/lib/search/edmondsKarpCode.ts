export const edmondsKarpSnippets = {
  javascript: `function edmondsKarp(graph, S, T) {
  let maxFlow = 0;
  // Khởi tạo flow = 0 trên mọi cạnh
  while (true) {
    const parent = new Map();
    const queue = [S];
    const visited = new Set([S]);
    // BFS trên đồ thị thặng dư (Residual Graph)
    while (queue.length > 0 && !visited.has(T)) {
      const u = queue.shift();
      for (const arc of residualAdj[u]) {
        if (!visited.has(arc.to) && arc.residualCap() > 0) {
          visited.add(arc.to);
          parent.set(arc.to, { from: u, arc });
          queue.push(arc.to);
        }
      }
    }
    if (!visited.has(T)) break; // Đạt Max Flow (Min-Cut)
    // Tìm nút cổ chai (Bottleneck Δ) dọc đường tăng luồng
    let bottleneck = Infinity;
    for (let v = T; v !== S; v = parent.get(v).from) {
      bottleneck = Math.min(bottleneck, parent.get(v).arc.residualCap());
    }
    // Tăng luồng (cộng cạnh xuôi / trừ cạnh ngược dư)
    for (let v = T; v !== S; v = parent.get(v).from) {
      parent.get(v).arc.pushFlow(bottleneck);
    }
    maxFlow += bottleneck;
  }
  return maxFlow;
}`,
};
