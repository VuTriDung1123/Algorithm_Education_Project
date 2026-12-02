export type PQCodeKey = 'ENQUEUE' | 'HEAPIFY_UP' | 'DEQUEUE' | 'HEAPIFY_DOWN' | 'PEEK';

export const pqSnippets: Record<PQCodeKey, string> = {
    ENQUEUE: `// Lower priority number = higher urgency; FIFO ties via seq
function enqueue(value, priority):
  if size >= capacity:
    return "Queue Full"
  heap[size] = { value, priority, seq: nextSeq++ }
  size = size + 1
  heapifyUp(size - 1)`,

    HEAPIFY_UP: `// higherPriority(a, b): a.priority < b.priority || (a.priority == b.priority && a.seq < b.seq)
function heapifyUp(index):
  parent = Math.floor((index - 1) / 2)
  while index > 0 and higherPriority(heap[index], heap[parent]):
    swap(heap[parent], heap[index])
    index = parent
    parent = Math.floor((index - 1) / 2)`,

    DEQUEUE: `function dequeue():
  if size <= 0:
    return null
  top = heap[0]
  if size == 1:
    heap[0] = null; size = 0; return top
  heap[0] = heap[size - 1]
  heap[size - 1] = null
  size = size - 1
  heapifyDown(0)
  return top`,

    HEAPIFY_DOWN: `// Ties broken deterministically by smaller seq (FIFO)
function heapifyDown(index):
  while true:
    best = index
    left = 2 * index + 1
    right = 2 * index + 2
    if left < size and higherPriority(heap[left], heap[best]):
      best = left
    if right < size and higherPriority(heap[right], heap[best]):
      best = right
    if best == index:
      break
    swap(heap[index], heap[best])
    index = best`,

    PEEK: `function peek():
  if size <= 0:
    return null
  return heap[0]`
};
