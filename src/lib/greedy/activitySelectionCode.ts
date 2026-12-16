export const activitySelectionSnippets = {
  javascript: `function activitySelection(activities) {
  if (activities.length === 0) return [];
  // Bước 1: Sắp xếp tăng dần theo thời gian kết thúc (finish)
  const sorted = [...activities].sort((a, b) => a.finish - b.finish || a.start - b.start);

  const selected = [sorted[0]];
  let lastFinish = sorted[0].finish;

  // Bước 2: Duyệt tham lam các hoạt động còn lại
  for (let i = 1; i < sorted.length; i++) {
    const act = sorted[i];
    if (act.start >= lastFinish) {
      selected.push(act);
      lastFinish = act.finish;
    } else {
      // Bỏ qua vì trùng lịch (start < lastFinish)
    }
  }
  return selected;
}`,
};
