import {
  getAnalytics,
  logEvent as firebaseLogEvent,
  isSupported,
} from "firebase/analytics";
import { useCallback, useEffect, useState } from "react";

import { isDevMode } from "@/(shared)/consts/env";

const useAnalytics = () => {
  const [analytics, setAnalytics] = useState<ReturnType<
    typeof getAnalytics
  > | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      isSupported()
        .then((supported) => {
          if (supported) {
            const analyticsInstance = getAnalytics();
            setAnalytics(analyticsInstance);
          } else {
            console.warn(
              "Firebase Analytics is not supported in this environment."
            );
          }
        })
        .catch((error) => {
          console.error("Failed to check Firebase Analytics support:", error);
        });
    }
  }, []);

  const logEvent = useCallback(
    (eventName: string, eventParam: Record<string, string>) => {
      if (isDevMode) return;

      if (analytics) {
        try {
          firebaseLogEvent(analytics, eventName, eventParam);
        } catch (error) {
          console.error("Failed to log event:", error);
        }
      } else {
        console.warn(
          "Analytics instance is not initialized. Event not logged:",
          eventName
        );
      }
    },
    [analytics]
  );

  // 인스턴스는 마운트 후 비동기로 준비되므로, 진입 시점 이벤트는 준비된 뒤에 보내야 유실되지 않는다.
  return { logEvent, isReady: analytics !== null };
};

export default useAnalytics;
