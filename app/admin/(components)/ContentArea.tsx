import { useSearchParams } from "next/navigation";

import { useModalStateValue } from "@/(shared)/atoms/modals.atom";

import CreateTheme from "./CreateTheme/Container";
import ThemeInfo from "./ThemeInfo/Container";

export default function ContentArea() {
  const modals = useModalStateValue();
  const searchParams = useSearchParams();
  const themeId = searchParams.get("themeId");

  return (
    <div className="content-area">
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
  );
}
