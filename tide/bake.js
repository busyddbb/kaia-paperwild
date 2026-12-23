// 重新拍图标和头像：node bake.js（需要 Playwright）→ img/icons.webp、img/faces.webp
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
(async () => {
  const s = http.createServer((q, r) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : b); }); }); await new Promise((k) => s.listen(0, k));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 900, height: 600 } });
  await p.goto('http://localhost:' + s.address().port + '/?bake'); await p.waitForFunction(() => window.BI && BI.TA && document.querySelector('#play') && BI.Z.CAST.every((q) => (BI.FIG || {})[q.id]), null, { timeout: 120000 });
  await p.evaluate(async () => { await Promise.all([...Object.keys(BI.Z.H.W).map((w) => BI.fig('m_' + w)), ...Object.keys(BI.Z.BO.B).filter((w) => w !== 'alien').map((w) => BI.fig('b_' + w))]); BI.TV.icons(); });
  // 顺序要和 src/icons.js 里取图的顺序一样
  const r = await p.evaluate(() => { const A = BI.TA, l = ['dyke', 'ditch', 'plot', 'dig'].map((k) => A.icon[k]); l.push(A.item.stone, A.item.crystal, A.item.fruit, ...Object.keys(BI.Z.PT.K).map((k) => A.pet[k])); for (const w in A.wprop) l.push(...A.wprop[w]); l.push(A.item.star, A.item.egg0, A.item.egg1, A.item.egg2); for (const a in A.arm) l.push(A.arm[a]); for (const w in A.tw) l.push(A.tw[w].pylon, A.tw[w].statue);
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, c = mk(1024, Math.ceil(l.length / 8) * 128), f = mk(256 * BI.Z.CAST.length, 256); l.forEach((q, i) => c.getContext('2d').drawImage(q, i % 8 * 128, (i >> 3) * 128)); BI.Z.CAST.forEach((q, i) => f.getContext('2d').drawImage(A.face(q.id), i * 256, 0)); return { n: l.length, icons: c.toDataURL('image/webp', 0.92), faces: f.toDataURL('image/webp', 0.92) }; });
  fs.mkdirSync(path.join(__dirname, 'img'), { recursive: true }); for (const k of ['icons', 'faces']) { const d = Buffer.from(r[k].split(',')[1], 'base64'); fs.writeFileSync(path.join(__dirname, 'img', k + '.webp'), d); console.log(k, d.length); } console.log('共', r.n, '个图标'); await b.close(); s.close();
})();
