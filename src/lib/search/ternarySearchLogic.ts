import { DSAnimationStep, SearchStateData } from "@/lib/data-structures/types";

export function* ternarySearchLogic(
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
      codeLine: arr.length === 0 ? 2 : 13,
    };
    return;
  }

  let left = 0;
  let right = arr.length - 1;
  const searchState: SearchStateData = {
    array: [...arr],
    target,
    left,
    right,
  };
  yield {
    arrayState: [],
    searchState: { ...searchState },
    message: `Ternary Search: Khởi tạo left = ${left}, right = ${right}`,
    codeLine: 3,
  };

  while (left <= right) {
    searchState.left = left;
    searchState.right = right;
    const mid1 = left + Math.floor((right - left) / 3);
    const mid2 = right - Math.floor((right - left) / 3);
    searchState.mid1 = mid1;
    searchState.mid2 = mid2;
    searchState.mid = undefined;
    searchState.current = undefined;

    yield {
      arrayState: [],
      searchState: { ...searchState },
      message: `Tìm khoảng [${left}, ${right}]. mid1 = ${mid1} (${arr[mid1]}), mid2 = ${mid2} (${arr[mid2]})`,
      codeLine: 5,
    };

    if (arr[mid1] === target) {
      searchState.found = true;
      searchState.foundIndex = mid1;
      searchState.mid2 = undefined;
      yield {
        arrayState: [],
        searchState: { ...searchState },
        message: `Tìm thấy ${target} tại vị trí ${mid1}!`,
        codeLine: 7,
      };
      return;
    }

    if (arr[mid2] === target) {
      searchState.found = true;
      searchState.foundIndex = mid2;
      searchState.mid1 = undefined;
      yield {
        arrayState: [],
        searchState: { ...searchState },
        message: `Tìm thấy ${target} tại vị trí ${mid2}!`,
        codeLine: 8,
      };
      return;
    }

    if (target < arr[mid1]) {
      right = mid1 - 1;
      searchState.left = left;
      searchState.right = right;
      searchState.mid1 = undefined;
      searchState.mid2 = undefined;
      yield {
        arrayState: [],
        searchState: { ...searchState },
        message: `${target} < ${arr[mid1]}, tìm phần trái (right = ${right})`,
        codeLine: 9,
      };
    } else if (target > arr[mid2]) {
      left = mid2 + 1;
      searchState.left = left;
      searchState.right = right;
      searchState.mid1 = undefined;
      searchState.mid2 = undefined;
      yield {
        arrayState: [],
        searchState: { ...searchState },
        message: `${target} > ${arr[mid2]}, tìm phần phải (left = ${left})`,
        codeLine: 10,
      };
    } else {
      left = mid1 + 1;
      right = mid2 - 1;
      searchState.left = left;
      searchState.right = right;
      searchState.mid1 = undefined;
      searchState.mid2 = undefined;
      yield {
        arrayState: [],
        searchState: { ...searchState },
        message: `Tìm phần giữa [${left}, ${right}]`,
        codeLine: 11,
      };
    }
  }

  searchState.found = false;
  searchState.left = undefined;
  searchState.right = undefined;
  searchState.mid = undefined;
  searchState.mid1 = undefined;
  searchState.mid2 = undefined;
  searchState.current = undefined;
  yield {
    arrayState: [],
    searchState: { ...searchState },
    message: `Không tìm thấy ${target}`,
    codeLine: 13,
  };
}
