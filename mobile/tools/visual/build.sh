#!/bin/bash
# usage: build.sh entry.js out.js
cd /tmp/rec && NODE_PATH=/app/frontend/node_modules /tmp/bundler/node_modules/.bin/esbuild "$1" --bundle --outfile="$2" --format=iife \
  --alias:@/sleepwalking=/app/mobile/tools/visual/noSleepwalking.js --alias:@=/app/frontend/src --loader:.js=jsx --jsx=automatic \
  --define:process.env.PUBLIC_URL='""' \
  --define:process.env.NODE_ENV='"production"' \
  --define:process.env.REACT_APP_BACKEND_URL="\"$(grep EXPO_PUBLIC_BACKEND_URL /app/mobile/.env | cut -d= -f2)\"" \
  --minify --log-level=warning
