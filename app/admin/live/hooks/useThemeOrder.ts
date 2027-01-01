import { useCallback, useEffect, useState } from "react";

import { getLocalStorage, setLocalStorage } from "@/(shared)/auth/storageUtil";

export type SortMode = "urgency" | "custom";

const SORT_MODE_KEY = "liveGameSortMode";
const THEME_ORDER_KEY = "liveGameThemeOrder";

const readThemeOrder = (): number[] => {
  try {
    const parsed = JSON.parse(getLocalStorage(THEME_ORDER_KEY) ?? "[]");
    // 직접 수정된 값 등으로 id가 중복되면 순서 계산이 어긋나므로 걸러 둔다.
    return Array.isArray(parsed)
      ? Array.from(
          new Set(parsed.filter((id): id is number => typeof id === "number"))
        )
      : [];
  } catch {
    return [];
  }
};

/**
 * 모니터링 카드의 정렬 방식과 사용자가 정한 테마 순서를 브라우저에 저장한다.
 * 게임(세션)은 매번 바뀌므로 순서는 테마 기준으로 기억한다.
 */
const useThemeOrder = () => {
  const [sortMode, setSortModeState] = useState<SortMode>("custom");
  const [themeOrder, setThemeOrder] = useState<number[]>([]);

  // 서버 렌더링 결과와 어긋나지 않도록 저장된 값은 마운트한 뒤에 읽는다.
  useEffect(() => {
    if (getLocalStorage(SORT_MODE_KEY) === "urgency")
      setSortModeState("urgency");
    setThemeOrder(readThemeOrder());
  }, []);

  const setSortMode = useCallback((mode: SortMode) => {
    setSortModeState(mode);
    setLocalStorage(SORT_MODE_KEY, mode);
  }, []);

  /**
   * 화면에 보이는 테마들의 새 순서를 저장한다.
   * 지금 진행 중이 아닌 테마는 저장된 순서에서 자리를 그대로 지키고,
   * 보이는 테마들이 차지하던 자리만 새 순서대로 다시 채운다.
   */
  const saveVisibleOrder = useCallback(
    (visibleThemeIds: number[]) => {
      const visibleSet = new Set(visibleThemeIds);
      const merged = [
        ...themeOrder,
        ...visibleThemeIds.filter((id) => !themeOrder.includes(id)),
      ];
      const nextVisible = [...visibleThemeIds];
      const next = merged.map((id) =>
        visibleSet.has(id) ? nextVisible.shift()! : id
      );
      setThemeOrder(next);
      setLocalStorage(THEME_ORDER_KEY, JSON.stringify(next));
    },
    [themeOrder]
  );

  return { sortMode, setSortMode, themeOrder, saveVisibleOrder };
};

export default useThemeOrder;
