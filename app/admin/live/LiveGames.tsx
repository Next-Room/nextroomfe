"use client";

import { useEffect } from "react";

import useAnalytics from "@/(shared)/hooks/useAnalytics";

import LiveGameContent from "./components/LiveGameContent";

function LiveGames() {
  const { logEvent, isReady } = useAnalytics();

  useEffect(() => {
    if (!isReady) return;

    logEvent("screen_view", {
      firebase_screen: "admin_live_games",
      firebase_screen_class: "admin_live_games",
    });
  }, [isReady, logEvent]);

  return <LiveGameContent />;
}

export default LiveGames;
