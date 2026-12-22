#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
workers=${WORKERS:-4}
[[ $workers =~ ^[1-9][0-9]*$ ]] || exit 2
for batch in "$@"; do
  [[ $batch =~ ^(main|roles|one|core|kits|base|control|personal|opening)$ ]] || exit 2
  out="scratch/seats/$batch"
  mkdir -p "$out"
  export out workers batch
  case "$batch" in
    core|kits|base|control|personal|opening) export driver=money-run SEAT_PRICES=1 ;;
    *) export driver=seat-run; unset SEAT_PRICES ;;
  esac
  seq 0 "$((workers-1))" | xargs -P "$workers" -n 1 bash -c 'nice -n 10 node scripts/capacity/"$driver".mjs "$batch" "$1" "$workers" > "$out/$1.jsonl"' _
  for ((i=0; i<workers; i++)); do cat "$out/$i.jsonl"; done > "$out.jsonl"
  wc -l "$out.jsonl"
done
