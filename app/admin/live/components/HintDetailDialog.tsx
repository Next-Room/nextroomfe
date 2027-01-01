import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";

import ModalPortal from "@/(shared)/components/Dialog/ModalPortal";
import ContentHeader from "@/admin/(components)/ContentHeader";
import { useScrollFade } from "@/admin/(components)/useScrollFade";
import StateMessage from "@/admin/(components)/StateMessage";
import { smallXProps } from "@/admin/(consts)/sidebar";

import { observeHintImageScroll } from "../../../../public/hint-image-scroll";
import { useGetGameHints } from "../apis/getHintDetail";
import type { UsedHint } from "../apis/getLiveGames";
import { formatClock } from "../helpers/liveGame";

interface Props {
  themeId: number;
  themeTitle: string;
  usedHints: UsedHint[];
  onClose: () => void;
}

interface HintImage {
  src: string;
  alt: string;
}

function HintImages({
  urls,
  alt,
  onOpen,
}: {
  urls?: string[];
  alt: string;
  onOpen: (images: HintImage[], index: number) => void;
}) {
  const gallery = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (gallery.current) return observeHintImageScroll(gallery.current);
  }, [urls]);

  if (!urls?.length) return null;
  const images = urls.map((src, index) => ({
    src,
    alt: urls.length > 1 ? `${alt} ${index + 1}` : alt,
  }));

  return (
    <div className="hint-detail__gallery" ref={gallery}>
      <div className="hint-detail__images" role="group" aria-label={alt}>
        {images.map((image, index) => {
          return (
            <button
              key={image.src}
              type="button"
              className="hint-detail__thumbnail"
              aria-haspopup="dialog"
              aria-label={`${image.alt} 크게 보기`}
              onClick={() => onOpen(images, index)}
            >
              <img src={image.src} alt="" />
            </button>
          );
        })}
      </div>
      <button
        type="button"
        className="hint-detail__image-arrow"
        data-image-scroll="previous"
        aria-label="이전 이미지 보기"
        hidden
      />
      <button
        type="button"
        className="hint-detail__image-arrow"
        data-image-scroll="next"
        aria-label="다음 이미지 보기"
        hidden
      />
    </div>
  );
}

