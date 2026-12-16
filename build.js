// 把 public/ 打包成单个 HTML 文件（dist/index.html），双击即可离线游玩
const fs = require('fs'), path = require('path');
const pub = path.join(__dirname, 'public');
let html = fs.readFileSync(path.join(pub, 'index.html'), 'utf8');
// 样式里引用的字体文件直接内嵌成 data URL（单文件也能用像素字体）
const inlineFonts = (css) => css.replace(/url\((fonts\/[^)]+\.woff2)\)/g, (_, f) => 'url(data:font/woff2;base64,' + fs.readFileSync(path.join(pub, f)).toString('base64') + ')');
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, f) => '<style>\n' + inlineFonts(fs.readFileSync(path.join(pub, f), 'utf8')) + '</style>');
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, f) => '<script>\n' + fs.readFileSync(path.join(pub, f), 'utf8').replace(/<\/script/g, '<\\/script') + '</script>');
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'index.html'), html);
console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
