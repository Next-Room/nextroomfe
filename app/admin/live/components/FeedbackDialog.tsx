import { useEffect, useRef, useState } from "react";
import Image from "next/image";

import ModalPortal from "@/(shared)/components/Dialog/ModalPortal";
import useAnalytics from "@/(shared)/hooks/useAnalytics";
import StateMessage from "@/admin/(components)/StateMessage";
import { smallXProps } from "@/admin/(consts)/sidebar";

import { FEEDBACK_MAX_LENGTH, usePostFeedback } from "../apis/postFeedback";

interface Props {
  onClose: () => void;
}

export default function FeedbackDialog({ onClose }: Props) {
  const [message, setMessage] = useState("");
  const { mutate, reset, isLoading, isSuccess, isError } = usePostFeedback();
  const { logEvent } = useAnalytics();
  const trimmed = message.trim();
  // 작성 중인 내용이 있으면 Esc 나 바깥 클릭으로는 닫지 않고 닫기 버튼으로만 닫는다.
  const canDismiss = isSuccess || !trimmed;
  const pressedOnBackdrop = useRef(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // 한글 조합 중 Esc 는 조합 취소로 쓰이므로 닫지 않는다.
      if (event.key === "Escape" && !event.isComposing && canDismiss) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, canDismiss]);

  const handleSubmit = () => {
    if (!trimmed || isLoading) return;
    mutate(trimmed, {
      onSuccess: () => {
        logEvent("btn_click", {
          btn_name: "live_games_feedback_submit",
          btn_position: "feedback_dialog",
        });
      },
    });
  };

  // 보내기에 성공하면 작성 화면의 헤더 없이 완료 화면만 보여준다.
  const renderDone = () => (
    <div className="live-feedback__done">
      <span className="live-feedback__done-icon" aria-hidden="true">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
          <path
            d="M5 12.5L10 17.5L19 7.5"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <StateMessage
        title="소중한 의견 감사합니다!"
        description={
          <>
            보내주신 내용은 모니터링을 개선하는 데
            <br />꼭 참고하겠습니다
          </>
        }
        action={
          <button
            type="button"
            className="live-feedback__done-close button32"
            onClick={onClose}
            autoFocus
          >
            닫기
          </button>
        }
      />
    </div>
  );

  const renderForm = () => {
    return (
      <>
        <textarea
          className="live-feedback__input"
          value={message}
          onChange={(event) => {
            setMessage(event.target.value);
            // 내용을 고치기 시작하면 실패 문구를 지우고 글자 수를 다시 보여준다.
            if (isError) reset();
          }}
          onKeyDown={(event) => {
            // 한글 조합 중 Enter 가 두 번 처리되지 않도록 조합이 끝난 입력만 받는다.
            if (
              event.key === "Enter" &&
              (event.metaKey || event.ctrlKey) &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              handleSubmit();
            }
          }}
          maxLength={FEEDBACK_MAX_LENGTH}
          placeholder="불편했던 점, 있었으면 하는 기능 등 무엇이든 편하게 적어주세요"
          autoFocus
        />
        <div className="live-feedback__footer">
          <span className="live-feedback__count">
            {isError
              ? "보내지 못했어요. 잠시 후 다시 시도해 주세요"
              : `${message.length}/${FEEDBACK_MAX_LENGTH}`}
          </span>
          <button
            type="button"
            className="live-feedback__submit button32"
            onClick={handleSubmit}
            disabled={!trimmed || isLoading}
          >
            {isLoading ? "보내는 중" : "보내기"}
          </button>
        </div>
      </>
    );
  };

  return (
    <ModalPortal>
      {/* 안에서 누른 채 바깥에서 놓아도 닫히지 않도록 누른 곳과 놓은 곳이 모두 backdrop 일 때만 닫는다. */}
      <div
        className="live-feedback__backdrop"
        onMouseDown={(event) => {
          pressedOnBackdrop.current = event.target === event.currentTarget;
        }}
        onClick={(event) => {
          if (
            pressedOnBackdrop.current &&
            event.target === event.currentTarget &&
            canDismiss
          ) {
            onClose();
          }
        }}
      >
        <div
          className="live-feedback"
          role="dialog"
          aria-modal="true"
          aria-label="의견 보내기"
        >
          {isSuccess ? (
            renderDone()
          ) : (
            <>
              <header className="live-feedback__header">
                <div>
                  <h3 className="live-feedback__title">의견 보내기</h3>
                  <p className="live-feedback__desc">
                    모니터링은 베타 기능이에요. 한 줄이라도 큰 도움이 돼요
                  </p>
                </div>
                <button
                  type="button"
                  className="hint-detail__close"
                  aria-label="닫기"
                  onClick={onClose}
                >
                  <Image {...smallXProps} />
                </button>
              </header>
              <div className="live-feedback__body">{renderForm()}</div>
            </>
          )}
        </div>
      </div>
    </ModalPortal>
  );
}
