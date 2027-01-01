import React, {
  PointerEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import { motion } from "framer-motion";

import { subscribeLinkURL } from "@/admin/(consts)/sidebar";
import ContentHeader from "@/admin/(components)/ContentHeader";
import StateMessage from "@/admin/(components)/StateMessage";
import SegmentedControl from "@/(shared)/components/SegmentedControl/SegmentedControl";
import useAnalytics from "@/(shared)/hooks/useAnalytics";

import { observeLiveGridLines } from "../../../../public/live-grid-lines";
import {
  isSubscriptionError,
  LiveGame,
  POLLING_INTERVAL,
  useGetLiveGames,
} from "../apis/getLiveGames";
import {
  getDisplayStatus,
  getSameThemeNumbers,
  sortByCustomOrder,
  sortByUrgency,
  STATUS_LABEL,
  type LiveGameDisplayStatus,
} from "../helpers/liveGame";
import useNow from "../hooks/useNow";
import useThemeOrder from "../hooks/useThemeOrder";

import FeedbackDialog from "./FeedbackDialog";
import HintDetailDialog from "./HintDetailDialog";
import LiveGameCard from "./LiveGameCard";
import LiveGameGuide from "./LiveGameGuide";

const SORT_OPTIONS = [
  {
    value: "custom",
    label: "직접 정렬",
    description:
      "카드 오른쪽 위 버튼을 잡고 끌어 순서를 바꿔요. 바꾼 순서는 자동으로 저장돼요.",
    icon: "M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01",
    strokeWidth: 4,
  },
  {
    value: "urgency",
    label: "긴급도순",
    description: "시간 종료 → 종료 임박 → 진행 중 → 연결 끊김 순으로 보여줘요.",
    icon: "m13 2-9 12h7l-1 8 10-12h-7l1-8Z",
    strokeWidth: 2,
  },
] as const;

type StatusFilter = "all" | LiveGameDisplayStatus;

const EXAMPLE_CARDS = [
  { title: "예시 테마 1", status: "진행중", time: "30:00", usedHints: 2 },
  { title: "예시 테마 2", status: "종료임박", time: "02:18", usedHints: 3 },
  { title: "예시 테마 3", status: "시간종료", time: "+01:04", usedHints: 4 },
];

const STATUS_FILTERS: StatusFilter[] = [
  "all",
  "playing",
  "urgent",
  "timeOver",
  "disconnected",
];

type Point = { x: number; y: number };

type CardDrag = {
  pointerId: number;
  card: HTMLElement;
  grid: HTMLElement;
  themeId: number;
  start: Point;
  grabOffset: Point;
  order: number[];
  ghost: HTMLElement | null;
  lastReorderPoint: Point | null;
};

const DRAG_START_THRESHOLD = 6;
/** 카드 높이나 행 배치가 바뀐 직후에는 작은 커서 움직임으로 자리가 다시 바뀌지 않게 한다. */
const REORDER_MOVE_THRESHOLD = 24;

/**
 * 커서 아래에 있는 카드의 테마 id. 카드가 비켜나는 애니메이션(transform) 중에도 흔들리지 않도록
 * 화면에 그려진 위치가 아니라 배치된 위치(offsetLeft/Top)로 판단한다.
 */
const findThemeIdAt = (grid: HTMLElement, { x, y }: Point) => {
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
  const refreshTooltipId = useId();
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
  // 갱신에서 게임이 사라져도 마지막으로 확인하던 힌트 목록은 유지한다.
  const [openedGame, setOpenedGame] = useState<LiveGame | null>(null);
  const selectedGame = openedGame
    ? data?.games.find((game) => game.sessionId === openedGame.sessionId) ??
      openedGame
    : null;
  const handleHintsClick = (game: LiveGame) => {
    logClick("live_games_hint_detail", "card", {
      answer_opened: String(game.hints.some((hint) => hint.answerOpened)),
    });
    setOpenedGame(game);
  };
  const closeHintDetail = useCallback(() => setOpenedGame(null), []);
  useEffect(() => {
    if (isSubscriptionRequired) closeHintDetail();
  }, [isSubscriptionRequired, closeHintDetail]);

  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const closeFeedback = useCallback(() => setIsFeedbackOpen(false), []);

  const { sortMode, setSortMode, themeOrder, saveVisibleOrder } =
    useThemeOrder();
  const [customStatusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [draggingThemeId, setDraggingThemeId] = useState<number | null>(null);
  // 끄는 동안 카드들이 미리 비켜나도록, 놓기 전까지의 순서를 따로 들고 있는다.
  const [previewOrder, setPreviewOrder] = useState<number[] | null>(null);
  const dragRef = useRef<CardDrag | null>(null);
  const isCustomSort = sortMode === "custom";
  const statusFilter = isCustomSort ? customStatusFilter : "all";
  const sortedGames = data
    ? isCustomSort
      ? sortByCustomOrder(data.games, previewOrder ?? themeOrder, now)
      : sortByUrgency(data.games, now)
    : [];
  const sameThemeNumbers = getSameThemeNumbers(sortedGames);
  const allThemeIds = Array.from(
    new Set(sortedGames.map(({ themeId }) => themeId))
  );
  const statusCounts = {
    all: sortedGames.length,
    playing: 0,
    urgent: 0,
    timeOver: 0,
    disconnected: 0,
  };
  const visibleGames = sortedGames.filter((game) => {
    const status = getDisplayStatus(game, now);
    statusCounts[status]++;
    return (
      statusFilter === "all" ||
      statusFilter === status ||
      (statusFilter === "playing" && status === "urgent")
    );
  });
  // 기존 요약과 같이 종료 임박 게임도 진행 중에 포함한다.
  statusCounts.playing += statusCounts.urgent;
  const visibleThemeIds = new Set(visibleGames.map(({ themeId }) => themeId));
  const canReorder = visibleThemeIds.size > 1;

  const gridLinesCleanup = useRef<(() => void) | null>(null);
  const setGameGrid = useCallback((grid: HTMLDivElement | null) => {
    gridLinesCleanup.current?.();
    gridLinesCleanup.current = grid ? observeLiveGridLines(grid) : null;
  }, []);

  const clearDrag = useCallback(() => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    drag.ghost?.remove();
    if (drag.grid.hasPointerCapture(drag.pointerId)) {
      drag.grid.releasePointerCapture(drag.pointerId);
    }
  }, []);

  const endDrag = useCallback(() => {
    clearDrag();
    setDraggingThemeId(null);
    setPreviewOrder(null);
  }, [clearDrag]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") endDrag();
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("blur", endDrag);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("blur", endDrag);
      clearDrag();
    };
  }, [clearDrag, endDrag]);

  const canContinueDrag =
    !isSubscriptionRequired &&
    (draggingThemeId === null || visibleThemeIds.has(draggingThemeId));

  useEffect(() => {
    if (!canContinueDrag) endDrag();
  }, [canContinueDrag, endDrag]);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (
      !isCustomSort ||
      !canReorder ||
      dragRef.current ||
      !event.isPrimary ||
      event.button !== 0
    )
      return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const handle = target.closest(".live-game-card__drag-handle");
    const card = handle?.closest<HTMLElement>(".live-game-card.is-sortable");
    const themeId = card?.parentElement?.dataset.themeId;
    if (!card || themeId === undefined) return;

    const grid = event.currentTarget;
    const rect = card.getBoundingClientRect();
    const start = { x: event.clientX, y: event.clientY };
    dragRef.current = {
      pointerId: event.pointerId,
      grid,
      card,
      themeId: Number(themeId),
      start,
      grabOffset: { x: start.x - rect.left, y: start.y - rect.top },
      order: allThemeIds,
      ghost: null,
      lastReorderPoint: null,
    };
    grid.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const point = { x: event.clientX, y: event.clientY };
    if (!drag.ghost) {
      if (
        Math.hypot(point.x - drag.start.x, point.y - drag.start.y) <
        DRAG_START_THRESHOLD
      )
        return;
      const { width, height } = drag.card.getBoundingClientRect();
      const ghost = drag.card.cloneNode(true) as HTMLElement;
      ghost.classList.add("live-game-card--floating");
      ghost.setAttribute("aria-hidden", "true");
      ghost.setAttribute("inert", "");
      ghost.querySelector(".live-game-card__drag-tooltip")?.remove();
      ghost.style.width = `${width}px`;
      ghost.style.height = `${height}px`;
      document.body.append(ghost);
      drag.ghost = ghost;
      setDraggingThemeId(drag.themeId);
      setPreviewOrder(drag.order);
    }

    drag.ghost.style.transform = `translate3d(${
      point.x - drag.grabOffset.x
    }px, ${point.y - drag.grabOffset.y}px, 0)`;

    const lastPoint = drag.lastReorderPoint;
    if (
      lastPoint &&
      Math.hypot(point.x - lastPoint.x, point.y - lastPoint.y) <
        REORDER_MOVE_THRESHOLD
    )
      return;
    const targetThemeId = findThemeIdAt(drag.grid, point);
    if (targetThemeId === null || targetThemeId === drag.themeId) return;
    const visibleOrder = drag.order.filter((id) => visibleThemeIds.has(id));
    const sourceIndex = visibleOrder.indexOf(drag.themeId);
    const targetIndex = visibleOrder.indexOf(targetThemeId);
    if (sourceIndex < 0 || targetIndex < 0) return;

    visibleOrder.splice(sourceIndex, 1);
    visibleOrder.splice(targetIndex, 0, drag.themeId);
    // 필터에 가려진 테마의 자리는 그대로 두고 보이는 테마만 재배치한다.
    let visibleIndex = 0;
    drag.order = drag.order.map((id) =>
      visibleThemeIds.has(id) ? visibleOrder[visibleIndex++] : id
    );
    drag.lastReorderPoint = point;
    setPreviewOrder(drag.order);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const { left, right, top, bottom } = drag.grid.getBoundingClientRect();
    if (
      drag.lastReorderPoint &&
      event.clientX >= left &&
      event.clientX < right &&
      event.clientY >= top &&
      event.clientY < bottom &&
      visibleThemeIds.has(drag.themeId)
    ) {
      saveVisibleOrder(drag.order);
      logEvent("live_games_reorder", {});
    }
    endDrag();
  };

  const handlePointerCancel = (event: PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) endDrag();
  };

  const isEmpty = data?.games.length === 0;
  const isInitialLoading = isLoading && !data && !isSubscriptionRequired;
  const canUseGameControls = !!data && !isSubscriptionRequired;

  const renderContent = () => {
    if (isSubscriptionRequired) {
      return (
        <div className="live-games__locked">
          <div
            className="live-games__grid live-games__locked-cards"
            aria-hidden="true"
          >
            {EXAMPLE_CARDS.map((example) => (
              <article
                className="live-game-card live-games__locked-card"
                key={example.title}
              >
                <header className="live-game-card__header">
                  <span className="live-game-card__badge">
                    {example.status}
                  </span>
                  <h3 className="live-game-card__title">{example.title}</h3>
                </header>
                <div className="live-game-card__timer">
                  <div className="live-game-card__timer-row">
                    <strong className="live-game-card__timer-value">
                      {example.time}
                    </strong>
                    <span className="live-game-card__total-time">/45분</span>
                  </div>
                  <div className="live-game-card__progress">
                    <div
                      className="live-game-card__progress-bar"
                      style={{ width: `${example.usedHints * 25}%` }}
                    />
                  </div>
                </div>
                <div className="live-game-card__hint-summary">
                  <p>
                    힌트사용 <strong>{example.usedHints}</strong> /5회
                  </p>
                </div>
              </article>
            ))}
          </div>
          <StateMessage
            className="live-games__message live-games__message--subscription"
            title="구독하고 테마별 진행 현황을 확인하세요"
            description="위 화면은 예시예요. 구독하면 매장에서 진행 중인 테마의 남은 시간과 힌트 사용 현황을 볼 수 있어요."
            action={
              <a
                className="button40"
                href={subscribeLinkURL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  logClick("live_games_subscribe_btn", "subscribe_message")
                }
              >
                구독 알아보기
              </a>
            }
          />
        </div>
      );
    }
    if (isInitialLoading) {
      return (
        <div
          className="live-games__skeleton live-games__skeleton--cards"
          role="status"
        >
          <span className="live-games__loading-announcement">
            테마별 진행 현황을 불러오고 있어요
          </span>
        </div>
      );
    }
    if (!data) {
      return (
        <StateMessage
          className="live-games__message"
          role="status"
          title="현황을 불러오지 못했어요"
          description="잠시 후 자동으로 다시 시도해요"
        />
      );
    }
    if (visibleGames.length === 0) {
      return (
        <div className="live-games__grid">
          <StateMessage
            className="live-games__message live-games__message--empty"
            role="status"
            title="현재 진행 중인 테마가 없어요"
            description={
              <>
                앱에서 게임을 시작하면 최대 2분 안에 여기에 표시돼요
                <br />
                시간이 지나도 보이지 않는다면 앱을 최신 버전으로 업데이트해
                주세요
              </>
            }
          />
        </div>
      );
    }
    return (
      <div
        className="live-games__grid"
        ref={setGameGrid}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onLostPointerCapture={handlePointerCancel}
        onDragStart={(event) => event.preventDefault()}
      >
        {visibleGames.map((game) => (
          <motion.div
            key={game.sessionId}
            className="live-games__grid-item"
            data-theme-id={game.themeId}
            layout={draggingThemeId !== game.themeId && "position"}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <LiveGameCard
              game={game}
              now={now}
              onHintsClick={handleHintsClick}
              sameThemeNumber={sameThemeNumbers.get(game.sessionId)}
              isSortable={isCustomSort && canReorder}
              isDragging={draggingThemeId === game.themeId}
              isHintsSource={selectedGame?.sessionId === game.sessionId}
            />
          </motion.div>
        ))}
      </div>
    );
  };

  const lastFetchedAt = Math.max(dataUpdatedAt, errorUpdatedAt);
  const nextRefreshAt = lastFetchedAt + POLLING_INTERVAL;
  const localNow = now - (data?.clockOffset ?? 0);
  const secondsUntilRefetch = isFetching
    ? 0
    : Math.max(
        0,
        Math.min(
          POLLING_INTERVAL / 1000,
          Math.ceil((nextRefreshAt - localNow) / 1000)
        )
      );

  return (
    <div className="live-games">
      <ContentHeader
        className="live-games__header"
        title={
          <>
            모니터링 <span className="beta-label">beta</span>
          </>
        }
        description="테마별로 남은 시간과 초과 시간, 손님이 사용한 힌트를 확인해요."
      />
      {canUseGameControls && <LiveGameGuide />}
      {isInitialLoading && (
        <div
          className="live-games__skeleton live-games__skeleton--guide"
          aria-hidden="true"
        />
      )}
      <div className="live-games__tray">
        <div
          className="live-games__toolbar"
          data-game-controls-unavailable={!canUseGameControls || undefined}
        >
          <SegmentedControl
            label="게임 상태"
            value={statusFilter}
            onChange={(value) => {
              endDrag();
              setStatusFilter(value);
            }}
            options={STATUS_FILTERS.map((value) => {
              const disabledBySort = !isCustomSort && value !== "all";
              return {
                value,
                disabled: !canUseGameControls || disabledBySort,
                description:
                  canUseGameControls && disabledBySort
                    ? "긴급도순으로 정렬할 때는 이 상태를 선택할 수 없어요."
                    : undefined,
                label: (
                  <>
                    {value === "all"
                      ? "전체"
                      : STATUS_LABEL[value].replace(/\s+/g, "")}
                    {canUseGameControls && (
                      <span className="live-games__filter-count">
                        {statusCounts[value]}
                      </span>
                    )}
                  </>
                ),
              };
            })}
          />
          <SegmentedControl
            label="게임 정렬"
            value={sortMode}
            options={SORT_OPTIONS.map(
              ({ value, label, description, icon, strokeWidth }) => ({
                value,
                description,
                disabled: !canUseGameControls,
                label: (
                  <>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={strokeWidth}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d={icon} />
                    </svg>
                    {label}
                  </>
                ),
              })
            )}
            onChange={(mode) => {
              endDrag();
              if (mode === "urgency") setStatusFilter("all");
              logClick("live_games_sort", "toolbar", { sort_mode: mode });
              setSortMode(mode);
            }}
          />
          <div className="live-games__refresh-action">
            <button
              type="button"
              className={`secondary_button28 live-games__refresh${
                isFetching ? " is-fetching" : ""
              }`}
              aria-label="즉시 새로고침"
              aria-describedby={refreshTooltipId}
              onClick={() => {
                logClick(
                  "live_games_refresh",
                  !data ? "error" : isEmpty ? "empty" : "toolbar"
                );
                refetch();
              }}
              disabled={
                isFetching || isInitialLoading || isSubscriptionRequired
              }
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M17.65 6.35A8 8 0 1 0 19.75 14h-2.1a6 6 0 1 1-1.41-6.24L13 11h7V4Z" />
              </svg>
              {secondsUntilRefetch}초
            </button>
            <span
              className="live-games__refresh-tooltip"
              id={refreshTooltipId}
              role="tooltip"
            >
              {isFetching
                ? "새로고침 중이에요."
                : "60초마다 자동으로 새로고침돼요. 버튼을 누르면 즉시 갱신돼요."}
            </span>
          </div>
        </div>
        {renderContent()}
      </div>
      {selectedGame && !isSubscriptionRequired && (
        <HintDetailDialog
          themeId={selectedGame.themeId}
          themeTitle={selectedGame.themeTitle}
          usedHints={selectedGame.hints}
          onClose={closeHintDetail}
        />
      )}
      <section
        className="live-games__feedback-card"
        aria-label="넥스트룸 의견 보내기"
      >
        <div className="live-games__feedback-profiles">
          <Image
            width={26}
            height={26}
            unoptimized
            src="https://github.com/anyl92.png?size=80"
            alt="안유림"
            referrerPolicy="no-referrer"
          />
          <Image
            width={26}
            height={26}
            unoptimized
            src="https://github.com/juhwankim-dev.png?size=80"
            alt="김주환"
            referrerPolicy="no-referrer"
          />
          <Image
            width={26}
            height={26}
            unoptimized
            src="https://github.com/eunsol-an.png?size=80"
            alt="안은솔"
            referrerPolicy="no-referrer"
          />
        </div>
        <h2>넥스트룸 팀에게 의견을 남겨주세요!</h2>
        <p>
          오류 제보부터 써보면서 느낀 점이나 바라는 점까지, 사소한 의견도 편하게
          남겨 주세요.
        </p>
        <div className="live-games__feedback-actions">
          <button
            type="button"
            className="button40"
            aria-haspopup="dialog"
            onClick={() => {
              logClick("live_games_feedback_open", "bottom_right");
              setIsFeedbackOpen(true);
            }}
          >
            의견보내기 <span aria-hidden="true">→</span>
          </button>
          <a
            className="secondary_button40"
            href="https://github.com/Next-Room"
            target="_blank"
            rel="noopener noreferrer"
          >
            넥스트룸 팀 소개
          </a>
        </div>
      </section>
      {isFeedbackOpen && <FeedbackDialog onClose={closeFeedback} />}
    </div>
  );
}
