"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";

export function CopyReferralButton({ code }: { code: string }) {
  const [copied, setCopied] = React.useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <Button variant="secondary" size="sm" onClick={handleCopy}>
      {copied ? "Copied" : "Copy referral code"}
    </Button>
  );
}

