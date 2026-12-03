import { DragEvent, useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

import { subscribeLinkURL } from "@/admin/(consts)/sidebar";
import useAnalytics from "@/(shared)/hooks/useAnalytics";

import {
  isSubscriptionError,
  LiveGame,
  POLLING_INTERVAL,
  UsedHint,
  useGetLiveGames,
} from "../apis/getLiveGames";
import {
  getDisplayStatus,
  getSameThemeNumbers,
  sortByCustomOrder,
  sortByUrgency,
} from "../helpers/liveGame";
import useNow from "../hooks/useNow";
import useThemeOrder, { SortMode } from "../hooks/useThemeOrder";

import FeedbackDialog from "./FeedbackDialog";
import HintDetailDialog from "./HintDetailDialog";
import LiveGameCard from "./LiveGameCard";

const SORT_OPTIONS: { mode: SortMode; label: string }[] = [
  { mode: "urgency", label: "긴급도순" },
  { mode: "custom", label: "직접 정렬" },
];

/** 자리를 바꾼 뒤 커서가 이만큼(px) 움직여야 다시 자리를 바꾼다. */
const REORDER_MOVE_THRESHOLD = 24;

/**
 * 커서 아래에 있는 카드의 테마 id. 카드가 비켜나는 애니메이션(transform) 중에도 흔들리지 않도록
 * 화면에 그려진 위치가 아니라 배치된 위치(offsetLeft/Top)로 판단한다.
 */
const findThemeIdAt = (
  grid: HTMLElement,
  { x, y }: { x: number; y: number }
) => {
  const rect = grid.getBoundingClientRect();
  const left = x - rect.left;
  const top = y - rect.top;
  const item = Array.from(grid.children).find(
    (child): child is HTMLElement =>
      child instanceof HTMLElement &&
      left >= child.offsetLeft &&
      left < child.offsetLeft + child.offsetWidth &&
      top >= child.offsetTop &&
      top < child.offsetTop + child.offsetHeight
  );
  return item?.dataset.themeId ? Number(item.dataset.themeId) : null;
};

export default function LiveGameBoard() {
  const {
    data,
    error,
    isLoading,
    isFetching,
    refetch,
    dataUpdatedAt,
    errorUpdatedAt,
  } = useGetLiveGames();
  const now = useNow(data?.clockOffset ?? 0);
  const { logEvent, isReady } = useAnalytics();
  const logClick = useCallback(
    (btnName: string, btnPosition: string, params?: Record<string, string>) =>
      logEvent("btn_click", {
        btn_name: btnName,
        btn_position: btnPosition,
        ...params,
      }),
    [logEvent]
  );
  const isSubscriptionRequired = isSubscriptionError(error);
  useEffect(() => {
    if (!isReady || !isSubscriptionRequired) return;
    logEvent("screen_view", {
      firebase_screen: "admin_live_games_subscribe",
      firebase_screen_class: "admin_live_games_subscribe",
    });
  }, [isReady, isSubscriptionRequired, logEvent]);
  // 1분마다 목록이 갱신되어도 열어 둔 힌트가 유지되도록 게임 객체가 아닌 필요한 값만 기억한다.
  const [selectedHint, setSelectedHint] = useState<{
    themeId: number;
    themeTitle: string;
    usedHint: UsedHint;
  } | null>(null);
  const handleHintClick = useCallback(
    (game: LiveGame, hint: UsedHint) => {
      logClick("live_games_hint_detail", "card", {
        answer_opened: String(hint.answerOpened),
      });
      setSelectedHint({
        themeId: game.themeId,
        themeTitle: game.themeTitle,
        usedHint: hint,
      });
    },
    [logClick]
  );
  const closeHintDetail = useCallback(() => setSelectedHint(null), []);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const closeFeedback = useCallback(() => setIsFeedbackOpen(false), []);

  const { sortMode, setSortMode, themeOrder, saveVisibleOrder } =
    useThemeOrder();
  const [draggingThemeId, setDraggingThemeId] = useState<number | null>(null);
  // 끄는 동안 카드들이 미리 비켜나도록, 놓기 전까지의 순서를 따로 들고 있는다.
  const [previewOrder, setPreviewOrder] = useState<number[] | null>(null);
  // 자리를 바꾸면 카드 높이나 줄 배치가 달라져 커서 아래 카드가 바뀔 수 있다. 그대로 두면 커서를
  // 움직이지 않아도 자리가 계속 바뀌며 떨리므로, 마지막으로 바꾼 위치에서 커서가 충분히 움직였을 때만 다시 바꾼다.
  const lastReorderPointRef = useRef<{ x: number; y: number } | null>(null);
  const isCustomSort = sortMode === "custom";
  const sortedGames = data
    ? isCustomSort
      ? sortByCustomOrder(data.games, previewOrder ?? themeOrder, now)
      : sortByUrgency(data.games, now)
    : [];
  const sameThemeNumbers = getSameThemeNumbers(sortedGames);
  const visibleThemeIds = Array.from(
    new Set(sortedGames.map(({ themeId }) => themeId))
  );

  const endDrag = () => {
    lastReorderPointRef.current = null;
    setDraggingThemeId(null);
    setPreviewOrder(null);
  };
  const getDragProps = (game: LiveGame) =>
    isCustomSort
      ? {
          draggable: true,
          onDragStart: (event: DragEvent<HTMLElement>) => {
            event.dataTransfer.effectAllowed = "move";
            lastReorderPointRef.current = null;
            // 브라우저가 끌리는 카드 이미지를 만든 뒤에 흐리게 바꾸도록 한 박자 늦춘다.
            setTimeout(() => {
              setDraggingThemeId(game.themeId);
              setPreviewOrder(visibleThemeIds);
            });
          },
          // 놓은 위치와 관계없이 미리 보여준 순서를 그대로 저장하고,
          // 끌기를 취소하면(그리드 밖에 놓거나 Esc) onDragEnd 에서 원래대로 돌린다.
          onDragEnd: endDrag,
        }
      : undefined;
  const gridDropProps =
    isCustomSort && draggingThemeId !== null
      ? {
          // 다른 카드 위에 올라가면 끄는 카드를 그 자리로 옮겨, 놓으면 어디에 들어갈지 미리 보여준다.
          onDragOver: (event: DragEvent<HTMLElement>) => {
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
            const point = { x: event.clientX, y: event.clientY };
            const lastPoint = lastReorderPointRef.current;
            if (
              lastPoint &&
              Math.hypot(point.x - lastPoint.x, point.y - lastPoint.y) <
                REORDER_MOVE_THRESHOLD
            )
              return;
            const targetThemeId = findThemeIdAt(event.currentTarget, point);
            if (targetThemeId === null || targetThemeId === draggingThemeId)
              return;
            lastReorderPointRef.current = point;
            setPreviewOrder((prev) => {
              const order = prev ?? visibleThemeIds;
              const targetIndex = order.indexOf(targetThemeId);
              const next = order.filter((id) => id !== draggingThemeId);
              next.splice(targetIndex, 0, draggingThemeId);
              return next;
            });
          },
          onDrop: (event: DragEvent<HTMLElement>) => {
            event.preventDefault();
            if (previewOrder) {
              saveVisibleOrder(previewOrder);
              logEvent("live_games_reorder", {
                theme_count: String(previewOrder.length),
              });
            }
            endDrag();
          },
        }
      : undefined;

  const renderContent = () => {
    if (isSubscriptionError(error)) {
      return (
        <div className="live-games__message">
          <p className="live-games__message-title">
            구독하면 모니터링을 이용할 수 있어요
          </p>
          <p className="live-games__message-text">
            진행 중인 방의 남은 시간과 사용한 힌트를 한눈에 확인해 보세요
          </p>
          <button
            type="button"
            className="live-games__message-button button32"
            onClick={() => {
              logClick("live_games_subscribe_btn", "subscribe_message");
              window.open(subscribeLinkURL, "_blank", "noopener, noreferrer");
            }}
          >
            구독 알아보기
          </button>
        </div>
      );
    }
    if (!data) {
      return (
        <div className="live-games__message">
          <p className="live-games__message-text">
            {isLoading
              ? "진행 중인 게임을 불러오고 있어요"
              : "현황을 불러오지 못했어요. 잠시 후 자동으로 다시 시도해요"}
          </p>
        </div>
      );
    }
    if (data.games.length === 0) {
      return (
        <div className="live-games__message">
          <p className="live-games__message-title">
            지금 진행 중인 게임이 없어요
          </p>
          <p className="live-games__message-text">
            앱에서 게임을 시작하면 최대 2분 안에 여기에 표시돼요
            <br />
            시간이 지나도 보이지 않는다면 앱을 최신 버전으로 업데이트해 주세요
          </p>
          <button
            type="button"
            className="live-games__message-button button32"
            onClick={() => {
              logClick("live_games_refresh", "empty");
              refetch();
            }}
            disabled={isFetching}
          >
            {isFetching ? "불러오는 중" : "지금 새로고침"}
          </button>
        </div>
      );
    }
    return (
      <div className="live-games__grid" {...gridDropProps}>
        {sortedGames.map((game) => (
          <motion.div
            key={game.sessionId}
            className="live-games__grid-item"
            data-theme-id={game.themeId}
            layout="position"
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <LiveGameCard
              game={game}
              now={now}
              onHintClick={handleHintClick}
              sameThemeNumber={sameThemeNumbers.get(game.sessionId)}
              dragProps={getDragProps(game)}
              isDragging={draggingThemeId === game.themeId}
            />
          </motion.div>
        ))}
      </div>
    );
  };

  const statuses = (data?.games ?? []).map((game) =>
    getDisplayStatus(game, now)
  );
  const countOf = (...targets: string[]) =>
    statuses.filter((status) => targets.includes(status)).length;

  // 빈 화면에는 본문에 새로고침 버튼이 있으므로 헤더 버튼은 숨긴다.
  const isEmpty = data?.games.length === 0;
  const lastFetchedAt = Math.max(dataUpdatedAt, errorUpdatedAt);
  const secondsUntilRefetch = Math.min(
    POLLING_INTERVAL / 1000,
    Math.ceil(
      (lastFetchedAt + POLLING_INTERVAL - (now - (data?.clockOffset ?? 0))) /
        1000
    )
  );
  const renderRefreshStatus = () => {
    if (isFetching) return "불러오는 중";
    if (secondsUntilRefetch <= 0) return "곧 자동 갱신";
    return `${secondsUntilRefetch}초 후 자동 갱신`;
  };

  return (
    <div className="live-games">
      <div className="live-games__header">
        <div>
          <h2 className="live-games__title">
            모니터링
            <span className="beta-badge">BETA</span>
          </h2>
          <p className="live-games__desc">
            진행 중인 방의 남은 시간, 힌트 사용, 기기 상태를 한눈에 확인해요
          </p>
        </div>
        <div className="live-games__actions">
          {!isSubscriptionError(error) && lastFetchedAt > 0 && (
            <span className="live-games__refresh-status">
              {renderRefreshStatus()}
            </span>
          )}
          {!isSubscriptionError(error) && !isEmpty && (
            <button
              type="button"
              className={`live-games__refresh${
                isFetching ? " is-fetching" : ""
              }`}
              onClick={() => {
                logClick("live_games_refresh", "header");
                refetch();
              }}
              disabled={isFetching}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                <path d="M21 3v6h-6" />
              </svg>
              새로고침
            </button>
          )}
        </div>
      </div>
      {statuses.length > 0 && (
        <div className="live-games__toolbar">
          <ul className="live-games__summary">
            <li>
              진행 중 <strong>{countOf("playing", "urgent")}</strong>
            </li>
            <li className="is-urgent">
              종료 임박 <strong>{countOf("urgent")}</strong>
            </li>
            <li className="is-time-over">
              시간 종료 <strong>{countOf("timeOver")}</strong>
            </li>
            <li className="is-disconnected">
              연결 끊김 <strong>{countOf("disconnected")}</strong>
            </li>
          </ul>
          <div className="live-games__sort">
            {isCustomSort && (
              <span className="live-games__sort-guide">
                카드를 끌어서 순서를 바꿀 수 있어요
              </span>
            )}
            <div className="live-games__sort-toggle" role="group">
              {SORT_OPTIONS.map(({ mode, label }) => (
                <button
                  key={mode}
                  type="button"
                  className={sortMode === mode ? "is-active" : undefined}
                  aria-pressed={sortMode === mode}
                  onClick={() => {
                    if (mode !== sortMode) {
                      logClick("live_games_sort", "toolbar", {
                        sort_mode: mode,
                      });
                    }
                    setSortMode(mode);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {renderContent()}
      {selectedHint && (
        <HintDetailDialog {...selectedHint} onClose={closeHintDetail} />
      )}
      <button
        type="button"
        className="live-games__feedback"
        onClick={() => {
          logClick("live_games_feedback_open", "bottom_right");
          setIsFeedbackOpen(true);
        }}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
        의견 보내기
      </button>
      {isFeedbackOpen && <FeedbackDialog onClose={closeFeedback} />}
    </div>
  );
}
