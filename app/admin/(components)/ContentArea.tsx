import { useSearchParams } from "next/navigation";

import CreateTheme from "./CreateTheme/Container";
import ThemeInfo from "./ThemeInfo/Container";

export default function ContentArea() {
  const searchParams = useSearchParams();
  const themeId = searchParams.get("themeId");

  return (
    <div className="content-area">
      {themeId ? <ThemeInfo key={themeId} /> : <CreateTheme />}
    </div>
  );
}
