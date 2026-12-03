import { DPTableState, DSAnimationStep } from "../data-structures/types";

const MAX_ITEMS = 8;
const MAX_SUM = 20;
const MAX_ELEMENT = 999;

function cloneTable(state: DPTableState): DPTableState {
  return {
    table: state.table.map((row) =>
      row.map((cell) => ({ value: cell.value, state: cell.state }))
    ),
    rowLabels: state.rowLabels ? [...state.rowLabels] : undefined,
    colLabels: state.colLabels ? [...state.colLabels] : undefined,
  };
}

export function* generateSubsetSum(
  nums: number[],
  sum: number
): Generator<DSAnimationStep> {
  if (!Array.isArray(nums) || nums.length > MAX_ITEMS) {
    yield {
      arrayState: [],
      message: `Lỗi đầu vào: Số phần tử của tập phải trong khoảng [0, ${MAX_ITEMS}].`,
    };
    return;
  }

  if (!Number.isSafeInteger(sum) || sum < 0 || sum > MAX_SUM) {
    yield {
      arrayState: [],
      message: `Lỗi đầu vào: Tổng mục tiêu phải là số nguyên trong khoảng [0, ${MAX_SUM}].`,
    };
    return;
  }

  for (let idx = 0; idx < nums.length; idx++) {
    if (
      !Number.isSafeInteger(nums[idx]) ||
      nums[idx] < 0 ||
      nums[idx] > MAX_ELEMENT
    ) {
      yield {
        arrayState: [],
        message: `Lỗi đầu vào: Phần tử tại chỉ số ${idx} phải là số nguyên không âm trong khoảng [0, ${MAX_ELEMENT}].`,
      };
      return;
    }
  }

  const n = nums.length;
  const dp: boolean[][] = Array.from({ length: n + 1 }, () =>
    Array<boolean>(sum + 1).fill(false)
  );

  const tableState: DPTableState = {
    table: Array.from({ length: n + 1 }, () =>
      Array.from({ length: sum + 1 }, () => ({
        value: "" as string | number,
        state: "DEFAULT" as const,
      }))
    ),
    rowLabels: ["Ø", ...nums.map((num) => `${num}`)],
    colLabels: Array.from({ length: sum + 1 }, (_, j) => `S=${j}`),
  };

  for (let i = 0; i <= n; i++) {
    dp[i][0] = true;
    tableState.table[i][0] = { value: "T", state: "DEFAULT" };
  }
  yield {
    arrayState: [],
    dpTableState: cloneTable(tableState),
    message: "Khởi tạo cột S=0 là T (True — luôn tạo được tổng 0 bằng tập rỗng)",
    codeLine: 5,
  };

  if (sum > 0) {
    for (let j = 1; j <= sum; j++) {
      dp[0][j] = false;
      tableState.table[0][j] = { value: "F", state: "DEFAULT" };
    }
    yield {
      arrayState: [],
      dpTableState: cloneTable(tableState),
      message: "Khởi tạo hàng Ø (S > 0) là F (False — không có phần tử nào)",
      codeLine: 6,
    };
  }

  for (let i = 1; i <= n; i++) {
    const val = nums[i - 1];
    for (let j = 1; j <= sum; j++) {
      tableState.table[i][j].state = "SELECTED";

      if (j >= val) {
        tableState.table[i - 1][j].state = "COMPARE";
        tableState.table[i - 1][j - val].state = "COMPARE";

        yield {
          arrayState: [],
          dpTableState: cloneTable(tableState),
          message: `Xét số ${val} tại tổng S=${j}: ${j} ≥ ${val}, kiểm tra (Không lấy) OR (Lấy ${val})`,
          codeLine: 10,
        };

        const result = dp[i - 1][j] || dp[i - 1][j - val];
        dp[i][j] = result;
        tableState.table[i][j].value = result ? "T" : "F";

        yield {
          arrayState: [],
          dpTableState: cloneTable(tableState),
          message: `DP[${i}][${j}] = ${dp[i - 1][j] ? "T" : "F"} || ${dp[i - 1][j - val] ? "T" : "F"} = ${result ? "T" : "F"}`,
          codeLine: 11,
        };

        tableState.table[i - 1][j].state = "DEFAULT";
        tableState.table[i - 1][j - val].state = "DEFAULT";
      } else {
        tableState.table[i - 1][j].state = "COMPARE";
        const result = dp[i - 1][j];
        dp[i][j] = result;
        tableState.table[i][j].value = result ? "T" : "F";

        yield {
          arrayState: [],
          dpTableState: cloneTable(tableState),
          message: `Số ${val} > S=${j}, không thể lấy → DP[${i}][${j}] = DP[${i - 1}][${j}] = ${result ? "T" : "F"}`,
          codeLine: 13,
        };

        tableState.table[i - 1][j].state = "DEFAULT";
      }

      tableState.table[i][j].state = "DEFAULT";
    }
  }

  if (!dp[n][sum]) {
    tableState.table[n][sum].state = "DELETED";
    yield {
      arrayState: [],
      dpTableState: cloneTable(tableState),
      message: `Không tồn tại tập con có tổng bằng ${sum} (False)`,
      codeLine: 17,
    };
    return;
  }

  // Traceback subset elements that achieve target sum
  const subset: number[] = [];
  let ti = n;
  let tj = sum;
  tableState.table[ti][tj].state = "FOUND";
  while (ti > 0 && tj > 0) {
    if (dp[ti - 1][tj]) {
      ti--;
    } else {
      subset.push(nums[ti - 1]);
      tj -= nums[ti - 1];
      ti--;
    }
    tableState.table[ti][tj].state = "FOUND";
  }
  subset.reverse();

  const subsetDesc =
    subset.length > 0 ? `[${subset.join(", ")}]` : "Ø";
  yield {
    arrayState: [],
    dpTableState: cloneTable(tableState),
    message: `Hoàn thành! Tồn tại tập con có tổng bằng ${sum} (True: ${subsetDesc})`,
    codeLine: 17,
  };
}
