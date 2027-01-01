"use client";

import { ReactNode, useEffect } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";

import { useSelectedTheme } from "@/(shared)/atoms/selectedTheme.atom";
import { useToastInfo } from "@/(shared)/atoms/toast.atom";
import {
  getSelectedThemeId,
  setSelectedThemeId,
  getLocalStorage,
} from "@/(shared)/auth/storageUtil";
import useModal from "@/(shared)/hooks/useModal";
import Toast from "@/(shared)/components/Toast/Toast";
import NotiDialog from "@/(shared)/components/Dialog/Noti/Dialog";

import { useGetSubscriptionPlan } from "./apis/getSubscriptionPlan";
import { useGetThemeList, Theme } from "./apis/theme/getThemeList";
import Sidebar from "./(components)/Sidebar";
import SubscriptionBanner from "./(components)/SubscriptionBanner";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { data: categories = [], isSuccess } = useGetThemeList();

  const { data: subscription } = useGetSubscriptionPlan();
  const subscriptionStatus = subscription?.status;

  const [selectedTheme, setSelectedTheme] = useSelectedTheme();

  const [toast, setToast] = useToastInfo();
  const { open, closeAll } = useModal();

  const themeId = searchParams.get("themeId");
  const isAdminPage = pathname === "/admin";

  useEffect(() => {
    if (!isAdminPage || !isSuccess) return;

    // URL에 테마 ID가 있는 경우
    if (themeId) {
      const theme = categories.find((item) => String(item.id) === themeId);

      if (theme) {
        setSelectedTheme(theme);
        setSelectedThemeId(theme.id);
        return;
      }

      // 선택된 테마가 삭제된 경우
      const lastTheme = categories[categories.length - 1];

      if (lastTheme) {
        setSelectedTheme(lastTheme);
        setSelectedThemeId(lastTheme.id);

        router.replace(`/admin?themeId=${lastTheme.id}`);
      } else {
        setSelectedThemeId(0);
        router.replace("/admin");
      }

      return;
    }

    // URL에 테마 ID가 없는 경우
    const savedThemeId = getSelectedThemeId();

    // 사용자가 새 테마 추가를 선택한 경우
    if (savedThemeId === "0") return;

    if (categories.length === 0) return;

    const theme =
      categories.find((item) => String(item.id) === savedThemeId) ??
      categories[categories.length - 1];

    setSelectedTheme(theme);
    setSelectedThemeId(theme.id);

    router.replace(`/admin?themeId=${theme.id}`);
  }, [isAdminPage, isSuccess, themeId, categories, router, setSelectedTheme]);

  // 공지 다이얼로그
  useEffect(() => {
    closeAll();

    if (!getLocalStorage("hideDialog")) {
      open(NotiDialog, { type: "put" });
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Toast 자동 닫기
  useEffect(() => {
    if (!toast.isOpen) return;

    const timer = setTimeout(() => {
      setToast({ ...toast, isOpen: false });
    }, 3000);

    return () => clearTimeout(timer);
  }, [toast, setToast]);

  // 테마 선택
  const handleClickSelected = (theme: Theme) => {
    setSelectedTheme(theme);
    setSelectedThemeId(theme.id);

    router.push(`/admin?themeId=${encodeURIComponent(String(theme.id))}`);
  };

  return (
    <div className="admin-main">
      {subscriptionStatus && subscriptionStatus !== "SUBSCRIPTION" && (
        <SubscriptionBanner />
      )}
      <div className="admin-workspace">
        <Sidebar
          categories={categories}
          selectedTheme={selectedTheme}
          handleClickSelected={handleClickSelected}
          subscriptionStatus={subscriptionStatus}
        />
        {children}
      </div>

      {toast.isOpen && <Toast />}
    </div>
  );
}
