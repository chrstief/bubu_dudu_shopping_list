"use client";

import { useEffect } from "react";
import { refetchItems } from "./actions";

export function Polling() {
  useEffect(() => {
    let interval: number | undefined;

    function startPolling() {
      interval = window.setInterval(() => {
        if (document.visibilityState === "visible") refetchItems();
      }, 5000);
    }

    function stopPolling() {
      window.clearInterval(interval);
      interval = undefined;
    }

    function handleVisibilityChange() {
      if (document.visibilityState !== "visible") {
        stopPolling();
      } else if (interval === undefined) {
        refetchItems();
        startPolling();
      }
    }

    if (document.visibilityState === "visible") startPolling();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      stopPolling();
    };
  }, []);

  return null;
}
