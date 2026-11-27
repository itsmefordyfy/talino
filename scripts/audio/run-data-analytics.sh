#!/bin/bash
# Makes the Kokoro recordings of Data Analytics and Business Intelligence with AI (103 lessons, English) for both voices side by side at low priority. Local files only: nothing is uploaded
# until `node --env-file=.env scripts/audio/upload-r2.mjs --course=data-analytics-bi` (the owner's step; run once this finishes). Kokoro has no Filipino voice, so narration is English only. Start:
#   nohup caffeinate -i scripts/audio/run-data-analytics.sh > scripts/audio/out/run-data-analytics.log 2>&1 &
# First: seq -f 'data-analytics-bi-%02g' 1 103 > scripts/audio/out/data-analytics-lessons.txt && cat scripts/audio/out/data-analytics-lessons.txt | xargs node scripts/audio/export-scripts.cjs
# (re-run after the lessons' text changes; restore out/scripts/_manifest.json afterwards if other courses' scripts matter). Pronunciation respellings are in pronunciation.py. Gemini speech is never used for lessons.
cd "$(dirname "$0")" || exit 1
rm -f out/run-data-analytics.done
PY=.venv/bin/python
IDS=$(cat out/data-analytics-lessons.txt)
nice -n 19 $PY generate.py --voice am_puck --lessons $IDS > out/generate-am_puck-data-analytics.log 2>&1 &
A=$!
nice -n 19 $PY generate.py --voice af_heart --lessons $IDS > out/generate-af_heart-data-analytics.log 2>&1 &
B=$!
wait $A $B
date > out/run-data-analytics.done
