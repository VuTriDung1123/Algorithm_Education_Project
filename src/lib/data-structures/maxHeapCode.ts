export type MaxHeapCodeKey =
    | 'INSERT'
    | 'HEAPIFY_UP'
    | 'EXTRACT_MAX'
    | 'HEAPIFY_DOWN'
    | 'PEEK'
    | 'BUILD_HEAP';

export const maxHeapSnippets: Record<MaxHeapCodeKey, string> = {
    INSERT: `function insert(value):
  if size >= capacity:
    return "Heap Full"
  heap[size] = value
  size = size + 1
  heapifyUp(size - 1)`,

    HEAPIFY_UP: `function heapifyUp(index):
  parent = Math.floor((index - 1) / 2)
  while index > 0 and heap[parent] < heap[index]:
    swap(heap[parent], heap[index])
    index = parent
    parent = Math.floor((index - 1) / 2)`,

    EXTRACT_MAX: `function extractMax():
  if size <= 0:
    return null
  max = heap[0]
  if size == 1:
    heap[0] = null; size = 0; return max
  heap[0] = heap[size - 1]
  heap[size - 1] = null
  size = size - 1
  heapifyDown(0)
  return max`,

    HEAPIFY_DOWN: `function heapifyDown(index):
  while true:
    largest = index
    left = 2 * index + 1
    right = 2 * index + 2
    if left < size and heap[left] > heap[largest]:
      largest = left
    if right < size and heap[right] > heap[largest]:
      largest = right
    if largest == index:
      break
    swap(heap[index], heap[largest])
    index = largest`,

    PEEK: `function peek():
  if size <= 0:
    return null
  return heap[0]`,

    BUILD_HEAP: `function buildMaxHeap(values):
  heap = [...values]
  size = values.length
  for i = Math.floor(size / 2) - 1 down to 0:
    heapifyDown(i)
  return heap`,
};
