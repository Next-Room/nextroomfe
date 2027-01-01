"use client";

import { useState } from "react";
import Link from "next/link";

import ContentHeader from "../(components)/ContentHeader";
import FeedbackDialog from "../live/components/FeedbackDialog";

export default function StatsPage() {
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);

  return (
    <main className="content-area content-area--monitoring admin-stats">
      <div className="admin-stats__message">
        <ContentHeader
          title="통계 기능을 곧 만날 수 있어요"
          description={
            <>
              테마별 플레이 기록과 힌트 사용 현황을 한눈에 볼 수 있어요.
              <br />더 필요한 기능이 있다면 언제든 알려 주세요.
            </>
          }
        />
        <div className="admin-stats__actions">
          <Link href="/admin/live" className="button40">
            모니터링으로 이동
          </Link>
          <button
            type="button"
            className="outlined_button40"
            onClick={() => setIsFeedbackOpen(true)}
          >
            의견보내기
          </button>
        </div>
      </div>
      {isFeedbackOpen && (
        <FeedbackDialog onClose={() => setIsFeedbackOpen(false)} />
      )}
    </main>
  );
}
