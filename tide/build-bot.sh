#!/bin/bash
# 打包主角：需要 npm i three@0.170 esbuild。用法：NODE_PATH=装好的node_modules ./build-bot.sh
cd "$(dirname "$0")" && "${NODE_PATH:-node_modules}/.bin/esbuild" src/bot.js --bundle --minify --format=iife --target=es2020 --legal-comments=eof --outfile=js/bot.js && ls -la js/bot.js
