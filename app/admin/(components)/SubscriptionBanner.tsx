import { subscribeLinkURL } from "../(consts)/sidebar";

export default function SubscriptionBanner() {
  return (
    <aside className="admin-subscription-banner" aria-label="구독 안내">
      <div className="admin-subscription-banner__snow" aria-hidden="true" />
      <p>구독하고 넥스트룸을 이용해 보세요</p>
      <a
        className="button40"
        href={subscribeLinkURL}
        target="_blank"
        rel="noopener noreferrer"
      >
        구독 알아보기 <span aria-hidden="true">→</span>
      </a>
    </aside>
  );
}
