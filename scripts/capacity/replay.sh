#!/bin/bash
# Full local test. From the repository root run bash scripts/capacity/replay.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
unset KEEP_UPGRADES RULES PLANS TEAMS MAPS SEEDS WALLET MODE ACTIVITY HEAVY HEAVY_PRICE
sweep() { bash scripts/capacity/sweep.sh "$1"; }

sweep mix
PLANS=save sweep save
MAPS=0,1,3,4,7,5 TEAMS=0,1,2,3,4,5,00,44,0000,4444,0123,2345 SEEDS=19889 PLANS=flood ACTIVITY=casual sweep flood
MAPS=0,1,3,7,5 TEAMS=01,24,35,012,345,0123,2345,0145 WALLET=shared SEEDS=7717 PLANS=mix,save sweep shared

export SEEDS=7717 MAPS=0,3,7,5 TEAMS=0,1,2,3,4,5,01,24,35,0123,2345,0145 RULES=wide PLANS=save
HEAVY=1.5 sweep buff150
HEAVY=3 sweep buff300
HEAVY_PRICE=110 sweep price110
HEAVY_PRICE=125 sweep price125
KEEP_UPGRADES=1 HEAVY_PRICE=110 sweep base110
KEEP_UPGRADES=1 HEAVY_PRICE=125 sweep base125
export ACTIVITY=idle MAPS=0,1,4,7
sweep idle
HEAVY=1.5 sweep idle150
HEAVY=3 sweep idle300

node scripts/capacity/lane.mjs > scratch/points/ranges.csv
node scripts/capacity/lane.mjs --clustered > scratch/points/clustered.csv
node scripts/capacity/lane.mjs --endurance > scratch/points/endurance.csv
node scripts/capacity/report.mjs
