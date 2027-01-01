import ContentHeader from "../ContentHeader";

import { CREATE_THEME_TITLE_TEXT } from "./createTheme";

export default function CreateThemeTitle() {
  return (
    <ContentHeader
      className="create-theme__title"
      title={CREATE_THEME_TITLE_TEXT}
      description="테마 이름과 탈출 제한 시간, 사용할 수 있는 힌트 수를 정해요."
    />
  );
}
