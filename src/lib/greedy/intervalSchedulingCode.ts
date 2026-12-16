export const intervalSchedulingSnippets = {
  javascript: `function intervalPartitioning(intervals) {
  if (intervals.length === 0) return { rooms: [], minRooms: 0 };
  // Bước 1: Sắp xếp tăng dần theo thời gian bắt đầu (start)
  const sorted = [...intervals].sort((a, b) => a.start - b.start || a.end - b.end);

  const minHeap = new MinHeap(); // Lưu (endTime, roomId)
  const rooms = [];

  // Bước 2: Phân bổ từng khoảng vào phòng trống sớm nhất
  for (const iv of sorted) {
    const earliest = minHeap.peek();
    if (earliest && earliest.endTime <= iv.start) {
      // Tái sử dụng phòng kết thúc sớm nhất
      minHeap.pop();
      rooms[earliest.roomId - 1].push(iv);
      minHeap.push({ roomId: earliest.roomId, endTime: iv.end });
    } else {
      // Mọi phòng đều bận -> Mở thêm phòng mới
      const roomId = rooms.length + 1;
      rooms.push([iv]);
      minHeap.push({ roomId, endTime: iv.end });
    }
  }
  return { rooms, minRooms: rooms.length };
}`,
};
