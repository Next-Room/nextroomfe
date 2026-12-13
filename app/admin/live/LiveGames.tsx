"use client";

import { useEffect } from "react";

import useAnalytics from "@/(shared)/hooks/useAnalytics";

import LiveGameBoard from "./components/LiveGameBoard";

function LiveGames() {
  const { logEvent, isReady } = useAnalytics();

  useEffect(() => {
    if (!isReady) return;

    logEvent("screen_view", {
      firebase_screen: "admin_live_games",
      firebase_screen_class: "admin_live_games",
    });
  }, [isReady, logEvent]);

  return (
    <div className="content-area">
      <LiveGameBoard />
    </div>
  );
}

export default LiveGames;
