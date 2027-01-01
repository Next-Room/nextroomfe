import { AxiosError } from "axios";
import { useQuery } from "@tanstack/react-query";

import { ApiResponse } from "@/(shared)/types";
import {
  getHintList,
  Hints,
  QUERY_KEY as HINT_LIST_QUERY_KEY,
} from "@/admin/apis/hint/getHintList";

/** 테마 관리 화면과 같은 캐시에서 사용한 힌트의 내용과 정답을 찾는다. */
export const useGetGameHints = (themeId: number) =>
  useQuery<ApiResponse<Hints>, AxiosError, Hints>({
    queryKey: [...HINT_LIST_QUERY_KEY, { themeId }],
    queryFn: () => getHintList({ themeId }),
    select: (response) => response.data,
    staleTime: 60 * 1000,
  });
