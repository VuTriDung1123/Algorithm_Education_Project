export const jobSchedulingSnippets = {
  javascript: `function jobScheduling(jobs) {
  if (jobs.length === 0) return { slots: [], totalProfit: 0 };
  // Bước 1: Sắp xếp giảm dần theo lợi nhuận (profit)
  const sorted = [...jobs].sort((a, b) => b.profit - a.profit);
  const maxDeadline = Math.max(...sorted.map((j) => j.deadline));
  const slots = Array(maxDeadline + 1).fill(null);
  let totalProfit = 0;

  // Bước 2: Với mỗi công việc, quét ngược tìm khung giờ trống muộn nhất
  for (const job of sorted) {
    let placed = false;
    for (let t = Math.min(job.deadline, maxDeadline); t >= 1; t--) {
      if (slots[t] === null) {
        slots[t] = job;
        totalProfit += job.profit;
        placed = true;
        break;
      }
    }
    if (!placed) {
      // Từ chối: mọi khung giờ 1..deadline đều đã kín
    }
  }
  return { slots, totalProfit };
}`,
};
