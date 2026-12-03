import { DPTableState, DSAnimationStep } from "../data-structures/types";

const MAX_STR_LEN = 10;

function cloneTable(state: DPTableState): DPTableState {
  return {
    table: state.table.map((row) =>
      row.map((cell) => ({ value: cell.value, state: cell.state }))
    ),
    rowLabels: state.rowLabels ? [...state.rowLabels] : undefined,
    colLabels: state.colLabels ? [...state.colLabels] : undefined,
  };
}

export function* generateEditDistance(
  word1: string,
  word2: string
): Generator<DSAnimationStep> {
  if (typeof word1 !== "string" || typeof word2 !== "string") {
    yield {
      arrayState: [],
      message: "Lỗi đầu vào: Hai chuỗi phải có kiểu string.",
    };
    return;
  }

  const chars1 = Array.from(word1);
  const chars2 = Array.from(word2);
  const m = chars1.length;
  const n = chars2.length;

  if (m > MAX_STR_LEN || n > MAX_STR_LEN) {
    yield {
      arrayState: [],
      message: `Lỗi đầu vào: Độ dài mỗi chuỗi không được vượt quá ${MAX_STR_LEN} ký tự.`,
    };
    return;
  }

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array<number>(n + 1).fill(0)
  );
  const tableState: DPTableState = {
    table: Array.from({ length: m + 1 }, () =>
      Array.from({ length: n + 1 }, () => ({
        value: "" as string | number,
        state: "DEFAULT" as const,
      }))
    ),
    rowLabels: ["Ø", ...chars1],
    colLabels: ["Ø", ...chars2],
  };

  for (let i = 0; i <= m; i++) {
    dp[i][0] = i;
    tableState.table[i][0] = { value: i, state: "DEFAULT" };
  }
  yield {
    arrayState: [],
    dpTableState: cloneTable(tableState),
    message: "Khởi tạo cột 0: biến chuỗi độ dài i thành rỗng cần i phép xóa",
    codeLine: 7,
  };

  for (let j = 0; j <= n; j++) {
    dp[0][j] = j;
    tableState.table[0][j] = { value: j, state: "DEFAULT" };
  }
  yield {
    arrayState: [],
    dpTableState: cloneTable(tableState),
    message: "Khởi tạo hàng 0: biến chuỗi rỗng thành độ dài j cần j phép chèn",
    codeLine: 8,
  };

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      tableState.table[i][j].state = "SELECTED";

      if (chars1[i - 1] === chars2[j - 1]) {
        tableState.table[i - 1][j - 1].state = "COMPARE";
        yield {
          arrayState: [],
          dpTableState: cloneTable(tableState),
          message: `Ký tự khớp: "${chars1[i - 1]}" == "${chars2[j - 1]}"`,
          codeLine: 12,
        };

        dp[i][j] = dp[i - 1][j - 1];
        tableState.table[i][j].value = dp[i][j];
        yield {
          arrayState: [],
          dpTableState: cloneTable(tableState),
          message: `Giữ nguyên: DP[${i}][${j}] = DP[${i - 1}][${j - 1}] = ${dp[i][j]}`,
          codeLine: 13,
        };

        tableState.table[i - 1][j - 1].state = "DEFAULT";
      } else {
        tableState.table[i - 1][j].state = "COMPARE";
        tableState.table[i][j - 1].state = "COMPARE";
        tableState.table[i - 1][j - 1].state = "COMPARE";

        const deleteOp = dp[i - 1][j];
        const insertOp = dp[i][j - 1];
        const replaceOp = dp[i - 1][j - 1];

        yield {
          arrayState: [],
          dpTableState: cloneTable(tableState),
          message: `Ký tự khác nhau: "${chars1[i - 1]}" != "${chars2[j - 1]}" → Xét Xóa (${deleteOp}), Chèn (${insertOp}), Thay (${replaceOp})`,
          codeLine: 12,
        };

        dp[i][j] = Math.min(deleteOp, insertOp, replaceOp) + 1;
        tableState.table[i][j].value = dp[i][j];
        yield {
          arrayState: [],
          dpTableState: cloneTable(tableState),
          message: `DP[${i}][${j}] = min(${deleteOp}, ${insertOp}, ${replaceOp}) + 1 = ${dp[i][j]}`,
          codeLine: 15,
        };

        tableState.table[i - 1][j].state = "DEFAULT";
        tableState.table[i][j - 1].state = "DEFAULT";
        tableState.table[i - 1][j - 1].state = "DEFAULT";
      }

      tableState.table[i][j].state = "DEFAULT";
    }
  }

  // Traceback optimal edit path
  let ti = m;
  let tj = n;
  tableState.table[ti][tj].state = "FOUND";
  while (ti > 0 || tj > 0) {
    if (ti > 0 && tj > 0 && chars1[ti - 1] === chars2[tj - 1]) {
      ti--;
      tj--;
    } else if (ti > 0 && tj > 0 && dp[ti][tj] === dp[ti - 1][tj - 1] + 1) {
      ti--;
      tj--;
    } else if (ti > 0 && dp[ti][tj] === dp[ti - 1][tj] + 1) {
      ti--;
    } else {
      tj--;
    }
    tableState.table[ti][tj].state = "FOUND";
  }

  yield {
    arrayState: [],
    dpTableState: cloneTable(tableState),
    message: `Hoàn thành! Khoảng cách chỉnh sửa tối thiểu = ${dp[m][n]}`,
    codeLine: 23,
  };
}
