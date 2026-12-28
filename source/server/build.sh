#!/bin/sh
# builds the folder that is put online: one server file, no packages to install
set -e; cd "$(dirname "$0")/.."; O=${1:-/home/claude/online}; mkdir -p $O/public
npx esbuild server/server.js --bundle --platform=node --format=cjs --target=node18 --external:bufferutil --external:utf-8-validate --outfile=$O/server.js --log-level=warning
cp server/start.js $O/start.js; cp /mnt/user-data/outputs/wreckworks-arena.html $O/public/index.html
printf '{ "name": "wreckworks-server", "version": "1.0.0", "private": true, "main": "start.js", "scripts": { "start": "node start.js" }, "engines": { "node": ">=18" } }\n' > $O/package.json
ls -la $O
