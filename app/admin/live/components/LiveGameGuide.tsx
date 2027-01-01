import { useEffect, useState } from "react";

const TIPS = [
  "기기를 바꿨다면 이전 게임을 종료해 주세요.",
  "사용한 힌트 보기에서 힌트와 정답을 확인할 수 있어요.",
  "새로고침하면 최신 기기 상태를 볼 수 있어요.",
  "카드 오른쪽 위 버튼을 잡고 끌어 순서를 바꿔요.",
];

export default function LiveGameGuide() {
  const [tip, setTip] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!document.hidden) setTip((current) => (current + 1) % TIPS.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <p className="live-games__guide">
      <span aria-hidden="true">ⓘ</span> {TIPS[tip]}
    </p>
  );
}
