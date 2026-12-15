/* 莓果岛 — 语言与文字出口
   所有显示给玩家的文字都经过这里：
     BI.L(s)      把中文源文本换成当前语言（词典在 i18n.js；查不到就原样返回，并记进 BI.L.miss）
     BI.rich(s)   先翻译，再把文字里的 emoji 换成像素小图标，返回 DOM 节点数组
     BI.plain(s)  翻译并去掉 emoji（画在画布上、或写进属性里的文字用）
   词典的键是「去掉 emoji 后、按 emoji 切开的每一段」的中文原文。 */
(function () {
  const BI = window.BI, G = () => BI.G;
  const KEY = 'berryisle.lang', CJK = /[㐀-鿿]/;
  const EMO = /(?:[\u{1F000}-\u{1FAFF}☀-⛿✀-➿⬀-⯿⌀-⏿])️?/u, EMOG = new RegExp(EMO.source, 'gu');
  let lang = 'zh';
  try { lang = localStorage.getItem(KEY) || (/^zh/i.test(navigator.language || 'zh') ? 'zh' : 'en'); } catch (e) {}
  try { const q = /[?&]lang=(zh|en)/.exec(location.search); if (q) lang = q[1]; } catch (e) {}
  BI.lang = lang === 'en' ? 'en' : 'zh';
  BI.LANGS = [['zh', '中文'], ['en', 'English']];
  BI.setLang = function (l) { BI.lang = l; cache.clear(); try { localStorage.setItem(KEY, l); } catch (e) {} document.documentElement.lang = l === 'en' ? 'en' : 'zh-CN'; document.body.classList.toggle('en', l === 'en'); };
  // emoji → 像素图标（值是图标 id；'' 表示直接去掉）
  const ICON = { '🦊': 'ui_fox', '🐺': 'ui_wolf', '🏪': 'ui_shop', '🛒': 'ui_shop', '♥': 'ui_heart', '❤': 'ui_heart', '🐄': 'ui_ranch', '🏡': 'ui_ranch', '🎉': 'ui_party', '🐕': 'ui_dog', '📖': 'ui_book', '🌱': 'ui_sprout', '🏠': 'ui_home', '🏛': 'ui_museum', '📋': 'ui_list', '📝': 'ui_list', '📅': 'ui_list', '❗': 'ui_alert', '⚠': 'ui_alert', '🌾': 'ui_feed', '🔨': 'ui_hammer', '🔧': 'ui_hammer', '🎁': 'ui_gift', '🗄': 'ui_chest', '☀': 'ui_sun', '🎒': 'ui_bag', '📌': 'ui_pin', '🗺': 'ui_map', '🍓': 'berry', '⚙': 'ui_gear', '🪑': 'f_chair', '🐾': 'ui_paw', '★': 'ui_star', '⭐': 'ui_star', '⛲': 'ui_pin', '🌉': 'ui_bridge', '🛤': 'ui_map', '🌲': 's_oak', '🏅': 'ui_medal', '💥': 'ui_hit', '☁': 'ui_cloud', '🌧': 'ui_rain', '❄': 'ui_snow', '⛺': 'ui_tent', '💬': 'ui_talk', '🔒': 'ui_lock', '✅': 'ui_check', '🚪': 'ui_door', '🛡': 'ui_shield', '👆': 'ui_hand', '🎣': 'rod', '🦋': 'net', '🛏': 'f_bed', '⏰': 'ui_clock', '🐗': 'ui_boar', '🐦': 'ui_crow', '🌙': 'ui_moon', '💰': 'ui_coin', '🍎': 'apple', '🪵': 'wood', '🪨': 'stone', '🔔': 'ui_alert', '🏹': 'ui_shield', '🔥': 'ui_hit', '🌐': 'ui_lang', '🎵': '', '🔊': '', '✨': 'ui_star', '👕': '', '❓': '' };
  BI.EMOJI_ICON = ICON;
  const cache = new Map(); let pats = null;
  const dict = () => (BI.I18N && BI.I18N[BI.lang]) || { exact: {}, pat: [] };
  function seg(s) { // 翻译一段不含 emoji 的文字（保留两端空白）
    if (!CJK.test(s)) return s;
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), core = m[2];
    let r = cache.get(core);
    if (r === undefined) {
      const d = dict(); r = d.exact[core];
      if (r === undefined) {
        if (!pats) pats = (d.pat || []).map(([re, rep]) => [new RegExp('^' + re + '$'), rep]);
        for (const [re, rep] of pats) { const mm = re.exec(core); if (mm) { r = rep.replace(/\$(\d)/g, (_, i) => seg(mm[+i] || '')); break; } }
      }
      if (r === undefined) { r = core; L.miss.add(core); }
      cache.set(core, r);
    }
    return m[1] + r + m[3];
  }
  function L(s) {
    if (BI.lang === 'zh' || typeof s !== 'string' || !CJK.test(s)) return s;
    if (!EMO.test(s)) return seg(s);
    let out = '', last = 0; EMOG.lastIndex = 0; let m;
    while ((m = EMOG.exec(s))) { out += seg(s.slice(last, m.index)) + m[0]; last = m.index + m[0].length; }
    return out + seg(s.slice(last));
  }
  L.miss = new Set();
  BI.L = L;
  BI.setLangDict = () => { pats = null; cache.clear(); };
  const bare = (e) => e.replace(/\uFE0F/g, ''), known = (e) => ICON[bare(e)] !== undefined;
  // 没登记的符号（✕ ✓ 这类普通字符）原样保留，只处理登记过的 emoji
  const strip = (t) => t.replace(EMOG, (e) => (known(e) ? '' : e)).replace(/\s{2,}/g, ' ').trim();
  BI.plain = (s) => (typeof s === 'string' ? strip(L(s)) : s);
  // 画布文字用：返回 [开头的图标 id 或 null, 去掉 emoji 的文字]
  BI.iconText = function (s) {
    if (typeof s !== 'string') return [null, s];
    const t = L(s); EMOG.lastIndex = 0; let m, id = null;
    while ((m = EMOG.exec(t))) if (known(m[0])) { id = ICON[bare(m[0])]; break; }
    return [id || null, strip(t)];
  };
  BI.rich = function (s) {
    s = L(String(s));
    if (!EMO.test(s)) return [document.createTextNode(s)];
    const out = []; let last = 0, m; EMOG.lastIndex = 0;
    while ((m = EMOG.exec(s))) {
      if (!known(m[0])) continue;
      if (m.index > last) out.push(document.createTextNode(s.slice(last, m.index)));
      const id = ICON[bare(m[0])];
      if (id) { const im = document.createElement('img'); im.className = 'ic sm em'; im.alt = ''; im.draggable = false; im.src = G().iconURL(id); out.push(im); }
      last = m.index + m[0].length;
    }
    if (last < s.length) out.push(document.createTextNode(s.slice(last)));
    return out;
  };
})();
