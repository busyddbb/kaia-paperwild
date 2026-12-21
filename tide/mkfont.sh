#!/bin/bash
# 只留游戏里用到的字，字体才够小。用法：mkfont.sh fusion-pixel.ttf
cd "$(dirname "$0")" && python3 - "$1" <<'P'
import sys,glob
s=set(chr(c) for c in range(32,127))|set('×·：，。！？、…“”（）—')
for f in ['index.html','js/tide.js','js/hud.js','js/view.js','js/worlds.js','src/robot.js']: s|=set(open(f,encoding='utf8').read())
open('/tmp/_tf.txt','w').write(''.join(c for c in s if c>=' '))
P
pyftsubset "$1" --text-file=/tmp/_tf.txt --flavor=woff2 --output-file=fonts/berrytide.woff2 && ls -la fonts && rm -f /tmp/_tf.txt
