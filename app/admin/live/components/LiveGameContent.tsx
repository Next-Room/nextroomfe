import { useScrollFade } from "../../(components)/useScrollFade";

import LiveGameBoard from "./LiveGameBoard";

export default function LiveGameContent() {
  const { frameRef, scrollRef, contentRef } = useScrollFade();

  return (
    <main
      className="content-area content-area--monitoring admin-scroll-fade live-games-page"
      ref={frameRef}
    >
      <div className="admin-scroll-fade__scroll" ref={scrollRef}>
        <div ref={contentRef}>
          <LiveGameBoard />
        </div>
      </div>
    </main>
  );
}
