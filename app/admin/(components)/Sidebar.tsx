import { useEffect, useState } from "react";
import Image from "next/image";
import classNames from "classnames";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { setSelectedThemeId } from "@/(shared)/auth/storageUtil";
import {
  QUERY_KEY as LIVE_GAMES_QUERY_KEY,
  fetchLiveGamesWithClockOffset,
} from "@/admin/live/apis/getLiveGames";
import {
  logoProps,
  plusDisableProps,
  plusProps,
  subscribeLinkURL,
} from "@/admin/(consts)/sidebar";
import {
  getLoginInfo,
  getStatus,
  removeLocalStorageAll,
} from "@/(shared)/auth/storageUtil";
import { useSelectedThemeReset } from "@/(shared)/atoms/selectedTheme.atom";
import { useSelectedHintReset } from "@/(shared)/atoms/selectedHint.atom";
import { useDrawerState } from "@/(shared)/atoms/drawer.atom";
import useModal from "@/(shared)/hooks/useModal";
import HintDialog from "@/(shared)/components/Dialog/Hint/Dialog";

interface Theme {
  id: number;
  title: string;
  timeLimit: number;
  hintLimit: number;
}

const LIVE_GAMES_PATH = "/admin/live";

interface Props {
  categories: Theme[];
  selectedTheme: Theme;
  handleClickSelected: (theme: Theme) => void;
}

export default function Sidebar(props: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const isLiveGamesPage = pathname === LIVE_GAMES_PATH;
  const resetSelectedTheme = useSelectedThemeReset();
  const resetSelectedHint = useSelectedHintReset();

  const [drawer, setDrawer] = useDrawerState();
  const { open } = useModal();

  const status = getStatus();
  const searchParams = useSearchParams();
  const selectedThemeId = searchParams.get("themeId");
  const params = new URLSearchParams(searchParams.toString()).toString();
  const { categories, handleClickSelected } = props;
  const [loginInfo, setLoginInfo] = useState({
    shopName: "",
  });

  const queryClient = useQueryClient();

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

  // 선택된 힌트가 남아 있으면 돌아와서 같은 힌트를 눌러도 열리지 않으므로 함께 초기화한다.
  const closeDrawer = () => {
    setDrawer({ ...drawer, isOpen: false });
    resetSelectedHint();
  };

  const navigateToNewTheme = () => {
    setSelectedThemeId(0);
    resetSelectedTheme();
    closeDrawer();

    router.push("/admin");
  };

  const handleSelectTheme = (theme: Theme) => {
    const navigate = () => {
      closeDrawer();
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

  const handleClickLiveGames = () => {
    if (drawer.isOpen && !drawer.isSameHint) {
      open(HintDialog, {
        type: "put",
        fn: () => {
          closeDrawer();
          router.push(LIVE_GAMES_PATH);
        },
      });
    } else {
      closeDrawer();
      router.push(LIVE_GAMES_PATH);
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

  return (
    <div className="sidebar">
      <div className="sidebar__top">
        <div className="sidebar__shop-info">
          <div className="sidebar__shop-info-img-box">
            <Image {...logoProps} className="sidebar__shop-logo" />
            <div />
            <button
              className="sidebar__shop-info-logout-btn"
              onClick={handleLogout}
            >
              로그아웃
            </button>
          </div>
          <div className="sidebar__shop-name-box">
            <span className="sidebar__shop-name">
              {loginInfo.shopName?.replaceAll(`"`, "")}
            </span>
          </div>
          <div className="sidebar__subscribe-status-box">
            <div
              className={`sidebar__subscribe-status-circle ${
                status?.replaceAll(`"`, "") === "SUBSCRIPTION"
                  ? "is-subscribed"
                  : "is-unsubscribed"
              }`}
            ></div>
            <span className="sidebar__subscribe-status-text">
              {status?.replaceAll(`"`, "") === "SUBSCRIPTION"
                ? "구독 중"
                : "미구독"}
            </span>
          </div>
        </div>
        <button
          type="button"
          className={classNames("sidebar__theme-button sidebar__live-games", {
            selected: isLiveGamesPage,
          })}
          onClick={handleClickLiveGames}
          onMouseEnter={prefetchLiveGames}
          onFocus={prefetchLiveGames}
        >
          모니터링
          <span className="beta-badge">BETA</span>
        </button>
        <div className="sidebar__theme-title">우리 지점 테마</div>
      </div>
      <div className="sidebar__scroll">
        <ul className="sidebar__theme-list">
          {[...categories].reverse().map((theme) => (
            <li
              className="sidebar__theme-item"
              key={theme.id}
              title={theme.title}
            >
              <button
                type="button"
                className={classNames("sidebar__theme-button", {
                  selected:
                    !isLiveGamesPage && selectedThemeId === theme.id.toString(),
                })}
                onClick={() => handleSelectTheme(theme)}
              >
                {theme.title}
              </button>
            </li>
          ))}
          <li className="sidebar__theme-item">
            <button
              type="button"
              className={classNames(
                "sidebar__theme-button sidebar__add-theme",
                {
                  selected: !isLiveGamesPage && !selectedThemeId,
                }
              )}
              onClick={handleCreateTheme}
            >
              <Image {...(params ? plusDisableProps : plusProps)} />새 테마
              추가하기
            </button>
          </li>
        </ul>
        {!(status?.replaceAll(`"`, "") === "SUBSCRIPTION") && (
          <div className="sidebar__subscribe">
            <p className="sidebar__subscribe-title">
              구독하고 힌트에 사진을 추가해 보세요
            </p>
            <p className="sidebar__subscribe-value">
              사진을 추가하려면 유료 구독이 필요해요
            </p>
            <button
              type="button"
              className="sidebar__subscribe-button button32"
              onClick={() => {
                window.open(subscribeLinkURL, "_blank", "noopener, noreferrer");
              }}
            >
              구독 알아보기
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
