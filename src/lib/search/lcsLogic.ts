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

export function* generateLcs(
  s1: string,
  s2: string
): Generator<DSAnimationStep> {
  if (typeof s1 !== "string" || typeof s2 !== "string") {
    yield {
      arrayState: [],
      message: "Lỗi đầu vào: Hai chuỗi phải có kiểu string.",
    };
    return;
  }

  const chars1 = Array.from(s1);
  const chars2 = Array.from(s2);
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
    tableState.table[i][0] = { value: 0, state: "DEFAULT" };
  }
  for (let j = 0; j <= n; j++) {
    tableState.table[0][j] = { value: 0, state: "DEFAULT" };
  }

  yield {
    arrayState: [],
    dpTableState: cloneTable(tableState),
    message: "Khởi tạo bảng DP: LCS với chuỗi rỗng = 0",
    codeLine: 4,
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
          codeLine: 8,
        };

        dp[i][j] = dp[i - 1][j - 1] + 1;
        tableState.table[i][j].value = dp[i][j];
        yield {
          arrayState: [],
          dpTableState: cloneTable(tableState),
          message: `DP[${i}][${j}] = DP[${i - 1}][${j - 1}] + 1 = ${dp[i][j]}`,
          codeLine: 9,
        };

        tableState.table[i - 1][j - 1].state = "DEFAULT";
      } else {
        tableState.table[i - 1][j].state = "COMPARE";
        tableState.table[i][j - 1].state = "COMPARE";
        yield {
          arrayState: [],
          dpTableState: cloneTable(tableState),
          message: `Ký tự khác nhau: "${chars1[i - 1]}" != "${chars2[j - 1]}"`,
          codeLine: 8,
        };

        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
        tableState.table[i][j].value = dp[i][j];
        yield {
          arrayState: [],
          dpTableState: cloneTable(tableState),
          message: `DP[${i}][${j}] = max(${dp[i - 1][j]}, ${dp[i][j - 1]}) = ${dp[i][j]}`,
          codeLine: 11,
        };

        tableState.table[i - 1][j].state = "DEFAULT";
        tableState.table[i][j - 1].state = "DEFAULT";
      }

      tableState.table[i][j].state = "DEFAULT";
    }
  }

  // Traceback optimal LCS path
  const lcsChars: string[] = [];
  let ti = m;
  let tj = n;
  tableState.table[ti][tj].state = "FOUND";
  while (ti > 0 && tj > 0) {
    if (chars1[ti - 1] === chars2[tj - 1]) {
      lcsChars.push(chars1[ti - 1]);
      ti--;
      tj--;
    } else if (dp[ti - 1][tj] >= dp[ti][tj - 1]) {
      ti--;
    } else {
      tj--;
    }
    tableState.table[ti][tj].state = "FOUND";
  }
  lcsChars.reverse();

  const seqText =
    lcsChars.length > 0 ? ` (Chuỗi: "${lcsChars.join("")}")` : " (Chuỗi rỗng)";
  yield {
    arrayState: [],
    dpTableState: cloneTable(tableState),
    message: `Hoàn thành! Độ dài LCS = ${dp[m][n]}${seqText}`,
    codeLine: 15,
  };
}
