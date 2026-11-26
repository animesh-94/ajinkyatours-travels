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
        "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 shadow-2xs",
        isFinalMinute
          ? "border-amber-300 bg-amber-50 text-amber-900"
          : "border-zinc-200 bg-white text-zinc-900",
      )}
    >
      <div className="flex items-center gap-2">
        <Clock
          className={cn(
            "h-4 w-4 shrink-0",
            isFinalMinute ? "text-amber-600" : "text-[#D84E55]",
          )}
          aria-hidden="true"
        />
        <span className="text-xs font-semibold sm:text-sm">{label}</span>
      </div>

      <span
        className={cn(
          "rounded-lg border px-2.5 py-1 font-mono text-sm font-bold tabular-nums",
          isFinalMinute
            ? "border-amber-300 bg-white text-amber-800"
            : "border-zinc-200 bg-zinc-50 text-zinc-950",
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
