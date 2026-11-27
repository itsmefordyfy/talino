#!/bin/bash
# Re-records the AI Automation lessons that contain FAQ, ROI, "9 AM" or VA (24 of 83) after pronunciation.py was added (2026-11-19):
# Kokoro read FAQ as "fack", ROI as "roy" and AM as the word "am". Lesson text and hashes are unchanged, so the new files replace the hosted ones
# one for one. Local files only; sending them is `node --env-file=.env scripts/audio/upload-r2.mjs --course=ai-automation-business`.
cd "$(dirname "$0")" || exit 1
rm -f out/run-ai-automation-pronunciation.done
PY=.venv/bin/python
IDS=$(cat out/ai-automation-pronounce-lessons.txt)
nice -n 19 $PY generate.py --voice am_puck --lessons $IDS > out/generate-am_puck-ai-automation-pron.log 2>&1 &
A=$!
nice -n 19 $PY generate.py --voice af_heart --lessons $IDS > out/generate-af_heart-ai-automation-pron.log 2>&1 &
B=$!
wait $A $B
date > out/run-ai-automation-pronunciation.done
