import Image from "next/image";

import { settingProps } from "@/admin/(consts)/sidebar";
import { useSelectedThemeValue } from "@/(shared)/atoms/selectedTheme.atom";

import ContentHeader from "../ContentHeader";

interface Props {
  handleOpenModal: () => void;
}

export default function ThemeInfoTitle({ handleOpenModal }: Props) {
  const selectedTheme = useSelectedThemeValue();

  return (
    <ContentHeader
      className="theme-infomation__title"
      title={selectedTheme.title}
      description={
        <>
          탈출 제한 시간 <strong>{selectedTheme.timeLimit}분</strong>
          <span aria-hidden="true"> · </span>
          사용 가능한 힌트{" "}
          <strong>
            {selectedTheme.hintLimit === -1
              ? "무제한"
              : `${selectedTheme.hintLimit}개`}
          </strong>
        </>
      }
      action={
        <button
          type="button"
          className="ghost_white_icon_button28"
          aria-label="테마 정보 수정"
          aria-haspopup="dialog"
          onClick={handleOpenModal}
        >
          <Image {...settingProps} alt="" />
        </button>
      }
    />
  );
}
