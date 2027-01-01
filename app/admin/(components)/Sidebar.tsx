import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import classNames from "classnames";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { setSelectedThemeId } from "@/(shared)/auth/storageUtil";
import {
  QUERY_KEY as LIVE_GAMES_QUERY_KEY,
  fetchLiveGamesWithClockOffset,
} from "@/admin/live/apis/getLiveGames";
import { plusProps, subscribeLinkURL } from "@/admin/(consts)/sidebar";
import {
  getLoginInfo,
  removeLocalStorageAll,
} from "@/(shared)/auth/storageUtil";
import { useSelectedThemeReset } from "@/(shared)/atoms/selectedTheme.atom";
import { useDrawerState } from "@/(shared)/atoms/drawer.atom";
import useModal from "@/(shared)/hooks/useModal";
import HintDialog from "@/(shared)/components/Dialog/Hint/Dialog";

import type { DataItem } from "../apis/getSubscriptionPlan";
import type { Theme } from "../apis/theme/getThemeList";

const LIVE_GAMES_PATH = "/admin/live";

interface Props {
  categories: Theme[];
  selectedTheme: Theme;
  subscriptionStatus?: DataItem["status"];
  handleClickSelected: (theme: Theme) => void;
}

export default function Sidebar(props: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const isLiveGamesPage = pathname === LIVE_GAMES_PATH;
  const isStatsPage = pathname === "/admin/stats";
  const isThemePage = pathname === "/admin";
  const resetSelectedTheme = useSelectedThemeReset();

  const [drawer, setDrawer] = useDrawerState();
  const { open } = useModal();

  const searchParams = useSearchParams();
  const selectedThemeId = searchParams.get("themeId");
  const { categories, selectedTheme, handleClickSelected, subscriptionStatus } =
    props;
  const isUnsubscribed =
    subscriptionStatus && subscriptionStatus !== "SUBSCRIPTION";
  const [loginInfo, setLoginInfo] = useState({
    shopName: "",
  });

  const shopName = loginInfo.shopName.replaceAll('"', "").trim() || "내 매장";
  const shopInitial = Array.from(shopName)[0];

  const queryClient = useQueryClient();
  const sidebarRef = useRef<HTMLDivElement>(null);
  const scrollFrameRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const themeListRef = useRef<HTMLUListElement>(null);
  const addThemeTooltipId = useId();

  useEffect(() => {
    const frame = scrollFrameRef.current;
    const scroll = scrollRef.current;
    const themeList = themeListRef.current;
    if (!frame || !scroll || !themeList) return;

    const updateScrollFade = () => {
      const { scrollTop, scrollHeight, clientHeight } = scroll;
      frame.toggleAttribute("data-scroll-above", scrollTop > 1);
      frame.toggleAttribute(
        "data-scroll-below",
        scrollHeight - clientHeight - scrollTop > 1
      );
    };

    const resizeObserver = new ResizeObserver(updateScrollFade);
    resizeObserver.observe(scroll);
    resizeObserver.observe(themeList);
    Array.from(scroll.children).forEach((child) =>
      resizeObserver.observe(child)
    );
    scroll.addEventListener("scroll", updateScrollFade, { passive: true });
    updateScrollFade();

    return () => {
      resizeObserver.disconnect();
      scroll.removeEventListener("scroll", updateScrollFade);
    };
  }, []);

  const prefetchLiveGames = () => {
    if (isLiveGamesPage) return;

    router.prefetch(LIVE_GAMES_PATH);

    void queryClient.prefetchQuery({
      queryKey: LIVE_GAMES_QUERY_KEY,
      queryFn: fetchLiveGamesWithClockOffset,
      staleTime: 10 * 1000,
      retry: false,
    });
  };

  useEffect(() => {
    const { shopName } = getLoginInfo(); // getLoginInfo로 값 가져오기
    setLoginInfo({ shopName }); // 상태 업데이트
  }, []);

  const handleLogout = () => {
    removeLocalStorageAll();
    resetSelectedTheme();
    setLoginInfo({
      shopName: "",
    });
    window.location.href = "/login";
  };

  const navigateToNewTheme = () => {
    setSelectedThemeId(0);
    resetSelectedTheme();

    setDrawer({
      ...drawer,
      isOpen: false,
    });

    router.push("/admin");
  };

  const handleSelectTheme = (theme: Theme) => {
    const navigate = () => {
      setDrawer({
        ...drawer,
        isOpen: false,
      });

      handleClickSelected(theme);
    };

    if (drawer.isOpen && !drawer.isSameHint) {
      open(HintDialog, {
        type: "put",
        fn: navigate,
      });
    } else {
      navigate();
    }
  };

  const handleStoreNavigation = (path: string) => {
    const navigate = () => {
      setDrawer({ ...drawer, isOpen: false });
      router.push(path);
    };

    if (drawer.isOpen && !drawer.isSameHint) {
      open(HintDialog, { type: "put", fn: navigate });
    } else {
      navigate();
    }
  };

  const handleCreateTheme = () => {
    if (drawer.isOpen && !drawer.isSameHint) {
      open(HintDialog, {
        type: "put",
        fn: navigateToNewTheme,
      });
    } else {
      navigateToNewTheme();
    }
  };

  const handleClickBrand = () => {
    const menuItems = sidebarRef.current?.querySelectorAll<HTMLElement>(
      ".sidebar__theme-button:not(.sidebar__add-theme):not(:disabled)"
    );
    const firstItem = Array.from(menuItems ?? []).find(
      (item) =>
        item.getClientRects().length > 0 &&
        item.getAttribute("aria-disabled") !== "true"
    );
    firstItem?.click();
  };

  return (
    <div className="sidebar" ref={sidebarRef}>
      <div className="sidebar__top">
        <button
          type="button"
          className="sidebar__brand"
          aria-label="넥스트룸 첫 메뉴로 이동"
          onClick={handleClickBrand}
        >
          <Image
            src="/images/svg/logo.svg"
            width={136}
            height={20}
            alt="넥스트룸"
          />
        </button>
      </div>
      <div className="sidebar__scroll-frame" ref={scrollFrameRef}>
        <div className="sidebar__scroll" ref={scrollRef}>
          <div className="sidebar__section-title">매장관리</div>
          <button
            type="button"
            className={classNames("sidebar__theme-button sidebar__store-card", {
              selected: isLiveGamesPage,
            })}
            aria-current={isLiveGamesPage ? "page" : undefined}
            onClick={() => handleStoreNavigation(LIVE_GAMES_PATH)}
            onMouseEnter={prefetchLiveGames}
            onFocus={prefetchLiveGames}
          >
            <span>
              모니터링 <span className="beta-label">beta</span>
            </span>
            <span className="sidebar__card-caption">
              테마 {categories.length}개
            </span>
            <span className="sidebar__monitor-art" aria-hidden="true">
              <Image src="/images/svg/icon.svg" alt="" width={18} height={18} />
            </span>
          </button>
          <button
            type="button"
            className={classNames("sidebar__theme-button sidebar__store-card", {
              selected: isStatsPage,
            })}
            aria-current={isStatsPage ? "page" : undefined}
            onClick={() => handleStoreNavigation("/admin/stats")}
          >
            <span>통계</span>
            <span className="sidebar__card-caption">업데이트 예정</span>
            <svg
              className="sidebar__stats-art"
              viewBox="0 0 184 74"
              aria-hidden="true"
            >
              <path
                d="M0 63C12 62 22 43 42 43C62 43 77 55 99 50C125 44 138 24 156 19C165 16 174 14 184 11V74H0Z"
                fill="currentColor"
                opacity=".12"
              />
              <path
                d="M0 63C12 62 22 43 42 43C62 43 77 55 99 50C125 44 138 24 156 19C165 16 174 14 184 11"
                fill="none"
                stroke="currentColor"
                opacity=".45"
              />
            </svg>
          </button>
          <div className="sidebar__theme-heading">
            <div className="sidebar__section-title">
              테마관리 ({categories.length})
            </div>
            <div className="sidebar__add-theme-control">
              <button
                type="button"
                className={classNames(
                  "sidebar__theme-button sidebar__add-theme",
                  {
                    selected: isThemePage && !selectedThemeId,
                  }
                )}
                onClick={handleCreateTheme}
                aria-label="새 테마"
                aria-describedby={addThemeTooltipId}
              >
                <Image {...plusProps} alt="" />
              </button>
              <span
                className="sidebar__add-theme-tooltip"
                id={addThemeTooltipId}
                role="tooltip"
              >
                새 테마 추가하기
              </span>
            </div>
          </div>
          <ul className="sidebar__theme-list" ref={themeListRef}>
            {isThemePage && !selectedThemeId && (
              <li className="sidebar__theme-item">
                <button
                  type="button"
                  aria-current="page"
                  className="sidebar__theme-button sidebar__theme-name sidebar__theme-card selected"
                  onClick={handleCreateTheme}
                >
                  <span>새 테마</span>
                </button>
              </li>
            )}
            {[...categories].reverse().map((theme) => {
              const isSelected =
                isThemePage && selectedThemeId === String(theme.id);
              const imageUrl =
                selectedTheme.id === theme.id
                  ? selectedTheme.themeImageUrl ?? theme.themeImageUrl
                  : theme.themeImageUrl;
              return (
                <li
                  className="sidebar__theme-item"
                  key={theme.id}
                  title={theme.title}
                >
                  <button
                    type="button"
                    className={classNames(
                      "sidebar__theme-button sidebar__theme-name sidebar__theme-card",
                      { selected: isSelected }
                    )}
                    aria-current={isSelected ? "page" : undefined}
                    onClick={() => handleSelectTheme(theme)}
                  >
                    <span className="sidebar__theme-card-title">
                      {theme.title}
                    </span>
                    <span className="sidebar__theme-art" aria-hidden="true">
                      {imageUrl && (
                        <Image
                          src={imageUrl}
                          alt=""
                          width={54}
                          height={54}
                          unoptimized
                        />
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <footer className="sidebar__profile-footer">
        <details className="sidebar__profile">
          <summary className="sidebar__profile-row">
            <span className="sidebar__profile-avatar" aria-hidden="true">
              {shopInitial}
            </span>
            <span className="sidebar__profile-labels">
              <span className="sidebar__profile-name">{shopName}</span>
              <span className="sidebar__profile-subscription">
                {subscriptionStatus && (isUnsubscribed ? "미구독" : "구독중")}
              </span>
            </span>
          </summary>
          <div className="sidebar__profile-actions">
            <button type="button" onClick={handleLogout}>
              로그아웃
            </button>
          </div>
        </details>
        {isUnsubscribed && (
          <a
            className="sidebar__profile-subscribe"
            href={subscribeLinkURL}
            target="_blank"
            rel="noopener noreferrer"
          >
            구독하기
          </a>
        )}
      </footer>
    </div>
  );
}