export default function HintDetailDialog({
  themeId,
  themeTitle,
  usedHints,
  onClose,
}: Props) {
  const viewerRef = useRef<HTMLDialogElement>(null);
  const [viewer, setViewer] = useState<{
    images: HintImage[];
    index: number;
  } | null>(null);
  const image = viewer?.images[viewer.index];
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { frameRef, scrollRef, contentRef } = useScrollFade();
  const { data: hints, isLoading, isError } = useGetGameHints(themeId);
  const hintsById = new Map(hints?.map((hint) => [hint.id, hint]));
  const recentHints = [...usedHints].sort(
    (first, second) => second.openedAt - first.openedAt
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const openImage = (images: HintImage[], index: number) => {
    setViewer({ images, index });
    viewerRef.current?.showModal();
  };

  const moveImage = (step: number) => {
    setViewer((current) => {
      if (!current) return current;
      const index = current.index + step;
      if (index < 0 || index >= current.images.length) return current;
      return { ...current, index };
    });
  };

  const renderHint = (usedHint: UsedHint) => {
    const hint = hintsById.get(usedHint.hintId);
    if (isLoading) {
      return (
        <StateMessage
          className="hint-detail__message"
          role="status"
          title="힌트 내용을 불러오고 있어요"
        />
      );
    }
    if (isError) {
      return (
        <StateMessage
          className="hint-detail__message"
          role="status"
          title="힌트 내용을 불러오지 못했어요"
          description="잠시 후 다시 시도해 주세요"
        />
      );
    }
    if (!hint) {
      return (
        <StateMessage
          className="hint-detail__message"
          role="status"
          title="힌트를 찾을 수 없어요"
          description="게임 도중 삭제되었을 수 있어요"
        />
      );
    }
    return (
      <>
        <section className="hint-detail__section">
          <h4 className="hint-detail__section-title">힌트</h4>
          <p className="hint-detail__text">{hint.contents}</p>
          <HintImages
            urls={hint.hintImageUrlList}
            alt="힌트 이미지"
            onOpen={openImage}
          />
        </section>
        <section className="hint-detail__section">
          <h4 className="hint-detail__section-title">
            정답
            {usedHint.answerOpened && (
              <span className="hint-detail__answer-badge">
                플레이어가 확인함
              </span>
            )}
          </h4>
          <p className="hint-detail__text">{hint.answer}</p>
          <HintImages
            urls={hint.answerImageUrlList}
            alt="정답 이미지"
            onOpen={openImage}
          />
        </section>
      </>
    );
  };

  return (
    <ModalPortal>
      <dialog
        ref={dialogRef}
        className="used-hints-drawer"
        aria-labelledby={titleId}
        onClose={(event) => {
          if (event.target === event.currentTarget && !dialogRef.current?.open)
            onClose();
        }}
        onClick={(event) => {
          if (
            event.target === event.currentTarget &&
            event.clientX < event.currentTarget.getBoundingClientRect().left
          ) {
            event.currentTarget.close();
          }
        }}
      >
        <ContentHeader
          as="h2"
          title="사용한 힌트"
          titleId={titleId}
          description="손님이 어떤 힌트를 사용했는지, 정답도 열람했는지 확인해 보세요."
          action={
            <button
              type="button"
              className="ghost_white_icon_button28"
              aria-label="닫기"
              onClick={() => dialogRef.current?.close()}
            >
              <Image {...smallXProps} alt="" />
            </button>
          }
        />
        <div
          className="admin-scroll-fade used-hints-drawer__frame"
          ref={frameRef}
        >
          <div className="admin-scroll-fade__scroll" ref={scrollRef}>
            <div ref={contentRef}>
              {recentHints.length ? (
                <ol className="used-hints-drawer__list" aria-label={themeTitle}>
                  {recentHints.map((usedHint, index) => (
                    <li
                      className="used-hints-drawer__item"
                      key={usedHint.hintId}
                    >
                      <span
                        className="used-hints-drawer__number"
                        aria-hidden="true"
                      >
                        {recentHints.length - index}
                      </span>
                      <div className="used-hints-drawer__detail">
                        <h3>
                          힌트 코드 <strong>{usedHint.hintCode}</strong>
                        </h3>
                        <p className="hint-detail__meta">
                          진행률 {usedHint.progress}% ·{" "}
                          {formatClock(usedHint.openedAt)} 열람
                        </p>
                        <div className="used-hints-drawer__boxes">
                          {renderHint(usedHint)}
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <StateMessage
                  className="hint-detail__message"
                  title="아직 사용한 힌트가 없어요."
                  description="힌트를 사용하면 여기에 표시돼요."
                />
              )}
            </div>
          </div>
        </div>
        <dialog
          ref={viewerRef}
          className="hint-image-viewer"
          aria-label="첨부 이미지 뷰어"
          onClose={() => setViewer(null)}
          onKeyDown={(event) => {
            if (!viewer || viewer.images.length < 2) return;
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            event.preventDefault();
            moveImage(event.key === "ArrowLeft" ? -1 : 1);
          }}
          onClick={(event) => {
            if (event.target !== event.currentTarget) return;
            const bounds = event.currentTarget.getBoundingClientRect();
            if (
              event.clientX < bounds.left ||
              event.clientX >= bounds.right ||
              event.clientY < bounds.top ||
              event.clientY >= bounds.bottom
            ) {
              event.currentTarget.close();
            }
          }}
        >
          <header className="hint-image-viewer__header">
            <h2>첨부 이미지</h2>
            {viewer && viewer.images.length > 1 && (
              <span className="hint-image-viewer__count" aria-live="polite">
                {viewer.index + 1} / {viewer.images.length}
              </span>
            )}
            <button
              type="button"
              className="ghost_white_icon_button28 hint-image-viewer__close"
              aria-label="이미지 뷰어 닫기"
              onClick={() => viewerRef.current?.close()}
            >
              <Image {...smallXProps} alt="" width={24} height={24} />
            </button>
          </header>
          <div className="hint-image-viewer__stage">
            {image && <img className="hint-image-viewer__photo" {...image} />}
            {viewer && viewer.images.length > 1 && (
              <>
                <button
                  type="button"
                  className="hint-detail__image-arrow"
                  data-image-scroll="previous"
                  aria-label="이전 이미지"
                  aria-disabled={viewer.index === 0}
                  onClick={() => moveImage(-1)}
                />
                <button
                  type="button"
                  className="hint-detail__image-arrow"
                  data-image-scroll="next"
                  aria-label="다음 이미지"
                  aria-disabled={viewer.index === viewer.images.length - 1}
                  onClick={() => moveImage(1)}
                />
              </>
            )}
          </div>
        </dialog>
      </dialog>
    </ModalPortal>
  );
}
