export const dsuSnippets = {
    FIND: `function find(i):
  if parent[i] == i:
    return i

  // Path Compression
  parent[i] = find(parent[i])
  return parent[i]`,

    UNION: `function union(i, j):
  rootI = find(i) // with path compression
  rootJ = find(j) // with path compression

  if rootI == rootJ:
    return // already in the same set

  // Union by Rank
  if rank[rootI] < rank[rootJ]:
    parent[rootI] = rootJ
  else if rank[rootI] > rank[rootJ]:
    parent[rootJ] = rootI
  else:
    parent[rootJ] = rootI
    rank[rootI] = rank[rootI] + 1`
};
