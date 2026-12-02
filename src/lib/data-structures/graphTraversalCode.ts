export const graphTraversalSnippets = {
    BFS: `function BFS(graph, startNode):
  queue = [startNode]
  visited = {startNode}

  while queue is not empty:
    node = queue.dequeue()
    visit(node)

    for neighbor in graph[node]:
      if neighbor not in visited:
        visited.add(neighbor)
        queue.enqueue(neighbor)`,

    DFS: `function DFS(graph, startNode):
  stack = [startNode]
  visited = {}

  while stack is not empty:
    node = stack.pop()
    if node in visited:
      continue
    visited.add(node)
    visit(node)

    for neighbor in reversed(graph[node]):
      if neighbor not in visited:
        stack.push(neighbor)`
};
