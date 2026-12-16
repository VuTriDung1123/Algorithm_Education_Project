export const aStarSnippets = {
  javascript: `function aStar(grid, start, goal) {
  const h = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.c - b.c);
  const openSet = [start];
  const closedSet = new Set();
  g[start] = 0; f[start] = h(start, goal);

  while (openSet.length > 0) {
    openSet.sort((a, b) => (f[a] - f[b]) || (h(a, goal) - h(b, goal)));
    const current = openSet.shift();

    if (current === goal) {
      return reconstructPath(parent, goal);
    }
    closedSet.add(current);

    for (const nb of getNeighbors(grid, current)) {
      if (nb.isWall || closedSet.has(nb)) continue;
      const tentativeG = g[current] + 1;
      if (tentativeG < g[nb]) {
        parent[nb] = current;
        g[nb] = tentativeG;
        f[nb] = g[nb] + h(nb, goal);
        if (!openSet.includes(nb)) openSet.push(nb);
      }
    }
  }
  return null; // Không tìm thấy đường đi
}`,
};
