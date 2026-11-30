/* ============================================================
 * BN AI 小幫手 — 工具規則知識庫（純前端搜尋，不連外部 API）
 * ------------------------------------------------------------
 * 資料來源：js/bn-ai-helper-kb.json（每筆 { id, category, q, keywords[], a }）。
 * 右下角浮動按鈕 #ai-helper-btn 由 index.html 直接寫死 DOM，本檔只負責
 * 綁定點擊、建立彈窗、抓知識庫、搜尋過濾與渲染，架構仿 bn-whatsnew-plugin.js
 * （彈窗骨架、關閉方式）與 bn-bg-library-plugin.js（搜尋框即時過濾）。
 * ============================================================ */
(function(){
  'use strict';
  if(window._bnAiHelper) return;

  var css = [
    '#bn-ai-modal{display:none;position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100075;align-items:center;justify-content:center;backdrop-filter:blur(3px)}',
    '#bn-ai-modal.show{display:flex}',
    '.bn-ai-box{background:#13161f;border:1px solid #252b3d;border-radius:14px;width:min(560px,92vw);max-height:82vh;display:flex;flex-direction:column;box-shadow:0 24px 70px rgba(0,0,0,.6);overflow:hidden;color:#e6e8ef;font-size:12px}',
    '.bn-ai-head{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid #252b3d;gap:10px}',
    '.bn-ai-head h3{margin:0;font-size:14px;font-weight:700;white-space:nowrap}',
    '.bn-ai-close{background:transparent;border:0;color:#8b949e;font-size:20px;cursor:pointer;line-height:1}',
    '.bn-ai-search-wrap{padding:10px 16px;border-bottom:1px solid #252b3d}',
    '.bn-ai-search{width:100%;box-sizing:border-box;background:#0d1117;border:1px solid #30363d;border-radius:8px;color:#e6edf3;padding:8px 10px;outline:none;font-size:13px}',
    '.bn-ai-search:focus{border-color:#1f6feb}',
    '.bn-ai-body{padding:6px 16px 14px;overflow:auto;min-height:0}',
    '.bn-ai-status{color:#8b949e;padding:14px 2px;font-size:12px}',
    '.bn-ai-item{padding:10px 0;border-bottom:1px solid #1c2333}',
    '.bn-ai-item:last-child{border-bottom:0}',
    '.bn-ai-cat{display:inline-block;font-size:10px;padding:1px 6px;border-radius:4px;background:#1c2333;color:#58a6ff;border:1px solid rgba(88,166,255,.4);margin-bottom:5px}',
    '.bn-ai-q{font-size:13px;font-weight:700;margin:0 0 5px;color:#e6e8ef}',
    '.bn-ai-a{margin:0;line-height:1.65;color:#c9d1d9;white-space:pre-wrap}',
    '@media(max-width:700px){.bn-ai-box{width:96vw;max-height:88vh}}'
  ].join('\n');
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var kb = null; /* null = 尚未載入；[] = 載入失敗或真的沒資料 */
  var modal = null;

  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }

  function matches(item, q){
    if(!q) return true;
    var hay = (item.q + ' ' + (item.keywords||[]).join(' ') + ' ' + item.a + ' ' + (item.category||'')).toLowerCase();
    return hay.indexOf(q) !== -1;
  }

  function renderItem(item){
    return '<div class="bn-ai-item">'+
      '<span class="bn-ai-cat">'+esc(item.category||'')+'</span>'+
      '<p class="bn-ai-q">'+esc(item.q)+'</p>'+
      '<p class="bn-ai-a">'+esc(item.a)+'</p>'+
    '</div>';
  }

  function renderList(){
    var body = modal.querySelector('[data-role="body"]');
    var input = modal.querySelector('[data-role="search"]');
    if(kb === null){ body.innerHTML = '<div class="bn-ai-status">正在載入知識庫…</div>'; return; }
    var q = String((input && input.value) || '').trim().toLowerCase();
    var list = kb.filter(function(item){ return matches(item, q); });
    if(!list.length){
      body.innerHTML = '<div class="bn-ai-status">'+(kb.length ? '找不到符合的規則，換個關鍵字試試？' : '知識庫載入失敗，請稍後再試。')+'</div>';
      return;
    }
    body.innerHTML = list.map(renderItem).join('');
  }

  function buildModal(){
    if(modal) return modal;
    modal = document.createElement('div');
    modal.id = 'bn-ai-modal';
    modal.innerHTML =
      '<div class="bn-ai-box">'+
        '<div class="bn-ai-head"><h3>🤖 AI 小幫手・工具規則</h3><button class="bn-ai-close" data-act="close" title="關閉">×</button></div>'+
        '<div class="bn-ai-search-wrap"><input class="bn-ai-search" type="search" data-role="search" placeholder="搜尋規則，例如：千分位、去背、禁用語、背景色、容量…"></div>'+
        '<div class="bn-ai-body" data-role="body"></div>'+
      '</div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', function(e){
      if(e.target === modal || (e.target.getAttribute && e.target.getAttribute('data-act') === 'close')) close();
    });
    modal.querySelector('[data-role="search"]').addEventListener('input', renderList);
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && modal.classList.contains('show')) close(); });
    return modal;
  }

  function load(){
    if(kb !== null) return Promise.resolve(kb);
    /* TP 的 fetch 只能用寫死的網址，不能用變數或加 ?t=（跟 bn-whatsnew-plugin.js 的 changelog.json 一致）。 */
    return fetch('js/bn-ai-helper-kb.json', {cache:'no-store'}).then(function(r){
      if(!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function(data){
      kb = Array.isArray(data) ? data : [];
      return kb;
    }).catch(function(err){
      console.warn('[bn-ai-helper] 知識庫載入失敗', err);
      kb = [];
      return kb;
    });
  }

  function open(){
    buildModal();
    modal.classList.add('show');
    var input = modal.querySelector('[data-role="search"]');
    input.value = '';
    renderList();
    load().then(renderList);
    setTimeout(function(){ input.focus(); }, 0);
  }
  function close(){
    if(!modal) return;
    modal.classList.remove('show');
  }

  function insertButton(){
    var b = document.getElementById('ai-helper-btn');
    if(!b || b.dataset.aiBound) return;
    b.dataset.aiBound = '1';
    b.addEventListener('click', open);
  }

  function init(){ insertButton(); }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window._bnAiHelper = { open: open, close: close, reload: function(){ kb = null; return load(); } };
})();
