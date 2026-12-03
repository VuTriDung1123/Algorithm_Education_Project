import { DPTableState, DSAnimationStep } from "../data-structures/types";

const MAX_LEN = 14;
const MIN_VAL = -999;
const MAX_VAL = 999;

function cloneTable(state: DPTableState): DPTableState {
  return {
    table: state.table.map((row) =>
      row.map((cell) => ({ value: cell.value, state: cell.state }))
    ),
    rowLabels: state.rowLabels ? [...state.rowLabels] : undefined,
    colLabels: state.colLabels ? [...state.colLabels] : undefined,
  };
}

export function* generateLis(nums: number[]): Generator<DSAnimationStep> {
  if (!Array.isArray(nums) || nums.length > MAX_LEN) {
    yield {
      arrayState: [],
      message: `Lỗi đầu vào: Độ dài mảng phải trong khoảng [0, ${MAX_LEN}].`,
    };
    return;
  }

  for (let i = 0; i < nums.length; i++) {
    if (
      !Number.isSafeInteger(nums[i]) ||
      nums[i] < MIN_VAL ||
      nums[i] > MAX_VAL
    ) {
      yield {
        arrayState: [],
        message: `Lỗi đầu vào: Phần tử tại chỉ số ${i} phải là số nguyên trong khoảng [${MIN_VAL}, ${MAX_VAL}].`,
      };
      return;
    }
  }

  const n = nums.length;
  if (n === 0) {
    yield {
      arrayState: [],
      message: "Mảng rỗng — LIS = 0",
      codeLine: 2,
    };
    return;
  }

  const dp: number[] = new Array<number>(n).fill(1);
  const parent: number[] = new Array<number>(n).fill(-1);
  const tableState: DPTableState = {
    table: [
      Array.from({ length: n }, () => ({
        value: 1 as string | number,
        state: "DEFAULT" as const,
      })),
    ],
    colLabels: nums.map((v, i) => `[${i}]:${v}`),
  };

  yield {
    arrayState: [],
    dpTableState: cloneTable(tableState),
    message: "Khởi tạo mảng DP toàn số 1 (mỗi phần tử tự tạo dãy dài 1)",
    codeLine: 3,
  };

  let maxOverall = 1;
  let bestEndIndex = 0;

  for (let i = 1; i < n; i++) {
    tableState.table[0][i].state = "SELECTED";
    for (let j = 0; j < i; j++) {
      tableState.table[0][j].state = "COMPARE";
      yield {
        arrayState: [],
        dpTableState: cloneTable(tableState),
        message: `So sánh nums[${i}] = ${nums[i]} với nums[${j}] = ${nums[j]}`,
        codeLine: 8,
      };

      if (nums[i] > nums[j]) {
        const candidate = dp[j] + 1;
        if (candidate > dp[i]) {
          dp[i] = candidate;
          parent[i] = j;
          tableState.table[0][i].value = candidate;
          yield {
            arrayState: [],
            dpTableState: cloneTable(tableState),
            message: `nums[${i}] > nums[${j}] → Cập nhật DP[${i}] = DP[${j}] + 1 = ${candidate}`,
            codeLine: 9,
          };
        }
      }

      tableState.table[0][j].state = "DEFAULT";
    }

    if (dp[i] > maxOverall) {
      maxOverall = dp[i];
      bestEndIndex = i;
    }
    yield {
      arrayState: [],
      dpTableState: cloneTable(tableState),
      message: `Hoàn tất chỉ số ${i}: DP[${i}] = ${dp[i]}, maxAns = ${maxOverall}`,
      codeLine: 12,
    };

    tableState.table[0][i].state = "DEFAULT";
  }

  // Traceback optimal LIS subsequence cells and highlight as FOUND
  const lisIndices: number[] = [];
  let cur = bestEndIndex;
  while (cur !== -1) {
    lisIndices.push(cur);
    tableState.table[0][cur].state = "FOUND";
    cur = parent[cur];
  }
  lisIndices.reverse();
  const lisValues = lisIndices.map((idx) => nums[idx]);

  yield {
    arrayState: [],
    dpTableState: cloneTable(tableState),
    message: `Hoàn thành! Độ dài LIS = ${maxOverall} (Dãy con: [${lisValues.join(", ")}])`,
    codeLine: 14,
  };
}
