export function formatInrFromPaise(
  paise: number,
  options?: { includeZeroDecimals?: boolean },
): string {
  const isWholeRupees = paise % 100 === 0;
  const rupees = paise / 100;
  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits:
      options?.includeZeroDecimals || !isWholeRupees ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(rupees);

  return `Rs. ${formatted}`;
}

export function formatCommissionPctFromBps(bps: number): string {
  const pct = bps / 100;
  return Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(2)}%`;
}

