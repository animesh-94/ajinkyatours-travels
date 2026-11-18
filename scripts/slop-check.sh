#!/usr/bin/env bash
set -euo pipefail

FAIL=0

check_pattern() {
  local label="$1"
  local pattern="$2"
  local matches
  matches=$(grep -rnE --include="*.ts" --include="*.tsx" --include="*.css" --include="*.json" "$pattern" src/ || true)
  if [ -n "$matches" ]; then
    echo "SLOP CHECK FAILED [$label]:"
    echo "$matches"
    FAIL=1
  fi
}

check_pattern "rounded-2xl banned" "rounded-2xl"
check_pattern "backdrop-blur banned" "backdrop-blur"
check_pattern "gradient text banned" "bg-clip-text"
check_pattern "purple/pink gradients banned" "from-(purple|pink|indigo|violet)|to-(purple|pink|indigo|violet)"
check_pattern "lorem ipsum / placeholder names banned" "(lorem ipsum|John Doe|Acme|Sample bus)"
check_pattern "marketing filler banned" "\b(seamless|effortless|elevate|world-class|cutting-edge|next-level|revolutionize|experience the magic|premium experience)\b"
check_pattern "TODO/FIXME banned" "\b(TODO|FIXME)\b"
check_pattern "ts-ignore banned" "@ts-ignore"
check_pattern "console.log banned" "console\.log\("

if [ "$FAIL" -ne 0 ]; then
  exit 1
fi

echo "Slop check passed: 0 violations in src/."

