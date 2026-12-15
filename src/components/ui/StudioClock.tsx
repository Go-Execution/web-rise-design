"use client";

import React, { useEffect, useState } from "react";
import { siteConfig } from "@/data/site-config";

/** Live studio time. Renders a placeholder on the server to avoid hydration drift. */
export function StudioClock({ className = "" }: { className?: string }) {
  const [time, setTime] = useState("");

  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: siteConfig.timezone,
    });
    const update = () => setTime(fmt.format(new Date()).toLowerCase());

    update();
    let id = window.setInterval(update, 20000);

    const onVisibility = () => {
      window.clearInterval(id);
      if (document.visibilityState === "visible") {
        update();
        id = window.setInterval(update, 20000);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <span className={`tabular-nums ${className}`}>
      {time || "--:--"} {siteConfig.timezoneLabel}
    </span>
  );
}
