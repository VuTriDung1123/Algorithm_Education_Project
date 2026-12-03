export const topoSortSnippets = {
  javascript: `function topologicalSort(nodes, edges) {
  let inDegree = new Map();
  for (let n of nodes) inDegree.set(n, 0);
  for (let {u, v} of edges) inDegree.set(v, inDegree.get(v) + 1);

  let queue = nodes.filter(n => inDegree.get(n) === 0);
  let result = [];

  while (queue.length > 0) {
    let curr = queue.shift();
    result.push(curr);

    for (let {u, v} of edges) {
      if (u === curr) {
        inDegree.set(v, inDegree.get(v) - 1);
        if (inDegree.get(v) === 0) queue.push(v);
      }
    }
  }

  if (result.length !== nodes.length) return "Cycle Detected";
  return result;
}`
};
