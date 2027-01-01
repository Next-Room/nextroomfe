import classNames from "classnames";
import { useId } from "react";

import type { LiveGame } from "../apis/getLiveGames";
import {
  formatDuration,
  formatElapsed,
  getDisplayStatus,
  STATUS_LABEL,
} from "../helpers/liveGame";

interface Props {
  game: LiveGame;
  now: number;
  onHintsClick: (game: LiveGame) => void;
  /** 같은 테마를 여러 기기에서 진행 중일 때 붙는 번호 */
  sameThemeNumber?: number;
  isSortable?: boolean;
  isDragging?: boolean;
  isHintsSource?: boolean;
}

export default function LiveGameCard({
  game,
  now,
  onHintsClick,
  sameThemeNumber,
  isSortable,
  isDragging,
  isHintsSource,
}: Props) {
  const dragTooltipId = useId();
  const connectionTooltipId = useId();
  const status = getDisplayStatus(game, now);
  const isDisconnected = status === "disconnected";
  const timerTime = isDisconnected ? game.lastHeartbeatAt : now;
  const remaining = game.endAt - timerTime;
  const isTimeOver = remaining <= 0 || game.status === "TIME_OVER";
  const totalMillis = game.timeLimitInMinute * 60 * 1000;
  const elapsedRatio = Math.min(Math.max(1 - remaining / totalMillis, 0), 1);
  const hintLimit = game.hintLimit === -1 ? "∞" : game.hintLimit;

  return (
    <article
      className={classNames("live-game-card", `is-${status}`, {
        "is-sortable": isSortable,
        "is-dragging": isDragging,
      })}
      aria-hidden={isDragging || undefined}
      data-used-hints-source={isHintsSource || undefined}
    >
      <header className="live-game-card__header">
        {!isDisconnected && (
          <span className="live-game-card__badge">
            {STATUS_LABEL[status].replace(/\s+/g, "")}
          </span>
        )}
        <h3 className="live-game-card__title" title={game.themeTitle}>
          {game.themeTitle}
        </h3>
        {sameThemeNumber && (
          <span
            className="live-game-card__same-theme"
            title="같은 테마를 여러 기기에서 진행 중이에요. 먼저 시작한 순서대로 번호를 붙였어요"
          >
            #{sameThemeNumber}
          </span>
        )}
        {isSortable && (
          <div className="live-game-card__drag-control">
            <button
              type="button"
              className="ghost_white_icon_button28 live-game-card__drag-handle"
              aria-label={`${game.themeTitle} 순서 바꾸기`}
              aria-describedby={dragTooltipId}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="currentColor"
                aria-hidden="true"
              >
                <circle cx="6" cy="4" r="1" />
                <circle cx="10" cy="4" r="1" />
                <circle cx="6" cy="8" r="1" />
                <circle cx="10" cy="8" r="1" />
                <circle cx="6" cy="12" r="1" />
                <circle cx="10" cy="12" r="1" />
              </svg>
            </button>
            <span
              className="live-game-card__drag-tooltip"
              id={dragTooltipId}
              role="tooltip"
            >
              버튼을 잡고 끌어 순서를 바꿔요
            </span>
          </div>
        )}
      </header>

      <div className="live-game-card__timer">
        <div className="live-game-card__timer-row">
          <strong
            className="live-game-card__timer-value"
            title={isTimeOver ? "초과 시간" : "남은 시간"}
          >
            {isTimeOver
              ? `+${formatDuration(-remaining)}`
              : formatDuration(remaining)}
          </strong>
          <span className="live-game-card__total-time">
            /{game.timeLimitInMinute}분
          </span>
        </div>
        <div
          className="live-game-card__progress"
          role="progressbar"
          aria-label="경과 시간 비율"
          aria-valuenow={Math.round(elapsedRatio * 100)}
        >
          <div
            className="live-game-card__progress-bar"
            style={{ width: `${elapsedRatio * 100}%` }}
          />
        </div>
      </div>

      <div className="live-game-card__hint-summary">
        <p>
          힌트사용 <strong>{game.usedHintCount}</strong>
          <span> /{hintLimit}회</span>
        </p>
        <button
          type="button"
          className="live-game-card__used-hints"
          aria-haspopup="dialog"
          onClick={() => onHintsClick(game)}
        >
          사용한 힌트 보기
        </button>
      </div>
      {isDisconnected && (
        <p className="live-game-card__notice">
          <span
            className="live-game-card__notice-trigger"
            aria-describedby={connectionTooltipId}
            tabIndex={isDragging ? undefined : 0}
          >
            <span className="live-game-card__notice-anchor">
              <strong>{STATUS_LABEL[status]}</strong>
              <svg
                width="18"
                height="18"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.25"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <circle cx="8" cy="8" r="6" />
                <path d="M8 7.5v3.2M8 5.3h.01" />
              </svg>
              <span
                id={connectionTooltipId}
                className="live-game-card__connection-tooltip"
                role="tooltip"
              >
                기기가 켜져 있는지, 인터넷에 연결되어 있는지 확인해 주세요.
              </span>
            </span>
            <span className="live-game-card__notice-time">
              마지막 수신 {formatElapsed(now - game.lastHeartbeatAt)}
            </span>
          </span>
        </p>
      )}
    </article>
  );
}
