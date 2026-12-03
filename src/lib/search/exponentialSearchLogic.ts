import { DSAnimationStep, SearchStateData } from "@/lib/data-structures/types";

export function* exponentialSearchLogic(
  arr: number[],
  target: number
): Generator<DSAnimationStep> {
  if (arr.length === 0 || !Number.isFinite(target)) {
    yield {
      arrayState: [],
      searchState: { array: [...arr], target, found: false },
      message:
        arr.length === 0
          ? `Mảng rỗng — không tìm thấy ${target}`
          : "Giá trị target không hợp lệ",
      codeLine: arr.length === 0 ? 2 : 16,
    };
    return;
  }

  const searchState: SearchStateData = { array: [...arr], target, current: 0 };

  yield {
    arrayState: [],
    searchState: { ...searchState },
    message: `Kiểm tra arr[0] = ${arr[0]}`,
    codeLine: 3,
  };
  if (arr[0] === target) {
    searchState.found = true;
    searchState.foundIndex = 0;
    yield {
      arrayState: [],
      searchState: { ...searchState },
      message: `Tìm thấy ${target} tại vị trí 0!`,
      codeLine: 3,
    };
    return;
  }

  let i = 1;
  while (i < arr.length && arr[i] <= target) {
    searchState.current = i;
    yield {
      arrayState: [],
      searchState: { ...searchState },
      message: `arr[${i}] = ${arr[i]} <= ${target}. Nhân đôi i = ${i * 2}`,
      codeLine: 5,
    };
    i = i * 2;
  }

  let left = Math.floor(i / 2);
  let right = Math.min(i, arr.length - 1);
  searchState.current = undefined;
  searchState.mid = undefined;
  searchState.left = left;
  searchState.right = right;
  yield {
    arrayState: [],
    searchState: { ...searchState },
    message: `Phạm vi Binary Search: [${left}, ${right}]`,
    codeLine: 9,
  };

  while (left <= right) {
    searchState.left = left;
    searchState.right = right;
    const mid = Math.floor((left + right) / 2);
    searchState.mid = mid;
    searchState.current = mid;
    yield {
      arrayState: [],
      searchState: { ...searchState },
      message: `Binary Search: mid = ${mid}, arr[${mid}] = ${arr[mid]}`,
      codeLine: 11,
    };

    if (arr[mid] === target) {
      searchState.found = true;
      searchState.foundIndex = mid;
      yield {
        arrayState: [],
        searchState: { ...searchState },
        message: `Tìm thấy ${target} tại vị trí ${mid}!`,
        codeLine: 12,
      };
      return;
    }

    if (arr[mid] < target) {
      left = mid + 1;
      searchState.left = left;
      searchState.right = right;
      searchState.mid = undefined;
      searchState.current = undefined;
      yield {
        arrayState: [],
        searchState: { ...searchState },
        message: `${arr[mid]} < ${target}, tìm nửa phải (left = ${left})`,
        codeLine: 13,
      };
    } else {
      right = mid - 1;
      searchState.left = left;
      searchState.right = right;
      searchState.mid = undefined;
      searchState.current = undefined;
      yield {
        arrayState: [],
        searchState: { ...searchState },
        message: `${arr[mid]} > ${target}, tìm nửa trái (right = ${right})`,
        codeLine: 14,
      };
    }
  }

  searchState.found = false;
  searchState.left = undefined;
  searchState.right = undefined;
  searchState.mid = undefined;
  searchState.current = undefined;
  yield {
    arrayState: [],
    searchState: { ...searchState },
    message: `Không tìm thấy ${target}!`,
    codeLine: 16,
  };
}
