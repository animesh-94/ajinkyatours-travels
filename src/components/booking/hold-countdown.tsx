"use client";

import * as React from "react";
import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface HoldCountdownProps {
  expiresAtIso: string;
  label: string;
  onExpire: () => void;
}

export function HoldCountdown({
  expiresAtIso,
  label,
  onExpire,
}: HoldCountdownProps) {
  const [secondsLeft, setSecondsLeft] = React.useState(() =>
    Math.max(
      0,
      Math.floor((new Date(expiresAtIso).getTime() - Date.now()) / 1000),
    ),
  );
  const [announcement, setAnnouncement] = React.useState("");
  const announcedRef = React.useRef({ twoMin: false, oneMin: false, expired: false });

  React.useEffect(() => {
    const targetMs = new Date(expiresAtIso).getTime();
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
      setSecondsLeft(remaining);

      if (remaining <= 120 && remaining > 60 && !announcedRef.current.twoMin) {
        announcedRef.current.twoMin = true;
        setAnnouncement("2 minutes remaining on your seat hold.");
      } else if (remaining <= 60 && remaining > 0 && !announcedRef.current.oneMin) {
        announcedRef.current.oneMin = true;
        setAnnouncement("1 minute remaining on your seat hold.");
      } else if (remaining === 0 && !announcedRef.current.expired) {
        announcedRef.current.expired = true;
        setAnnouncement("Your seat hold has expired.");
        window.clearInterval(timer);
        onExpire();
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAtIso, onExpire]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const isFinalMinute = secondsLeft <= 60;

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 rounded-md border px-4 py-3",
        isFinalMinute
          ? "border-warning bg-[var(--warning-bg)] text-warning"
          : "border-border bg-surface-raised text-foreground",
      )}
    >
      <div className="flex items-center gap-2">
        <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="text-sm font-semibold">{label}</span>
      </div>

      <span
        className={cn(
          "rounded-sm border px-2.5 py-1 font-mono text-base font-bold tabular-nums",
          isFinalMinute
            ? "border-warning bg-surface text-warning"
            : "border-border bg-surface text-foreground",
        )}
      >
        {mins}:{secs}
      </span>

      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}
