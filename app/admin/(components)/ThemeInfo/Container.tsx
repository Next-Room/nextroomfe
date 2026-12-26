import { useEffect } from "react";
import classNames from "classnames";

import "../../(styles)/themeInfo.modules.sass";

import useModal from "@/(shared)/hooks/useModal";
import { useDrawerState } from "@/(shared)/atoms/drawer.atom";
import { useSelectedHintValue } from "@/(shared)/atoms/selectedHint.atom";

import Dialog from "../../../(shared)/components/Dialog/Theme/Dialog";
import ThemeDrawer from "../ThemeDrawer/Container";

import ThemeInfoTitle from "./ThemeInfoTitle";
import ThemeInfoHint from "./ThemeInfoHint";
import ThemeImage from "./ThemeTimerImage";

export default function ThemeInfo() {
  const { open } = useModal();

  const [drawer, setDrawerState] = useDrawerState();
  const { id: selectedHintId } = useSelectedHintValue();

  const handleOpenModal = () => {
    open(Dialog, { type: "put" });
  };

  const handleHintCreate = (type: string) => {
    setDrawerState({ ...drawer, isOpen: true, hintType: type });
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Enter") {
        event.preventDefault(); // Enter 키 기본 동작 방지
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <div
      className={classNames("theme-infomation", {
        "drawer-open": drawer.isOpen,
      })}
    >
      <ThemeInfoTitle handleOpenModal={handleOpenModal} />
      <ThemeImage />
      <ThemeInfoHint handleHintCreate={handleHintCreate} />
      {drawer.isOpen && (
        // 힌트를 바꾸면 저장하지 않은 첨부 이미지까지 초기화되도록 통째로 다시 마운트한다.
        <ThemeDrawer
          key={selectedHintId}
          handleHintCreate={handleHintCreate}
          hintType={drawer.hintType}
        />
      )}
    </div>
  );
}
