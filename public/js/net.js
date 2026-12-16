/* 莓果岛 — 数据通道（现在：本机存储；以后：联机）
   游戏逻辑只通过这个接口读写“存档”和“世界文档”，并上报自己的状态：
     N.loadSave() / N.writeSave(save)        玩家私有存档
     N.docs / N.patch(key, fields)           共享世界文档（按字段合并，后写者胜）
     N.onDoc(key, fields)                    别人改了世界文档时的回调
     N.presence(state) / N.peers             自己的位置状态 / 其他在线玩家
     N.chat(text) / N.onChat(from, text)     聊天
   以后加联机，只需要再写一个同样接口的传输层（WebSocket 中继服务器，
   或平台自带的实时房间 + 文档数据库），游戏本体不用改。 */
(function () {
  const BI = window.BI;
  const N = (BI.N = { mode: 'local', id: 'me', docs: {}, peers: new Map(), onDoc: null, onChat: null, online: 1 });
  const KS = 'berryisle.save.v1', KW = 'berryisle.world.v1';
  let mem = {}, dirtyW = false, dirtyS = null, timer = null, ok = true;
  const get = (k) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { ok = false; return mem[k] || null; } };
  const put = (k, v) => { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { ok = false; return false; } };
  N.storageOK = () => ok;
  N.init = async function () { N.docs = get(KW) || {}; return N; };
  N.loadSave = async () => get(KS);
  function flush() {
    timer = null;
    if (dirtyS) { put(KS, dirtyS); dirtyS = null; }
    if (dirtyW) { put(KW, N.docs); dirtyW = false; }
  }
  const later = () => { if (!timer) timer = setTimeout(flush, 800); };
  N.flush = flush;
  // N.arcade：3 分钟冲分用的临时岛，什么都不往本机存，正式存档不受影响
  N.writeSave = function (s) { if (N.arcade) return; dirtyS = s; later(); };
  N.patch = function (key, fields) {
    const d = N.docs[key] || (N.docs[key] = {});
    Object.assign(d, fields);
    if (N.arcade) return;
    dirtyW = true; later();
  };
  N.presence = function () {};
  N.chat = function () {};
  N.exportAll = () => btoa(unescape(encodeURIComponent(JSON.stringify({ s: dirtyS || get(KS), w: N.docs }))));
  N.importAll = function (str) {
    const o = JSON.parse(decodeURIComponent(escape(atob(str.trim()))));
    if (!o || !o.s || !o.w) throw new Error('bad');
    put(KS, o.s); put(KW, o.w); dirtyS = null; dirtyW = false;
  };
  N.wipe = function () { dirtyS = null; dirtyW = false; mem = {}; try { localStorage.removeItem(KS); localStorage.removeItem(KW); } catch (e) {} };
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
})();
