export type HeapCodeKey =
    | 'INSERT'
    | 'HEAPIFY_UP'
    | 'EXTRACT_MIN'
    | 'HEAPIFY_DOWN'
    | 'PEEK'
    | 'BUILD_HEAP';

export const heapSnippets: Record<HeapCodeKey, string> = {
    INSERT: `function insert(value):
  if size >= capacity:
    return "Heap Full"
  heap[size] = value
  size = size + 1
  heapifyUp(size - 1)`,

    HEAPIFY_UP: `function heapifyUp(index):
  parent = Math.floor((index - 1) / 2)
  while index > 0 and heap[parent] > heap[index]:
    swap(heap[parent], heap[index])
    index = parent
    parent = Math.floor((index - 1) / 2)`,

    EXTRACT_MIN: `function extractMin():
  if size <= 0:
    return null
  min = heap[0]
  if size == 1:
    heap[0] = null; size = 0; return min
  heap[0] = heap[size - 1]
  heap[size - 1] = null
  size = size - 1
  heapifyDown(0)
  return min`,

    HEAPIFY_DOWN: `function heapifyDown(index):
  while true:
    smallest = index
    left = 2 * index + 1
    right = 2 * index + 2
    if left < size and heap[left] < heap[smallest]:
      smallest = left
    if right < size and heap[right] < heap[smallest]:
      smallest = right
    if smallest == index:
      break
    swap(heap[index], heap[smallest])
    index = smallest`,

    PEEK: `function peek():
  if size <= 0:
    return null
  return heap[0]`,

    BUILD_HEAP: `function buildMinHeap(values):
  heap = [...values]
  size = values.length
  for i = Math.floor(size / 2) - 1 down to 0:
    heapifyDown(i)
  return heap`,
};
