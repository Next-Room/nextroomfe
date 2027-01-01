import { useSearchParams } from "next/navigation";

import { useModalStateValue } from "@/(shared)/atoms/modals.atom";

import { useScrollFade } from "./useScrollFade";
import CreateTheme from "./CreateTheme/Container";
import ThemeInfo from "./ThemeInfo/Container";

export default function ContentArea() {
  const { frameRef, scrollRef, contentRef } = useScrollFade();
  const modals = useModalStateValue();
  const searchParams = useSearchParams();
  const themeId = searchParams.get("themeId");

  return (
    <div
      className="content-area content-area--monitoring admin-scroll-fade admin-theme-page"
      ref={frameRef}
    >
      <div className="admin-scroll-fade__scroll" ref={scrollRef}>
        <div className="admin-theme-page__body" ref={contentRef}>
          {themeId ? (
            <>
              <ThemeInfo key={themeId} />

              {modals.map((modal, index) => {
                const { Component, props } = modal;

                return (
                  <div className={`modal-${index}`} key={`${themeId}-${index}`}>
                    <Component {...props} />
                  </div>
                );
              })}
            </>
          ) : (
            <CreateTheme />
          )}
        </div>
      </div>
    </div>
  );
}
