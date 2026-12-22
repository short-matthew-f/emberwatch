#!/bin/bash
set -eu
cd "$(dirname "$0")/../.."
[[ ${1:-} =~ ^[a-zA-Z0-9_-]+$ ]] || exit 2
dir="scratch/points/${1:?name}"
workers=${WORKERS:-4}
[[ $workers =~ ^[1-9][0-9]*$ ]] || exit 2
mkdir -p "$dir"
export dir workers
seq 0 "$((workers-1))" | xargs -P "$workers" -n 1 bash -c 'nice -n 10 node scripts/capacity/run.mjs "$1" "$workers" > "$dir/$1.csv"' _
printf '%s\n' 'map,seed,team,plan,activity,wallet,mode,rule,win,waves,clear,lost,hurt,hero,def,seconds,inBand,peak,buys,blocked,reserved,heavyBlocked,waste,held,endN,endLight,endHeavy,endGold,endLevels,endSpend,firstBlock,simWaves' > "$dir.csv"
for ((i=0; i<workers; i++)); do cat "$dir/$i.csv"; done >> "$dir.csv"
wc -l "$dir.csv"
