#!/bin/bash
# 只留游戏里用到的字，字体才够小。用法：mkfont.sh 放着 ResourceHanRoundedCN-Medium.ttf 和 -Heavy.ttf 的文件夹
cd "$(dirname "$0")" && python3 - "$1" <<'P'
import sys
from fontTools import subset
from fontTools.ttLib import TTFont
s=set(chr(c) for c in range(32,127))|set('×·：，。！？、…“”（）—♥')
import re
for f in ['index.html','src/robot.js','src/main.js','src/moon.js']+[x for x in re.findall(r'src="([^"]+)"',open('index.html',encoding='utf8').read()) if 'fig/' not in x and 'scene' not in x]: s|=set(open(f,encoding='utf8').read())
for w,n in (('Medium',500),('Heavy',900)):
    o=subset.Options(); o.flavor='woff2'; o.layout_features=['kern','palt','halt']; o.name_IDs=['*']; o.notdef_outline=True; o.hinting=False
    t=TTFont(f'{sys.argv[1]}/ResourceHanRoundedCN-{w}.ttf'); q=subset.Subsetter(o); q.populate(unicodes=[ord(c) for c in s if c>=' ']); q.subset(t)
    for r in t['name'].names:
        if r.nameID in (1,3,4,6,16): r.string='TideRounded' if r.nameID!=3 else f'TideRounded-{w}'
    t.flavor='woff2'; t.save(f'fonts/tide-{n}.woff2')
P
ls -la fonts
