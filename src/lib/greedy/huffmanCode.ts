export const huffmanCode = `function huffmanCoding(text):
  freq = countFrequencies(text)
  pq = MinHeap(Leaf(ch, f) for (ch, f) in freq)
  while pq.size() > 1:
    left = pq.extractMin()
    right = pq.extractMin()
    parent = Node(left.freq + right.freq, left, right)
    edge(parent → left) = "0"; edge(parent → right) = "1"
    pq.insert(parent)
  root = pq.extractMin()
  if root is Leaf: codes[root.char] = "0"
  else: buildCodes(root, "") // trái +"0", phải +"1"
  encoded = join(codes[ch] for ch in text)
  return { root, codes, encoded }`;

export const HUFFMAN_CODE_LINES = huffmanCode.split("\n");
