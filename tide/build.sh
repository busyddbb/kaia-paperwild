#!/bin/bash
# 打包 3D 画面：先 npm i three@0.170 esbuild。用法：NODE_PATH=装好的node_modules ./build.sh
cd "$(dirname "$0")" && "${NODE_PATH:-node_modules}/.bin/esbuild" src/main.js --bundle --minify --format=iife --target=es2020 --legal-comments=eof --outfile=js/scene.js && ls -la js/scene.js
