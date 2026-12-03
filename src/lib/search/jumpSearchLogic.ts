import { DSAnimationStep, SearchStateData } from "@/lib/data-structures/types";

export function* jumpSearchLogic(
  arr: number[],
  target: number
): Generator<DSAnimationStep> {
  const n = arr.length;

  if (n === 0 || !Number.isFinite(target)) {
    yield {
      arrayState: [],
      searchState: { array: [...arr], target, found: false },
      message:
        n === 0
          ? `Mảng rỗng — không tìm thấy ${target}`
          : "Giá trị target không hợp lệ",
      codeLine: n === 0 ? 3 : 16,
    };
    return;
  }

  const blockSize = Math.floor(Math.sqrt(n));
  let step = blockSize;
  let prev = 0;

  const searchState: SearchStateData = {
    array: [...arr],
    target,
    left: 0,
    right: Math.min(step, n) - 1,
  };

  yield {
    arrayState: [],
    searchState: { ...searchState },
    message: `Bước nhảy (step) = √${n} ≈ ${blockSize}`,
    codeLine: 4,
  };

  while (arr[Math.min(step, n) - 1] < target) {
    const blockEnd = Math.min(step, n) - 1;
    searchState.left = prev;
    searchState.right = blockEnd;
    searchState.current = blockEnd;
    yield {
      arrayState: [],
      searchState: { ...searchState },
      message: `arr[${blockEnd}] = ${arr[blockEnd]} < ${target}, nhảy tiếp!`,
      codeLine: 7,
    };

    prev = step;
    step += blockSize;

    if (prev >= n) {
      searchState.found = false;
      searchState.left = undefined;
      searchState.right = undefined;
      searchState.current = undefined;
      yield {
        arrayState: [],
        searchState: { ...searchState },
        message: `Đã vượt quá mảng (prev = ${prev} >= ${n}). Không tìm thấy ${target}!`,
        codeLine: 10,
      };
      return;
    }
  }

  const blockLimit = Math.min(step, n);
  searchState.left = prev;
  searchState.right = blockLimit - 1;
  searchState.current = undefined;
  yield {
    arrayState: [],
    searchState: { ...searchState },
    message: `Dừng nhảy. Khoảng tìm kiếm: [${prev}, ${blockLimit - 1}]`,
    codeLine: 12,
  };

  while (prev < blockLimit && arr[prev] < target) {
    searchState.current = prev;
    yield {
      arrayState: [],
      searchState: { ...searchState },
      message: `Tìm tuyến tính tại index ${prev} (arr[${prev}] = ${arr[prev]})`,
      codeLine: 12,
    };
    prev++;
  }

  if (prev < blockLimit && arr[prev] === target) {
    searchState.current = prev;
    searchState.found = true;
    searchState.foundIndex = prev;
    yield {
      arrayState: [],
      searchState: { ...searchState },
      message: `Tìm thấy ${target} tại vị trí ${prev}!`,
      codeLine: 15,
    };
  } else {
    if (prev < blockLimit) {
      searchState.current = prev;
      yield {
        arrayState: [],
        searchState: { ...searchState },
        message: `Kiểm tra arr[${prev}] = ${arr[prev]} ≠ ${target}`,
        codeLine: 15,
      };
    }
    searchState.found = false;
    searchState.left = undefined;
    searchState.right = undefined;
    searchState.current = undefined;
    yield {
      arrayState: [],
      searchState: { ...searchState },
      message: `Không tìm thấy ${target}!`,
      codeLine: 16,
    };
  }
}
