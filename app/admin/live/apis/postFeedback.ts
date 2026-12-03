import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { FirebaseError } from "firebase/app";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { db } from "@/(shared)/utils/firebase";
import { getLoginInfo, getStatus } from "@/(shared)/auth/storageUtil";
import {
  DataItem as SubscriptionPlan,
  QUERY_KEY as SUBSCRIPTION_PLAN_QUERY_KEY,
} from "@/admin/apis/getSubscriptionPlan";

const COLLECTION = "monitoringFeedback";
export const MUTATION_KEY = [COLLECTION];

export const FEEDBACK_MAX_LENGTH = 500;

interface Request {
  message: string;
  shopId: number | null;
}

export const postFeedback = async ({ message, shopId }: Request) => {
  await addDoc(collection(db, COLLECTION), {
    message,
    shopId,
    shopName: getLoginInfo().shopName,
    subscriptionStatus: getStatus() ?? null,
    page: window.location.pathname,
    userAgent: window.navigator.userAgent,
    createdAt: serverTimestamp(),
  });
};

export const usePostFeedback = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: MUTATION_KEY,
    // 매장 id 는 모니터링 화면에서 이미 불러온 구독 정보에서 꺼낸다.
    mutationFn: (message: string) =>
      postFeedback({
        message,
        shopId:
          queryClient.getQueryData<{ data?: SubscriptionPlan }>(
            SUBSCRIPTION_PLAN_QUERY_KEY
          )?.data?.id ?? null,
      }),
    onError: (error: FirebaseError) => {
      console.error(error);
    },
  });
};
