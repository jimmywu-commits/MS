/*!
 * BN Editor Plugin v4
 * Logo 上傳 + 商品圖上傳（兩步驟視窗：選圖→排大小）+ 下載
 */
(function () {
  if (window.__BN_EDITOR_PLUGIN__) return;
  window.__BN_EDITOR_PLUGIN__ = true;

  var _bnEditorScriptNode=document.currentScript;
  var _bnEditorScriptBase=new URL('.',(_bnEditorScriptNode&&_bnEditorScriptNode.src)||new URL('js/bn-editor-plugin.js',document.baseURI).href).href;

  /* 版位 iframe 的量測值（畫布／背景區尺寸、背景色），由 layout-runtime 用 bn-layout-metrics 送來。
     TP 上讀不到 iframe 內容，一律用這份快取，不直接讀 iframe 的 document。 */
  window.addEventListener('message', function (e) {
    if (!e.data || e.data.type !== 'bn-layout-metrics') return;
    var frames = document.querySelectorAll('iframe');
    for (var i = 0; i < frames.length; i++) {
      if (frames[i].contentWindow === e.source) { frames[i]._bnMetrics = e.data; return; }
    }
  });
  function bnFrameMetrics(ifr) { return (ifr && ifr._bnMetrics) || null; }

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  ready(function () {

    /* ══ CSS ══ */
    var style = document.createElement('style');
    style.textContent = `
.bn-section{padding:4px 14px 10px}
.bn-drop{border:1.5px dashed var(--border,#30363d);border-radius:7px;padding:9px 10px;text-align:center;cursor:pointer;transition:border-color .15s,background .15s;color:var(--text3,#6e7681);font-size:11px;position:relative}
.bn-drop:hover,.bn-drop.drag{border-color:var(--accent,#1f6feb);background:rgba(31,111,235,.06);color:var(--accent,#1f6feb)}
.bn-drop input{position:absolute;inset:0;opacity:0;cursor:pointer;font-size:0}
.bn-prev{width:100%;margin-top:6px;border-radius:5px;border:1px solid var(--border,#30363d);display:none;object-fit:contain;max-height:60px;background:rgba(255,255,255,.05)}
.bn-prev.show{display:block}
.bn-clr{margin-top:4px;width:100%;background:transparent;border:1px solid var(--border,#30363d);border-radius:5px;color:var(--text2,#8b949e);font-size:11px;padding:3px;cursor:pointer;transition:.12s;display:none}
.bn-clr.show{display:block}
.bn-clr:hover{border-color:var(--red,#da3633);color:var(--red,#da3633)}
.bn-prod-list{margin-top:6px;display:flex;flex-direction:column;gap:4px}
.bn-prod-item{display:flex;align-items:center;gap:6px;background:var(--bg2,#1c2333);border-radius:5px;padding:4px 7px;font-size:11px;color:var(--text2,#8b949e)}
.bn-prod-item img{width:32px;height:32px;object-fit:contain;border-radius:3px;background:rgba(255,255,255,.05)}
.bn-prod-item span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bn-prod-item button{background:transparent;border:1px solid var(--border,#30363d);border-radius:4px;color:var(--text3,#6e7681);font-size:10px;padding:2px 6px;cursor:pointer}
.bn-prod-item button:hover{border-color:var(--accent,#1f6feb);color:var(--accent,#1f6feb)}
.bn-prod-item button.rm:hover{border-color:var(--red,#da3633);color:var(--red,#da3633)}
.bn-prod-move{display:flex;flex-direction:column;gap:2px;flex-shrink:0}
.bn-prod-move button{padding:1px 5px;font-size:10px;line-height:1.2}
#bn-prod-open-btn{display:block;width:100%;padding:8px;background:var(--bg2,#1c2333);border:1.5px dashed var(--border,#30363d);border-radius:7px;color:var(--text2,#8b949e);font-size:11px;cursor:pointer;text-align:center;transition:.15s;margin-bottom:2px}
#bn-prod-open-btn:hover{border-color:var(--accent,#1f6feb);color:var(--accent,#1f6feb)}
#bn-prod-open-btn:disabled:hover{border-color:var(--border,#30363d);color:var(--text2,#8b949e)}
#bn-char-open-btn{display:block;width:100%;padding:8px;background:var(--bg2,#1c2333);border:1.5px dashed #e2874a;border-radius:7px;color:#e2874a;font-size:11px;cursor:pointer;text-align:center;transition:.15s}
#bn-char-open-btn:hover{border-color:#e2874a;background:rgba(226,135,74,.08)}
#bn-char-open-btn.has-char{border-style:solid}
#bn-char2-open-btn{display:block;width:100%;padding:8px;background:var(--bg2,#1c2333);border:1.5px dashed #e2874a;border-radius:7px;color:#e2874a;font-size:11px;cursor:pointer;text-align:center;transition:.15s}
#bn-char2-open-btn:hover{border-color:#e2874a;background:rgba(226,135,74,.08)}
#bn-char2-open-btn.has-char{border-style:solid}
.bn-endorser-btns{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.bn-endorser-up{display:block;width:100%;padding:8px 4px;background:var(--bg2,#1c2333);border:1.5px dashed #a855f7;border-radius:7px;color:#c084fc;font-size:11px;cursor:pointer;text-align:center;transition:.15s}
.bn-endorser-up:hover{background:rgba(168,85,247,.08)}
.bn-endorser-up.has-img{border-style:solid}
.bn-prod-item.bn-endorser-item{border:1px solid rgba(168,85,247,.35)}
.bn-endorser-note-wrap{margin-top:8px;display:flex;flex-direction:column;gap:4px}
.bn-endorser-note-wrap label{display:flex;justify-content:space-between;gap:6px;font-size:11px;color:var(--text2,#8b949e)}
.bn-endorser-note-count{font-size:10px;color:var(--text3,#6e7681)}
.bn-endorser-note-count.over{color:var(--red,#da3633)}
.bn-endorser-note-wrap.over textarea,.bn-endorser-note-wrap.limit-flash textarea{border-color:var(--red,#da3633)!important;box-shadow:0 0 0 2px rgba(218,54,51,.25)}
.bn-endorser-note-wrap textarea{width:100%;box-sizing:border-box;resize:none;min-height:46px;padding:6px 8px;background:var(--bg2,#1c2333);border:1px solid var(--border,#30363d);border-radius:6px;color:var(--text,#e6edf3);font-size:12px;line-height:1.5;font-family:inherit}
.bn-endorser-note-wrap textarea:focus{outline:none;border-color:#a855f7}
.bn-endorser-note-color{display:flex;align-items:center;gap:6px;font-size:10px;color:var(--text3,#6e7681)}
.bn-endorser-note-color button{background:transparent;border:1px solid var(--border,#30363d);border-radius:4px;color:var(--text3,#6e7681);font-size:10px;padding:2px 7px;cursor:pointer}
.bn-endorser-note-color button.on{border-color:#a855f7;color:#c084fc}
.bn-endorser-note-color input[type=color]{width:26px;height:20px;padding:0;border:1px solid var(--border,#30363d);border-radius:4px;background:transparent;cursor:pointer}
.bn-endorser-hint{font-size:10px;color:var(--text3,#6e7681);margin-top:6px;line-height:1.5}
.bn-endorser-hint.on{color:#c084fc}
.bn-endorser-editing .hbn-plugin-modal [data-act="shadow"]{display:none!important}
#bn-download-bar{padding:10px 14px;border-top:1px solid var(--border,#30363d);flex-shrink:0}
.bn-dl-btn{display:block;width:100%;padding:9px;background:linear-gradient(135deg,#1d4ed8,#0d47a1);border:none;border-radius:7px;color:#fff;font-size:12px;font-weight:700;cursor:pointer;transition:opacity .12s}
.bn-ms-terms-line{display:flex;align-items:flex-start;gap:5px;margin:0 0 7px;color:var(--text3,#8b949e);font-size:10px;line-height:1.45}
.bn-ms-terms-line input{width:13px;height:13px;margin:1px 0 0;accent-color:#ee4d2d;flex:0 0 auto}
.bn-ms-terms-line label{cursor:pointer}.bn-ms-terms-line a{color:#60a5fa;text-decoration:underline;cursor:pointer}
.bn-dl-btn:disabled{opacity:.35;cursor:not-allowed;pointer-events:none}
.bn-dl-btn:hover{opacity:.88}
.bn-dl-btn:disabled{opacity:.35;cursor:not-allowed}
.bn-dl-progress{font-size:10px;color:var(--text3,#6e7681);text-align:center;margin-top:5px;min-height:14px}

/* ── 背景上傳 Modal ── */
#bn-bg-open-btn{display:block;width:100%;padding:8px;background:var(--bg2,#1c2333);border:1.5px dashed var(--border,#30363d);border-radius:7px;color:var(--text2,#8b949e);font-size:11px;cursor:pointer;text-align:center;transition:.15s;box-sizing:border-box}
#bn-bg-open-btn:hover{border-color:var(--accent,#1f6feb);color:var(--accent,#1f6feb)}
#bn-bg-modal{display:none;position:fixed;inset:0;background:rgba(0,0,0,.75);z-index:99999;align-items:center;justify-content:center;backdrop-filter:blur(4px)}
#bn-bg-modal.show{display:flex}
.bn-bg-modal-box{background:#13161f;border:1px solid #252b3d;border-radius:14px;width:min(720px,94vw);max-height:88vh;display:flex;flex-direction:column;box-shadow:0 24px 70px rgba(0,0,0,.6);overflow:hidden}
.bn-bg-pair-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.bn-bg-drop-card{border:1.5px dashed #252b3d;border-radius:12px;padding:14px;text-align:center;cursor:pointer;color:#687090;font-size:12px;position:relative;transition:.15s;min-height:190px;display:flex;flex-direction:column;justify-content:center;background:#0d1018}
.bn-bg-drop-card:hover,.bn-bg-drop-card.over{border-color:#4a90e2;background:rgba(74,144,226,.06);color:#4a90e2}
.bn-bg-drop-card input{position:absolute;inset:0;opacity:0;cursor:pointer;font-size:0}
.bn-bg-drop-card img{display:none;width:100%;height:120px;object-fit:contain;border-radius:8px;margin:8px 0;background:rgba(255,255,255,.04)}
.bn-bg-drop-card.has-img img{display:block}
.bn-bg-drop-title{font-size:14px;font-weight:700;color:#dde3f0;margin-bottom:4px}
.bn-bg-drop-desc{font-size:11px;line-height:1.6;color:#687090}
.bn-bg-drop-name{font-size:10px;color:#8b9dbf;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:4px}
.bn-bg-hint{font-size:12px;color:#8b9dbf;background:rgba(74,144,226,.08);border:1px solid rgba(74,144,226,.2);border-radius:10px;padding:9px 12px;margin-bottom:14px;line-height:1.7}
@media(max-width:640px){.bn-bg-pair-grid{grid-template-columns:1fr}.bn-bg-modal-box{width:94vw}}

/* ── 商品上傳 Modal ── */
#bn-prod-modal{display:none;position:fixed;inset:0;background:rgba(0,0,0,.75);z-index:99999;align-items:center;justify-content:center;backdrop-filter:blur(4px)}
#bn-prod-modal.show{display:flex}
.bn-modal-box{background:#13161f;border:1px solid #252b3d;border-radius:14px;width:min(520px,94vw);max-height:88vh;display:flex;flex-direction:column;box-shadow:0 24px 70px rgba(0,0,0,.6);overflow:hidden}
.bn-modal-head{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid #252b3d}
.bn-modal-head h3{font-size:14px;font-weight:700;color:#dde3f0;margin:0}
.bn-modal-close{background:transparent;border:none;color:#687090;font-size:20px;cursor:pointer;line-height:1;padding:0}
.bn-modal-close:hover{color:#dde3f0}
.bn-modal-body{flex:1;overflow-y:auto;padding:16px 18px}
.bn-modal-foot{padding:12px 18px;border-top:1px solid #252b3d;display:flex;gap:8px;justify-content:flex-end;align-items:center}
.bn-step-tabs{display:flex;gap:8px;margin-bottom:14px}
.bn-step-tab{padding:5px 14px;border-radius:20px;font-size:12px;font-weight:700;border:1px solid #252b3d;color:#687090;background:transparent;cursor:pointer}
.bn-step-tab.on{background:#1a1e2b;color:#4a90e2;border-color:#4a90e2}
.bn-modal-drop{border:1.5px dashed #252b3d;border-radius:10px;padding:18px;text-align:center;cursor:pointer;color:#687090;font-size:12px;position:relative;transition:.15s;margin-bottom:12px}
.bn-modal-drop:hover,.bn-modal-drop.over{border-color:#4a90e2;background:rgba(74,144,226,.06);color:#4a90e2}
.bn-modal-drop input{position:absolute;inset:0;opacity:0;cursor:pointer;font-size:0}
.bn-preview-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:8px}
.bn-preview-cell{position:relative;border:1.5px solid #252b3d;border-radius:10px;overflow:hidden;background:#0d1018;cursor:pointer;transition:.15s}
.bn-preview-cell.is-hero{border-color:#4a90e2;box-shadow:0 0 0 2px rgba(74,144,226,.2)}
.bn-preview-cell img{width:100%;height:88px;object-fit:contain;padding:6px;display:block}
.bn-preview-cell .pc-name{font-size:10px;color:#687090;padding:0 6px 6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:center}
.bn-preview-cell .pc-hero{position:absolute;top:5px;left:5px;background:#4a90e2;color:#fff;border-radius:999px;font-size:9px;font-weight:900;padding:2px 6px}
.bn-preview-cell .pc-rm{position:absolute;top:5px;right:5px;width:20px;height:20px;border-radius:50%;background:rgba(13,16,24,.85);border:1px solid rgba(255,255,255,.15);color:#fff;display:flex;align-items:center;justify-content:center;font-size:13px;cursor:pointer;z-index:2}
.bn-limit-msg{font-size:11px;text-align:center;padding:4px 0;color:#687090;margin-bottom:4px}
/* step2 rank */
.bn-rank-row{display:flex;gap:12px;align-items:flex-end;justify-content:center;min-height:140px;position:relative;padding:8px 0}
.bn-rank-card{display:flex;flex-direction:column;align-items:center;gap:6px;cursor:grab;user-select:none;position:relative;transition:opacity .15s}
.bn-rank-card.dragging{opacity:.4}
.bn-rank-img-wrap{display:flex;align-items:flex-end;justify-content:center;position:relative}
.bn-rank-img-wrap img{object-fit:contain;width:auto;display:block}
.bn-rank-arrow{background:rgba(255,255,255,.08);border:1px solid #252b3d;color:#687090;border-radius:50%;width:22px;height:22px;display:flex;align-items:center;justify-content:center;font-size:14px;cursor:pointer;position:absolute;bottom:2px;transition:.12s;z-index:2}
.bn-rank-arrow:hover{background:#1a1e2b;color:#4a90e2;border-color:#4a90e2}
.bn-rank-arrow.left-arr{left:-26px}
.bn-rank-arrow.right-arr{right:-26px}
.bn-rank-name{font-size:10px;color:#687090;max-width:90px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:center}
.bn-rank-tag{font-size:10px;font-weight:700;border-radius:999px;padding:2px 8px}
.bn-rank-tag.hero{background:#4a90e2;color:#fff}
.bn-rank-tag.left{background:#1a1e2b;color:#687090;border:1px solid #252b3d}
.bn-rank-tag.right{background:#1a1e2b;color:#687090;border:1px solid #252b3d}
.bn-rank-hint{font-size:11px;color:#687090;text-align:center;margin-top:6px}
.bn-drop-line{position:absolute;top:4px;bottom:4px;width:3px;background:#4a90e2;border-radius:3px;box-shadow:0 0 8px rgba(74,144,226,.7);pointer-events:none;display:none;z-index:10}
.bn-btn-skip{background:transparent;border:1px solid #252b3d;color:#687090;font-size:12px;padding:7px 14px;border-radius:7px;cursor:pointer;transition:.12s}
.bn-btn-skip:hover{border-color:#4a90e2;color:#4a90e2}
.bn-btn-confirm{background:linear-gradient(135deg,#1d4ed8,#0d47a1);border:none;color:#fff;font-size:12px;font-weight:700;padding:7px 18px;border-radius:7px;cursor:pointer;transition:opacity .12s}
.bn-btn-confirm:hover{opacity:.88}
.bn-btn-confirm:disabled{opacity:.35;cursor:not-allowed}
`;
    document.head.appendChild(style);

    /* ── 狀態 ── */
    /* logo 支援最多3張 */
    window._bnLogos = window._bnLogos || [];   /* [{id,src}] */
    window._bnLogoDataUrl = window._bnLogoDataUrl || null;  /* 向下相容：第一張 */
    /* SearchICON_LOGO 的可拖曳位置；下載暫存時會另轉成檔名鍵。 */
    window._bnLogoLayouts = window._bnLogoLayouts || {};
    var MAX_LOGOS = 3;
    window._bnProducts    = window._bnProducts    || [];
    /* 商品版位連動狀態：未記錄的版位預設為鎖定（全部連動），只有明確
       設成 false 的版位才是單獨編輯。這個 map 會由 bn-state-plugin 一起保存。 */
    window._bnProductLayoutLocks = window._bnProductLayoutLocks || {};
    var MAX_PROD = 3;
    /* 人物圖：現在最多可以上傳2張，各自可超出商品範圍/畫布。
       規則：0張人物 -> 商品最多顯示3張(原本三角排版全開)；
             1張人物 -> 商品最多顯示2張；
             2張人物 -> 商品完全不顯示。
       _bnCharacter = 人物1，_bnCharacter2 = 人物2，兩者結構完全一樣。 */
    window._bnCharacter = window._bnCharacter || null;  /* {id,src,ratio,name,layouts:{bnid:layout}} */
    window._bnCharacter2 = window._bnCharacter2 || null;
    /* 兩個人物都存在時，誰排在前面（'_bnCharacter' 或 '_bnCharacter2'）。
       只有兩個人物都存在時才有意義，這時候兩者一定緊鄰在一起、不會被商品
       插在中間（商品這時本來就完全不顯示，跟商品比前後沒有意義）。 */
    window._bnCharPairFirst = window._bnCharPairFirst || '_bnCharacter';
    /* 代言人：代言人照、簽名檔各最多 2 個欄位（結構同人物圖，另有 meta.rotate／baseSrc）。
       _bnEndorserPhoto/_bnEndorserPhoto2、_bnEndorserSign/_bnEndorserSign2 兩兩同結構，
       跟 _bnCharacter/_bnCharacter2 的作法一致。
       兩組代言人小字各有 {text,color,layouts:{bnid:layout}}，分別對應兩張照片。 */
    window._bnEndorserPhoto = window._bnEndorserPhoto || null;
    window._bnEndorserPhoto2 = window._bnEndorserPhoto2 || null;
    window._bnEndorserSign = window._bnEndorserSign || null;
    window._bnEndorserSign2 = window._bnEndorserSign2 || null;
    window._bnEndorserNote = window._bnEndorserNote || {text:'', color:'', layouts:{}};
    window._bnEndorserNote2 = window._bnEndorserNote2 || {text:'', color:'', layouts:{}};

    /* 曝光資源已移除一般人物圖上傳；保留舊訊息相容，但不計入新排版。 */
    function getCharacterCount(){ return 0; }
    function hasEndorserImage(){
      return !!(window._bnEndorserPhoto || window._bnEndorserPhoto2 || window._bnEndorserSign || window._bnEndorserSign2);
    }
    function getEndorserImageCount(){
      return (window._bnEndorserPhoto ? 1 : 0) + (window._bnEndorserPhoto2 ? 1 : 0);
    }
    /* 只有代言人照占品數；簽名檔不限制商品顯示件數。 */
    function productLimitActive(){
      return getEndorserImageCount() > 0;
    }
    /* 商品算 1 品、代言人照算 1.5 品，畫布合計上限 3.5 品；簽名檔、代言人小字不占品數。
       0 張代言人照 -> 商品最多 3 件（3.5-0=3.5，可放 3 件，剩 0.5 不夠放第 4 件）；
       1 張代言人照 -> 商品最多 2 件（3.5-1.5=2.0，剛好放 2 件）；
       2 張代言人照 -> 商品完全不顯示（3.5-3=0.5，連 1 件都放不下）。 */
    /* 目前已占用的品數：商品 1 品、代言人照 1.5 品；上限 3.5 品。上傳鈕依這個鎖定。 */
    var BN_TOTAL_BUDGET = 3.5;
    function usedProductBudget(){
      return (window._bnProducts || []).length + getEndorserImageCount() * 1.5;
    }
    function canAddProduct(){ return usedProductBudget() + 1 <= BN_TOTAL_BUDGET + 1e-9; }
    function canAddEndorserPhoto(){ return usedProductBudget() + 1.5 <= BN_TOTAL_BUDGET + 1e-9; }
    function getMaxProductsVisible(){
      var n = getEndorserImageCount();
      if(n <= 0) return 3;
      if(n === 1) return 2;
      return 0;
    }

    /* ── 工具 ── */
    function readFile(file){ return new Promise(function(res,rej){var r=new FileReader();r.onload=function(e){res(e.target.result);};r.onerror=rej;r.readAsDataURL(file);}); }
    function loadImg(src){ return new Promise(function(res,rej){var i=new Image();i.onload=function(){res(i);};i.onerror=rej;i.src=src;}); }
    /* 動態載入 script 只做一次：避免使用者快速連點（例如連按兩次「編輯Logo」）
       在第一支 script 還沒 onload 完成前，window.BNLogoMenu/HBNProductEditorPlugin
       都還是 undefined，導致同一個 <script src> 被插入兩次、整支檔案的初始化邏輯
       （事件綁定等）跟著執行兩次。用一個 pending Promise 快取住同一個 src 的載入狀態。 */
    var _bnScriptLoadPromises = {};
    function loadScriptOnce(src){
      if(_bnScriptLoadPromises[src]) return _bnScriptLoadPromises[src];
      var p = new Promise(function(resolve, reject){
        var s = document.createElement('script');
        s.src = src;
        s.onload = function(){ resolve(); };
        s.onerror = function(){ delete _bnScriptLoadPromises[src]; reject(new Error('load failed: '+src)); };
        document.head.appendChild(s);
      });
      _bnScriptLoadPromises[src] = p;
      return p;
    }
    function sampleCorner(d,w,h){function px(x,y){var i=(y*w+x)*4;return{r:d[i],g:d[i+1],b:d[i+2],a:d[i+3]};}var c=[px(0,0),px(w-1,0),px(0,h-1),px(w-1,h-1)].filter(function(p){return p.a>200;});if(!c.length)return{r:255,g:255,b:255};var r=0,g=0,b=0;c.forEach(function(p){r+=p.r;g+=p.g;b+=p.b;});return{r:r/c.length,g:g/c.length,b:b/c.length};}
    function autoTrim(img){var max=1200,sc=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));var w=Math.max(1,Math.round(img.naturalWidth*sc)),h=Math.max(1,Math.round(img.naturalHeight*sc));var c=document.createElement('canvas');c.width=w;c.height=h;var ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,w,h);var id=ctx.getImageData(0,0,w,h),d=id.data,bg=sampleCorner(d,w,h);var x0=w,y0=h,x1=-1,y1=-1;for(var y=0;y<h;y++)for(var x=0;x<w;x++){var i=(y*w+x)*4,a=d[i+3];if(a>18&&(a<245||Math.abs(d[i]-bg.r)+Math.abs(d[i+1]-bg.g)+Math.abs(d[i+2]-bg.b)>46)&&!(d[i]>246&&d[i+1]>246&&d[i+2]>246)){if(x<x0)x0=x;if(y<y0)y0=y;if(x>x1)x1=x;if(y>y1)y1=y;}}if(x1<0)return{src:img.src,ratio:img.naturalWidth/img.naturalHeight};var pad=Math.round(Math.max(w,h)*.015);x0=Math.max(0,x0-pad);y0=Math.max(0,y0-pad);x1=Math.min(w-1,x1+pad);y1=Math.min(h-1,y1+pad);var tw=x1-x0+1,th=y1-y0+1;var o=document.createElement('canvas');o.width=tw;o.height=th;o.getContext('2d').drawImage(c,x0,y0,tw,th,0,0,tw,th);return{src:o.toDataURL('image/png'),ratio:tw/th};}

    /* ── 廣播 ── */
    var _bnNoShadowVariantCache = new WeakMap();
    var _bnNoShadowFrameQueue = new WeakMap();
    /* 只看版位檔名（不含 ?bnhash= 等參數；參數裡可能帶著別的版位名稱）＋版位標題 */
    function templateFrameName(frame){
      var source = String(frame && (frame.getAttribute('src') || frame.src) || '').split(/[?#]/)[0];
      source = source.split('/').pop() || '';
      try{ source = decodeURIComponent(source); }catch(_){}
      var block = frame && frame.closest ? frame.closest('.preview-block') : null;
      var title = block && block.querySelector('.pname') ? block.querySelector('.pname').textContent : '';
      return source.replace(/\.html$/i, '') + ' ' + title;
    }
    function findProductForAsset(msg){
      var products = window._bnProducts || [];
      for(var i=0;i<products.length;i++){
        if(String(products[i].id) === String(msg && msg.id)) return products[i];
      }
      return null;
    }
    /* 固定角度的版位從商品原圖產生 0° 的無影版本。 */
    function buildFixedAngleVariant(product, baseSrc, ratio){
      if(!baseSrc) return Promise.resolve(null);
      var cached = product && _bnNoShadowVariantCache.get(product);
      if(cached && cached.baseSrc === baseSrc) return cached.promise;
      var entry = {baseSrc:baseSrc};
      entry.promise = Promise.resolve(window._bnGroundShadow ? null :
        loadScriptOnce('js/bn-shadow-plugin.js?v=20261223-manualcolor')).then(function(){
        var draft = {src:baseSrc, baseSrc:baseSrc, ratio:ratio, meta:{rotate:0, baseSrc:baseSrc}};
        return window._bnGroundShadow.applyToProduct(draft, {enabled:false}).then(function(){
          return {src:draft.src, ratio:draft.ratio, productRect:draft.meta.productRect,
            rotate:0, baseSrc:baseSrc};
        });
      }).catch(function(error){
        if(product && _bnNoShadowVariantCache.get(product) === entry) _bnNoShadowVariantCache.delete(product);
        throw error;
      });
      if(product) _bnNoShadowVariantCache.set(product, entry);
      return entry.promise;
    }
    function readPlainProductSource(baseSrc){
      if(!baseSrc) return Promise.resolve(null);
      return new Promise(function(resolve){
        var img = new Image();
        img.onload = function(){
          var w = img.naturalWidth, h = img.naturalHeight;
          resolve(w && h ? {src:baseSrc, ratio:w / h, productRect:{x:0,y:0,w:w,h:h},
            rotate:0, baseSrc:baseSrc} : null);
        };
        img.onerror = function(){ resolve(null); };
        img.src = baseSrc;
      });
    }
    function postFrameMessage(frame, msg){
      try{
        if(!frame || !frame.contentWindow) return false;
        frame.contentWindow.postMessage(msg, '*');
        return true;
      }catch(_){ return false; }
    }
    function enqueueNoShadowFrameMessage(frame, task){
      var previous = _bnNoShadowFrameQueue.get(frame) || Promise.resolve();
      var next = previous.catch(function(){}).then(task);
      _bnNoShadowFrameQueue.set(frame, next);
      next.then(function(){
        if(_bnNoShadowFrameQueue.get(frame) === next) _bnNoShadowFrameQueue.delete(frame);
      }, function(){
        if(_bnNoShadowFrameQueue.get(frame) === next) _bnNoShadowFrameQueue.delete(frame);
      });
      return next;
    }
    function waitForNoShadowFrameMessages(frame){
      return _bnNoShadowFrameQueue.get(frame) || Promise.resolve();
    }
    function sendFrameMessage(frame, msg){
      if(!frame || !frame.contentWindow) return Promise.resolve(false);
      var templateName = templateFrameName(frame);
      var searchProduct = /searchicon_product/i.test(templateName);
      var noShadowFrame = searchProduct || /campaign_card|首頁logo牆/i.test(templateName);
      var productAssetMessage = msg && (msg.type === 'bn-product-add' || msg.type === 'bn-product-update-image');
      var orderedMessage = msg && (msg.type === 'bn-product-remove' || msg.type === 'bn-product-zorder');
      if(!noShadowFrame || (!productAssetMessage && !orderedMessage)){
        postFrameMessage(frame, msg);
        return Promise.resolve(true);
      }
      if(orderedMessage){
        return enqueueNoShadowFrameMessage(frame, function(){ postFrameMessage(frame, msg); return true; });
      }
      return enqueueNoShadowFrameMessage(frame, function(){
        var product = findProductForAsset(msg);
        var meta = product && product.meta || {};
        var baseSrc = msg.baseSrc || (product && product.baseSrc) || meta.baseSrc;
        if(searchProduct && !baseSrc && product && !(meta.groundShadow && meta.groundShadow.enabled)
            && !(Number(msg.rotate == null ? meta.rotate : msg.rotate) || 0)){
          baseSrc = msg.src;
        }
        return buildFixedAngleVariant(product, baseSrc, msg.ratio).catch(function(error){
          if(searchProduct) return readPlainProductSource(baseSrc);
          console.warn('[bn-editor] 固定角度商品圖產生失敗，暫時保留原圖', error);
          return null;
        }).then(function(asset){
          if(!asset){
            if(!searchProduct) postFrameMessage(frame, msg);
            return false;
          }
          var outgoing = Object.assign({}, msg, {
            src:asset.src, ratio:asset.ratio, productRect:asset.productRect,
            rotate:asset.rotate, rotationBaked:true, baseSrc:asset.baseSrc, shadowFree:true
          });
          postFrameMessage(frame, outgoing);
          if(msg.type === 'bn-product-add' && msg.preserveExistingLayout === true){
            postFrameMessage(frame, {
              type:'bn-product-update-image', id:outgoing.id, src:outgoing.src,
              ratio:outgoing.ratio, productRect:outgoing.productRect, rotate:outgoing.rotate,
              rotationBaked:true, preserveFrame:true, shadowFree:true
            });
          }
          return true;
        });
      });
    }
    /* MS／等級外掛換影子色也必須走版型專用的無影、固定角度佇列，
       只更新圖片，不 remove/add 商品，保留使用者調好的框。 */
    function updateProductImageInPlace(product){
      if(!product || !product.id) return Promise.resolve(false);
      var meta = product.meta || {};
      var msg = {type:'bn-product-update-image', id:product.id, src:product.src,
        baseSrc:product.baseSrc || meta.baseSrc, ratio:product.ratio,
        preserveFrame:true, keepScale:true, rotate:Number(meta.rotate) || 0,
        productRect:meta.productRect};
      var jobs = Array.prototype.map.call(document.querySelectorAll('.preview-block iframe'), function(frame){
        return sendFrameMessage(frame, msg);
      });
      return Promise.all(jobs).then(function(results){ return results.some(function(sent){ return sent; }); });
    }
    function broadcast(msg){
      document.querySelectorAll('.preview-block iframe').forEach(function(f){ sendFrameMessage(f,msg); });
    }
    function broadcastTo(id,msg){
      var f = document.getElementById('iframe-'+id);
      if(f) sendFrameMessage(f,msg);
    }
    function requestProductLayouts(){ broadcast({type:'bn-product-layout-request'}); }
    function getIframeLayoutId(frame){
      try{
        var id = new URLSearchParams(String(frame.src || '').split('?')[1] || '').get('bnid');
        return id ? String(id) : '';
      }catch(_){ return ''; }
    }
    /* 快照只讀每張畫板的現有位置，不是新的拖曳操作。記錄進行中的快照，
       也保護尚未更新 runtime 的 iframe：它回傳的舊格式不能再觸發跨版位連動。 */
    var _layoutSnapshotRequests = {};
    function isLayoutSnapshotUpdate(data){
      return !!(data && data.snapshotOnly) || Object.keys(_layoutSnapshotRequests).length > 0;
    }
    /* 兩種下載共用：輸出前向每個 iframe 取回最後一刻的商品、人物與
       SearchICON_LOGO 位置。complete 回覆逾時時，仍保留既有即時資料繼續。 */
    function syncLayoutSnapshot(timeoutMs){
      return new Promise(function(resolve){
        var requestId = 'layout_'+Date.now()+'_'+Math.random().toString(36).slice(2);
        var pending = {};
        document.querySelectorAll('.preview-block iframe').forEach(function(frame){
          var id = getIframeLayoutId(frame);
          if(id) pending[id] = true;
        });
        var settled = false;
        var timer = null;
        function finish(){
          if(settled) return;
          settled = true;
          if(timer) clearTimeout(timer);
          window.removeEventListener('message', onComplete);
          delete _layoutSnapshotRequests[requestId];
          resolve();
        }
        function onComplete(ev){
          var data = ev.data || {};
          if(data.type !== 'bn-layout-snapshot-complete' || data.requestId !== requestId) return;
          if(data.bnid) delete pending[String(data.bnid)];
          if(!Object.keys(pending).length) finish();
        }
        if(!Object.keys(pending).length){ finish(); return; }
        _layoutSnapshotRequests[requestId] = true;
        window.addEventListener('message', onComplete);
        timer = setTimeout(finish, Math.max(300, Number(timeoutMs) || 900));
        broadcast({type:'bn-layout-snapshot-request', requestId:requestId});
      });
    }
    function markStateDirty(){ try{ document.dispatchEvent(new CustomEvent('bn-state-dirty')); }catch(_){ } }

    /* 商品版位連動：所有已啟用版位共用商品框的百分比座標；單一版位解鎖後，
       該版位仍保留自己的 layouts[id]，不再接收其他版位的更新。 */
    function normalizePairName(name){
      return String(name || '')
        .replace(/\.html$/i, '')
        .replace(/#U65b9|#U6a6b/gi, '')
        .replace(/[方橫横]/g, '')
        .replace(/(square|vertical|portrait|horizontal|landscape)/gi, '')
        .replace(/[\s_\-()（）]+/g, '')
        .toLowerCase();
    }
    function getLayoutById(id){
      if(typeof window.loadLayouts !== 'function') return null;
      var layouts = window.loadLayouts() || [];
      return layouts.find(function(l){ return String(l.id) === String(id); }) || null;
    }
    /* 2026-12-14：LOGO 滾輪縮放／拖曳連動分群——首頁LOGO牆／Campaign Card
       一群，只互相連動；其他版位另一群，彼此連動但不跟前面那群混在一起。 */
    function logoZoomSyncGroup(id){
      var layout = getLayoutById(id) || {};
      var name = String(layout.file || layout.name || '');
      return /首頁logo牆|campaign[ _-]*card|ar_logo/i.test(name) ? 'homewall-campaign' : 'general';
    }
    function productLayoutSyncEligible(id){
      var layout = getLayoutById(id) || {};
      var name = String(layout.file || layout.name || '');
      /* 首頁 LOGO 牆、SearchICON_PRODUCT、Campaign Card 不加入跨版位商品位置連動。 */
      return !/首頁logo牆/i.test(name) && !/searchicon_product/i.test(name) && !/campaign[ _-]*card/i.test(name);
    }
    function productLayoutIsLocked(id){
      return !window._bnProductLayoutLocks || window._bnProductLayoutLocks[String(id)] !== false;
    }
    /* 同一個版位的方／橫（無 LOGO）變體（例如 HBN_橫式LOGO 與 HBN_方式LOGO）：
       畫面一次只會出現其中一種，之後校稿可能換成另一種，所以這組一定要同步，
       不受畫布右上角「解除連動」影響（解除連動只切斷跟其他版位的連動）。 */
    function productLayoutFamily(id){
      var l = getLayoutById(id) || {};
      var n = String(l.file || l.name || '').replace(/^.*[\\/]/, '').replace(/\.html$/i, '').toLowerCase();
      /* 活動總覽跟 HBN 是同一個版位（畫布、商品範圍、LOGO 範圍都一樣），視為同一組一定連動 */
      return n.replace(/活動總覽/g, 'hbn').replace(/logo/g, '').replace(/方式|橫式|無|方|橫/g, '').replace(/[\s_\-()（）]+/g, '');
    }
    function productLayoutPairIds(id){
      var fam = productLayoutFamily(id);
      if(!fam) return [];
      return getProductSyncLayoutIds().filter(function(tid){
        return String(tid) !== String(id) && productLayoutFamily(tid) === fam;
      });
    }
    /* sourceId 改了之後，targetId 要不要跟著：兩邊都連動中，或是同一個版位的方／橫變體 */
    function productLayoutShouldFollow(sourceId, targetId){
      if(String(sourceId) === String(targetId)) return false;
      if(productLayoutIsLocked(sourceId) && productLayoutIsLocked(targetId)) return true;
      return productLayoutPairIds(sourceId).indexOf(String(targetId)) >= 0;
    }
    /* 切換到另一個方／橫版位時，該版位若還沒有自己的位置紀錄，沿用同組版位已排好的位置，
       避免新 iframe 用預設排列算出一份新位置覆蓋掉（看起來像商品被重置）。 */
    var _bnFamLastEdited = {};
    function productLayoutsWithFamily(p, targetId){
      var src = p && p.layouts;
      if(!src) return src || null;
      var tid = String(targetId);
      /* 這個版位已有自己的位置紀錄（例如重新整理後從暫存還原）就以它為準，不要被同組版位蓋掉 */
      var _fileOf = function(x){ var o = getLayoutById(x) || {}; return String(o.file || o.name || '').replace(/^.*[\\/]/, ''); };
      var _isOv = /^活動總覽/.test(_fileOf(tid));
      var sibs = productLayoutPairIds(tid).filter(function(x){ return !!src[x]; });
      if(_isOv){
        /* 活動總覽永遠以 HBN 為準 */
        var hb = sibs.filter(function(x){ return !/^活動總覽/.test(_fileOf(x)); });
        if(hb.length) sibs = hb; else if(src[tid]) return src;
      } else if(src[tid]){
        /* 重新整理後（這次還沒編輯過同組版位）：以自己存的位置為準。
           同組版位（例如 DD Card 方／橫／無 LOGO）這次有編輯過、再切換過來：沿用最後編輯的那個版位的位置。 */
        var _lastE = _bnFamLastEdited[productLayoutFamily(tid)];
        if(!_lastE || String(_lastE) === tid || !src[_lastE]) return src;
      }
      if(!sibs.length) return src;
      var last = _bnFamLastEdited[productLayoutFamily(tid)];
      var sib = (last && sibs.indexOf(String(last)) >= 0) ? String(last) : sibs[0];
      var out = {};
      Object.keys(src).forEach(function(k){ out[k] = src[k]; });
      out[tid] = productLayoutWithPercent(src[sib], sib);
      return out;
    }
    /* 點選畫布物件後鎖住整頁滾輪（避免縮放時頁面跟著捲）；點畫布外任何地方取消選取才能再捲。 */
    var _bnCanvasSelSrc = null;
    window.addEventListener('message', function(ev){
      var d = ev.data;
      if(!d || d.type !== 'bn-canvas-selection') return;
      if(d.selected) _bnCanvasSelSrc = ev.source;
      else if(_bnCanvasSelSrc === ev.source) _bnCanvasSelSrc = null;
    });
    document.addEventListener('wheel', function(e){
      if(!_bnCanvasSelSrc) return;
      e.preventDefault();
      try{ _bnCanvasSelSrc.postMessage({type:'bn-canvas-wheel', deltaY:e.deltaY}, '*'); }catch(_){}
    }, {capture:true, passive:false});
    document.addEventListener('pointerdown', function(){
      if(!_bnCanvasSelSrc) return;
      _bnCanvasSelSrc = null;
      document.querySelectorAll('iframe').forEach(function(f){
        try{ f.contentWindow.postMessage({type:'bn-canvas-deselect'}, '*'); }catch(_){}
      });
    }, true);
    function productLayoutClone(layout){
      try{ return JSON.parse(JSON.stringify(layout || {})); }
      catch(_){ return {}; }
    }
    function getLayoutCanvasSize(id){
      var l = getLayoutById(id) || {};
      var w = Number(l.w || l.width || 0);
      var h = Number(l.h || l.height || 0);
      return {w:w > 0 ? w : 0, h:h > 0 ? h : 0};
    }
    function productLayoutWithPercent(layout, sourceBnid){
      var out = productLayoutClone(layout);
      var size = getLayoutCanvasSize(sourceBnid);
      /* 新版 iframe 已直接傳百分比；舊版暫存／舊 iframe 沒有時才用版位尺寸補算。 */
      if(out.leftPct === undefined && size.w > 0 && isFinite(Number(out.left))) out.leftPct = Number(out.left) / size.w;
      if(out.topPct === undefined && size.h > 0 && isFinite(Number(out.top))) out.topPct = Number(out.top) / size.h;
      if(out.widthPct === undefined && size.w > 0 && isFinite(Number(out.width))) out.widthPct = Number(out.width) / size.w;
      if(out.heightPct === undefined && size.h > 0 && isFinite(Number(out.height))) out.heightPct = Number(out.height) / size.h;
      return out;
    }
    function productLayoutForTarget(layout, sourceBnid, targetBnid){
      var out = productLayoutWithPercent(layout, sourceBnid);
      var targetSize = getLayoutCanvasSize(targetBnid);
      /* 同時保存目標版位的 px 值與共用百分比：runtime 會優先用百分比，
         之後的暫存／下載若只讀 px 也不會拿到來源版位的錯誤尺寸。 */
      if(targetSize.w > 0 && isFinite(Number(out.leftPct))) out.left = Number(out.leftPct) * targetSize.w;
      if(targetSize.h > 0 && isFinite(Number(out.topPct))) out.top = Number(out.topPct) * targetSize.h;
      if(targetSize.w > 0 && isFinite(Number(out.widthPct))) out.width = Number(out.widthPct) * targetSize.w;
      if(targetSize.h > 0 && isFinite(Number(out.heightPct))) out.height = Number(out.heightPct) * targetSize.h;
      return out;
    }
    function getProductSyncLayoutIds(){
      if(typeof window.loadLayouts !== 'function') return [];
      return (window.loadLayouts() || []).filter(function(l){
        return l && l.id !== undefined && l.id !== null && l.enabled !== false
          && productLayoutSyncEligible(l.id);
      }).map(function(l){ return String(l.id); });
    }
    function findLockedProductLayout(product, exceptBnid){
      if(!product || !product.layouts) return null;
      var ids = getProductSyncLayoutIds();
      for(var i=0;i<ids.length;i++){
        var id = ids[i];
        if(String(id) === String(exceptBnid) || !productLayoutIsLocked(id)) continue;
        if(product.layouts[id]) return {id:id, layout:product.layouts[id]};
      }
      return null;
    }
    function syncProductLayoutToLinkedLayouts(product, sourceBnid, layout){
      if(!product || !layout || !productLayoutSyncEligible(sourceBnid)) return;
      if(!product.layouts) product.layouts = {};
      var ids = getProductSyncLayoutIds();
      ids.forEach(function(tid){
        if(!productLayoutShouldFollow(sourceBnid, tid)) return;
        var cloned = productLayoutForTarget(layout, sourceBnid, tid);
        product.layouts[tid] = cloned;
        broadcastTo(tid, {type:'bn-product-layout-apply', id:product.id, layout:cloned});
      });
    }
    /* 舊函式名稱保留，避免其他既有流程引用時失效；商品現在改為全部鎖定版位連動。 */
    function syncProductLayoutToPairs(product, sourceBnid, layout){
      syncProductLayoutToLinkedLayouts(product, sourceBnid, layout);
    }
    function setProductLayoutLock(id, locked){
      var key = String(id);
      if(!window._bnProductLayoutLocks) window._bnProductLayoutLocks = {};
      window._bnProductLayoutLocks[key] = locked !== false;
      if(window._bnProductLayoutLocks[key]){
        /* 重新鎖定時，優先把目前共同鎖定群組的狀態套回這一張；若尚未有
           可參考版位，就保留它現有位置，之後會跟著共同編輯。 */
        (window._bnProducts || []).forEach(function(product){
          if(!product) return;
          if(!product.layouts) product.layouts = {};
          var ref = findLockedProductLayout(product, key);
          var sourceId = ref ? ref.id : key;
          var sourceLayout = ref ? ref.layout : product.layouts[key];
          if(!sourceLayout) return;
          var cloned = productLayoutForTarget(sourceLayout, sourceId, key);
          product.layouts[key] = cloned;
          broadcastTo(key, {type:'bn-product-layout-apply', id:product.id, layout:cloned});
        });
        ['_bnCharacter','_bnCharacter2','_bnEndorserPhoto','_bnEndorserPhoto2','_bnEndorserSign','_bnEndorserSign2'].forEach(function(slotKey){
          var slot=window[slotKey];if(!slot)return;
          if(!slot.layouts)slot.layouts={};
          var ref=findLockedProductLayout(slot,key);
          var sourceId=ref?ref.id:key,layout=ref?ref.layout:slot.layouts[key];
          if(!layout)return;
          var cloned=productLayoutForTarget(layout,sourceId,key);slot.layouts[key]=cloned;
          broadcastTo(key,{type:'bn-character-layout-apply',id:slot.id,layout:cloned});
        });
        /* 代言人小字也一起從該跟的指標版位拿位置 */
        [1,2].forEach(function(index){
          var lockNote=endorserNoteState(index);
          if(lockNote&&lockNote.layouts&&lockNote.text){
            var noteRef=findLockedProductLayout(lockNote,key);
            if(noteRef){
              var noteCloned=JSON.parse(JSON.stringify(noteRef.layout));lockNote.layouts[key]=noteCloned;
              broadcastTo(key,{type:'bn-endorser-note-layout-apply',noteIndex:index,layout:noteCloned});
            }
          }
        });
      }
      if(typeof window._bnRefreshProductLayoutLockUI === 'function'){
        window._bnRefreshProductLayoutLockUI();
      }
      markStateDirty();
    }
    window._bnIsProductLayoutLocked = productLayoutIsLocked;
    window._bnSetProductLayoutLock = setProductLayoutLock;
    /* 人物1、人物2共用畫布右上角的鎖鏈；只同步已鎖定且允許連動的版位。 */
    function syncCharacterLayoutToPairs(slotKey, sourceBnid, layout){
      var slot = window[slotKey];
      if(!slot || !layout || !productLayoutSyncEligible(sourceBnid)) return;
      var pairIds = getProductSyncLayoutIds();
      if(!pairIds.length) return;
      if(!slot.layouts) slot.layouts = {};
      pairIds.forEach(function(tid){
        if(!productLayoutShouldFollow(sourceBnid, tid))return;
        var cloned = productLayoutForTarget(layout,sourceBnid,tid);
        slot.layouts[tid] = cloned;
        broadcastTo(tid, {type:'bn-character-layout-apply', id:slot.id, layout:cloned});
      });
    }

    /* ── 代言人連動：HBN 是主要指標、LPBN 是第二指標，其他版位自動配合 ──
       - 改 HBN：全部鎖定版位跟著（LPBN 那組在 LPBN 自己調過之前也跟 HBN）。
       - 改 LPBN：LPBN 那組跟著（寬高比 < 3.2 比 HBN 方的版位：FB_POST、ddcard、IG、Coin、SBA_APP…），
         之後再改 HBN 不會蓋掉 LPBN 那組；換一張代言人照才重新全部跟 HBN。
       - 改其他版位：只動自己和同尺寸的方／橫版。 */
    function endorserLayoutFile(id){
      var l = getLayoutById(id) || {};
      return String(l.file || l.name || '');
    }
    function endorserMasterOf(id){
      var n = endorserLayoutFile(id);
      if(/^hbn_/i.test(n)) return 'hbn';
      if(/^lpbn_/i.test(n)) return 'lpbn';
      return '';
    }
    /* 只有這些版位會放代言人（同 layout-runtime 的 _bnEndorserTemplate） */
    function endorserLayoutSupported(id){
      return /^(?:ddcard|ig|hbn_|lpbn_|coin_pagebn|fb_post|scbn|活動總覽|sba_|ams\s*bn-)/i
        .test(endorserLayoutFile(id).replace(/^.*[\\/]/, ''));
    }
    /* 2026-12-15：改成跟商品圖一樣的扁平規則——任何一個已鎖定版位改了，
       全部已鎖定、且支援代言人欄位的版位都跟著改，不再限定只有 HBN／LPBN
       兩個「指標」版位才會往外連動、其他版位只連動自己的方／橫配對。 */
    function endorserSyncTargets(sourceBnid){
      var src = String(sourceBnid);
      return getProductSyncLayoutIds().filter(function(id){
        return String(id) !== src && productLayoutShouldFollow(src, id) && endorserLayoutSupported(id);
      });
    }
    function syncEndorserSlotLayout(slotKey, sourceBnid, layout){
      var slot = window[slotKey];
      if(!slot || !layout || !productLayoutSyncEligible(sourceBnid)) return;
      if(!slot.layouts) slot.layouts = {};
      endorserSyncTargets(sourceBnid).forEach(function(tid){
        var cloned = productLayoutForTarget(layout, sourceBnid, tid);
        slot.layouts[tid] = cloned;
        broadcastTo(tid, {type:'bn-character-layout-apply', id:slot.id, layout:cloned});
      });
    }
    /* 舊版暫存（代言人照沒有 efr）：HBN／LPBN 的 iframe 就緒時請它用新規則重新回報一次，
       其他版位就會照新規則自動配合，不用人工重調。 */
    function endorserMigrationSourceId(){
      /* 只讓一個指標版位負責轉換：有載入的 HBN 優先（照版位清單順序），沒有才用 LPBN */
      var ids = getProductSyncLayoutIds().filter(function(id){
        return productLayoutIsLocked(id) && document.getElementById('iframe-' + id);
      });
      var hbn = ids.filter(function(id){ return endorserMasterOf(id) === 'hbn'; });
      if(hbn.length) return String(hbn[0]);
      var lpbn = ids.filter(function(id){ return endorserMasterOf(id) === 'lpbn'; });
      return lpbn.length ? String(lpbn[0]) : '';
    }
    function requestEndorserMigrationIfNeeded(id){
      var photo = window._bnEndorserPhoto;
      if(!photo || !photo.layouts || !endorserMasterOf(id) || !productLayoutIsLocked(id)) return;
      var own = photo.layouts[String(id)];
      if(!own || own.efr) return;
      if(endorserMigrationSourceId() !== String(id)) return;
      broadcastTo(id, {type:'bn-endorser-repost'});
    }
    /* 延遲載入的 BN 要跟商品圖一樣，建立 iframe 時就先取得已編輯的
       代言人大小／位置，不能因為當時還沒有畫出就回到預設值。 */
    function hydrateEndorserLayoutForReadyFrame(id){
      var key=String(id||'');
      if(!key||!endorserLayoutSupported(key)||!productLayoutIsLocked(key))return false;
      var changed=false;
      ENDORSER_SLOTS.forEach(function(slotKey){
        var slot=window[slotKey];if(!slot)return;
        if(!slot.layouts)slot.layouts={};
        if(slot.layouts[key])return;
        var ref=findLockedProductLayout(slot,key);
        if(!ref||!ref.layout)return;
        slot.layouts[key]=productLayoutForTarget(ref.layout,ref.id,key);
        changed=true;
      });
      [1,2].forEach(function(index){
        var note=endorserNoteState(index);
        if(note&&note.text){
          if(!note.layouts)note.layouts={};
          if(!note.layouts[key]){
            var noteRef=findLockedProductLayout(note,key);
            if(noteRef&&noteRef.layout){
              note.layouts[key]=productLayoutClone(noteRef.layout);
              changed=true;
            }
          }
        }
      });
      if(changed)markStateDirty();
      return changed;
    }

    /* 單張 LOGO 依編輯器確認的方向切換。多張 LOGO 使用能並排的橫版。 */
    var _bnLogoLayoutSelectSeq = 0;
    function applyLogoLayoutVariant(mode, confirmedInEditor){
      if(!mode) return false;
      var changed;
      if(typeof window.bnAutoSelectLogoVariant === 'function'){
        /* BODA 由等級外掛維護已勾選的版位。 */
        changed = !!window.bnAutoSelectLogoVariant(mode, true, confirmedInEditor === true);
      }else if(typeof window.bnSyncStandaloneLogoLayouts === 'function'){
        changed = window.bnSyncStandaloneLogoLayouts(mode);
      }else{
        return false;
      }
      if(changed) markStateDirty();
      return changed;
    }
    function currentLogoLayoutVariant(){
      var logos = window._bnLogos || [];
      if(!logos.length) return 'none';
      if(logos.length > 1) return 'horizontal';
      var logo = logos[0];
      if(!logo) return '';
      if(logo.shape === 'square' || logo.shape === 'horizontal') return logo.shape;
      return Number(logo.ratio) > 0 ? logoShapeOf(logo.ratio) : '';
    }
    window._bnGetLogoLayoutVariant = currentLogoLayoutVariant;

    function syncLogoLayoutSelection(confirmedInEditor){
      var seq = ++_bnLogoLayoutSelectSeq;
      var manualRevision = Number(window._bnLogoLayoutManualRevision) || 0;
      var mode = currentLogoLayoutVariant();
      if(mode) return Promise.resolve(applyLogoLayoutVariant(mode, confirmedInEditor));

      var logo = (window._bnLogos || [])[0];
      if(!logo) return Promise.resolve(false);
      function applyRatio(ratio){
        if(seq !== _bnLogoLayoutSelectSeq || window._bnLogos.length !== 1 || window._bnLogos[0] !== logo) return false;
        /* 尺寸量測期間若使用者已手動勾選／取消版位，就以使用者操作為準。 */
        if((Number(window._bnLogoLayoutManualRevision) || 0) !== manualRevision) return false;
        ratio = Number(ratio);
        if(!(ratio > 0)) return false;
        logo.ratio = ratio;
        renderLogoList();
        return applyLogoLayoutVariant(currentLogoLayoutVariant(), confirmedInEditor);
      }

      return loadImg(logo.uploadSrc || logo.src).then(function(img){
        return applyRatio(img.naturalWidth / img.naturalHeight);
      })['catch'](function(){ return false; });
    }
    /* BODA 依工單總覽勾選版位後（整類勾選），要再依目前的 LOGO 自動挑方／橫／無 LOGO 版。 */
    window._bnSyncLogoLayoutSelection = syncLogoLayoutSelection;
    /* 2026-12-23（反饋）：首頁LOGO牆／Campaign Card／AR LOGO 的 LOGO 位置回報，
       原本只靠 markStateDirty() → 250ms debounce → 非同步寫 IndexedDB／localStorage。
       使用者拖完 LOGO 立刻按重新整理，瀏覽器可能在這段空窗期就把分頁砍了，
       這次拖曳就沒機會存進暫存，重整後看到位置被打回上一次成功存檔的舊值
       （甚至是從沒存過、直接退回預設置中）。
       這裡在收到位置回報的「當下」同步寫一份只含位置數字的輕量存檔（BnStore.local
       本身就是同步的 localStorage），不等 debounce；bn-state-plugin.js 載入暫存時
       會比對這份快照跟完整存檔誰的時間戳新，用新的那份蓋回去，補上這段空窗期。
       只能寫位置數字，絕對不能把圖片塞進來，否則失去「同步寫入要快」的意義。 */
    var BN_LOGO_FASTSAVE_KEY = 'bn_logo_fastsave_v1';
    function bnFastSaveLogoLayout(kind, bnid, layout){
      if(!bnid || !layout) return;
      try{
        var raw = window.BnStore && window.BnStore.local ? window.BnStore.local.get(BN_LOGO_FASTSAVE_KEY) : null;
        var data = raw ? JSON.parse(raw) : {};
        if(!data || typeof data !== 'object') data = {};
        if(!data[kind] || typeof data[kind] !== 'object') data[kind] = {};
        data[kind][bnid] = layout;
        data.ts = Date.now();
        if(window.BnStore && window.BnStore.local) window.BnStore.local.set(BN_LOGO_FASTSAVE_KEY, JSON.stringify(data));
      }catch(_){}
    }
    window.addEventListener('message', function(ev){
      var d = ev.data || {};
      /* 版位被藏起來（例如在別的步驟下載暫存）時量到的位置大小是 0×0；
         這種回報不能寫進狀態，否則會蓋掉真正的位置，上傳暫存後整個跑版。
         （舊版 iframe 也可能送來，所以這裡再擋一次。） */
      if(d.layout && typeof d.layout === 'object' && /layout-update$/.test(String(d.type || '')) &&
         ('width' in d.layout || 'height' in d.layout) &&
         !(Number(d.layout.width) > 0 && Number(d.layout.height) > 0)) return;
      /* 2026-12-14：LOGO 滾輪縮放／拖曳跨版位同比例連動——單純轉送比例座標給
         其他版位的 iframe 自己換算，不在父頁存狀態；來源版位自己已經套用過，
         不用送回去。首頁LOGO牆／Campaign Card 本來就共用同一套膠囊外框比例，
         只互相連動；其他版位自己一群，兩邊不要混在一起。 */
      if(d.type === 'bn-logo-zoom-sync' && d.layout){
        var zoomSourceId = d.bnid ? String(d.bnid) : '';
        if(!zoomSourceId) return;
        relayLogoZoomSync(zoomSourceId, d.layout);
        return;
      }
      if(d.type === 'bn-searchicon-logo-layout-update' && d.layout){
        if(window._bnSuppressProductLayoutWrite || window._bnExporting) return;
        var logoLayoutId = d.bnid ? String(d.bnid) : '';
        if(!logoLayoutId) return;
        window._bnLogoLayouts[logoLayoutId] = JSON.parse(JSON.stringify(d.layout));
        bnFastSaveLogoLayout('searchicon', logoLayoutId, window._bnLogoLayouts[logoLayoutId]);
        markStateDirty();
        return;
      }
      if(d.type === 'bn-campaign-card-logo-layout-update' && d.layout){
        if(window._bnSuppressProductLayoutWrite || window._bnExporting) return;
        var campaignLogoLayoutId = d.bnid ? String(d.bnid) : '';
        var campaignLogoAsset = window._bnCampaignCardAssets && window._bnCampaignCardAssets.logo;
        if(!campaignLogoLayoutId || !campaignLogoAsset) return;
        if(!campaignLogoAsset.layoutById) campaignLogoAsset.layoutById = {};
        campaignLogoAsset.layoutById[campaignLogoLayoutId] = JSON.parse(JSON.stringify(d.layout));
        campaignLogoAsset.layout = JSON.parse(JSON.stringify(d.layout));
        bnFastSaveLogoLayout('campaignCard', campaignLogoLayoutId, campaignLogoAsset.layoutById[campaignLogoLayoutId]);
        markStateDirty();
        return;
      }
      if(d.type === 'bn-campaign-card-product-layout-update' && d.id && d.layout){
        if(window._bnSuppressProductLayoutWrite || window._bnExporting) return;
        var campaignProductAsset = window._bnCampaignCardAssets && window._bnCampaignCardAssets.product;
        if(!campaignProductAsset) return;
        var campaignProductLayoutId = d.bnid ? String(d.bnid) : 'default';
        if(!campaignProductAsset.layoutById) campaignProductAsset.layoutById = {};
        campaignProductAsset.layoutById[campaignProductLayoutId] = JSON.parse(JSON.stringify(d.layout));
        if(isLayoutSnapshotUpdate(d)) return;
        campaignProductAsset.layout = JSON.parse(JSON.stringify(d.layout));
        markStateDirty();
        return;
      }
      if(d.type === 'bn-character-layout-update' && d.layout){
        /* 與商品版位更新共用同一個 listener，避免重複註冊造成的衝突。
           用訊息裡的 id 判斷這次更新是人物1還是人物2。 */
        if(window._bnSuppressProductLayoutWrite || window._bnExporting) return;
        var slotKey = null;
        if(window._bnCharacter && window._bnCharacter.id === d.id) slotKey = '_bnCharacter';
        else if(window._bnCharacter2 && window._bnCharacter2.id === d.id) slotKey = '_bnCharacter2';
        /* 代言人照／簽名檔在畫布上也是 .bn-char-box，位置回報走同一則訊息 */
        else slotKey = endorserSlotById(d.id);
        if(!slotKey) return;
        var slot = window[slotKey];
        if(!slot.layouts) slot.layouts = {};
        var ckey = d.bnid ? String(d.bnid) : 'default';
        /* 代言人：快照不是使用者操作。這格已經是從別的版位連動過來的位置時，
           晚到的舊快照不能把它倒回去（否則重新整理後會用回舊位置）。 */
        if(ENDORSER_SLOTS.indexOf(slotKey) !== -1 && isLayoutSnapshotUpdate(d)){
          var prevEndorser = slot.layouts[ckey];
          if(prevEndorser && prevEndorser.src && d.layout.src && String(prevEndorser.src) !== String(d.layout.src)) return;
        }
        slot.layouts[ckey] = d.layout;
        if(isLayoutSnapshotUpdate(d))return;
        if(ENDORSER_SLOTS.indexOf(slotKey) !== -1){
          syncEndorserSlotLayout(slotKey, ckey, d.layout);
        } else {
          syncCharacterLayoutToPairs(slotKey, ckey, d.layout);
        }
        markStateDirty();
        return;
      }
      if(d.type !== 'bn-product-layout-update' || !d.id || !d.layout) return;
      /* 下載圖片/同步 iframe 期間，iframe 可能因重送商品而回傳 layout-update。
         這些不是使用者拖曳，不能寫回 _bnProducts，也不能觸發本機暫存，
         否則下載會反過來覆蓋背景色、底圖或商品排版。 */
      if(window._bnSuppressProductLayoutWrite || window._bnExporting) return;
      /* 首頁LOGO牆／Campaign Card 選了「人物」（代言人照）當商品：位置存回那張代言人照自己的 layouts（照版位 id 分開），
         重新整理／暫存還原時才找得回來；這兩個版位不參與連動，不會影響其他版位。 */
      var personPickMatch = /^endorser:(_bnEndorserPhoto2?)$/.exec(String(d.id));
      if(personPickMatch){
        var personSlot = window[personPickMatch[1]];
        if(personSlot){
          if(!personSlot.layouts) personSlot.layouts = {};
          personSlot.layouts[d.bnid ? String(d.bnid) : 'default'] = d.layout;
          if(!isLayoutSnapshotUpdate(d)) markStateDirty();
        }
        return;
      }
      var p = (window._bnProducts || []).find(function(x){ return x.id === d.id; });
      if(!p) return;
      if(!p.layouts) p.layouts = {};
      var key = d.bnid ? String(d.bnid) : 'default';
      p.layouts[key] = d.layout;
      /* 匯出／下載暫存的快照必須保留每張畫板各自的 px 座標；不能把
         最後回覆的一張再次當成連動來源，回頭擠壓其他已排好的商品。 */
      if(isLayoutSnapshotUpdate(d)) return;
      /* 活動總覽只跟著 HBN：HBN 存在時，它回報的位置不可反過來當連動來源 */
      var _kl = getLayoutById(key) || {};
      var _kIsOverview = /^活動總覽/.test(String(_kl.file || _kl.name || '').replace(/^.*[\\/]/, ''));
      var _hasHbnSib = _kIsOverview && productLayoutPairIds(key).some(function(x){
        var o = getLayoutById(x) || {};
        return !/^活動總覽/.test(String(o.file || o.name || '').replace(/^.*[\\/]/, ''));
      });
      if(!_hasHbnSib){
        _bnFamLastEdited[productLayoutFamily(key)] = key;
        if(productLayoutSyncEligible(key)) syncProductLayoutToPairs(p, key, d.layout);
      }
      /* 也保留最後一次實際畫布座標，方便舊版 JSON 或單版位還原 */
      p.x = d.layout.left; p.y = d.layout.top; p.width = d.layout.width; p.height = d.layout.height;
      p.layout = d.layout;
      markStateDirty();
    });

    /* ══ Logo 上傳 ══ */
    function insertLogoUI(){
      var scroll=document.getElementById('sidebar-scroll');
      if(!scroll||document.getElementById('bn-logo-drop'))return;
      var target=null;
      scroll.querySelectorAll('.s-section').forEach(function(el){if(el.textContent.trim()==='排版選擇')target=el;});
      var sec=document.createElement('div');
      sec.innerHTML=[
        '<div class="s-section" style="margin-top:14px">Logo 上傳（最多3張）</div>',
        '<div class="bn-section">',
        '  <div class="bn-drop" id="bn-logo-drop">',
        '    <input type="file" accept="image/*" multiple id="bn-logo-inp">',
        '    ＋ 點擊或拖曳上傳 Logo',
        '  </div>',
        '  <div class="bn-prod-list" id="bn-logo-list"></div>',
        '</div>',
      ].join('');
      if(target)scroll.insertBefore(sec,target);else scroll.appendChild(sec);
      var inp=document.getElementById('bn-logo-inp');
      var drop=document.getElementById('bn-logo-drop');
      inp.addEventListener('change',function(){
        doLoadLogos(this.files);
        inp.value='';
      });
      drop.addEventListener('dragover',function(e){e.preventDefault();this.classList.add('drag');});
      drop.addEventListener('dragleave',function(){this.classList.remove('drag');});
      drop.addEventListener('drop',function(e){
        e.preventDefault();this.classList.remove('drag');
        doLoadLogos(Array.from(e.dataTransfer.files).filter(function(f){return f.type.startsWith('image/');}));
      });
    }

    function renderLogoList(){
      var list=document.getElementById('bn-logo-list');
      if(!list)return;
      list.innerHTML='';
      window._bnLogos.forEach(function(lg,i){
        var row=document.createElement('div');row.className='bn-prod-item';
        var img=document.createElement('img');img.src=(lg.plate && lg.plateSrc) ? lg.plateSrc : lg.src;
        var name=document.createElement('span');name.textContent='Logo '+(i+1);
        /* 2026-12-03：顯示方／橫與幾比幾（BNLogoTrim.split：不四捨五入到整數，橫 LOGO 一定大於 6:4） */
        var ratioInfo=(Number(lg.ratio)>0 && window.BNLogoTrim && window.BNLogoTrim.split) ? window.BNLogoTrim.split(lg.ratio) : null;
        if(ratioInfo){
          /* 2026-12-16（反饋）：方／橫這個字要顯示 lg.shape（使用者在浮動視窗裡
             最後選的值，實際套用到畫布的也是這個），不能再用比例重新分類——
             否則使用者手動選了跟比例分類不同的形狀，這裡還是顯示舊的分類，
             看起來像畫布沒套用成功。沒有 lg.shape 時（極舊的還原資料）才退回比例分類。 */
          var shapeTxt=(lg.shape==='horizontal'||lg.shape==='square' ? lg.shape : ratioInfo.shape)==='horizontal'?'橫':'方';
          name.textContent='Logo '+(i+1)+'・'+shapeTxt+' '+ratioInfo.label.replace(/\s/g,'');
          name.title=shapeTxt+' LOGO（目前套用）｜精確 '+ratioInfo.exact+'｜寬÷高 '+ratioInfo.ratioText+'（寬÷高 > 1.5 算橫，4:6～6:4 算方，可在編輯視窗手動覆蓋）';
        }else if(Number(lg.ratio)>0 && !window.BNLogoTrim && !renderLogoList._loadingTrim){
          /* 從暫存檔還原的 LOGO 不會經過裁邊，BNLogoTrim 還沒載入：載入後再畫一次清單 */
          renderLogoList._loadingTrim=true;
          loadScriptOnce('js/logo-autotrim-plugin.js?v=20261221-logo-manual-scale').then(function(){ renderLogoList(); })['catch'](function(){});
        }
        /* 恢復「加圓邊和底色」狀態（縮圖直接顯示加好底色的圖） */
        if(lg.plate){ img.dataset.bnLogoRound='1'; }
        else if(lg.round){ img.dataset.bnLogoRound='1'; img.style.borderRadius='50%'; }

        /* 編輯按鈕：點了彈出四個選項 */
        /* ◀ ▶ 換位置箭頭 */
        var moveWrap=document.createElement('div');
        moveWrap.style.cssText='display:flex;flex-direction:column;gap:2px;flex-shrink:0;';

        var upLogo=document.createElement('button');upLogo.textContent='▲';upLogo.title='往前';
        var dnLogo=document.createElement('button');dnLogo.textContent='▼';dnLogo.title='往後';
        var logoIdx = window._bnLogos.indexOf(lg);
        upLogo.disabled = logoIdx === 0;
        dnLogo.disabled = logoIdx === window._bnLogos.length - 1;
        upLogo.style.opacity = upLogo.disabled ? '0.3' : '1';
        dnLogo.style.opacity = dnLogo.disabled ? '0.3' : '1';

        upLogo.addEventListener('click',(function(lid){return function(){
          var idx=window._bnLogos.findIndex(function(x){return x.id===lid;});
          if(idx<=0)return;
          var tmp=window._bnLogos[idx]; window._bnLogos[idx]=window._bnLogos[idx-1]; window._bnLogos[idx-1]=tmp;
          window._bnLogoDataUrl=window._bnLogos[0].src;
          renderLogoList(); broadcast({type:'bn-logos',logos:window._bnLogos});
        };})(lg.id));

        dnLogo.addEventListener('click',(function(lid){return function(){
          var idx=window._bnLogos.findIndex(function(x){return x.id===lid;});
          if(idx<0||idx>=window._bnLogos.length-1)return;
          var tmp=window._bnLogos[idx]; window._bnLogos[idx]=window._bnLogos[idx+1]; window._bnLogos[idx+1]=tmp;
          window._bnLogoDataUrl=window._bnLogos[0].src;
          renderLogoList(); broadcast({type:'bn-logos',logos:window._bnLogos});
        };})(lg.id));

        moveWrap.appendChild(upLogo); moveWrap.appendChild(dnLogo);

        var editBtn=document.createElement('button');editBtn.textContent='編輯';
        editBtn.addEventListener('click',(function(lid){return function(e){
          e.stopPropagation();
          openLogoPlateEditor(lid);
        };})(lg.id));

        var btn=document.createElement('button');btn.textContent='移除';
        btn.addEventListener('click',(function(lid){return function(){
          window._bnLogos=window._bnLogos.filter(function(x){return x.id!==lid;});
          window._bnLogoDataUrl=window._bnLogos.length?window._bnLogos[0].src:null;
          renderLogoList();
          broadcast({type:'bn-logo-remove',id:lid});
          broadcast({type:'bn-logos',logos:window._bnLogos});
          syncLogoLayoutSelection();
        };})(lg.id));
        var swapLogoBtn=document.createElement('button');swapLogoBtn.textContent='更換';
        swapLogoBtn.title='換成另一張 LOGO（欄位與順序不變，需重新設定方／橫與位置）';
        swapLogoBtn.addEventListener('click',(function(lid){return function(e){
          e.stopPropagation();
          bnPickImageFile(function(f){ replaceLogoImage(lid,f); });
        };})(lg.id));
        row.appendChild(img);row.appendChild(name);row.appendChild(moveWrap);row.appendChild(editBtn);row.appendChild(swapLogoBtn);row.appendChild(btn);
        list.appendChild(row);
      });
      /* drop 按鈕狀態 */
      var drop=document.getElementById('bn-logo-drop');
      if(drop) drop.style.opacity=window._bnLogos.length>=MAX_LOGOS?'0.4':'1';
    }


    /* 懶載入 LOGO 浮動編輯器外掛，上傳流程跟工具列「編輯」按鈕共用。 */
    function ensureLogoPlateEditor(){
      var p1 = window.BNLogoPlateEditor ? Promise.resolve() : loadScriptOnce('js/logo-plate-editor-plugin.js?v=20261230-oldtrim');
      /* 編輯視窗要用裁邊演算法替舊暫存補建議範圍，先確保它載入（失敗也不擋編輯視窗） */
      var p2 = window.BNLogoTrim ? Promise.resolve() : loadScriptOnce('js/logo-autotrim-plugin.js?v=20261221-logo-manual-scale')['catch'](function(){});
      return Promise.all([p1, p2]).then(function(){});
    }

    /* 工具列「編輯」按鈕：開啟浮動視窗（方形／橫式、加圓邊和底色、滾輪縮放拖曳）。
       2026-12-15：取代原本的小選單＋CropperJS 裁切，裁切改成在視窗內用縮放／
       拖曳自己決定要顯示的部份。 */
    function openLogoPlateEditor(lid){
      var lo = window._bnLogos.find(function(x){return x.id===lid;});
      if(!lo) return;
      ensureLogoPlateEditor().then(function(){
        window.BNLogoPlateEditor.open(lo, {
          onConfirm: function(result){
            lo.shape = result.shape;
            lo.plate = result.plate;
            lo.editorPosition = result.editorPosition || null;
            /* 使用者在編輯視窗拉裁切線確認：原圖真的被取代成裁好的版本，鏡頭
               已經在編輯器裡歸零，這裡不用另外調整。originalSrc／cropBoxNorm
               存下來才能讓下次重開編輯器還原裁切線、可以把裁掉的部份要回來。 */
            if(result.src) lo.src = result.src;
            if(result.src && Number(result.ratio) > 0) lo.ratio = Number(result.ratio);
            lo.originalSrc = result.originalSrc || lo.originalSrc;
            lo.cropBoxNorm = result.cropBoxNorm || null;
            if(lo.plate) lo.plateColor = logoPlateColor(lo);
            refreshLogoPlate(lo).then(function(){
              renderLogoList();
              broadcast({type:'bn-logos', logos:window._bnLogos});
              syncLogoLayoutSelection(true);
              markStateDirty();
            });
          }
        });
      })['catch'](function(){ BnDialog.alert('logo-plate-editor-plugin.js 載入失敗'); });
    }

    /* 把畫布內 LOGO 滾輪縮放／拖曳的比例轉送給同一連動分群。 */
    function relayLogoZoomSync(sourceBnid, pct){
      var zoomSourceGroup = logoZoomSyncGroup(sourceBnid);
      document.querySelectorAll('.preview-block iframe').forEach(function(f){
        var tid = getIframeLayoutId(f);
        if(!tid) return;
        if(logoZoomSyncGroup(tid) !== zoomSourceGroup) return;
        sendFrameMessage(f, {type:'bn-logo-zoom-sync-apply', layout:pct});
      });
      setTimeout(bnLogoWarnRefresh, 0);
    }

    /* ══ LOGO 顏色和底色太接近的小警示 ══
       只提醒、不擋：LOGO 的主要顏色（不透明像素平均色）跟目前畫布底色對比很低時，
       在該 LOGO 下面顯示一行建議；已經加圓邊和底色的 LOGO 不提醒。 */
    var _bnLogoAvgCache = {};
    function bnLogoAvgColor(src){
      if(!src) return Promise.resolve(null);
      if(_bnLogoAvgCache[src] !== undefined) return Promise.resolve(_bnLogoAvgCache[src]);
      return new Promise(function(resolve){
        var im = new Image();
        im.onload = function(){
          try{
            var w = 48, h = Math.max(1, Math.round(48 * (im.naturalHeight || 1) / (im.naturalWidth || 1)));
            var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
            var cx = cv.getContext('2d'); cx.drawImage(im, 0, 0, w, h);
            var d = cx.getImageData(0, 0, w, h).data, r = 0, g = 0, b = 0, n = 0;
            for(var i = 0; i < d.length; i += 4){ if(d[i+3] >= 200){ r += d[i]; g += d[i+1]; b += d[i+2]; n++; } }
            _bnLogoAvgCache[src] = n ? {r:r/n, g:g/n, b:b/n} : null;
          }catch(_){ _bnLogoAvgCache[src] = null; }
          resolve(_bnLogoAvgCache[src]);
        };
        im.onerror = function(){ _bnLogoAvgCache[src] = null; resolve(null); };
        im.src = src;
      });
    }
    function bnHexToRgbObj(hex){
      var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
      if(!m) return null;
      return {r:parseInt(m[1].slice(0,2),16), g:parseInt(m[1].slice(2,4),16), b:parseInt(m[1].slice(4,6),16)};
    }
    function bnLumOf(c){
      function ch(v){ v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }
      return .2126 * ch(c.r) + .7152 * ch(c.g) + .0722 * ch(c.b);
    }
    function bnLogoTooCloseToBg(logoRgb, bgRgb){
      if(!logoRgb || !bgRgb) return false;
      var la = bnLumOf(logoRgb), lb = bnLumOf(bgRgb);
      var cr = (Math.max(la, lb) + .05) / (Math.min(la, lb) + .05);
      var dist = Math.sqrt(Math.pow(logoRgb.r - bgRgb.r, 2) + Math.pow(logoRgb.g - bgRgb.g, 2) + Math.pow(logoRgb.b - bgRgb.b, 2));
      return cr < 1.6 || dist < 50;
    }
    var _bnLogoWarnSeq = 0;
    function bnLogoWarnRefresh(){
      var list = document.getElementById('bn-logo-list');
      if(!list) return;
      var seq = ++_bnLogoWarnSeq;
      var bgHex = '';
      try{ bgHex = (typeof window.getAuthoritativeCanvasBg === 'function' && window.getAuthoritativeCanvasBg()) || (window.colorState && window.colorState.canvasBg) || ''; }catch(_){}
      var bgRgb = bnHexToRgbObj(bgHex);
      var rows = list.querySelectorAll('.bn-prod-item');
      (window._bnLogos || []).forEach(function(lg, i){
        var row = rows[i];
        if(!row) return;
        var old = row.querySelector('.bn-logo-warn'); if(old) old.remove();
        if(!bgRgb || lg.plate) return;
        bnLogoAvgColor(lg.src).then(function(avg){
          if(seq !== _bnLogoWarnSeq || !row.isConnected) return;
          var again = row.querySelector('.bn-logo-warn'); if(again) again.remove();
          if(!bnLogoTooCloseToBg(avg, bgRgb)) return;
          var warn = document.createElement('div');
          warn.className = 'bn-logo-warn';
          warn.style.cssText = 'flex-basis:100%;font-size:11px;line-height:1.4;color:#b45309;margin-top:4px;';
          warn.textContent = '⚠ LOGO 顏色和底色很接近，建議用「編輯」工具加上白底';
          row.style.flexWrap = 'wrap';
          row.appendChild(warn);
        });
      });
    }
    window._bnLogoWarnRefresh = bnLogoWarnRefresh;
    (function(){
      var t = null;
      document.addEventListener('bn-state-dirty', function(){ clearTimeout(t); t = setTimeout(bnLogoWarnRefresh, 400); });
    })();

    /* ══ Logo 自動去白邊 ══
       上傳的 logo 原圖常常四周留一大片白底或透明區域，直接放到版位上，
       實際看到的 logo 會比框小很多。這裡在「存進 _bnLogos 之前」先把多餘
       留白裁掉，後續裁切／圓邊／廣播到 iframe 用的都是裁好的版本，
       整個流程其他地方完全不用改。

       判斷邏輯放在 js/logo-autotrim-plugin.js（window.BNLogoTrim），
       刻意不沿用上面商品圖用的 autoTrim()：那一版會無條件把接近純白的
       像素當留白，白色 logo（白蝦皮、白字 logo）套下去會被整張切爛。

       這是「加分功能」，所以每一層都留退路：plugin 載入失敗、canvas 被
       跨網域汙染、判斷不出邊界 → 一律回原圖，絕不擋住上傳。 */
    /* 2026-11-30（反饋V5）：回傳完整結果（裁好的 src、內容比例、方／橫、底色類型與底色），
       不是只回裁好的 src；失敗回 null。 */
    function logoAutoTrimInfo(src){
      function run(){
        if(!window.BNLogoTrim) return Promise.resolve(null);
        return window.BNLogoTrim.trim(src)['catch'](function(){ return null; });
      }
      if(window.BNLogoTrim) return run();
      return loadScriptOnce('js/logo-autotrim-plugin.js?v=20261221-logo-manual-scale')
        .then(run)['catch'](function(){ return null; });
    }
    function logoAutoTrimSrc(src){
      return logoAutoTrimInfo(src).then(function(r){
        return (r && r.trimmed && r.src) ? r.src : null;
      });
    }
    /* 把裁邊結果寫進 logo 物件：src 用裁好的、比例用 LOGO 實際內容的比例
       2026-12-22（反饋）：白底／透明底多半是上傳時隨便截的留白，直接主動裁掉
       （info.src 本來就是裁好的版本，不用自己重畫）；有色底（像 SUNFAR 那種
       品牌色底）視為刻意設計過的版面，不自動裁，維持原始尺寸。不論哪一種，
       lg.trimBox 都存起來（原圖座標），讓使用者在「編輯 LOGO」裡用「裁切範圍」／
       「原始尺寸」兩顆按鈕隨時切換、不用重新偵測一次。 */
    function applyLogoTrimInfo(lg, info){
      if(!lg || !info) return lg;
      if(Number(info.ratio) > 0) lg.ratio = Number(info.ratio);
      lg.shape = info.shape || logoShapeOf(lg.ratio);
      lg.bgType = info.bgType || 'none';
      lg.bgColor = info.bgColor || '';
      lg.trimBox = info.box || null;
      var autoCropWorthy = !lg.cropBoxNorm && info.trimmed && info.box && info.src &&
        (lg.bgType === 'white' || lg.bgType === 'transparent');
      if(autoCropWorthy){
        var nat = info.box.natural;
        if(nat && nat.width > 0 && nat.height > 0){
          lg.originalSrc = lg.originalSrc || lg.src;
          lg.src = info.src;
          lg.cropBoxNorm = {
            x0: info.box.x / nat.width, y0: info.box.y / nat.height,
            x1: (info.box.x + info.box.width) / nat.width, y1: (info.box.y + info.box.height) / nat.height
          };
          lg.editorPosition = null;
        }
      } else if(!lg.cropBoxNorm && info.box && info.box.natural &&
                info.box.natural.width > 0 && info.box.natural.height > 0){
        /* 有色底不裁也不放大：方／橫要看整張原圖的比例，不是內容的比例。 */
        lg.ratio = info.box.natural.width / info.box.natural.height;
        lg.shape = logoShapeOf(lg.ratio);
      }
      return lg;
    }
    /* 方／橫：6:4～4:6 之間都算方（與 BNLogoTrim.classify 相同規則） */
    function logoShapeOf(ratio){
      if(window.BNLogoTrim && window.BNLogoTrim.classify) return window.BNLogoTrim.classify(ratio);
      ratio = Number(ratio);
      return ratio > 1.5 + 1e-6 ? 'horizontal' : 'square';
    }
    /* 「加圓邊和底色」的底色：透明底／照片底補白色；本身有底色（白或單色）就吸那個顏色 */
    function logoPlateColor(lg){
      return (lg && (lg.bgType === 'solid' || lg.bgType === 'white') && /^#[0-9a-f]{6}$/i.test(lg.bgColor || '')) ? lg.bgColor : '#ffffff';
    }
    /* 依目前的 src／方橫／底色重畫「加圓邊和底色」的圖（只存在記憶體：暫存檔不存 plateSrc，載入時重畫） */
    function refreshLogoPlate(lg){
      if(!lg || !lg.plate){ if(lg) delete lg.plateSrc; return Promise.resolve(lg); }
      function run(){
        lg.plateColor = logoPlateColor(lg);
        return window.BNLogoTrim.plate(lg.src, { shape: lg.shape || logoShapeOf(lg.ratio), color: lg.plateColor })
          .then(function(out){ lg.plateSrc = out; return lg; });
      }
      if(window.BNLogoTrim && window.BNLogoTrim.plate) return run();
      return loadScriptOnce('js/logo-autotrim-plugin.js?v=20261221-logo-manual-scale').then(run)['catch'](function(){ return lg; });
    }
    function refreshAllLogoPlates(){
      return Promise.all((window._bnLogos || []).map(function(lg){
        if(lg && lg.plate && !lg.plateSrc) return refreshLogoPlate(lg);
        return Promise.resolve(lg);
      }));
    }
    window._bnRefreshAllLogoPlates = refreshAllLogoPlates;

    /* 回傳 Promise，讓多檔上傳可以「一張處理完再處理下一張」，
       維持使用者選檔的順序（去白邊是非同步的，同時併發跑完成順序不保證，
       Logo1 / Logo2 / Logo3 會亂掉）。
       2026-12-15（反饋）：改成比照 KRCB，一張圖讀完、量好比例／底色之後先
       跳浮動視窗，使用者確認方/橫、加圓邊和底色、位置後才真正放進
       window._bnLogos、廣播上畫布；系統的方/橫版型判別
       （syncLogoLayoutSelection）只在這個「確認」的時間點做一次，不在
       上傳當下就先判別、先放上畫布。使用者取消的話這張就不算上傳。
       Promise 要等這次編輯（確認或取消）結束才 resolve，一次選多張檔案
       時才能維持「這張編輯完才換下一張」的序列流程。 */
    function doLoadLogo(file){
      if(window._bnLogos.length>=MAX_LOGOS)return Promise.resolve();
      return readFile(file).then(function(s){
        return Promise.all([logoAutoTrimInfo(s), loadImg(s)['catch'](function(){ return null; })]).then(function(results){
          var trimInfo = results[0];
          var sourceImg = results[1];
          if(window._bnLogos.length>=MAX_LOGOS)return;
          var id='logo_'+Date.now()+'_'+(++_bnLogoSeq);
          var lg={id:id,src:s};
          /* 保留剛上傳、還沒去邊的原圖：之後若要做「還原原圖」或除錯，
             不必請使用者重新上傳。 */
          lg.uploadSrc=s;
          if(sourceImg && sourceImg.naturalWidth && sourceImg.naturalHeight){
            lg.ratio=sourceImg.naturalWidth/sourceImg.naturalHeight;
          }
          /* 2026-11-30（反饋V5）：比例以裁掉留白後的 LOGO 實際內容為準（以前量的是原圖，方／橫會判錯）；
             這裡算出的 shape 只當浮動視窗裡「方形／橫式」的預設選項，不會直接拿去選版位。 */
          applyLogoTrimInfo(lg, trimInfo);
          if(!lg.shape) lg.shape = logoShapeOf(lg.ratio);
          return new Promise(function(resolve){
            ensureLogoPlateEditor().then(function(){
              window.BNLogoPlateEditor.open(lg, {
                onConfirm: function(result){
                  lg.shape = result.shape;
                  lg.plate = result.plate;
                  lg.editorPosition = result.editorPosition || null;
                  if(result.src) lg.src = result.src;
                  if(result.src && Number(result.ratio) > 0) lg.ratio = Number(result.ratio);
                  lg.originalSrc = result.originalSrc || lg.originalSrc;
                  lg.cropBoxNorm = result.cropBoxNorm || null;
                  if(lg.plate) lg.plateColor = logoPlateColor(lg);
                  window._bnLogos.push(lg);
                  window._bnLogoDataUrl=window._bnLogos[0].src;
                  refreshLogoPlate(lg).then(function(){
                    renderLogoList();
                    broadcast({type:'bn-logos',logos:window._bnLogos});
                    syncLogoLayoutSelection(true);
                    markStateDirty();
                    resolve();
                  });
                },
                onCancel: resolve
              });
            })['catch'](function(){ BnDialog.alert('logo-plate-editor-plugin.js 載入失敗'); resolve(); });
          });
        });
      })['catch'](function(){});
    }

    /* 同一毫秒內連續上傳兩張圖時 Date.now() 會一樣，id 撞號會讓
       移除／排序抓錯那一列，補一個序號確保唯一。 */
    var _bnLogoSeq=0;

    /* 依序處理多個檔案（含上限）：每張都在 doLoadLogo 裡等浮動視窗確認／
       取消才算處理完，這裡的 reduce 鏈就自然會「這張編輯完才換下一張」。 */
    function doLoadLogos(files){
      var remaining=MAX_LOGOS-window._bnLogos.length;
      return Array.prototype.slice.call(files,0,Math.max(0,remaining))
        .reduce(function(chain,f){
          return chain.then(function(){ return doLoadLogo(f); });
        }, Promise.resolve());
    }

    /* ══ 人物上傳（單張；可超出商品範圍與畫布；有人物圖時商品僅顯示第1張） ══ */
    /* 只負責「＋上傳人物圖 / ⟳更換人物圖」按鈕的文字狀態、以及底下的提示文字，
       人物圖真正的卡片（縮圖/編輯/移除/上下層箭頭）改到 buildCharacterRowEl()，
       跟商品一起放進 #bn-prod-list，這樣人物才能跟主品「排在一起」調整上下層，
       不會被上傳按鈕隔開。 */
    /* slotKey 是 '_bnCharacter'(人物1) 或 '_bnCharacter2'(人物2)，
       兩個人物欄位結構、操作邏輯完全一樣，用同一套函式、傳不同 slotKey 重複使用。 */
    function charSlotSuffix(slotKey){ return slotKey === '_bnCharacter2' ? '2' : ''; }
    function charSlotLabel(slotKey){ return slotKey === '_bnCharacter2' ? '人物圖2' : '人物圖1'; }

    function renderCharRow(slotKey){
      var suffix = charSlotSuffix(slotKey);
      var btn = document.getElementById('bn-char'+suffix+'-open-btn');
      var slot = window[slotKey];
      if(slot){
        if(btn){ btn.textContent='⟳ 更換'+charSlotLabel(slotKey); btn.classList.add('has-char'); }
      } else {
        if(btn){ btn.textContent='＋ 上傳'+charSlotLabel(slotKey); btn.classList.remove('has-char'); }
      }
      var hint = document.getElementById('bn-char-hint');
      if(hint) hint.style.display = getCharacterCount()>0 ? 'block' : 'none';
      if(typeof renderProdList === 'function') renderProdList();
    }

    /* 建立人物圖的卡片列（跟商品列同一種 .bn-prod-item 結構，
       按鈕順序也刻意跟商品列一致：縮圖／名稱 → ▲▼ → 編輯 → 移除）。
       pairInfo 有值時代表「兩個人物都存在」，這時候上下箭頭改成跟另一個
       人物互相交換順序（兩個人物一定要排在一起，不會被商品插在中間，
       因為 2 張人物存在時，商品本來就完全不顯示，跟商品比前後沒有意義）。
       pairInfo 為 null 時維持原本邏輯：只跟「目前最上層的商品」比前後。 */
    function buildCharacterRowEl(slotKey, pairInfo){
      var c = window[slotKey];
      var aboveMain = c.aboveMain !== false;
      var row=document.createElement('div'); row.className='bn-prod-item';
      row.style.flexWrap='wrap'; row.style.gap='4px';
      row.style.border='1px solid #e2874a55';

      var img=document.createElement('img'); img.src=c.src;

      var infoWrap=document.createElement('div');
      infoWrap.style.cssText='flex:1;display:flex;flex-direction:column;gap:2px;min-width:0;';
      var name=document.createElement('span');
      name.textContent=c.name||charSlotLabel(slotKey);
      name.style.cssText='overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;';
      var posLabel=document.createElement('span');
      posLabel.textContent = pairInfo
        ? (charSlotLabel(slotKey)+'（跟'+charSlotLabel(pairInfo.otherKey)+'比前後，商品已完全不顯示）')
        : (charSlotLabel(slotKey)+'（跟目前最上層商品比前後）');
      posLabel.style.cssText='font-size:9px;font-weight:700;color:#e2874a;';
      infoWrap.appendChild(name); infoWrap.appendChild(posLabel);

      var moveWrap=document.createElement('div'); moveWrap.className='bn-prod-move';
      var upBtn=document.createElement('button'); upBtn.textContent='▲';
      var downBtn=document.createElement('button'); downBtn.textContent='▼';

      if(pairInfo){
        /* 配對交換模式：兩個人物一定緊鄰在一起，上下箭頭是跟另一個人物
           互相交換排列順序，不是跟商品比較。 */
        upBtn.title = '往前（跟'+charSlotLabel(pairInfo.otherKey)+'交換順序）';
        downBtn.title = '往後（跟'+charSlotLabel(pairInfo.otherKey)+'交換順序）';
        upBtn.disabled = pairInfo.isFirst;      /* 已經排最前面就不用再往前 */
        downBtn.disabled = !pairInfo.isFirst;   /* 已經排最後面就不用再往後 */
        upBtn.style.opacity   = upBtn.disabled   ? '0.3' : '1';
        downBtn.style.opacity = downBtn.disabled ? '0.3' : '1';
        upBtn.addEventListener('click', function(){
          window._bnCharPairFirst = slotKey;
          renderProdList();
          markStateDirty();
        });
        downBtn.addEventListener('click', function(){
          window._bnCharPairFirst = pairInfo.otherKey;
          renderProdList();
          markStateDirty();
        });
      } else {
        /* 上移/下移：只跟「目前最上層的商品」比前後（該商品可能因使用者調整
           了商品的上下層箭頭而換人，人物圖互動對象會自動跟著換） */
        upBtn.title = '往前（蓋住目前最上層的商品）';
        downBtn.title = '往後（被目前最上層的商品蓋住）';
        upBtn.disabled = aboveMain;
        downBtn.disabled = !aboveMain;
        upBtn.style.opacity   = upBtn.disabled   ? '0.3' : '1';
        downBtn.style.opacity = downBtn.disabled ? '0.3' : '1';
        upBtn.addEventListener('click', function(){
          if(!window[slotKey]) return;
          window[slotKey].aboveMain = true;
          renderProdList();
          broadcastCharacter(slotKey);
          markStateDirty();
        });
        downBtn.addEventListener('click', function(){
          if(!window[slotKey]) return;
          window[slotKey].aboveMain = false;
          renderProdList();
          broadcastCharacter(slotKey);
          markStateDirty();
        });
      }
      moveWrap.appendChild(upBtn); moveWrap.appendChild(downBtn);

      var editBtn=document.createElement('button'); editBtn.textContent='編輯';
      editBtn.title='裁切・去背・擦除・影子';
      editBtn.addEventListener('click', function(){ openCharacterEditor(slotKey); });

      var rmBtn=document.createElement('button'); rmBtn.textContent='移除'; rmBtn.className='rm';
      rmBtn.addEventListener('click', function(){
        window[slotKey] = null;
        renderCharRow(slotKey); /* renderCharRow 內部會一併呼叫 renderProdList() 重繪清單 */
        broadcastCharacter(slotKey);
        markStateDirty();
      });

      /* 跟商品列一模一樣的排列順序：縮圖/資訊 → ▲▼ → 編輯 → 移除 */
      row.appendChild(img); row.appendChild(infoWrap); row.appendChild(moveWrap);
      row.appendChild(editBtn); row.appendChild(rmBtn);
      return row;
    }

    function broadcastCharacter(slotKey){
      var slot = window[slotKey];
      if(slot){
        broadcast({type:'bn-character-add', slot:slotKey, id:slot.id, src:slot.src,
          ratio:slot.ratio, layoutById:slot.layouts||null,
          aboveMain: slot.aboveMain !== false});
      } else {
        broadcast({type:'bn-character-remove', slot:slotKey});
      }
      broadcastCharacterVisibility();
    }
    /* 兩個人物都存在時，誰在前面(蓋住誰)明確告知畫布——之前「往上/往下」
       交換順序的按鈕，只有更新面板自己的 _bnCharPairFirst 狀態、重繪清單，
       完全沒有通知畫布要重新排前後順序，導致面板上看起來換了，但畫布上
       兩個人物的疊層順序其實根本沒有變。這裡把這個資訊也廣播出去，
       畫布收到後才會真的調整兩個人物的 z-index。
       只有兩個人物都存在時這則訊息才有意義；0或1個人物時 pairFirst 傳 null，
       畫布端會用回原本「跟商品比前後」的邏輯。 */
    function broadcastCharacterPairOrder(){
      var activeCharKeys = ['_bnCharacter','_bnCharacter2'].filter(function(k){ return window[k]; });
      var pairFirst = null;
      if(activeCharKeys.length === 2){
        pairFirst = (window._bnCharPairFirst && activeCharKeys.indexOf(window._bnCharPairFirst) !== -1)
          ? window._bnCharPairFirst : activeCharKeys[0];
      }
      broadcast({type:'bn-character-pair-order', pairFirst: pairFirst});
    }
    /* 有人物圖時，商品最多只顯示「目前最上層（z-order 排序最前面）」的幾件；
       規則：0張人物->最多3件(全開)，1張人物->最多2件，2張人物->完全不顯示。
       這件事完全由面板端決定並明確告知每個 iframe（用商品 id 清單，不用 position），
       不讓 iframe 自己用 DOM z-index 猜。
       renderProdList() 每次重繪清單時都會呼叫這個函式，商品新增/移除/排序都會涵蓋到，
       兩個人物前後順序也一併在這裡廣播，確保跟可見度同步更新、不會漏送。 */
    function broadcastCharacterVisibility(zSortedIn){
      var zSorted = zSortedIn || window._bnProducts.slice().sort(function(a,b){ return (a.zOrder||0)-(b.zOrder||0); });
      var maxVisible = getMaxProductsVisible();
      var visibleIds = zSorted.slice(0, maxVisible).map(function(p){ return p.id; });
      broadcast({type:'bn-character-visibility', hasChar: productLimitActive(), maxVisible:maxVisible, visibleIds:visibleIds,
        /* 向下相容：topId 給還沒更新的舊版 layout-runtime.js 當備援 */
        topId: visibleIds.length ? visibleIds[0] : null});
      /* 首頁LOGO牆／Campaign Card 的可選商品／人物清單跟著曝光資源上有出現的那幾品更新 */
      try{ if(typeof window._bnSendAllSlotPicks === 'function') window._bnSendAllSlotPicks(); }catch(_){ }
      broadcastCharacterPairOrder();
    }
    /* 只換圖片內容（去背/裁切/擦除/影子編輯完成後用），完全不動人物圖目前的
       位置/大小/上下層——避免像 bn-character-add 那樣整個重建造成畫面閃跳。 */
    function broadcastCharacterImageUpdate(slotKey){
      var slot = window[slotKey];
      if(!slot) return;
      broadcast({type:'bn-character-update-image', slot:slotKey, id:slot.id,
        src:slot.src, ratio:slot.ratio});
    }
    /* 暴露給 bn-state-plugin：暫存/工單載入後可重新渲染面板並廣播給 iframe */
    window._bnRenderCharacter = function(){ renderCharRow('_bnCharacter'); renderCharRow('_bnCharacter2'); };
    window._bnBroadcastCharacter = function(){ broadcastCharacter('_bnCharacter'); broadcastCharacter('_bnCharacter2'); };

    /* ── 開啟人物圖編輯器（裁切/去背/擦除/影子），跟商品共用同一支 editor-plugin.js ── */
    function openCharacterEditor(slotKey){
      if(!window[slotKey]) return;
      if(!window.HBNProductEditorPlugin){
        loadScriptOnce('js/editor-plugin.js').then(function(){ doOpenCharacterEditor(slotKey); })['catch'](function(){ BnDialog.alert('editor-plugin.js 載入失敗'); });
        return;
      }
      doOpenCharacterEditor(slotKey);
    }

    function doOpenCharacterEditor(slotKey){
      if(!window.HBNProductEditorPlugin){ BnDialog.alert('editor-plugin.js 未載入'); return; }
      var c = window[slotKey];
      if(!c) return;

      var wrap=document.getElementById('bn-edit-wrap');
      if(!wrap){
        wrap=document.createElement('div');
        wrap.id='bn-edit-wrap';
        wrap.style.cssText='position:fixed;left:-9999px;top:-9999px;width:400px;height:400px;';
        document.body.appendChild(wrap);
      }
      wrap.innerHTML='';
      var box=document.createElement('div');
      box.className='editor-item';
      var editMeta = c.meta || {};
      var shadowMeta = editMeta.shadow || null;
      var baseSrc = c.baseSrc || editMeta.baseSrc || c.src;
      box.dataset.baseSrc = baseSrc;
      if(shadowMeta && shadowMeta.enabled){
        box.dataset.shadowEnabled = '1';
        box.dataset.pluginShadowX = String(shadowMeta.x || 0);
        box.dataset.pluginShadowY = String(shadowMeta.y || 0);
        box.dataset.pluginShadowW = String(shadowMeta.w || 0);
        box.dataset.pluginShadowH = String(shadowMeta.h || 0);
      }
      box.style.cssText='position:relative;width:400px;height:400px;';
      var img=document.createElement('img');
      img.src=c.src;
      img.style.cssText='width:100%;height:100%;object-fit:contain;display:block;';
      box.appendChild(img);
      wrap.appendChild(box);

      var observer=new MutationObserver(function(){
        if(img.src && img.src!==c.src && img.src.startsWith('data:')){
          observer.disconnect();
          c.src=img.src;
          c.baseSrc = (box.dataset && box.dataset.baseSrc) ? box.dataset.baseSrc : c.src;
          c.meta = c.meta || {};
          c.meta.baseSrc = c.baseSrc;
          if(box.dataset && box.dataset.shadowEnabled === '1'){
            c.meta.shadow = {
              enabled:true,
              x:parseFloat(box.dataset.pluginShadowX || '0'),
              y:parseFloat(box.dataset.pluginShadowY || '0'),
              w:parseFloat(box.dataset.pluginShadowW || '0'),
              h:parseFloat(box.dataset.pluginShadowH || '0')
            };
          } else {
            c.meta.shadow = {enabled:false};
          }
          var editedRatio = box.dataset && box.dataset.outputRatio ? parseFloat(box.dataset.outputRatio) : NaN;
          if(isFinite(editedRatio) && editedRatio > 0){
            c.ratio = editedRatio;
          } else if(img.naturalWidth && img.naturalHeight){
            c.ratio = img.naturalWidth / img.naturalHeight;
          }
          /* 保留使用者編輯前調整好的位置/大小（c.layouts），不要清掉——
             理由跟商品編輯一樣：清掉會導致編輯完成後人物圖跳回預設位置/尺寸，
             體驗不好。裁切/去背後比例可能改變，但沿用原本的框、用
             object-fit:contain 顯示新圖片即可，畫面頂多留一點內縮空白。 */
          renderCharRow(slotKey);
          broadcastCharacterImageUpdate(slotKey);
          markStateDirty();
        }
      });
      observer.observe(img,{attributes:true,attributeFilter:['src']});

      window.HBNProductEditorPlugin.open(img);
    }

    function initCharacterUpload(slotKey){
      var suffix = charSlotSuffix(slotKey);
      var openBtn = document.getElementById('bn-char'+suffix+'-open-btn');
      var inp = document.getElementById('bn-char'+suffix+'-inp');
      if(!openBtn || !inp) return;
      renderCharRow(slotKey);
      openBtn.addEventListener('click', function(){ inp.click(); });
      inp.addEventListener('change', function(){
        var file = this.files && this.files[0];
        this.value='';
        if(!file) return;
        readFile(file).then(function(src){
          return loadImg(src).then(function(img){
            /* 跟商品上傳一樣：自動判別背景色，裁切到人物實際內容的寬高，
               而不是直接用整張原圖(含四周留白/背景)的比例。 */
            var trimmed = autoTrim(img);
            var prevSlot = window[slotKey];
            var keepId = prevSlot ? prevSlot.id : ('character'+suffix+'_'+Date.now());
            var keepAboveMain = prevSlot ? (prevSlot.aboveMain !== false) : true;
            window[slotKey] = {
              id: keepId,
              src: trimmed.src,
              ratio: trimmed.ratio || 1,
              name: file.name || charSlotLabel(slotKey),
              aboveMain: keepAboveMain, /* 換圖不應該連上下層設定都被重置 */
              layouts: {} /* 換圖重設手動位置，改回預設：商品範圍右側 1/3 寬、高度 auto */
            };
            renderCharRow(slotKey);
            broadcastCharacter(slotKey);
            markStateDirty();
          });
        })['catch'](function(){ BnDialog.alert('人物圖片讀取失敗，請換一張圖片再試'); });
      });
    }

    /* ══ 代言人照＋簽名檔＋代言人小字 ══
       管理方式跟商品圖一樣（縮圖／▲▼／編輯／旋轉角度／移除），但兩張圖都不加影子：
       上傳與工單匯入不烘貼地陰影，編輯視窗也把「加 / 編輯影子」藏起來。
       旋轉沿用商品的管線（baseSrc → 旋轉 → 裁透明邊），影子設定一律關閉。
       畫布規則（預設位置、前後順序、小字字級與黑白字）在 layout-runtime.js。 */
    var ENDORSER_SLOTS = ['_bnEndorserPhoto', '_bnEndorserPhoto2', '_bnEndorserSign', '_bnEndorserSign2'];
    var ENDORSER_LABEL = {_bnEndorserPhoto:'代言人照', _bnEndorserPhoto2:'代言人照 2', _bnEndorserSign:'簽名檔', _bnEndorserSign2:'簽名檔 2'};
    var ENDORSER_PHOTO_SLOTS = ['_bnEndorserPhoto', '_bnEndorserPhoto2'];
    var ENDORSER_SIGN_SLOTS = ['_bnEndorserSign', '_bnEndorserSign2'];
    function isEndorserPhotoSlot(slotKey){ return ENDORSER_PHOTO_SLOTS.indexOf(slotKey) !== -1; }
    function isEndorserSignSlot(slotKey){ return ENDORSER_SIGN_SLOTS.indexOf(slotKey) !== -1; }
    /* 上傳／工單匯入都固定填最前面的空位；兩格都滿時回傳 null（上層顯示已達上限）。
       簽名檔第 2 格額度要有 2 張代言人照才開放；代言人照張數不夠時，視同第 2 格已滿(不可上傳)。 */
    function firstEmptyEndorserSlot(kind){
      if(kind === 'sign'){
        for(var i = 0; i < ENDORSER_SIGN_SLOTS.length; i++){
          if(i === 1 && getEndorserImageCount() < 2) break;
          if(!window[ENDORSER_SIGN_SLOTS[i]]) return ENDORSER_SIGN_SLOTS[i];
        }
        return null;
      }
      for(var j = 0; j < ENDORSER_PHOTO_SLOTS.length; j++) if(!window[ENDORSER_PHOTO_SLOTS[j]]) return ENDORSER_PHOTO_SLOTS[j];
      return null;
    }
    /* 曝光資源的代言人／簽名檔小字：最多 10 字＝兩排、每排 5 字（中文 1、英數 0.5），同 MSBN 簽名小字。
       手打／貼上超過會直接擋住；工單帶入或輸入法漏網的超字保留原文、標紅並擋下載（同其他文字欄位）。 */
    var ENDORSER_NOTE_LINE_MAX = 5;
    var ENDORSER_NOTE_LINES = 2;
    var ENDORSER_NOTE_MAX_UNITS = 10;
    var _endorserRotateJobs = {};
    var _endorserRotatePromises = {};
    var _endorserResetSeq = 0;
    var _editingEndorserSlot = null;

    function endorserSlotById(id){
      if(!id) return null;
      for(var i = 0; i < ENDORSER_SLOTS.length; i++){
        var s = window[ENDORSER_SLOTS[i]];
        if(s && s.id === id) return ENDORSER_SLOTS[i];
      }
      return null;
    }
    function endorserNoteState(index){
      var key = index === 2 ? '_bnEndorserNote2' : '_bnEndorserNote';
      var n = window[key];
      if(!n || typeof n !== 'object') n = window[key] = {text:'', color:'', layouts:{}};
      if(!n.layouts || typeof n.layouts !== 'object') n.layouts = {};
      if(typeof n.text !== 'string') n.text = n.text == null ? '' : String(n.text);
      if(typeof n.color !== 'string') n.color = '';
      return n;
    }
    function endorserSlotMessage(slotKey){
      var slot = window[slotKey];
      if(!slot) return {type:'bn-endorser-remove', slot:slotKey};
      return {type:'bn-endorser-add', slot:slotKey, id:slot.id, src:slot.src, ratio:slot.ratio,
        layoutById:slot.layouts || null,
        aboveMain: isEndorserPhotoSlot(slotKey) ? slot.aboveMain === true : true,
        rotate:(slot.meta && slot.meta.rotate) || 0};
    }
    function endorserNoteMessage(index){
      var n = endorserNoteState(index);
      return {type:'bn-endorser-note', noteIndex:index === 2 ? 2 : 1, text:n.text || '', color:n.color || '', layoutById:n.layouts || {}};
    }
    /* 給單一 iframe（下載前／iframe 就緒）補送完整代言人狀態。
       includeRemoves：下載時連「沒有的欄位」也送 remove，清掉 iframe 裡殘留的舊圖。 */
    function sendEndorserStateTo(send, includeRemoves){
      ENDORSER_SLOTS.forEach(function(slotKey){
        if(window[slotKey] || includeRemoves) send(endorserSlotMessage(slotKey));
      });
      [1, 2].forEach(function(index){
        if(endorserNoteState(index).text || includeRemoves) send(endorserNoteMessage(index));
      });
    }
    function broadcastEndorser(slotKey){
      /* 先送商品可見度，畫布才知道還顯示哪件商品（決定代言人預設放哪一側） */
      broadcastCharacterVisibility();
      broadcast(endorserSlotMessage(slotKey));
      broadcastCharacterVisibility();
    }
    function broadcastAllEndorser(){
      broadcastCharacterVisibility();
      ENDORSER_SLOTS.forEach(function(slotKey){ broadcast(endorserSlotMessage(slotKey)); });
      broadcast(endorserNoteMessage(1));
      broadcast(endorserNoteMessage(2));
      broadcastCharacterVisibility();
    }
    function broadcastEndorserNote(index){ broadcast(endorserNoteMessage(index)); }

    /* 代言人照只裁透明外框、不裁白邊（照片的白底是畫面的一部分，同 BODA 的 alphaOnly），
       超大原圖縮到最長邊 1400px；沒有透明像素的照片存成 JPEG，避免暫存檔暴增。 */
    function endorserAlphaTrim(img){
      var nw = img.naturalWidth || 1, nh = img.naturalHeight || 1;
      var sc = Math.min(1, 1400 / Math.max(nw, nh));
      var w = Math.max(1, Math.round(nw * sc)), h = Math.max(1, Math.round(nh * sc));
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      var ctx = c.getContext('2d', {willReadFrequently:true});
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, w, h);
      var d;
      try{ d = ctx.getImageData(0, 0, w, h).data; }catch(_){ return {src:img.src, ratio:nw / nh}; }
      /* 範圍比照商品：alpha 門檻同 autoTrim（>18），去背工具留下的淡殘影不算人物；
         跟人物本體隔一段空白、量又很少的零星雜點也不算，否則框會被撐到整張圖寬，
         蓋住下面的其他代言人，點不到。人物本身的邊緣（手指、髮尾）不會被裁掉。 */
      var cols = new Uint32Array(w), rows = new Uint32Array(h), total = 0, translucent = false;
      for(var y = 0; y < h; y++){
        for(var x = 0; x < w; x++){
          var a = d[(y * w + x) * 4 + 3];
          if(a < 250) translucent = true;
          if(a > 18){ cols[x]++; rows[y]++; total++; }
        }
      }
      function mainSpan(arr){
        var n = arr.length, gap = Math.max(4, Math.round(n * 0.01)), segs = [], cur = null, empty = 0;
        for(var i = 0; i < n; i++){
          if(arr[i] > 0){
            if(cur && empty < gap){ cur.end = i; cur.mass += arr[i]; }
            else { cur = {start:i, end:i, mass:arr[i]}; segs.push(cur); }
            empty = 0;
          } else { empty++; }
        }
        var minMass = total * 0.005;
        while(segs.length > 1 && segs[0].mass < minMass) segs.shift();
        while(segs.length > 1 && segs[segs.length - 1].mass < minMass) segs.pop();
        return segs.length ? [segs[0].start, segs[segs.length - 1].end] : null;
      }
      var xs = total ? mainSpan(cols) : null, ys = total ? mainSpan(rows) : null;
      var x0 = 0, x1 = w - 1, y0 = 0, y1 = h - 1;
      if(xs && ys){ x0 = xs[0]; x1 = xs[1]; y0 = ys[0]; y1 = ys[1]; }
      var tw = x1 - x0 + 1, th = y1 - y0 + 1;
      if(tw === w && th === h && sc === 1) return {src:img.src, ratio:w / h};
      var o = document.createElement('canvas'); o.width = tw; o.height = th;
      o.getContext('2d').drawImage(c, x0, y0, tw, th, 0, 0, tw, th);
      return {src:translucent ? o.toDataURL('image/png') : o.toDataURL('image/jpeg', 0.92), ratio:tw / th};
    }
    /* 簽名檔沿用商品的 autoTrim（依四角底色裁掉留白）。 */
    function makeEndorserSlotFromSrc(slotKey, src, name, prev){
      return loadImg(src).then(function(img){
        var trimmed = isEndorserSignSlot(slotKey) ? autoTrim(img) : endorserAlphaTrim(img);
        return {
          id: prev ? prev.id : ((isEndorserSignSlot(slotKey) ? 'endorser_sign_' : 'endorser_photo_') + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
          src: trimmed.src, baseSrc: trimmed.src, ratio: trimmed.ratio || 1,
          name: name || ENDORSER_LABEL[slotKey],
          aboveMain: prev ? prev.aboveMain === true : true, /* 新上傳預設在商品前面（已存的前後設定、換圖都照舊） */
          layouts: {},  /* 換圖回到預設位置 */
          meta: {rotate:0, baseSrc:trimmed.src}
        };
      });
    }

    /* ── 工單匯入時分辨哪張是代言人照、哪張是簽名檔 ──
       1. 檔名：有「簽名／sign」是簽名檔；有「代言／照／photo」是代言人照。
       2. 圖片：簽名檔通常是單色細筆畫（亮度變化小）、筆畫面積小、偏橫；照片相反。
       3. 都分不出來時照欄位順序：「代言人照＋簽名檔」→ 第 1 張照片、第 2 張簽名。 */
    function endorserNameRole(name){
      var n = String(name || '').toLowerCase();
      if(/簽名|簽|sign|signature|autograph/.test(n)) return 'sign';
      if(/代言|照|photo|portrait|人像|形象/.test(n)) return 'photo';
      return '';
    }
    function analyzeEndorserImage(src){
      return loadImg(src).then(function(img){
        var nw = img.naturalWidth || 1, nh = img.naturalHeight || 1;
        var sc = Math.min(1, 160 / Math.max(nw, nh));
        var w = Math.max(1, Math.round(nw * sc)), h = Math.max(1, Math.round(nh * sc));
        var c = document.createElement('canvas'); c.width = w; c.height = h;
        var ctx = c.getContext('2d', {willReadFrequently:true});
        ctx.drawImage(img, 0, 0, w, h);
        var d = ctx.getImageData(0, 0, w, h).data, total = w * h, transparent = 0, i;
        for(i = 3; i < d.length; i += 4) if(d[i] < 20) transparent++;
        var alphaBg = transparent / total > 0.05;
        var ink = 0, sum = 0, sumSq = 0, sat = 0;
        for(i = 0; i < d.length; i += 4){
          if(d[i+3] < 20) continue;
          var r = d[i], g = d[i+1], b = d[i+2];
          var L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          var spread = Math.max(r, g, b) - Math.min(r, g, b);
          /* 沒有透明背景的圖（例如白紙掃描的簽名）把近白色當成底 */
          if(!alphaBg && L > 232 && spread < 24) continue;
          ink++; sum += L; sumSq += L * L; sat += spread;
        }
        var mean = ink ? sum / ink : 0;
        return {ratio:nw / nh, coverage:ink / total,
          lumSD:ink ? Math.sqrt(Math.max(0, sumSq / ink - mean * mean)) : 0,
          sat:ink ? sat / ink : 0};
      })['catch'](function(){ return null; });
    }
    function endorserSignatureScore(f){
      if(!f) return 0;
      var s = 0;
      if(f.lumSD < 22) s += 2; else if(f.lumSD < 38) s += 1; else if(f.lumSD > 55) s -= 1;
      if(f.coverage < 0.3) s += 1; else if(f.coverage > 0.5) s -= 1;
      if(f.ratio > 1.25) s += 1; else if(f.ratio < 0.9) s -= 1;
      if(f.sat > 60) s -= 1;
      return s;
    }
    function classifyEndorserItems(items){
      items = (items || []).slice(0, 2);
      if(!items.length) return Promise.resolve({photo:null, sign:null, method:''});
      var roles = items.map(function(it){ return endorserNameRole(it.name); });
      function pick(photoIdx, method){
        return {photo:photoIdx === null ? null : items[photoIdx],
          sign:items.length === 2 ? items[photoIdx === null ? 0 : 1 - photoIdx] : (photoIdx === null ? items[0] : null),
          method:method};
      }
      if(items.length === 1 && roles[0]) return Promise.resolve(pick(roles[0] === 'photo' ? 0 : null, 'name'));
      if(items.length === 2 && roles[0] !== roles[1] && (roles[0] || roles[1])){
        var known = roles[0] ? 0 : 1;
        return Promise.resolve(pick(roles[known] === 'photo' ? known : 1 - known, 'name'));
      }
      return Promise.all(items.map(function(it){ return analyzeEndorserImage(it.src); })).then(function(feats){
        var scores = feats.map(endorserSignatureScore);
        if(items.length === 1) return pick(scores[0] >= 2 ? null : 0, 'image');
        if(Math.abs(scores[0] - scores[1]) >= 2) return pick(scores[0] > scores[1] ? 1 : 0, 'image');
        return pick(0, 'order');
      });
    }

    /* ── 旋轉：跟商品同一條管線，影子關閉 ── */
    function setEndorserRotation(slotKey, deg, done, opts){
      var slot = window[slotKey];
      if(!slot){ if(done) done(); return Promise.resolve(); }
      var keepScale = !(opts && opts.keepScale === false);
      if(!window._bnGroundShadow){
        return loadScriptOnce('js/bn-shadow-plugin.js?v=20261223-manualcolor').then(function(){ return setEndorserRotation(slotKey, deg, done, opts); })['catch'](function(){
          BnDialog.alert('bn-shadow-plugin.js 載入失敗');
          if(done) done();
        });
      }
      var rot = window._bnGroundShadow.normalizeRotate(deg);
      slot.meta = slot.meta || {};
      if(!slot.baseSrc) slot.baseSrc = slot.meta.baseSrc || slot.src;
      var prevRot = Number(slot.meta.rotate) || 0;
      var draft = {src:slot.src, baseSrc:slot.baseSrc, ratio:slot.ratio, meta:{rotate:rot, baseSrc:slot.baseSrc}};
      var seq = (_endorserRotateJobs[slotKey] = (_endorserRotateJobs[slotKey] || 0) + 1);
      var job = window._bnGroundShadow.applyToProduct(draft, {enabled:false}).then(function(){
        if(_endorserRotateJobs[slotKey] !== seq || window[slotKey] !== slot) return;
        slot.src = draft.src; slot.ratio = draft.ratio;
        slot.meta.rotate = rot; slot.meta.baseSrc = slot.baseSrc;
        renderEndorserUI();
        broadcast({type:'bn-endorser-update-image', slot:slotKey, id:slot.id, src:slot.src, ratio:slot.ratio, rotate:rot, keepScale:keepScale});
        markStateDirty();
      })['catch'](function(err){
        if(_endorserRotateJobs[slotKey] !== seq) return;
        console.warn('[bn-editor] 代言人旋轉重算失敗', err);
        broadcast({type:'bn-endorser-update-image', slot:slotKey, id:slot.id, src:slot.src, ratio:slot.ratio, rotate:prevRot});
      }).then(function(){ if(done) done(); });
      _endorserRotatePromises[slotKey] = job;
      job.then(function(){ if(_endorserRotatePromises[slotKey] === job) delete _endorserRotatePromises[slotKey]; });
      return job;
    }
    window.addEventListener('message', function(ev){
      var d = ev.data || {};
      if(d.type === 'bn-endorser-rotate'){
        if(window._bnExporting) return;
        var rk = endorserSlotById(d.id) || (ENDORSER_SLOTS.indexOf(d.slot) !== -1 ? d.slot : null);
        var rs = rk && window[rk];
        if(!rs) return;
        var cur = Number(rs.meta && rs.meta.rotate) || 0;
        setEndorserRotation(rk, d.absolute ? (Number(d.rotate) || 0) : cur + (Number(d.delta) || 0));
        return;
      }
      if(d.type === 'bn-endorser-note-layout-update'){
        if(window._bnSuppressProductLayoutWrite || window._bnExporting) return;
        var index = d.noteIndex === 2 ? 2 : 1;
        var n = endorserNoteState(index);
        var nk = d.bnid ? String(d.bnid) : 'default';
        if(d.snapshotOnly && d.layout){
          var prevNote = n.layouts[nk];
          if(prevNote && prevNote.src && d.layout.src && String(prevNote.src) !== String(d.layout.src)) return;
        }
        if(d.layout) n.layouts[nk] = d.layout; else delete n.layouts[nk];
        /* 各版位自己算的預設位置／換圖後的相對位置只記下來，不連動其他版位 */
        if(d.snapshotOnly) return;
        syncEndorserNoteLayoutToPairs(nk, d.layout, index);
        markStateDirty();
      }
    });
    /* 小字位置跟代言人照、簽名檔同一套連動（HBN 主要指標、LPBN 第二指標，其他版位自動配合）。 */
    function syncEndorserNoteLayoutToPairs(sourceBnid, layout, index){
      if(!layout || !productLayoutSyncEligible(sourceBnid)) return;
      var n = endorserNoteState(index);
      endorserSyncTargets(sourceBnid).forEach(function(tid){
        var cloned = JSON.parse(JSON.stringify(layout));
        n.layouts[tid] = cloned;
        broadcastTo(tid, {type:'bn-endorser-note-layout-apply', noteIndex:index === 2 ? 2 : 1, layout:cloned});
      });
    }

    /* ── 編輯（裁切／去背／擦除），不提供影子 ── */
    document.addEventListener('click', function(e){
      if(!_editingEndorserSlot) return;
      var btn = e.target && e.target.closest ? e.target.closest('.hbn-plugin-modal [data-act="shadow"]') : null;
      if(!btn) return;
      e.stopPropagation(); e.preventDefault();
    }, true);
    function setEndorserEditing(slotKey){
      _editingEndorserSlot = slotKey || null;
      document.documentElement.classList.toggle('bn-endorser-editing', !!slotKey);
    }
    function watchEndorserEditorClose(){
      var modal = document.querySelector('.hbn-plugin-modal');
      if(!modal){ setEndorserEditing(null); return; }
      var mo = new MutationObserver(function(){
        if(modal.classList.contains('open')) return;
        mo.disconnect();
        setEndorserEditing(null);
      });
      mo.observe(modal, {attributes:true, attributeFilter:['class']});
    }
    function openEndorserEditor(slotKey){
      if(!window[slotKey]) return;
      if(!window.HBNProductEditorPlugin){
        loadScriptOnce('js/editor-plugin.js').then(function(){ doOpenEndorserEditor(slotKey); })['catch'](function(){ BnDialog.alert('editor-plugin.js 載入失敗'); });
        return;
      }
      doOpenEndorserEditor(slotKey);
    }
    function doOpenEndorserEditor(slotKey){
      var slot = window[slotKey];
      if(!slot || !window.HBNProductEditorPlugin) return;
      var wrap = document.getElementById('bn-edit-wrap');
      if(!wrap){
        wrap = document.createElement('div');
        wrap.id = 'bn-edit-wrap';
        wrap.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:400px;height:400px;';
        document.body.appendChild(wrap);
      }
      wrap.innerHTML = '';
      var box = document.createElement('div');
      box.className = 'editor-item';
      /* 有旋轉時在「沒旋轉的原圖」上編輯，做完再重新旋轉 */
      var base = slot.baseSrc || (slot.meta && slot.meta.baseSrc) || slot.src;
      var rotated = !!(Number(slot.meta && slot.meta.rotate) || 0);
      var openSrc = rotated ? base : slot.src;
      box.dataset.baseSrc = openSrc;
      box.style.cssText = 'position:relative;width:400px;height:400px;';
      var img = document.createElement('img');
      img.src = openSrc;
      img.style.cssText = 'width:100%;height:100%;object-fit:contain;display:block;';
      box.appendChild(img);
      wrap.appendChild(box);
      var observer = new MutationObserver(function(){
        if(!img.src || img.src === openSrc || img.src.indexOf('data:') !== 0) return;
        observer.disconnect();
        if(window[slotKey] !== slot) return;
        var edited = img.src;
        loadImg(edited).then(function(ei){
          slot.baseSrc = edited;
          slot.meta = slot.meta || {};
          slot.meta.baseSrc = edited;
          var rot = Number(slot.meta.rotate) || 0;
          if(rot) return setEndorserRotation(slotKey, rot, null, {keepScale:false});
          slot.src = edited;
          var outRatio = box.dataset && box.dataset.outputRatio ? parseFloat(box.dataset.outputRatio) : NaN;
          slot.ratio = isFinite(outRatio) && outRatio > 0 ? outRatio : ((ei.naturalWidth / ei.naturalHeight) || slot.ratio);
          renderEndorserUI();
          broadcast({type:'bn-endorser-update-image', slot:slotKey, id:slot.id, src:slot.src, ratio:slot.ratio, rotate:0});
          markStateDirty();
        })['catch'](function(){ BnDialog.alert(ENDORSER_LABEL[slotKey] + '編輯結果讀取失敗'); });
      });
      observer.observe(img, {attributes:true, attributeFilter:['src']});
      setEndorserEditing(slotKey);
      window.HBNProductEditorPlugin.open(img);
      watchEndorserEditorClose();
    }

    /* ── 左側清單 ── */
    function swapEndorserSlots(){
      var photo = window._bnEndorserPhoto, sign = window._bnEndorserSign;
      /* 角色互換後位置回到預設（照片／簽名的預設大小不同），旋轉角度保留 */
      window._bnEndorserPhoto = sign ? Object.assign({}, sign, {layouts:{}, aboveMain:false}) : null;
      window._bnEndorserSign = photo ? Object.assign({}, photo, {layouts:{}}) : null;
      renderEndorserUI();
      broadcastAllEndorser();
      markStateDirty();
    }
    function buildEndorserRowEl(slotKey){
      var slot = window[slotKey];
      var isPhoto = isEndorserPhotoSlot(slotKey);
      var isSlot1 = slotKey === '_bnEndorserPhoto' || slotKey === '_bnEndorserSign';
      var row = document.createElement('div');
      row.className = 'bn-prod-item bn-endorser-item';
      row.style.flexWrap = 'wrap'; row.style.gap = '4px';

      var img = document.createElement('img'); img.src = slot.src;
      var info = document.createElement('div');
      info.style.cssText = 'flex:1;display:flex;flex-direction:column;gap:2px;min-width:0;';
      var name = document.createElement('span');
      name.textContent = slot.name || ENDORSER_LABEL[slotKey];
      name.title = slot.name || '';
      name.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;';
      var role = document.createElement('span');
      role.textContent = isPhoto
        ? ('代言人照（' + (slot.aboveMain === true ? '在商品前面' : '在商品後面') + '）')
        : '簽名檔（蓋在最上層）';
      role.style.cssText = 'font-size:9px;font-weight:700;color:#c084fc;';
      info.appendChild(name); info.appendChild(role);
      row.appendChild(img); row.appendChild(info);

      if(isPhoto){
        var move = document.createElement('div'); move.className = 'bn-prod-move';
        var up = document.createElement('button'); up.textContent = '▲'; up.title = '往前（蓋住目前最上層的商品）';
        var down = document.createElement('button'); down.textContent = '▼'; down.title = '往後（被目前最上層的商品蓋住）';
        up.disabled = slot.aboveMain === true;
        down.disabled = slot.aboveMain !== true;
        up.style.opacity = up.disabled ? '0.3' : '1';
        down.style.opacity = down.disabled ? '0.3' : '1';
        function setAbove(v){
          if(!window[slotKey]) return;
          window[slotKey].aboveMain = v;
          renderEndorserUI();
          broadcast({type:'bn-endorser-order', slot:slotKey, aboveMain:v});
          markStateDirty();
        }
        up.addEventListener('click', function(){ setAbove(true); });
        down.addEventListener('click', function(){ setAbove(false); });
        move.appendChild(up); move.appendChild(down);
        row.appendChild(move);
      }

      var editBtn = document.createElement('button'); editBtn.textContent = '編輯';
      editBtn.title = '裁切・去背・擦除（不加影子）';
      editBtn.addEventListener('click', function(){ openEndorserEditor(slotKey); });
      row.appendChild(editBtn);

      var rotWrap = document.createElement('label');
      rotWrap.title = '旋轉角度（-180～180°）。也可以直接拖畫布上的旋轉把手，按住 Shift 以 15° 為單位。';
      rotWrap.style.cssText = 'display:inline-flex;align-items:center;gap:2px;font-size:10px;color:#8b949e;';
      var rotInp = document.createElement('input');
      rotInp.type = 'number'; rotInp.min = '-180'; rotInp.max = '180'; rotInp.step = '1';
      rotInp.value = String(Math.round(Number(slot.meta && slot.meta.rotate) || 0));
      rotInp.style.cssText = 'width:46px;padding:2px 4px;font-size:11px;background:#0d1117;color:#e6e8ef;border:1px solid #30363d;border-radius:4px;';
      var rotUnit = document.createElement('span'); rotUnit.textContent = '°';
      rotWrap.appendChild(rotInp); rotWrap.appendChild(rotUnit);
      var rotTimer = null;
      rotInp.addEventListener('input', function(){
        var v = Number(rotInp.value);
        if(!isFinite(v)) return;
        clearTimeout(rotTimer);
        rotTimer = setTimeout(function(){
          rotInp.disabled = true;
          setEndorserRotation(slotKey, v, function(){ rotInp.disabled = false; });
        }, 250);
      });
      row.appendChild(rotWrap);

      if(isSlot1){
        var swapBtn = document.createElement('button'); swapBtn.textContent = '⇄';
        swapBtn.title = isPhoto ? '自動判斷錯了：改成簽名檔（跟簽名檔對調）' : '自動判斷錯了：改成代言人照（跟代言人照對調）';
        swapBtn.addEventListener('click', swapEndorserSlots);
        row.appendChild(swapBtn);
      }

      var rmBtn = document.createElement('button'); rmBtn.textContent = '移除'; rmBtn.className = 'rm';
      rmBtn.addEventListener('click', function(){
        window[slotKey] = null;
        /* 代言人小字跟代言人照綁在一起（沒有照片就沒有小字輸入框）：移除照片時小字也一起清掉 */
        var noteIdx = slotKey === '_bnEndorserPhoto' ? 1 : (slotKey === '_bnEndorserPhoto2' ? 2 : 0);
        if(noteIdx){ var ns = endorserNoteState(noteIdx); ns.text = ''; ns.layouts = {}; }
        /* 同一位人物的簽名檔也一起移除 */
        var signKey = noteIdx === 1 ? '_bnEndorserSign' : (noteIdx === 2 ? '_bnEndorserSign2' : '');
        var hadSign = !!(signKey && window[signKey]);
        if(hadSign) window[signKey] = null;
        renderEndorserUI();
        broadcastEndorser(slotKey);
        if(hadSign) broadcastEndorser(signKey);
        if(noteIdx) broadcastEndorserNote(noteIdx);
        markStateDirty();
      });
      row.appendChild(rmBtn);
      return row;
    }

    function endorserCharUnits(ch){
      var c = ch.charCodeAt(0);
      return (c <= 0xFF || (c >= 0xFF61 && c <= 0xFF9F)) ? 0.5 : 1;
    }
    function endorserLineUnits(line){
      var n = 0;
      for(var i = 0; i < line.length; i++) n += endorserCharUnits(line[i]);
      return n;
    }
    function endorserNoteStatus(text){
      var t = String(text == null ? '' : text).replace(/\r\n?/g, '\n');
      var units = endorserLineUnits(t.replace(/\n/g, ''));
      var lines = t ? t.split('\n').length : 0;
      return {units: Math.round(units * 10) / 10, lines: lines,
        over: units > ENDORSER_NOTE_MAX_UNITS + 0.001 || lines > ENDORSER_NOTE_LINES};
    }
    /* 給曝光資源的字數上限檢查（常駐提醒、下載前硬擋）用，算法跟左側字數提示一致 */
    window._bnEndorserNoteStatus = endorserNoteStatus;
    /* 一排超過 5 字時自動流到下一排（同 MSBN 兩行欄位）；不刪字，超過 10 字或兩排時字數提示變紅。 */
    function normalizeEndorserNoteText(text){
      var lines = String(text == null ? '' : text).replace(/\r\n?/g, '\n').split('\n');
      var out = [];
      lines.forEach(function(line){
        var cur = '', units = 0;
        for(var i = 0; i < line.length; i++){
          var u = endorserCharUnits(line[i]);
          if(units + u > ENDORSER_NOTE_LINE_MAX && cur){ out.push(cur); cur = ''; units = 0; }
          cur += line[i]; units += u;
        }
        out.push(cur);
      });
      return out.join('\n');
    }
    function renderEndorserNoteUI(index){
      var suffix = index === 2 ? '2' : '';
      var n = endorserNoteState(index);
      var inp = document.getElementById('bn-endorser-note-inp' + suffix);
      /* 舊暫存是用舊的換行規則存的：不在輸入中時照現在的規則（每排 5 字）重排一次，再送給版位 */
      if(document.activeElement !== inp && n.text){
        var rewrapped = normalizeEndorserNoteText(n.text);
        if(rewrapped !== n.text){
          n.text = rewrapped;
          setTimeout(function(){ broadcastEndorserNote(index); markStateDirty(); }, 0);
        }
      }
      if(inp && document.activeElement !== inp && inp.value !== n.text) inp.value = n.text;
      var st = endorserNoteStatus(n.text);
      var cnt = document.getElementById('bn-endorser-note-count' + suffix);
      if(cnt){
        cnt.textContent = n.text
          ? st.units + '/' + ENDORSER_NOTE_MAX_UNITS + ' 字' + (st.lines > ENDORSER_NOTE_LINES ? '・超過兩排' : '')
          : '最多 10 字（兩排）';
        cnt.classList.toggle('over', st.over);
      }
      var wrap = inp && inp.closest ? inp.closest('.bn-endorser-note-wrap') : null;
      if(wrap) wrap.classList.toggle('over', st.over);
      if(typeof window.bnRefreshLimitAlert === 'function') window.bnRefreshLimitAlert();
      var auto = document.getElementById('bn-endorser-note-auto' + suffix);
      var color = document.getElementById('bn-endorser-note-color' + suffix);
      if(auto) auto.classList.toggle('on', !n.color);
      if(color && n.color && color.value.toLowerCase() !== n.color.toLowerCase()) color.value = n.color;
    }
    function initEndorserNoteUI(index){
      var suffix = index === 2 ? '2' : '';
      var inp = document.getElementById('bn-endorser-note-inp' + suffix);
      var auto = document.getElementById('bn-endorser-note-auto' + suffix);
      var color = document.getElementById('bn-endorser-note-color' + suffix);
      var timer = null;
      function commit(){
        var raw = inp.value;
        var normalized = normalizeEndorserNoteText(raw);
        if(normalized !== raw){
          var caret = inp.selectionStart;
          var atEnd = caret === raw.length;
          inp.value = normalized;
          var pos = atEnd ? normalized.length : Math.min(normalized.length, caret + (normalized.length - raw.length));
          try{ inp.setSelectionRange(pos, pos); }catch(_){ }
        }
        endorserNoteState(index).text = normalized;
        renderEndorserNoteUI(index);
        clearTimeout(timer);
        timer = setTimeout(function(){ broadcastEndorserNote(index); markStateDirty(); }, 120);
      }
      if(inp){
        /* 手打或貼上會超過 10 字（或第三排）就直接擋住，跟其他文字欄位一樣；
           選字中不擋，選完若超過就保留原文、標紅並擋下載。 */
        var wrap = inp.closest ? inp.closest('.bn-endorser-note-wrap') : null;
        var flashTimer = null;
        var nextValue = function(insert){
          var s = inp.selectionStart == null ? inp.value.length : inp.selectionStart;
          var e2 = inp.selectionEnd == null ? inp.value.length : inp.selectionEnd;
          return inp.value.slice(0, s) + insert + inp.value.slice(e2);
        };
        var wouldOverflow = function(value){
          var st = endorserNoteStatus(normalizeEndorserNoteText(value));
          return st.over;
        };
        var flash = function(){
          if(!wrap) return;
          wrap.classList.add('limit-flash');
          clearTimeout(flashTimer);
          flashTimer = setTimeout(function(){ wrap.classList.remove('limit-flash'); }, 450);
        };
        inp.addEventListener('beforeinput', function(e){
          if(e.isComposing) return;
          var type = e.inputType || '';
          if(type.indexOf('delete') === 0 || type.indexOf('history') === 0) return;
          var insert = (type === 'insertLineBreak' || type === 'insertParagraph') ? '\n' : (e.data || '');
          if(!insert) return;
          if(wouldOverflow(nextValue(insert))){ e.preventDefault(); flash(); }
        });
        inp.addEventListener('paste', function(e){
          var text = ((e.clipboardData || window.clipboardData).getData('text') || '').replace(/\r\n?/g, '\n');
          if(wouldOverflow(nextValue(text))){ e.preventDefault(); flash(); }
        });
        /* 注音／拼音選字中不改值，選完（compositionend）才整理換行 */
        inp.addEventListener('input', function(e){ if(e.isComposing) return; commit(); });
        inp.addEventListener('compositionend', commit);
      }
      if(auto) auto.addEventListener('click', function(){
        endorserNoteState(index).color = '';
        renderEndorserNoteUI(index); broadcastEndorserNote(index); markStateDirty();
      });
      if(color) color.addEventListener('input', function(){
        endorserNoteState(index).color = color.value;
        renderEndorserNoteUI(index); broadcastEndorserNote(index); markStateDirty();
      });
    }
    /* 代言人照上傳鈕：2 張滿了，或品數已滿（商品 1 品＋代言人照 1.5 品，合計 3.5 品）就鎖定 */
    function updateEndorserPhotoBtn(){
      var photoBtn = document.getElementById('bn-endorser-photo-btn');
      if(!photoBtn) return;
      var slotsFull = !firstEmptyEndorserSlot('photo');
      var budgetFull = !slotsFull && !canAddEndorserPhoto();
      var photoFull = slotsFull || budgetFull;
      var photoHasAny = !!(window._bnEndorserPhoto || window._bnEndorserPhoto2);
      photoBtn.textContent = slotsFull ? '代言人照已達上限' :
        (budgetFull ? '代言人照已達上限' :
        (photoHasAny ? '＋ 新增' : '＋ 上傳代言人照'));
      photoBtn.classList.toggle('has-img', photoHasAny);
      photoBtn.disabled = photoFull;
      photoBtn.style.opacity = photoFull ? '0.4' : '1';
      photoBtn.style.cursor = photoFull ? 'not-allowed' : 'pointer';
    }
    function renderEndorserUI(){
      updateProdUploadBtn();
      var photoBtn = document.getElementById('bn-endorser-photo-btn');
      var signBtn = document.getElementById('bn-endorser-sign-btn');
      var note1Wrap = document.getElementById('bn-endorser-note-wrap1');
      if(note1Wrap) note1Wrap.style.display = window._bnEndorserPhoto ? '' : 'none';
      var note2Wrap = document.getElementById('bn-endorser-note-wrap2');
      if(note2Wrap) note2Wrap.style.display = window._bnEndorserPhoto2 ? '' : 'none';
      updateEndorserPhotoBtn();
      if(signBtn){
        var signFull = !firstEmptyEndorserSlot('sign');
        var signHasAny = !!(window._bnEndorserSign || window._bnEndorserSign2);
        var waitingForPhoto = signFull && !window._bnEndorserSign2 && getEndorserImageCount() < 2;
        signBtn.textContent = waitingForPhoto ? '需 2 張代言人照才能新增' :
          (signFull ? '簽名檔已達上限（2 張）' : (signHasAny ? '＋ 新增第 2 張簽名檔' : '＋ 上傳簽名檔'));
        signBtn.classList.toggle('has-img', signHasAny);
        signBtn.disabled = signFull;
        signBtn.style.opacity = signFull ? '0.4' : '1';
        signBtn.style.cursor = signFull ? 'not-allowed' : 'pointer';
      }
      var list = document.getElementById('bn-endorser-list');
      if(list){
        /* 小字輸入框先放回固定位置（避免清空卡片時被一起刪掉、事件消失），再依人物分卡片 */
        var park = document.getElementById('bn-endorser-hint');
        [note1Wrap, note2Wrap].forEach(function(w){ if(w && park && park.parentNode) park.parentNode.insertBefore(w, park); });
        list.innerHTML = '';
        [[1, '_bnEndorserPhoto', '_bnEndorserSign', note1Wrap], [2, '_bnEndorserPhoto2', '_bnEndorserSign2', note2Wrap]].forEach(function(g){
          if(!window[g[1]] && !window[g[2]]) return;
          var card = document.createElement('div');
          card.className = 'bn-endorser-card';
          card.style.cssText = 'border:1px solid rgba(168,85,247,.4);border-radius:8px;margin-bottom:10px;overflow:hidden;';
          var head = document.createElement('div');
          head.textContent = '人物 ' + g[0];
          head.style.cssText = 'padding:5px 10px;font-size:12px;font-weight:600;color:#7c4dcc;background:rgba(168,85,247,.08);';
          card.appendChild(head);
          var body = document.createElement('div');
          body.style.cssText = 'padding:8px 10px;display:flex;flex-direction:column;gap:8px;';
          [g[1], g[2]].forEach(function(slotKey){ if(window[slotKey]) body.appendChild(buildEndorserRowEl(slotKey)); });
          if(g[3] && window[g[1]]){
            g[3].style.marginTop = '0';
            g[3].style.paddingTop = '8px';
            g[3].style.borderTop = '1px solid rgba(128,128,128,.18)';
            body.appendChild(g[3]);
          }
          card.appendChild(body);
          list.appendChild(card);
        });
      }
      var hint = document.getElementById('bn-endorser-hint');
      if(hint) hint.classList.toggle('on', hasEndorserImage());
      renderEndorserNoteUI(1);
      renderEndorserNoteUI(2);
      if(typeof renderProdList === 'function') renderProdList();
    }
    /* kind: 'photo' 或 'sign'；永遠填最前面的空位（最多 2 格），兩格都滿時按鈕已停用不會觸發到這裡。 */
    function initEndorserUpload(kind){
      var btn = document.getElementById('bn-endorser-' + kind + '-btn');
      var inp = document.getElementById('bn-endorser-' + kind + '-inp');
      if(!btn || !inp) return;
      btn.addEventListener('click', function(){
        if(!firstEmptyEndorserSlot(kind)) return;
        inp.click();
      });
      inp.addEventListener('change', function(){
        var file = this.files && this.files[0];
        this.value = '';
        if(!file) return;
        var slotKey = firstEmptyEndorserSlot(kind);
        if(!slotKey) return;
        var resetSeq = _endorserResetSeq;
        readFile(file).then(function(src){
          if(resetSeq !== _endorserResetSeq) return null;
          return makeEndorserSlotFromSrc(slotKey, src, file.name, window[slotKey]);
        }).then(function(slot){
          if(!slot || resetSeq !== _endorserResetSeq) return;
          window[slotKey] = slot;
          renderEndorserUI();
          broadcastEndorser(slotKey);
          markStateDirty();
        })['catch'](function(){
          if(resetSeq === _endorserResetSeq) BnDialog.alert(ENDORSER_LABEL[slotKey] + '讀取失敗，請換一張圖片再試');
        });
      });
    }

    /* ── BODA 工單：工單總覽「代言人照+簽名檔路徑」與「代言人小字」 ──
       同一包素材重送時（BODA 每讀完一批圖片、或重新整理後曝光資源載入時都會再推一次）
       不覆蓋使用者在這裡的手動調整；只有工單內容變了、或目前完全沒有代言人圖時才重新套用。
       上次套用的工單內容記在 _bnEndorserNote.woSig／woNote，跟暫存一起保存，重新整理後也認得。 */
    function endorserItemsSignature(items){
      return (items || []).map(workorderAssetKey).join('||');
    }
    function endorserWorkorderClearRequested(payload){
      /* 只有明確的空陣列才是清除；未提供欄位、或素材尚未解析成功時保留手動內容。 */
      return !!(payload && payload.replaceEndorser === true &&
        Array.isArray(payload.endorsers) && payload.endorsers.length === 0);
    }
    function clearWorkorderEndorserState(){
      _endorserResetSeq++;
      ENDORSER_SLOTS.forEach(function(slotKey){
        window[slotKey] = null;
        _endorserRotateJobs[slotKey] = (_endorserRotateJobs[slotKey] || 0) + 1;
      });
      window._bnEndorserClassifyMethod = '';
      window._bnEndorserNote = {text:'', color:'', layouts:{}};
      window._bnEndorserNote2 = {text:'', color:'', layouts:{}};
      var inp = document.getElementById('bn-endorser-note-inp');
      if(inp) inp.value = '';
      var inp2 = document.getElementById('bn-endorser-note-inp2');
      if(inp2) inp2.value = '';
    }
    function endorserWorkorderNeedsApply(payload){
      if(endorserWorkorderClearRequested(payload)) return true;
      var items = normalizeWorkorderAssets(payload && payload.endorsers, 'endorser');
      if(!payload || payload.replaceEndorser !== true || !items.length) return false;
      return endorserItemsSignature(items) !== (endorserNoteState().woSig || '') || !hasEndorserImage();
    }
    function endorserWorkorderNoteText(payload){
      var raw = payload && typeof payload.endorserNote === 'string' ? payload.endorserNote.trim() : '';
      return raw ? normalizeEndorserNoteText(raw) : '';
    }
    function endorserWorkorderNoteNeedsApply(payload){
      var text = endorserWorkorderNoteText(payload);
      var n = endorserNoteState();
      /* 只比文字本身、不比換行位置：換行規則改了，同一份工單重送也不會蓋掉手動調整 */
      var flat = function(s){ return String(s || '').replace(/\n/g, ''); };
      return !!text && (flat(text) !== flat(n.woNote) || !n.text);
    }
    function buildWorkorderEndorserSlots(payload){
      var items = normalizeWorkorderAssets(payload.endorsers, 'endorser');
      return classifyEndorserItems(items).then(function(roles){
        return Promise.all([
          roles.photo ? makeEndorserSlotFromSrc('_bnEndorserPhoto', roles.photo.src, roles.photo.name, null) : null,
          roles.sign ? makeEndorserSlotFromSrc('_bnEndorserSign', roles.sign.src, roles.sign.name, null) : null
        ]).then(function(slots){
          return {photo:slots[0], sign:slots[1], method:roles.method, sig:endorserItemsSignature(items)};
        });
      });
    }

    /* 暴露給 bn-state-plugin／工單外掛 */
    window._bnRenderEndorser = function(){ renderEndorserUI(); };
    window._bnBroadcastEndorser = function(){ broadcastAllEndorser(); };
    window._bnSetEndorserNote = function(text, index){
      endorserNoteState(index).text = normalizeEndorserNoteText(text);
      /* 外部帶入（工單）：輸入框有焦點也要換成新內容 */
      var noteInp = document.getElementById('bn-endorser-note-inp' + (index === 2 ? '2' : ''));
      if(noteInp) noteInp.value = endorserNoteState(index).text;
      renderEndorserUI();
      broadcastEndorserNote(index);
      markStateDirty();
    };
    window._bnClassifyEndorserItems = classifyEndorserItems;

    /* ══ 商品上傳（Modal） ══ */
    var modal, staged=[], heroIdx=0, rankOrder=null, currentStep=1, dragSrc=null;
    var productOptionsTourState=null;

    function insertProductUI(){
      var scroll=document.getElementById('sidebar-scroll');
      if(!scroll||document.getElementById('bn-prod-open-btn'))return;
      var target=null;
      scroll.querySelectorAll('.s-section').forEach(function(el){if(el.textContent.trim()==='排版選擇')target=el;});
      var sec=document.createElement('div');
      sec.innerHTML=[
        '<div class="s-section" style="margin-top:8px">商品圖（最多3張）</div>',
        '<div class="bn-section">',
        '  <button id="bn-prod-open-btn">＋ 上傳商品圖</button>',
        '  <div class="bn-prod-list" id="bn-prod-list"></div>',
        '</div>',
        '<div class="s-section" style="margin-top:8px">代言人（照片＋簽名檔，不加影子）</div>',
        '<div class="bn-section" id="bn-endorser-section">',
        '  <div class="bn-endorser-btns">',
        '    <button id="bn-endorser-photo-btn" class="bn-endorser-up">＋ 上傳代言人照</button>',
        '    <button id="bn-endorser-sign-btn" class="bn-endorser-up">＋ 上傳簽名檔</button>',
        '  </div>',
        '  <input type="file" id="bn-endorser-photo-inp" accept="image/*" style="display:none">',
        '  <input type="file" id="bn-endorser-sign-inp" accept="image/*" style="display:none">',
        '  <div class="bn-prod-list" id="bn-endorser-list"></div>',
        '  <div class="bn-endorser-note-wrap" id="bn-endorser-note-wrap1" style="display:none">',
        '    <label for="bn-endorser-note-inp"><span>代言人小字</span><span id="bn-endorser-note-count" class="bn-endorser-note-count">最多 10 字（兩排）</span></label>',
        '    <textarea id="bn-endorser-note-inp" rows="2" data-limit="10" placeholder="最多 10 字，每排 5 字（Enter 換第二排）"></textarea>',
        '    <div class="bn-endorser-note-color"><span>字色</span><button type="button" id="bn-endorser-note-auto" class="on" title="依小字底下的顏色自動用黑字或白字（同 MSBN）">自動黑白</button><input type="color" id="bn-endorser-note-color" value="#111827" title="手動指定字色"></div>',
        '  </div>',
        '  <div class="bn-endorser-note-wrap" id="bn-endorser-note-wrap2" style="display:none">',
        '    <label for="bn-endorser-note-inp2"><span>代言人小字</span><span id="bn-endorser-note-count2" class="bn-endorser-note-count">最多 10 字（兩排）</span></label>',
        '    <textarea id="bn-endorser-note-inp2" rows="2" data-limit="10" placeholder="最多 10 字，每排 5 字（Enter 換第二排）"></textarea>',
        '    <div class="bn-endorser-note-color"><span>字色</span><button type="button" id="bn-endorser-note-auto2" class="on" title="依小字底下的顏色自動用黑字或白字（同 MSBN）">自動黑白</button><input type="color" id="bn-endorser-note-color2" value="#111827" title="手動指定字色"></div>',
        '  </div>',
        '  <div id="bn-endorser-hint" class="bn-endorser-hint">商品算 1 品、代言人照（最多 2 張）算 1.5 品，合計最多 3.5 品，滿了就無法再上傳；簽名檔（最多 2 張）、代言人小字不占品數。代言人照、簽名檔最多各上傳 2 張。只放在 ddcard、IG、HBN、LPBN、Coin、FB POST、SCBN、活動總覽、SBA、AMS。代言人照、簽名檔、小字各自拖曳；其他版位比照各版位的％連動。</div>',
        '</div>',
        '<div class="s-section" style="margin-top:8px">背景圖</div>',
        '<div class="bn-section">',
        '  <button id="bn-bg-open-btn">⬆ 上傳背景圖</button>',
        '  <input type="file" id="bn-bg-inp" accept="image/*" style="display:none">',
        '  <div id="bn-bg-preview" style="display:none;margin-top:6px">',
        '    <div style="position:relative;margin-bottom:4px">',
        '      <img id="bn-bg-thumb" style="width:100%;max-height:60px;object-fit:cover;border-radius:5px;border:1px solid var(--border,#30363d)">',
        '      <button id="bn-bg-clear" style="position:absolute;top:3px;right:3px;background:rgba(0,0,0,.6);border:none;color:#fff;border-radius:50%;width:18px;height:18px;font-size:11px;cursor:pointer;line-height:1">✕</button>',
        '    </div>',
        '    <div id="bn-bg-summary" style="font-size:10px;color:var(--text3,#687090)">各版位可在右側獨立調整縮放和位置</div>',
        '  </div>',
        '</div>',
      ].join('');
      if(target)scroll.insertBefore(sec,target);else scroll.appendChild(sec);
      document.getElementById('bn-prod-open-btn').addEventListener('click',openModal);
      buildModal();
      initEndorserUpload('photo');
      initEndorserUpload('sign');
      initEndorserNoteUI();
      initEndorserNoteUI(2);
      renderEndorserUI();

      /* 背景圖上傳事件 */
      var bgInp = document.getElementById('bn-bg-inp');
      var bgPreview = document.getElementById('bn-bg-preview');
      var bgThumb = document.getElementById('bn-bg-thumb');
      var bgClear = document.getElementById('bn-bg-clear');
      var bgOpenBtn = document.getElementById('bn-bg-open-btn');

      /* 每個版位獨立的背景圖狀態 */
      var _bgStates = {}; /* { layoutId: {src,fit,scale,x,y} } */
      var _bgActiveId = null; /* 目前編輯的版位 id */

      function isNoImageBackgroundLayout(id, ifrEl){
        var name = getLayoutNameById(id);
        var src = '';
        try{ src = decodeURIComponent(String((ifrEl && (ifrEl.getAttribute('src') || ifrEl.src)) || '')); }catch(_){ }
        var combined = name + ' ' + src;
        if(/SearchICON_(LOGO|PRODUCT|TEXT)|首頁LOGO牆/i.test(combined)) return true;
        if(/\bAR(?:_LOGO)?\b/i.test(combined)) return true;
        return false;
      }

      function cloneBgStates(){
        var out = {};
        var hasSrc = false;
        Object.keys(_bgStates).forEach(function(id){
          var st = _bgStates[id] || {};
          var noImageBg = isNoImageBackgroundLayout(id, null);
          if(!noImageBg && st.src && st.src !== '__BN_IDB__') hasSrc = true;
          out[id] = {
            src: (!noImageBg && st.src && st.src !== '__BN_IDB__') ? st.src : null,
            fit: st.fit || 'auto',
            sizeBasis: st.sizeBasis || 'width',
            positionMode: st.positionMode || 'legacy',
            scale: st.scale !== undefined ? st.scale : 100,
            x: st.x !== undefined ? st.x : 50,
            y: st.y !== undefined ? st.y : 50,
            slab: !!st.slab,
            _initialized: !!st._initialized,
            _userEdited: !!st._userEdited,
            _orient: st._orient || ''
          };
        });

        /* 舊版背景上傳流程只存在 window._bgDataUrl；若 _bgStates 尚未建立，
           下載/本機暫存仍要把畫布上的背景圖完整帶走。 */
        if(!hasSrc && window._bgDataUrl){
          document.querySelectorAll('.preview-block iframe').forEach(function(ifrEl){
            var id = getIfrBnid(ifrEl);
            if(!id) return;
            if(isNoImageBackgroundLayout(id, ifrEl)) return;
            out[id] = out[id] || (function(){ var _dp=getDefaultBgParamsForLayout(id, ifrEl); return {fit:_dp.fit,sizeBasis:_dp.sizeBasis||'width',positionMode:'legacy',scale:_dp.scale,x:_dp.x,y:_dp.y,_initialized:true}; })();
            out[id].src = window._bgDataUrl;
            out[id].fit = out[id].fit || 'auto';
            out[id].scale = out[id].scale !== undefined ? out[id].scale : 100;
            out[id].x = out[id].x !== undefined ? out[id].x : 50;
            out[id].y = out[id].y !== undefined ? out[id].y : 50;
            out[id]._initialized = true;
          });
        }
        return out;
      }

      function refreshBgPreviewFromStates(){
        var first = null;
        Object.keys(_bgStates).some(function(id){
          if(_bgStates[id] && _bgStates[id].src){ first = _bgStates[id].src; return true; }
          return false;
        });
        if(bgThumb) bgThumb.src = first || '';
        if(bgPreview) bgPreview.style.display = first ? 'block' : 'none';
        if(bgOpenBtn) bgOpenBtn.textContent = first ? '⬆ 更換背景圖' : '⬆ 上傳背景圖';
      }

      function applyBgStates(nextStates, activeId){
        var prevStates = _bgStates || {};
        _bgStates = {};
        var hasRealSrc = false;
        if(nextStates && typeof nextStates === 'object'){
          Object.keys(nextStates).forEach(function(id){
            var st = nextStates[id] || {};
            var prev = prevStates[id] || {};
            /* __BN_IDB__ 是 本機暫存 輕量備援的佔位符，不能當成 null 廣播，否則會洗掉畫布背景。 */
            var src = isNoImageBackgroundLayout(id, null) ? null
              : (st.src === '__BN_IDB__' ? (prev.src || window._bgDataUrl || null) : (st.src || null));
            if(src) hasRealSrc = true;
            _bgStates[id] = {
              src: src,
              fit: st.fit || prev.fit || 'auto',
              sizeBasis: st.sizeBasis || prev.sizeBasis || 'width',
              positionMode: st.positionMode || (st.src === '__BN_IDB__' ? prev.positionMode : '') || 'legacy',
              scale: st.scale !== undefined ? parseInt(st.scale,10) : (prev.scale !== undefined ? prev.scale : 100),
              x: st.x !== undefined ? parseFloat(st.x) : (prev.x !== undefined ? prev.x : 50),
              y: st.y !== undefined ? parseFloat(st.y) : (prev.y !== undefined ? prev.y : 50),
              slab: !!st.slab,
              _initialized: st._initialized !== false,
              _userEdited: !!st._userEdited,
              _orient: st._orient || ''
            };
          });
        }
        /* 若載入的是舊版 JSON，只帶 legacySrc，補成每個 iframe 的背景狀態。 */
        if(!hasRealSrc && window._bgDataUrl){
          document.querySelectorAll('.preview-block iframe').forEach(function(ifrEl){
            var id = getIfrBnid(ifrEl);
            if(!id) return;
            if(isNoImageBackgroundLayout(id, ifrEl)) return;
            _bgStates[id] = _bgStates[id] || (function(){ var _dp=getDefaultBgParamsForLayout(id, ifrEl); return {fit:_dp.fit,sizeBasis:_dp.sizeBasis||'width',positionMode:'legacy',scale:_dp.scale,x:_dp.x,y:_dp.y,_initialized:true}; })();
            _bgStates[id].src = window._bgDataUrl;
          });
        }
        _bgActiveId = activeId || _bgActiveId || null;
        refreshBgPreviewFromStates();
        /* 上傳暫存後 iframe 可能尚未 ready，連續補送確保右側畫布也吃到背景圖。 */
        [0, 120, 350, 800, 1500].forEach(function(delay){
          setTimeout(function(){ buildBgPanels(); bgBroadcastAll(); }, delay);
        });
      }

      function getBgState(id){
        if(!_bgStates[id]) _bgStates[id] = {src:null,fit:'auto',sizeBasis:'width',positionMode:'legacy',scale:100,x:50,y:50};
        return _bgStates[id];
      }

      /* 暴露給 bn-state-plugin：讓下載/上傳暫存能完整包含背景圖與各版位設定 */
      window._bnGetBgStates = function(){ return cloneBgStates(); };
      window._bnSetBgStates = function(states, activeId){ applyBgStates(states, activeId); };
      window._bnGetBgActiveId = function(){ return _bgActiveId; };
      window._bnRefreshCanvasBackgrounds = function(){
        if(window._bgDataUrl){
          document.querySelectorAll('.preview-block iframe').forEach(function(ifrEl){
            var id = getIfrBnid(ifrEl);
            if(!id) return;
            if(isNoImageBackgroundLayout(id, ifrEl)) return;
            var st = getBgState(id);
            if(!st.src) st.src = window._bgDataUrl;
          });
        }
        bgBroadcastAll();
      };
      /* 懶載入的版位是在使用者往下捲動後才建立；它可能完全錯過先前
         選背景時的廣播。版位回報 bn-iframe-ready 時只補送該版位目前的
         背景狀態，不重播商品、LOGO 或任何排版訊息。 */
      window._bnBgReadyCallback = function(id){
        if(!id) return;
        var ifrEl = document.getElementById('iframe-' + id);
        if(!ifrEl) return;
        var st = getBgState(String(id));
        /* 2026-11-14：上傳 LOGO 後版位會換成同系列的另一張（例如 HBN_橫式LOGO → HBN_方式LOGO），
           背景狀態是照版位存的，新版位就回到預設、看起來像「背景調整被重置」。
           新版位還沒被手動調整過時，沿用同系列版位手動調好的縮放／位置。 */
        if(!st._userEdited || !st.src){
          var sib = findBgVariantSibling(String(id), ifrEl);
          if(sib){
            ['src','fit','sizeBasis','positionMode','scale','x','y','slab'].forEach(function(k){ if(sib[k] !== undefined) st[k] = sib[k]; });
            st._initialized = true; st._userEdited = true; st._orient = sib._orient;
          }
        }
        var sources = window._bnBgOrientationSources || null;
        if(!st.src && sources){
          st.src = getBgLayoutOrientation(String(id), ifrEl) === 'vertical'
            ? (sources.vertical || sources.horizontal)
            : (sources.horizontal || sources.vertical);
          if(st.src && !st._initialized){
            var params = getDefaultBgParamsForLayout(String(id), ifrEl);
            st.fit = params.fit; st.sizeBasis = params.sizeBasis || 'width';
            st.scale = params.scale; st.x = params.x; st.y = params.y;
            st._initialized = true;
          }
        }
        bgSendToIframe(ifrEl, String(id));
        /* 2026-11-14：懶載入的版位在 buildBgPanels 跑的當下還沒有 src（取不到 bnid），
           所以沒建「背景圖調整」面板，滑鼠移上去不會出現。就緒時補建。 */
        try{ buildBgPanels(true); }catch(_){ }
      };
      /* 精準同步單一 iframe 背景。下載圖片會用這個，避免廣播全部版位時
         把尚未 ready 或 id 取不到的 iframe 送成 null 背景。 */
      window._bnSendBgToIframe = function(ifrEl, id){
        if(!ifrEl || !id) return;
        bgSendToIframe(ifrEl, String(id));
      };
      window._bnGetBgStateForId = function(id){
        if(!id) return null;
        try{ return JSON.parse(JSON.stringify(getBgState(String(id)))); }catch(_){ return getBgState(String(id)); }
      };

      function getIfrBnid(ifrEl){
        try{
          /* 先從 src query string 取 */
          var qs = (ifrEl.src||'').split('?')[1]||'';
          var id = new URLSearchParams(qs).get('bnid');
          if(id) return String(id);
          /* fallback：延遲載入的 iframe 還沒設 src，從 data-bn-src 取；再不行用版位回報的 bnid */
          id = new URLSearchParams(((ifrEl.dataset && ifrEl.dataset.bnSrc)||'').split('?')[1]||'').get('bnid');
          if(id) return String(id);
          var m = bnFrameMetrics(ifrEl);
          if(m && m.bnid) return String(m.bnid);
        }catch(_){}
        return null;
      }

      /* SLAB 底圖走獨立的 bn-bg-slab 訊息（由 layout-runtime.js 依各版位
         自己的商品範圍/商品圖範圍高度重新計算縮放與位置），不能跟一般
         背景共用 bn-bg，否則版位收到的是「一般背景」語意，商品範圍的
         40% 提示色塊/線框、置中對齊都會跑掉。 */
      function bgPostForState(ifrEl, st, src){
        if(src && st && st.slab){
          /* 「背景圖調整」面板的縮放／水平／垂直也要能微調 SLAB 圖：
             一起送過去，由版位端疊在 DRED 對齊算出的基準上。
             scale=100、x=50、y=50 就等於純 DRED 對齊的原始位置。 */
          try{ ifrEl.contentWindow.postMessage(
            {type:'bn-bg-slab', src:src, scale:st.scale, x:st.x, y:st.y}, '*');
          }catch(_){}
          return;
        }
        try{ ifrEl.contentWindow.postMessage(
          {type:'bn-bg', src:src||null, fit:st.fit, sizeBasis:st.sizeBasis, positionMode:st.positionMode, scale:st.scale, x:st.x, y:st.y}, '*');
        }catch(_){}
      }

      function bgSendToIframe(ifrEl, id){
        var st = getBgState(id);
        var src = isNoImageBackgroundLayout(id, ifrEl) ? null : st.src;
        bgPostForState(ifrEl, st, src);
      }

      function bgBroadcastOne(id){
        document.querySelectorAll('.preview-block iframe').forEach(function(ifrEl){
          if(getIfrBnid(ifrEl) === String(id)) bgSendToIframe(ifrEl, id);
        });
      }

      function bgBroadcastAll(){
        document.querySelectorAll('.preview-block iframe').forEach(function(ifrEl){
          var id = getIfrBnid(ifrEl);
          /* id 取不到時，用 _bgActiveId 的狀態廣播給所有 iframe */
          var st = id ? getBgState(id) : (_bgActiveId ? getBgState(_bgActiveId) : null);
          if(!st) return;
          var src = (id && isNoImageBackgroundLayout(id, ifrEl)) ? null : st.src;
          bgPostForState(ifrEl, st, src);
        });
      }

      function bgBroadcast(){
        if(_bgActiveId){
          bgBroadcastOne(_bgActiveId);
        } else {
          /* activeId 未設定，廣播所有版位 */
          document.querySelectorAll('.preview-block iframe').forEach(function(ifrEl){
            var id = getIfrBnid(ifrEl);
            if(id) bgSendToIframe(ifrEl, id);
          });
        }
      }

      /* 這裡原本有一個 bn-bg-slab-clamped 的接收器：版位端把 SLAB 縮放夾在
         100% 之後，回報實際值來修正面板滑桿。現在版位端不再夾限（各版位的
         預設構圖 SCBN 127%、其餘 120% 本來就要超過 100%），沒有人會送這個
         訊息，接收器就一併移除，避免留下「會自動改掉你設定的 %」的錯覺。 */

      /* 舊的版位切換函式保留但不使用 */
      function bindBgLayoutSwitch(){
        document.querySelectorAll('.preview-block').forEach(function(block){
          block.addEventListener('click', function(){
            var ifrEl = block.querySelector('iframe');
            if(!ifrEl) return;
            var bnid = getIfrBnid(ifrEl);
            if(!bnid) return;
            _bgActiveId = bnid;
            var st = getBgState(bnid);
            /* 更新控制面板 */
            var scaleEl = document.getElementById('bn-bg-scale');
            var scaleValEl = document.getElementById('bn-bg-scale-val');
            var xEl = document.getElementById('bn-bg-x');
            var yEl = document.getElementById('bn-bg-y');
            var thumbEl = document.getElementById('bn-bg-thumb');
            var previewEl = document.getElementById('bn-bg-preview');
            var openBtnEl = document.getElementById('bn-bg-open-btn');
            if(scaleEl){ scaleEl.value = st.scale; }
            if(scaleValEl){ scaleValEl.textContent = st.scale+'%'; }
            if(xEl){ xEl.value = st.x; }
            if(yEl){ yEl.value = st.y; }
            if(thumbEl && st.src){ thumbEl.src = st.src; }
            if(previewEl){ previewEl.style.display = st.src ? 'block' : 'none'; }
            if(openBtnEl){ openBtnEl.textContent = st.src ? '⬆ 更換背景圖' : '⬆ 上傳背景圖'; }
            updateFitBtns(st.fit);
            /* 標示選取中的版位 */
            document.querySelectorAll('.preview-block').forEach(function(b){
              b.style.outline = b===block ? '2px solid #4a90e2' : '';
            });
          });
        });
        /* 預設選第一個版位 */
        var first = document.querySelector('.preview-block iframe');
        if(first && !_bgActiveId){
          var bnid = getIfrBnid(first);
          if(bnid) _bgActiveId = bnid;
        }
      }

      /* ══ 活動總覽 = HBN 的投射 ══
         活動總覽跟 HBN 是同一個版位，只差掛標。這裡把 HBN 的商品／人物／代言人／小字位置與背景，
         原封不動複製到活動總覽（HBN 在畫面上時）；活動總覽自己的紀錄一律被蓋掉，不會有兩份不一樣的狀態。
         時機：活動總覽 iframe 就緒、HBN 任何變動之後、下載前。 */
      function _ovFileOf(id){ var l = getLayoutById(id) || {}; return String(l.file || l.name || '').replace(/^.*[\\/]/, '').replace(/\.html$/i, ''); }
      function _ovHbnTwin(ovId){
        var f = _ovFileOf(ovId);
        if(!/^活動總覽/.test(f)) return null;
        var want = f.replace(/^活動總覽/, 'HBN').toLowerCase();
        var layouts = (typeof window.loadLayouts === 'function' && window.loadLayouts()) || [];
        for(var i=0;i<layouts.length;i++){
          var l = layouts[i];
          if(!l || l.enabled === false) continue;
          var ff = String(l.file || l.name || '').replace(/^.*[\\/]/, '').replace(/\.html$/i, '').toLowerCase();
          if(ff === want && document.getElementById('iframe-' + l.id)) return String(l.id);
        }
        return null;
      }
      function _ovCopyLayoutMap(holder, hbnId, ovId, send){
        if(!holder || !holder.layouts || !holder.layouts[hbnId]) return;
        var cloned = productLayoutForTarget(holder.layouts[hbnId], hbnId, ovId);
        var before = JSON.stringify(holder.layouts[ovId] || null);
        holder.layouts[ovId] = cloned;
        if(send && JSON.stringify(cloned) !== before) send(cloned);
      }
      window._bnMirrorOverview = function(ovId, silent){
        try{
          ovId = String(ovId);
          var hbnId = _ovHbnTwin(ovId);
          if(!hbnId) return false;
          (window._bnProducts || []).forEach(function(p){
            _ovCopyLayoutMap(p, hbnId, ovId, silent ? null : function(lay){ broadcastTo(ovId, {type:'bn-product-layout-apply', id:p.id, layout:lay}); });
          });
          ['_bnCharacter','_bnCharacter2','_bnEndorserPhoto','_bnEndorserPhoto2','_bnEndorserSign','_bnEndorserSign2'].forEach(function(k){
            var slot = window[k]; if(!slot) return;
            _ovCopyLayoutMap(slot, hbnId, ovId, silent ? null : function(lay){ broadcastTo(ovId, {type:'bn-character-layout-apply', id:slot.id, layout:lay}); });
          });
          [1,2].forEach(function(i){
            var n = endorserNoteState(i);
            if(n && n.text) _ovCopyLayoutMap(n, hbnId, ovId, silent ? null : function(lay){ broadcastTo(ovId, {type:'bn-endorser-note-layout-apply', noteIndex:i, layout:lay}); });
          });
          var hs = _bgStates[hbnId];
          if(hs && hs.src){
            var os = getBgState(ovId), changed = false;
            ['src','fit','sizeBasis','positionMode','scale','x','y','slab'].forEach(function(k){
              if(hs[k] !== undefined && os[k] !== hs[k]){ os[k] = hs[k]; changed = true; }
            });
            os._initialized = true;
            if(changed && !silent) bgBroadcastOne(ovId);
          }
          return true;
        }catch(e){ console.warn('[bn-editor] 活動總覽投射失敗', e); return false; }
      };
      function _ovMirrorAll(silent){
        document.querySelectorAll('.preview-block iframe').forEach(function(ifrEl){
          var id = getIfrBnid(ifrEl);
          if(id && /^活動總覽/.test(_ovFileOf(id))) window._bnMirrorOverview(id, silent);
        });
      }
      window._bnMirrorOverviewAll = _ovMirrorAll;
      var _ovTimer = 0;
      document.addEventListener('bn-state-dirty', function(){
        clearTimeout(_ovTimer);
        _ovTimer = setTimeout(function(){ _ovMirrorAll(false); }, 500);
      });

      /* 每次 iframe ready 後重新綁定 */
      var origOnIframeReady = window._bnOnIframeReady;
      window._bnOnIframeReady = function(id){
        try{ if(/^活動總覽/.test(_ovFileOf(id))) window._bnMirrorOverview(id, true); }catch(_){}
        if(typeof origOnIframeReady==='function') origOnIframeReady(id);
        setTimeout(function(){
          /* bindBgLayoutSwitch() 已停用呼叫：這個函式本身有 bug
             （內部呼叫 updateFitBtns(st.fit) 少傳了第一個 panelEl 參數，
             導致 st.fit 這個字串被誤當成 DOM 元素呼叫 .querySelectorAll，
             使用者一點擊預覽區塊就會丟出未捕捉的例外），而且它的功能
             （點擊版位切換要編輯哪個版位的背景）已經被下面「每個版位
             各自的浮動面板」（buildBgPanels）取代，不需要再呼叫這個
             舊函式，直接跳過即可。 */
          /* 把已有的狀態推給新 iframe。
             一定要走 bgPostForState()，不能直接送 bn-bg：SLAB 底圖必須用
             bn-bg-slab 才會依版位的曝品範圍重算對齊。這裡以前寫死 bn-bg，
             結果 iframe 只要重新 ready 一次（字體載入完成、版位重繪…），
             畫布上已經對好的 SLAB 底圖就會被降級成一般背景——變成置中
             縮放、商品範圍的 40% 線框也退回粉紅色塊。 */
          var st = getBgState(id);
          if(st.src && !isNoImageBackgroundLayout(id, null)){
            document.querySelectorAll('.preview-block iframe').forEach(function(ifrEl){
              var bnid = getIfrBnid(ifrEl);
              if(bnid && String(bnid)===String(id)) bgPostForState(ifrEl, st, st.src);
            });
          }
        }, 300);
      };

      /* 吸取圖片左上角 5x5px 平均色 */
      function sampleTopLeftColor(dataUrl, cb){
        var img = new Image();
        img.onload = function(){
          var c = document.createElement('canvas');
          /* 2026-11-14 修正：原本把整張圖縮成 5×5 取平均（＝全圖平均色，偏淺），改成真的取左上角 8×8 */
          var sn = Math.max(1, Math.min(8, img.naturalWidth || img.width || 1, img.naturalHeight || img.height || 1));
          c.width = sn; c.height = sn;
          var ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, sn, sn, 0, 0, sn, sn);
          var d = ctx.getImageData(0, 0, sn, sn).data;
          var r=0,g=0,b=0;
          for(var i=0;i<d.length;i+=4){ r+=d[i]; g+=d[i+1]; b+=d[i+2]; }
          var n=d.length/4;
          r=Math.round(r/n); g=Math.round(g/n); b=Math.round(b/n);
          cb('#'+[r,g,b].map(function(v){ return ('0'+v.toString(16)).slice(-2); }).join(''));
        };
        img.src = dataUrl;
      }
      function applySampledBackgroundTextPalette(dataUrl){
        sampleTopLeftColor(dataUrl, function(hex){
          if(!hex || !window.colorState || typeof window.applyColor !== 'function') return;
          window.colorState.canvasBg = hex;
          window._bnCanvasBgHardLock = hex;
          window._bnPersistentCanvasBg = hex;
          window._bnUserCanvasBgLocked = true;

          /* 背景圖的左上角色仍作為畫布鎖定色，但文字配色改用
             64×24 的文字區／視覺區分析結果。 */
          var previousKey = window.cpActiveKey;
          var previousSkip = window._bnSkipAutoTextPalette;
          window._bnSkipAutoTextPalette = true;
          window.cpActiveKey = 'canvasBg';
          try{
            window.applyColor(hex);
          }finally{
            window.cpActiveKey = previousKey;
            window._bnSkipAutoTextPalette = previousSkip;
          }

          function applyPalette(samples){
            if(typeof window.applyAutoTextPalette !== 'function') return;
            window.applyAutoTextPalette(
              samples && samples.canvasBg ? samples.canvasBg : hex,
              samples && samples.visualBg ? samples.visualBg : hex
            );
          }

          if(typeof window.sampleBackgroundColors === 'function'){
            try{
              var sampled = window.sampleBackgroundColors(dataUrl);
              if(sampled && typeof sampled.then === 'function') sampled.then(applyPalette);
              else applyPalette(null);
            }catch(_){ applyPalette(null); }
          }else{
            applyPalette(null);
          }
          markStateDirty();
        });
      }

      function updateFitBtns(panelEl, fitVal){
        if(!panelEl) return;
        panelEl.querySelectorAll('[data-fit]').forEach(function(btn){
          var active = btn.dataset.fit === fitVal || btn.dataset.fit === 'auto' && fitVal !== 'cover';
          btn.classList.toggle('on', active); /* UI-003 2D: BODA 嵌入模式以 .on 套用選中配色；不改下方 inline 邏輯 */
          btn.style.background = active ? '#1f6feb' : 'rgba(255,255,255,.06)';
          btn.style.color = active ? '#fff' : '#8b9dbf';
        });
      }

      var bgNaturalCache={};
      function getBgNatural(src){
        if(!bgNaturalCache[src])bgNaturalCache[src]=loadImg(src).then(function(image){return {w:image.naturalWidth||image.width,h:image.naturalHeight||image.height};}).catch(function(error){delete bgNaturalCache[src];throw error;});
        return bgNaturalCache[src];
      }
      function getBgContainerSize(ifrEl,image){
        /* 背景區尺寸由版位用 bn-layout-metrics 回報（不直接讀 iframe 內容）；還沒收到時用 iframe 尺寸。 */
        var m=bnFrameMetrics(ifrEl),bg=m&&(m.bg||m.canvas);
        return {w:bg&&bg.w||parseFloat(ifrEl.style.width)||ifrEl.width||image.w,
          h:bg&&bg.h||parseFloat(ifrEl.style.height)||ifrEl.height||image.h};
      }

      /* 建立每個 preview-block 右側的背景圖控制面板 */
      /* ── 2026-11-14 背景調整：同系列沿用＋版位連動 ───────────────── */
      function bgVariantKey(id){
        var n = String(getLayoutNameById(id) || '').replace(/\.html$/i,'');
        return n.replace(/[_\s-]*(橫式|方式|橫|方|無)?logo(排版)?$/i,'').toLowerCase().replace(/^活動總覽$/, 'hbn'); /* 活動總覽＝HBN 同一版位 */
      }
      function findBgVariantSibling(id, ifrEl){
        var key = bgVariantKey(id);
        if(!key) return null;
        var orient = getBgLayoutOrientation(id, ifrEl);
        var found = null, foundAny = null;
        Object.keys(_bgStates).forEach(function(other){
          if(String(other) === String(id)) return;
          var o = _bgStates[other];
          if(!o || !o.src || bgVariantKey(other) !== key) return;
          if(o._orient && o._orient !== orient) return;
          if(o._userEdited){ if(!found) found = o; }
          else if(!foundAny) foundAny = o;
        });
        return found || foundAny;
      }
      function bgLayoutLinked(id){
        try{ return typeof window._bnIsProductLayoutLocked === 'function' ? !!window._bnIsProductLayoutLocked(String(id)) : false; }catch(_){ return false; }
      }
      /* 調整一張版位的背景（舊存檔先換算成 center 座標，避免第一次調整跳位）。done(st, pre) 在真的改完後呼叫。 */
      function editBgFor(tid, tIfr, update, done){
        var st=getBgState(tid),src=st.src;
        function commit(){
          if(getBgState(tid)!==st||st.src!==src)return;
          var pre={scale:Number(st.scale),x:Number(st.x),y:Number(st.y),fit:st.fit,sizeBasis:st.sizeBasis};
          update(st);st._initialized=true;st._userEdited=true;st._orient=getBgLayoutOrientation(tid,tIfr);
          bgBroadcastOne(tid);markStateDirty();
          if(done)done(st,pre);
        }
        if(st.slab||st.positionMode==='center'){commit();return;}
        if(Number(st.x)===50&&Number(st.y)===50){st.positionMode='center';commit();return;}
        getBgNatural(src).then(function(image){
          if(getBgState(tid)!==st||st.src!==src)return;
          if(st.positionMode!=='center'){
            var size=getBgContainerSize(tIfr,image),iw,ih,factor;
            if(st.fit==='cover'||st.fit==='contain'){factor=(st.fit==='cover'?Math.max:Math.min)(size.w/image.w,size.h/image.h);iw=image.w*factor;ih=image.h*factor;}
            else if(st.fit==='height100'||st.fit==='auto'&&st.sizeBasis==='height'){ih=size.h*st.scale/100;iw=ih*image.w/image.h;}
            else{iw=size.w*st.scale/100;ih=iw*image.h/image.w;}
            st.x=50+(Number(st.x)-50)*(1-iw/size.w);st.y=50+(Number(st.y)-50)*(1-ih/size.h);st.positionMode='center';
          }
          commit();
        }).catch(function(error){console.warn('[bn-editor] 無法讀取背景尺寸，保留原構圖',error);});
      }
      /* 版位連動中的其他版位（同方向背景）跟著做同樣的調整：縮放等比例、位置同樣位移量、原尺寸／填滿同步。
         各版位原本的預設位置（例如 SCBN、FB_POST 的特殊擺法）不會被蓋掉，只疊加這次的變化量。 */
      /* 同一個版位的方／橫（無 LOGO）變體（例如 HBN_橫式LOGO 與 HBN_方式LOGO）背景一定同步，
         不受「版位連動」開關影響、也不管那個變體現在有沒有顯示：畫面一次只出現一種，之後換成另一種時
         背景大小／位置要跟現在一樣。畫布尺寸相同就直接複製數值，不同才套用這次的變化量。 */
      function syncBgToVariants(sourceId, sourceIfr, st, pre){
        var key = bgVariantKey(sourceId);
        var done = {};
        if(!key) return done;
        var orient = getBgLayoutOrientation(sourceId, sourceIfr);
        var srcSize = getLayoutCanvasSize(sourceId);
        var ratio = pre.scale ? Number(st.scale)/pre.scale : 1;
        var dx = Number(st.x) - pre.x, dy = Number(st.y) - pre.y;
        Object.keys(_bgStates).forEach(function(tid){
          if(String(tid) === String(sourceId) || bgVariantKey(tid) !== key) return;
          var t = _bgStates[tid];
          if(!t || !t.src || !!t.slab !== !!st.slab) return;
          var tIfr = document.getElementById('iframe-' + tid);
          if(isNoImageBackgroundLayout(tid, tIfr)) return;
          if(t._orient && st._orient && t._orient !== st._orient) return;
          if(tIfr && getBgLayoutOrientation(tid, tIfr) !== orient) return;
          var tSize = getLayoutCanvasSize(tid);
          var sameSize = srcSize.w > 0 && srcSize.h > 0 && Math.abs(srcSize.w - tSize.w) < 1 && Math.abs(srcSize.h - tSize.h) < 1;
          if(sameSize){
            ['fit','sizeBasis','positionMode','scale','x','y'].forEach(function(k){ if(st[k] !== undefined) t[k] = st[k]; });
          }else{
            if(st.fit !== pre.fit || st.sizeBasis !== pre.sizeBasis){ t.fit = st.fit; t.sizeBasis = st.sizeBasis; }
            if(ratio !== 1) t.scale = Math.max(1, Math.min(700, Math.round(Number(t.scale) * ratio)));
            t.x = Math.max(-100, Math.min(200, Number(t.x) + dx));
            t.y = Math.max(-100, Math.min(200, Number(t.y) + dy));
          }
          t._initialized = true; t._userEdited = true; t._orient = st._orient || t._orient;
          done[String(tid)] = true;
          if(tIfr) bgBroadcastOne(String(tid));
        });
        return done;
      }
      function propagateBgEdit(sourceId, sourceIfr, st, pre){
        var variantDone = syncBgToVariants(sourceId, sourceIfr, st, pre);
        if(!bgLayoutLinked(sourceId)) return;
        var orient = getBgLayoutOrientation(sourceId, sourceIfr);
        var ratio = pre.scale ? Number(st.scale)/pre.scale : 1;
        var dx = Number(st.x) - pre.x, dy = Number(st.y) - pre.y;
        var fitChanged = st.fit !== pre.fit || st.sizeBasis !== pre.sizeBasis;
        if(!fitChanged && ratio === 1 && !dx && !dy) return;
        document.querySelectorAll('.preview-block iframe').forEach(function(tIfr){
          var tid = getIfrBnid(tIfr);
          if(!tid || String(tid) === String(sourceId) || variantDone[String(tid)]) return;
          if(isNoImageBackgroundLayout(tid, tIfr) || !bgLayoutLinked(tid)) return;
          var t = _bgStates[tid];
          if(!t || !t.src || !!t.slab !== !!st.slab) return;
          if(getBgLayoutOrientation(tid, tIfr) !== orient) return;
          editBgFor(String(tid), tIfr, function(ts){
            if(fitChanged){ ts.fit = st.fit; ts.sizeBasis = st.sizeBasis; }
            if(ratio !== 1) ts.scale = Math.max(1, Math.min(700, Math.round(Number(ts.scale) * ratio)));
            ts.x = Math.max(-100, Math.min(200, Number(ts.x) + dx));
            ts.y = Math.max(-100, Math.min(200, Number(ts.y) + dy));
          });
        });
      }

      /* ══ 首頁LOGO牆／Campaign Card：版位內容選擇面板（選要放哪顆 LOGO、哪個商品）══
         沒有選擇（或選的已被刪除）就維持原本規則：有工單資料用工單，否則第 1 顆 LOGO＋主品。
         選擇只記在這兩個版位各自一份（window._bnSlotPicks，存進暫存的 slotPicks），不影響其他版位。 */
      window._bnSlotPicks = window._bnSlotPicks || {};
      function slotPickKeyOf(id, ifrEl){
        var src = '';
        try{ src = decodeURIComponent(String((ifrEl && (ifrEl.getAttribute('src') || ifrEl.src)) || '')); }catch(_){ }
        var all = getLayoutNameById(id) + ' ' + src;
        if(/campaign[_\s-]*card/i.test(all)) return 'campaigncard';
        if(/首頁LOGO牆/i.test(all)) return 'logowall';
        return '';
      }
      function sendSlotPick(id, ifrEl){
        var key = slotPickKeyOf(id, ifrEl);
        if(!key) return;
        var msgPick = JSON.parse(JSON.stringify(window._bnSlotPicks[key] || {}));
        msgPick.allowed = slotPickItems(key).prods.map(function(x){ return String(x.id); });
        broadcastTo(id, {type:'bn-slot-pick', pick: msgPick});
      }
      window._bnSendSlotPick = function(id){ sendSlotPick(id, document.getElementById('iframe-' + id)); };
      window._bnSendAllSlotPicks = function(){
        document.querySelectorAll('.preview-block iframe').forEach(function(f){
          var fid = getIfrBnid(f);
          if(fid) sendSlotPick(fid, f);
        });
      };
      function slotPickItems(key){
        var assets = (key === 'campaigncard' && window._bnCampaignCardAssets) || {};
        var logos = [], prods = [];
        if(assets.logo && assets.logo.src) logos.push({id:'wo', src:assets.logo.src, label:'工單', wo:true});
        (window._bnLogos || []).forEach(function(l, i){ if(l && l.src) logos.push({id:l.id, src:l.src, label:String(i + 1)}); });
        if(assets.product && assets.product.src) prods.push({id:'wo', src:assets.product.src, label:'工單', wo:true});
        /* 只列曝光資源上「有出現」的商品（有代言人照時商品會被限制件數）＋人物（代言人照） */
        var shownProducts = (window._bnProducts || []).slice().sort(function(a, b){ return (a.zOrder || 0) - (b.zOrder || 0); })
          .slice(0, getMaxProductsVisible());
        shownProducts.sort(function(a, b){ return (Number(a.position) || 0) - (Number(b.position) || 0); });
        shownProducts.forEach(function(p, i){
          if(!p || !(p.baseSrc || p.src)) return;
          var isMain = (Number(p.position) || 0) === 0;
          prods.push({id:p.id, src:p.baseSrc || p.src, label:isMain ? '主' : String(i + 1), main:isMain});
        });
        ['_bnEndorserPhoto', '_bnEndorserPhoto2'].forEach(function(slotKey, i){
          var ph = window[slotKey];
          if(ph && ph.src) prods.push({id:'endorser:' + slotKey, src:ph.src, label:'人物' + (i + 1), person:true});
        });
        return {logos:logos, prods:prods};
      }
      function slotPickBuildPanels(){
        document.querySelectorAll('.preview-block').forEach(function(block){
          if(block.querySelector('.bn-slot-pick-panel')) return;
          var ifrEl = block.querySelector('iframe');
          if(!ifrEl) return;
          var id = getIfrBnid(ifrEl);
          if(!id) return;
          var key = slotPickKeyOf(id, ifrEl);
          if(!key) return;

          var panel = document.createElement('div');
          panel.className = 'bn-slot-pick-panel';
          panel.style.cssText = [
            'position:fixed;width:150px;',
            'background:#FFFFFF;border:1px solid #DDE3E1;border-radius:8px;',
            'padding:8px;font-size:11px;color:#5B6A67;',
            'display:none;z-index:10000;',
            'box-shadow:0 4px 16px rgba(20,40,35,.18);'
          ].join('');

          function updatePos(){
            if(panel.style.display === 'none') return;
            var br = block.getBoundingClientRect();
            var ph = panel.offsetHeight || 160;
            var py = window.innerHeight / 2 - ph / 2;
            py = Math.max(br.top, Math.min(py, br.bottom - ph));
            panel.style.left = (br.right + 8) + 'px';
            panel.style.top = py + 'px';
          }
          window.addEventListener('scroll', updatePos, true);

          function thumb(item, selected, kind){
            var b = document.createElement('button');
            b.type = 'button';
            b.title = item.wo ? '使用工單帶入的內容' : (kind === 'logo' ? 'LOGO ' : '商品 ') + item.label;
            b.setAttribute('aria-label', b.title);
            b.setAttribute('aria-pressed', selected ? 'true' : 'false');
            b.style.cssText = 'position:relative;width:34px;height:34px;padding:2px;border-radius:6px;cursor:pointer;background:#fff;' +
              'border:1px solid ' + (selected ? '#357872' : '#DDE3E1') + ';' + (selected ? 'outline:2px solid #357872;outline-offset:1px;' : '');
            var im = document.createElement('img');
            im.src = item.src; im.alt = '';
            im.style.cssText = 'width:100%;height:100%;object-fit:contain;display:block;pointer-events:none;';
            b.appendChild(im);
            if(item.wo || item.main || item.person){
              var tag = document.createElement('span');
              tag.textContent = item.wo ? '工單' : (item.person ? '人' : '主');
              tag.style.cssText = 'position:absolute;right:-2px;bottom:-2px;font-size:8px;line-height:1;padding:2px 3px;border-radius:4px;color:#fff;background:#357872;';
              b.appendChild(tag);
            }
            return b;
          }
          function render(){
            var items = slotPickItems(key);
            var pick = window._bnSlotPicks[key] || {};
            var assets = (key === 'campaigncard' && window._bnCampaignCardAssets) || {};
            /* 目前實際使用的：選的不存在就用預設（工單 → 第 1 顆／主品） */
            function has(list, v){ return list.some(function(x){ return String(x.id) === String(v); }); }
            var curLogo = pick.logo && has(items.logos, pick.logo) ? pick.logo
              : (assets.logo && assets.logo.src ? 'wo' : (items.logos[0] && items.logos[0].id));
            var mainProd = items.prods.filter(function(x){ return x.main; })[0] || items.prods[0];
            var curProd = pick.product && has(items.prods, pick.product) ? pick.product
              : (assets.product && assets.product.src ? 'wo' : (mainProd && mainProd.id));
            panel.innerHTML = '<div style="font-weight:800;font-size:11.5px;margin-bottom:6px;color:#357872">版位內容</div>' +
              '<div style="margin-bottom:4px">LOGO</div><div class="sp-logos" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"></div>' +
              '<div style="margin-bottom:4px">商品</div><div class="sp-prods" style="display:flex;gap:6px;flex-wrap:wrap"></div>';
            var lw = panel.querySelector('.sp-logos'), pw = panel.querySelector('.sp-prods');
            if(!items.logos.length) lw.textContent = '尚未上傳 LOGO';
            if(!items.prods.length) pw.textContent = '尚未上傳商品';
            items.logos.forEach(function(it){
              var b = thumb(it, String(it.id) === String(curLogo), 'logo');
              b.addEventListener('click', function(){ choose('logo', it.id); });
              lw.appendChild(b);
            });
            items.prods.forEach(function(it){
              var b = thumb(it, String(it.id) === String(curProd), 'product');
              b.addEventListener('click', function(){ choose('product', it.id); });
              pw.appendChild(b);
            });
          }
          function choose(field, value){
            var cur = window._bnSlotPicks[key] ? JSON.parse(JSON.stringify(window._bnSlotPicks[key])) : {};
            cur[field] = value;
            window._bnSlotPicks[key] = cur;
            sendSlotPick(id, ifrEl);
            render();
            markStateDirty();
          }

          var hideTimer = null;
          function show(){
            clearTimeout(hideTimer);
            render();
            panel.style.display = 'block';
            updatePos();
          }
          function hide(){
            clearTimeout(hideTimer);
            hideTimer = setTimeout(function(){ panel.style.display = 'none'; }, 300);
          }
          block.style.position = 'relative';
          block.addEventListener('mouseenter', show);
          block.addEventListener('mouseleave', hide);
          panel.addEventListener('mouseenter', function(){ clearTimeout(hideTimer); });
          panel.addEventListener('mouseleave', hide);
          block.appendChild(panel);
          sendSlotPick(id, ifrEl);
        });
      }

      /* skipExisting：懶載入版位就緒時只補建新面板，不重送其他版位的背景 */
      function buildBgPanels(skipExisting){
        try{ slotPickBuildPanels(); }catch(err){ console.warn('[bn-editor] 版位內容選擇面板建立失敗', err); }
        document.querySelectorAll('.preview-block').forEach(function(block){
          if(block.querySelector('.bn-bg-panel')) {
            if(skipExisting) return;
            /* 背景圖上傳/暫存載入後，面板已存在時仍要補送目前背景到 iframe。 */
            var existedIframe = block.querySelector('iframe');
            var existedId = existedIframe ? getIfrBnid(existedIframe) : null;
            if(existedIframe && existedId) bgSendToIframe(existedIframe, existedId);
            return;
          }
          var ifrEl = block.querySelector('iframe');
          if(!ifrEl) return;
          /* SearchICON 系列版位不需要背景圖調整浮動面板（純色圓形背景，無背景圖可調） */
          if(/SearchICON/i.test(ifrEl.getAttribute('src') || '')) return;
          var id = getIfrBnid(ifrEl);
          if(!id) return;
          /* 2026-11-14：首頁LOGO牆等固定白底、不吃背景圖的版位，也不需要「背景圖調整」面板 */
          if(isNoImageBackgroundLayout(id, ifrEl)) return;
          /* Campaign Card 是固定紅底、沒有背景圖，右側改放「版位內容」選擇面板 */
          if(slotPickKeyOf(id, ifrEl) === 'campaigncard') return;

          var panel = document.createElement('div');
          panel.className = 'bn-bg-panel';
          panel.style.cssText = [
            'position:fixed;width:150px;',
            'background:#13161f;border:1px solid #2e3347;border-radius:8px;',
            'padding:8px;font-size:10px;color:#8b9dbf;',
            'display:none;z-index:10000;',
            'box-shadow:0 4px 16px rgba(0,0,0,.4);'
          ].join('');

          /* 跟隨視窗捲動：固定在版位右側，垂直置中於視窗可見區域（不超出版位範圍）*/
          function updatePanelPos(){
            if(panel.style.display === 'none') return;
            var blockRect = block.getBoundingClientRect();
            var panelH = panel.offsetHeight || 200;
            /* 水平：版位右側 8px */
            var px = blockRect.right + 8;
            /* 垂直：視窗中心，限制在版位範圍內 */
            var viewMid = window.innerHeight / 2;
            var py = viewMid - panelH / 2;
            var minY = blockRect.top;
            var maxY = blockRect.bottom - panelH;
            py = Math.max(minY, Math.min(py, maxY));
            panel.style.left = px + 'px';
            panel.style.top  = py + 'px';
          }
          window.addEventListener('scroll', updatePanelPos, true);
          panel.innerHTML = [
            '<div style="font-weight:700;margin-bottom:6px;color:#dde3f0">背景圖調整</div>',
            '<div style="display:flex;gap:3px;margin-bottom:6px">',
            '  <button data-fit="auto"    style="flex:1;padding:3px;border-radius:4px;border:none;cursor:pointer;font-size:9px">原尺寸</button>',
            '  <button data-fit="cover"   style="flex:1;padding:3px;border-radius:4px;border:none;cursor:pointer;font-size:9px">填滿</button>',
            '</div>',
            '<div style="margin-bottom:2px">縮放 <span class="bg-scale-val">100%</span></div>',
            '<input type="range" class="bg-scale" min="1" max="700" value="100" aria-label="以圖片中心縮放背景" style="width:100%;margin-bottom:4px">',
            '<div style="margin-bottom:3px">水平位置 <span class="bg-x-val">0%</span></div>',
            '<div style="display:flex;gap:6px;margin-bottom:6px"><button type="button" class="bg-nudge" data-axis="x" data-delta="-1" aria-label="背景向左" title="向左移 1%，Shift 加速" style="flex:1">←</button><button type="button" class="bg-nudge" data-axis="x" data-delta="1" aria-label="背景向右" title="向右移 1%，Shift 加速" style="flex:1">→</button></div>',
            '<div style="margin-bottom:3px">垂直位置 <span class="bg-y-val">0%</span></div>',
            '<div style="display:flex;gap:6px"><button type="button" class="bg-nudge" data-axis="y" data-delta="-1" aria-label="背景向上" title="向上移 1%，Shift 加速" style="flex:1">↑</button><button type="button" class="bg-nudge" data-axis="y" data-delta="1" aria-label="背景向下" title="向下移 1%，Shift 加速" style="flex:1">↓</button></div>',
          ].join('');

          /* 事件 */
          function setSlider(el, disabled){
            el.disabled = disabled;
            el.style.opacity = disabled ? '0.3' : '1';
            el.style.cursor  = disabled ? 'not-allowed' : 'pointer';
          }
          function updateSliderState(fitVal){
            var scaleEl = panel.querySelector('.bg-scale');
            setSlider(scaleEl, !getBgState(id).slab && /^(cover|contain)$/.test(fitVal));
            panel.querySelectorAll('.bg-nudge').forEach(function(button){setSlider(button,false);});
          }

          function editBackground(update){
            /* 2026-11-14：改用共用的 editBgFor，改完再連動到其他「版位連動」中的版位 */
            editBgFor(id, ifrEl, update, function(st, pre){
              syncPanelValues();
              propagateBgEdit(id, ifrEl, st, pre);
            });
          }

          panel.querySelectorAll('[data-fit]').forEach(function(btn){
            btn.addEventListener('click', function(){
              editBackground(function(st){if(btn.dataset.fit==='auto'&&st.fit==='height100')st.sizeBasis='height';st.fit=btn.dataset.fit;});
            });
          });
          panel.querySelector('.bg-scale').addEventListener('input', function(){
            if(this.disabled)return;
            var v = Math.max(1,Math.min(700,parseInt(this.value)||100));
            editBackground(function(st){st.scale=v;});
          });
          panel.querySelectorAll('.bg-nudge').forEach(function(button){
            function nudge(shift){
              var axis=button.dataset.axis,delta=Number(button.dataset.delta)*(shift?5:1);
              editBackground(function(st){st[axis]=Math.max(-100,Math.min(200,Number(st[axis])+delta));});
            }
            /* 2026-11-14：長按連續移動（按住 0.4 秒後每 0.08 秒移一次）；長按過後放開的那次 click 不再多移一格 */
            var holdTimer=null,repeatTimer=null,repeated=false;
            function stopHold(){clearTimeout(holdTimer);clearInterval(repeatTimer);holdTimer=repeatTimer=null;}
            button.addEventListener('pointerdown',function(event){
              if(event.button!==0)return;
              repeated=false;stopHold();
              var shift=event.shiftKey;
              holdTimer=setTimeout(function(){
                repeatTimer=setInterval(function(){repeated=true;nudge(shift);},80);
              },400);
            });
            ['pointerup','pointerleave','pointercancel','blur'].forEach(function(t){button.addEventListener(t,stopHold);});
            button.addEventListener('click',function(event){
              if(repeated){repeated=false;return;}
              nudge(event.shiftKey);
            });
          });

          /* 面板的滑桿一定要跟目前實際套用的 scale/x/y 同步，不能一直停在
             HTML 寫死的 100/50/50——不然使用者滑動之前看到的數字，
             跟目前畫布上實際套用的值對不起來，量出來的參數就不準了。
             每次要顯示面板前都重新同步一次目前的真實狀態。 */
          function syncPanelValues(){
            var st = getBgState(id);
            var scaleEl2 = panel.querySelector('.bg-scale');
            if(scaleEl2 && st.scale !== undefined){
              scaleEl2.value = st.scale;
              panel.querySelector('.bg-scale-val').textContent = st.scale + '%';
            }
            panel.querySelector('.bg-x-val').textContent = Math.round((Number(st.x)-50)*10)/10+'%';
            panel.querySelector('.bg-y-val').textContent = Math.round((Number(st.y)-50)*10)/10+'%';
            updateFitBtns(panel, st.fit || 'auto');
            updateSliderState(st.fit || 'auto');
          }

          /* 初始 fit 樣式（預設原尺寸）*/
          updateFitBtns(panel, 'auto');
          updateSliderState('auto');

          /* hover 顯示面板：用 timer 延遲隱藏，避免移到面板途中消失 */
          var _hideTimer = null;
          function showPanel(){
            var thumb = document.getElementById('bn-bg-thumb');
            if(!thumb || !thumb.src) return;
            clearTimeout(_hideTimer);
            syncPanelValues();
            if(!getBgState(id).slab)getBgNatural(getBgState(id).src).catch(function(){});
            panel.style.display = 'block';
            updatePanelPos();
          }
          function hidePanel(){
            clearTimeout(_hideTimer);
            _hideTimer = setTimeout(function(){ panel.style.display = 'none'; }, 300);
          }
          block.style.position = 'relative';
          block.addEventListener('mouseenter', showPanel);
          block.addEventListener('mouseleave', hidePanel);
          panel.addEventListener('mouseenter', function(){ clearTimeout(_hideTimer); });
          panel.addEventListener('mouseleave', hidePanel);

          block.appendChild(panel);
        });
      }

      /* 用 id 查 window.loadLayouts() 拿到「乾淨、沒有經過網址編碼」的檔名。
         之前用 ifrEl.src 這個網址字串去比對版位名稱，遇到中文字元
         （方/橫）會被瀏覽器自動轉成百分比編碼，就算加了 decodeURIComponent
         解碼，也可能因為呼叫時機、iframe src 尚未正確設定等各種原因失準。
         loadLayouts() 裡每個版位本來就存了乾淨的 name/file 字串
         （例如 "FB_POST_方LOGO"），直接查表比對，不用經過網址、不用解碼，
         最不容易出錯，這裡當作主要判斷依據。 */
      function getLayoutNameById(id){
        try{
          var layouts = (typeof window.loadLayouts === 'function') ? (window.loadLayouts() || []) : [];
          var item = layouts.find(function(l){ return String(l.id) === String(id); });
          return item ? String(item.name || item.file || '') : '';
        }catch(_){ return ''; }
      }

      function getBgLayoutOrientation(id, ifrEl){
        /*
         * 背景套用方向改用版位實際寬高比判斷，不再用名稱裡的「橫 / 方 / 直」判斷。
         * 例如「DDCard 橫 Logo」只是 Logo 排法，版位本身仍是方 / 直比例，應吃直式背景。
         *
         * 例外：FB_POST_方LOGO / FB_POST_橫LOGO / SCBN_APP 這幾個版位，
         * 畫布本身雖然是寬>高（照寬高比規則會判斷成橫式），但這幾個版位
         * 固定要吃「直式」背景圖，不要吃橫式，是這幾個版位專屬的例外，
         * 優先於下面的寬高比判斷，不影響其他版位。 */
        var layoutName = getLayoutNameById(id);
        if(/FB_POST_(方|橫)LOGO/i.test(layoutName) || /SCBN_APP/i.test(layoutName)) return 'vertical';
        try{
          /* 瀏覽器的 iframe.src 屬性回傳的是完整解析過的 URL，
             網址裡的中文字元（方/橫）會被自動轉成百分比編碼
             （例如「方」變成 %E6%96%B9），直接用中文字元的規則去比對
             這個編碼過的字串一定比對不到，這正是這個名稱例外規則一直
             沒有生效的真正原因。這裡先用 decodeURIComponent 把網址解碼
             回原本的中文字元，再做比對。這裡只當作 loadLayouts() 查不到
             資料時的備援，主要判斷已經改用上面 getLayoutNameById()。 */
          var srcName = ifrEl && ifrEl.src ? String(ifrEl.src) : '';
          try{ srcName = decodeURIComponent(srcName); }catch(_){ }
          if(/FB_POST_(方|橫)LOGO/i.test(srcName) || /SCBN_APP/i.test(srcName)) return 'vertical';
        }catch(_){ }

        function toNum(v){
          var n = parseFloat(v);
          return isFinite(n) && n > 0 ? n : 0;
        }
        function pickBySize(w, h){
          w = toNum(w); h = toNum(h);
          if(w && h) return w > h ? 'horizontal' : 'vertical';
          return '';
        }

        /* 版位尺寸由版位用 bn-layout-metrics 回報（不直接讀 iframe 內容） */
        try{
          var metrics = bnFrameMetrics(ifrEl);
          if(metrics){
            var byData = pickBySize(metrics.fw, metrics.fh);
            if(byData) return byData;
            var byCanvas = metrics.canvas ? pickBySize(metrics.canvas.w, metrics.canvas.h) : '';
            if(byCanvas) return byCanvas;
          }
        }catch(_){}

        try{
          var layouts = (typeof window.loadLayouts === 'function') ? (window.loadLayouts() || []) : [];
          var item = layouts.find(function(l){ return String(l.id) === String(id); });
          if(item){
            var byLayout = pickBySize(item.width || item.w || item.fw || item.canvasWidth, item.height || item.h || item.fh || item.canvasHeight);
            if(byLayout) return byLayout;
          }
        }catch(_){}

        return 'vertical';
      }


      function getDefaultBgFitForLayout(id, ifrEl){
        /* 一般背景預設原尺寸；橫／直版原有的縮放基準另存在 sizeBasis，
           保留初始構圖，同時讓面板的縮放與方向箭頭可直接操作。 */
        return 'auto';
      }

      /* SCBN_APP 專屬預設值：縮放 160%，位置在縮放 160% 的基礎上，
         往右微調（換算成 background-position 百分比約 43.06%，
         對應到畫布 1200px 寬、160% 縮放下大約等於視覺上往右移 50px；
         這個數字是照 CSS background-position 的公式反推出來的，
         實際效果會因為每張圖片的比例略有差異，不是每張圖都剛好精準 50px，
         但方向和大致幅度是對的，上傳實際圖片後可以再用右側面板微調）。
         垂直維持置中(50%)，其他版位維持原本 scale:100 / x:50 / y:50。 */
      function isScbnApp(id, ifrEl){
        try{
          var layoutName = getLayoutNameById(id);
          if(/SCBN_APP/i.test(layoutName)) return true;
          var srcName = ifrEl && ifrEl.src ? String(ifrEl.src) : '';
          return /SCBN_APP/i.test(srcName) || /SCBN_APP/i.test(String(id||''));
        }catch(_){ return false; }
      }
      function isFbPost(id, ifrEl){
        try{
          var layoutName = getLayoutNameById(id);
          if(/FB_POST_(方|橫)LOGO/i.test(layoutName)) return true;
          var srcName = ifrEl && ifrEl.src ? String(ifrEl.src) : '';
          try{ srcName = decodeURIComponent(srcName); }catch(_){ }
          return /FB_POST_(方|橫)LOGO/i.test(srcName);
        }catch(_){ return false; }
      }
      function isSbaPc(id, ifrEl){
        try{
          var layoutName = getLayoutNameById(id);
          if(/^SBA_PC$/i.test(layoutName)) return true;
          var srcName = ifrEl && ifrEl.src ? String(ifrEl.src) : '';
          try{ srcName = decodeURIComponent(srcName); }catch(_){ }
          return /SBA_PC/i.test(srcName);
        }catch(_){ return false; }
      }
      function isAmsBn(id, ifrEl){
        try{
          var layoutName = getLayoutNameById(id);
          if(/AMS\s*BN/i.test(layoutName)) return true;
          var srcName = ifrEl && ifrEl.src ? String(ifrEl.src) : '';
          try{ srcName = decodeURIComponent(srcName); }catch(_){ }
          return /AMS\s*BN/i.test(srcName) || /AMS\s*BN/i.test(String(id || ''));
        }catch(_){ return false; }
      }
      function getDefaultBgParamsForLayout(id, ifrEl){
        var fit = getDefaultBgFitForLayout(id, ifrEl);
        if(isScbnApp(id, ifrEl)){
          /* SCBN_APP 吃直式背景圖時：圖片寬度＝畫布寬度的 1/4（scale:25，
             畫布1200px寬 → 圖片顯示寬度300px，高度auto），位置放在
             「右邊第二格」——假設整條畫布從左到右分成4等分格子各300px
             （0-300 / 300-600 / 600-900 / 900-1200），從右邊數第二格
             是 600-900px 這一格，置中點=750px，換算成畫布寬度百分比
             ≈62.5%。這個「4等分格子」是我依你的描述推算的，如果實際
             畫面上的格子劃分方式不是這樣切，麻煩告訴我正確的格子寬度，
             我可以重新換算這個百分比。 */
          return { fit: 'width100', scale: 43, x: 71, y: 81 };
        }
        if(isSbaPc(id, ifrEl)){
          return { fit: fit, scale: 100, x: 102, y: 50 };
        }
        if(isFbPost(id, ifrEl)){
          /* FB_POST 吃直式背景圖時：位置在畫面右半部（水平置中點在畫面
             75% 的位置，也就是右半邊的正中間），放大 20%（scale:120）。 */
          return { fit: 'width100', scale: 58, x: 110, y: 82 };
        }
        if(isAmsBn(id, ifrEl)){
          /* AMS BN 方 logo／橫 logo 的預設背景：縮放 121%，水平位置 58；
             垂直位置沿用一般預設 50。 */
          return { fit: fit, scale: 121, x: 58, y: 50 };
        }
        return { fit: fit, sizeBasis:getBgLayoutOrientation(id, ifrEl)==='horizontal'?'height':'width', scale: 100, x: 50, y: 50 };
      }
      /* 暴露給 bn-bg-library-plugin.js（背景圖庫）共用：
         圖庫套用背景圖是完全獨立的另一支檔案，原本自己複製了一份
         「判斷橫式/直式、預設 fit/scale/x/y」的邏輯，沒有這幾個版位的
         專屬例外，導致「手動上傳」修好了，但「選圖庫」還是不對。
         暴露這兩個函式讓兩邊共用同一套判斷依據，以後只要改這裡一份，
         兩條路徑都會同步生效，不會再各自寫一份、各自忘記同步更新。 */
      window._bnGetBgLayoutOrientation = getBgLayoutOrientation;
      window._bnGetDefaultBgParamsForLayout = getDefaultBgParamsForLayout;
      window._bnIsNoImageBackgroundLayout = isNoImageBackgroundLayout;

      function applyBgByOrientation(horizontalSrc, verticalSrc){
        var h = horizontalSrc || null;
        var v = verticalSrc || null;
        if(!h && !v) return;
        var single = (h && !v) ? h : ((!h && v) ? v : null);
        window._bgDataUrl = h || v || single || null;
        window._bnBgOrientationSources = { horizontal:h || v || null, vertical:v || h || null };
        document.querySelectorAll('.preview-block iframe').forEach(function(ifrEl){
          var id = getIfrBnid(ifrEl);
          if(!id) return;
          var st = getBgState(id);
          if(isNoImageBackgroundLayout(id, ifrEl)){ st.src = null; st.slab = false; return; }
          var nextSrc = single || (getBgLayoutOrientation(id, ifrEl) === 'vertical' ? v : h) || h || v;
          st.src = nextSrc;
          st.slab = false;
          if(!st._initialized){
            var _dp = getDefaultBgParamsForLayout(id, ifrEl);
            st.scale = _dp.scale; st.x = _dp.x; st.y = _dp.y; st.fit = _dp.fit; st.sizeBasis=_dp.sizeBasis||'width';st.positionMode='legacy';
            st._initialized = true;
          }
        });
        if(bgThumb) bgThumb.src = h || v || '';
        if(bgPreview) bgPreview.style.display = 'block';
        if(bgOpenBtn) bgOpenBtn.textContent = '⬆ 更換背景圖';
        var sum = document.getElementById('bn-bg-summary');
        if(sum) sum.textContent = (h && v) ? '已分別套用橫式 / 直式背景，各版位可在右側獨立調整縮放和位置' : '已套用單張背景到所有版位，各版位可在右側獨立調整縮放和位置';
        bgBroadcastAll();
        markStateDirty();
        setTimeout(buildBgPanels, 100);
        applySampledBackgroundTextPalette(h || v);
      }

      function buildBgUploadModal(){
        if(document.getElementById('bn-bg-modal')) return;
        var el = document.createElement('div');
        el.id = 'bn-bg-modal';
        el.innerHTML = [
          '<div class="bn-bg-modal-box">',
          '  <div class="bn-modal-head"><h3>上傳背景圖</h3><button class="bn-modal-close" id="bn-bg-close">×</button></div>',
          '  <div class="bn-modal-body">',
          '    <div class="bn-bg-hint">左邊放橫式背景、右邊放直式背景。只放一邊時會套用到全部版位；兩邊都有時，系統會依每個版位的實際寬高比判斷：寬大於高套橫式，否則套直式。</div>',
          '    <div class="bn-bg-pair-grid">',
          '      <div class="bn-bg-drop-card" id="bn-bg-hdrop">',
          '        <div class="bn-bg-drop-title">橫式背景圖</div>',
          '        <div class="bn-bg-drop-desc">拖曳到這裡，或點擊選取檔案</div>',
          '        <img id="bn-bg-himg"><div class="bn-bg-drop-name" id="bn-bg-hname"></div>',
          '        <input id="bn-bg-hinp" type="file" accept="image/*">',
          '      </div>',
          '      <div class="bn-bg-drop-card" id="bn-bg-vdrop">',
          '        <div class="bn-bg-drop-title">直式背景圖</div>',
          '        <div class="bn-bg-drop-desc">拖曳到這裡，或點擊選取檔案</div>',
          '        <img id="bn-bg-vimg"><div class="bn-bg-drop-name" id="bn-bg-vname"></div>',
          '        <input id="bn-bg-vinp" type="file" accept="image/*">',
          '      </div>',
          '    </div>',
          '  </div>',
          '  <div class="bn-modal-foot"><button class="bn-btn-skip" id="bn-bg-cancel">取消</button><button class="bn-btn-confirm" id="bn-bg-confirm">套用背景</button></div>',
          '</div>'
        ].join('');
        document.body.appendChild(el);
        var stagedH = null, stagedV = null;
        function readTo(slot, file){
          if(!file || !file.type || !file.type.startsWith('image/')) return;
          var r = new FileReader();
          r.onload = function(e){
            var dataUrl = e.target.result;
            if(slot === 'h') stagedH = dataUrl; else stagedV = dataUrl;
            var drop = document.getElementById(slot === 'h' ? 'bn-bg-hdrop' : 'bn-bg-vdrop');
            var img = document.getElementById(slot === 'h' ? 'bn-bg-himg' : 'bn-bg-vimg');
            var name = document.getElementById(slot === 'h' ? 'bn-bg-hname' : 'bn-bg-vname');
            if(drop) drop.classList.add('has-img');
            if(img) img.src = dataUrl;
            if(name) name.textContent = file.name;
          };
          r.readAsDataURL(file);
        }
        function bindDrop(slot){
          var drop = document.getElementById(slot === 'h' ? 'bn-bg-hdrop' : 'bn-bg-vdrop');
          var inp = document.getElementById(slot === 'h' ? 'bn-bg-hinp' : 'bn-bg-vinp');
          if(!drop || !inp) return;
          inp.addEventListener('change', function(){ readTo(slot, this.files && this.files[0]); this.value=''; });
          drop.addEventListener('dragover', function(e){ e.preventDefault(); drop.classList.add('over'); });
          drop.addEventListener('dragleave', function(){ drop.classList.remove('over'); });
          drop.addEventListener('drop', function(e){
            e.preventDefault(); drop.classList.remove('over');
            readTo(slot, e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]);
          });
        }
        bindDrop('h'); bindDrop('v');
        function close(){ el.classList.remove('show'); }
        document.getElementById('bn-bg-close').addEventListener('click', close);
        document.getElementById('bn-bg-cancel').addEventListener('click', close);
        el.addEventListener('click', function(e){ if(e.target === el) close(); });
        document.getElementById('bn-bg-confirm').addEventListener('click', function(){
          applyBgByOrientation(stagedH, stagedV);
          close();
        });
        window._bnOpenBgModal = function(){ el.classList.add('show'); };
      }

      buildBgUploadModal();
      if(bgOpenBtn) bgOpenBtn.addEventListener('click', function(){ if(window._bnOpenBgModal) window._bnOpenBgModal(); });

      if(bgInp){
        bgInp.addEventListener('change', function(){
          var file = this.files[0];
          if(!file) return;
          var reader = new FileReader();
          reader.onload = function(e){
            var dataUrl = e.target.result;
            window._bgDataUrl = dataUrl;
            /* 把所有版位的 src 都設成這張圖，各自保留自己的 scale/x/y/fit */
            document.querySelectorAll('.preview-block iframe').forEach(function(ifrEl){
              var id = getIfrBnid(ifrEl);
              if(!id) return;
              var st = getBgState(id);
              if(isNoImageBackgroundLayout(id, ifrEl)){ st.src = null; st.slab = false; return; }
              st.src = dataUrl;
              st.slab = false;
              /* 只有第一次上傳才重設位置，已有設定則保留 */
              if(!st._initialized){
                var _dp2 = getDefaultBgParamsForLayout(id, ifrEl);
                st.scale = _dp2.scale; st.x = _dp2.x; st.y = _dp2.y; st.fit = _dp2.fit;st.sizeBasis=_dp2.sizeBasis||'width';st.positionMode='legacy';
                st._initialized = true;
              }
            });
            bgThumb.src = dataUrl;
            bgPreview.style.display = 'block';
            if(bgOpenBtn) bgOpenBtn.textContent = '⬆ 更換背景圖';
            /* 立即廣播給所有版位 */
            bgBroadcastAll();
            markStateDirty();
            /* 建立/更新版位右側控制面板 */
            setTimeout(buildBgPanels, 100);
            /* 吸左上角顏色→自動套用背景色 */
            applySampledBackgroundTextPalette(dataUrl);
          };
          reader.readAsDataURL(file);
          bgInp.value = '';
        });

        bgClear.addEventListener('click', function(){
          /* 清除所有版位的背景圖 */
          Object.keys(_bgStates).forEach(function(id){ _bgStates[id].src = null; _bgStates[id].slab = false; });
          window._bgDataUrl = null;
          bgThumb.src = '';
          bgPreview.style.display = 'none';
          if(bgOpenBtn) bgOpenBtn.textContent = '⬆ 上傳背景圖';
          bgBroadcastAll();
          markStateDirty();
          /* 隱藏所有控制面板 */
          document.querySelectorAll('.bn-bg-panel').forEach(function(p){ p.style.display='none'; });
        });

        /* 初始化版位右側控制面板（iframe ready 後觸發） */
        setTimeout(buildBgPanels, 1000);
      }
    }

    function buildModal(){
      if(document.getElementById('bn-prod-modal'))return;
      var el=document.createElement('div');
      el.id='bn-prod-modal';
      el.innerHTML=[
        '<div class="bn-modal-box">',
        '  <div class="bn-modal-head"><h3>上傳商品圖</h3><button class="bn-modal-close" id="bn-mc">×</button></div>',
        '  <div class="bn-modal-body">',
        '    <div class="bn-step-tabs">',
        '      <button class="bn-step-tab on" id="bn-st1">① 選取圖片</button>',
        '      <button class="bn-step-tab" id="bn-st2">② 確認大小比例</button>',
        '    </div>',
        '    <div id="bn-sc1">',
        '      <div class="bn-modal-drop" id="bn-mdrop">',
        '        <div style="font-size:22px;margin-bottom:4px">🖼️</div>',
        '        <div style="font-size:13px;font-weight:700;color:#dde3f0">拖曳或點擊選取圖片</div>',
        '        <p id="bn-mmax-hint" style="margin:4px 0 0;font-size:11px">最多3張，可多選</p>',
        '        <input id="bn-mfinp" type="file" accept="image/*" multiple>',
        '      </div>',
        '      <div class="bn-preview-grid" id="bn-mpgrid"></div>',
        '      <div id="bn-mno" style="text-align:center;color:#687090;font-size:12px;padding:8px">尚未選取圖片</div>',
        '      <div class="bn-limit-msg" id="bn-mlimit"></div>',
        '    </div>',
        '    <div id="bn-sc2" style="display:none">',
        '      <div style="font-size:12px;color:#4a90e2;background:rgba(74,144,226,.08);border:1px solid rgba(74,144,226,.2);border-radius:10px;padding:8px 12px;margin-bottom:14px;line-height:1.8">',
        '        ・<b style="color:#dde3f0">最前面 = 主品</b>，放中間最大<br>',
        '        ・左側配品第二大，右側配品最小<br>',
        '        ・用 ← → 箭頭或拖曳調整順序',
        '      </div>',
        '      <div class="bn-rank-row" id="bn-rrow"></div>',
        '      <div class="bn-rank-hint">圖片高度反映構圖時的相對大小</div>',
        '    </div>',
        '  </div>',
        '  <div class="bn-modal-foot">',
        '    <button class="bn-btn-skip" id="bn-mback" style="display:none">← 上一步</button>',
        '    <button class="bn-btn-skip" id="bn-mskip">跳過，直接套用</button>',
        '    <button class="bn-btn-confirm" id="bn-mnext">下一步 →</button>',
        '  </div>',
        '</div>',
      ].join('');
      document.body.appendChild(el);
      modal=el;

      // 事件綁定
      document.getElementById('bn-mc').addEventListener('click',closeModal);
      modal.addEventListener('click',function(e){if(e.target===modal)closeModal();});
      document.getElementById('bn-st1').addEventListener('click',function(){if(currentStep!==1)showStep(1);});
      document.getElementById('bn-st2').addEventListener('click',function(){if(currentStep!==2&&staged.length&&staged.length<=MAX_PROD)showStep(2);});
      document.getElementById('bn-mnext').addEventListener('click',function(){
        if(productOptionsTourState)return;
        if(currentStep===1){if(!staged.length||staged.length>MAX_PROD)return;showStep(2);}
        else{applyWithOrder(rankOrderToHeroFirst());closeModal();}
      });
      document.getElementById('bn-mback').addEventListener('click',function(){showStep(1);});
      document.getElementById('bn-mskip').addEventListener('click',function(){
        if(productOptionsTourState)return;
        if(!staged.length){closeModal();return;}
        applyWithOrder(staged.slice(0,MAX_PROD),true);closeModal();
      });
      var mdrop=document.getElementById('bn-mdrop');
      var mfinp=document.getElementById('bn-mfinp');
      mdrop.addEventListener('click',function(e){if(e.target===mfinp)return;mfinp.click();});
      mdrop.addEventListener('dragover',function(e){e.preventDefault();this.classList.add('over');});
      mdrop.addEventListener('dragleave',function(){this.classList.remove('over');});
      mdrop.addEventListener('drop',function(e){e.preventDefault();this.classList.remove('over');handleFiles(Array.from(e.dataTransfer.files));});
      mfinp.addEventListener('change',function(){handleFiles(Array.from(this.files));this.value='';});
    }

    function openModal(){
      if(productOptionsTourState)return;
      /* 可上傳的商品張數跟著代言人照占用的品數（0 張照片＝3、1 張＝2、2 張＝0） */
      MAX_PROD=Math.max(1,Math.min(3,getMaxProductsVisible()));
      var maxHint=document.getElementById('bn-mmax-hint'); if(maxHint) maxHint.textContent='最多'+MAX_PROD+'張，可多選';
      staged=window._bnProducts.map(function(p){return{src:p.src,name:p.name,ratio:p.ratio,fromExisting:true,id:p.id,baseSrc:p.baseSrc,meta:p.meta?JSON.parse(JSON.stringify(p.meta)):undefined};});
      heroIdx=0; rankOrder=null; currentStep=1;
      renderPreview(); updateLimit(); showStep(1);
      modal.classList.add('show');
    }
    function closeModal(){
      if(productOptionsTourState){closeProductOptionsTour();return;}
      modal.classList.remove('show');
    }

    /* 教學專用：使用真正的第二頁與 renderRankRow，但不套用、不重建商品。
       使用獨立的暫存資料／排序容器；離開時連原有 DOM 與事件一起還原。 */
    function productOptionsDemoItems(){
      var art=[
        {id:'tour-speaker',name:'藍色喇叭',body:'<rect x="44" y="24" width="112" height="198" rx="24" fill="#83b6e4" stroke="#d1e7fa" stroke-width="3"/><rect x="54" y="72" width="92" height="128" rx="15" fill="#355775"/><circle cx="100" cy="111" r="23" fill="#182e43" stroke="#7496b3" stroke-width="6"/><circle cx="100" cy="166" r="23" fill="#182e43" stroke="#7496b3" stroke-width="6"/><circle cx="100" cy="48" r="10" fill="#eff6fc"/>'},
        {id:'tour-headphones',name:'橘色耳機',body:'<path d="M42 139V96a58 58 0 0 1 116 0v43" fill="none" stroke="#edb482" stroke-width="22"/><path d="M42 139V96a58 58 0 0 1 116 0v43" fill="none" stroke="#ffdbb9" stroke-width="9"/><rect x="23" y="116" width="43" height="89" rx="19" fill="#dd8650" stroke="#ffdbb9" stroke-width="3"/><rect x="134" y="116" width="43" height="89" rx="19" fill="#dd8650" stroke="#ffdbb9" stroke-width="3"/><path d="M62 133v55M138 133v55" stroke="#754a38" stroke-width="8" stroke-linecap="round"/>'},
        {id:'tour-bottle',name:'紫色保養瓶',body:'<rect x="75" y="15" width="50" height="54" rx="7" fill="#e9def4"/><path d="M78 18h44v7H78z" fill="#bca0d9"/><rect x="54" y="64" width="92" height="158" rx="21" fill="#b397d7" stroke="#e9def4" stroke-width="3"/><path d="M67 88v99" stroke="#f3ebff" stroke-width="7" stroke-linecap="round" opacity=".5"/><rect x="66" y="117" width="68" height="64" rx="4" fill="#f8f1ff"/><path d="M82 138h36M87 150h26M91 162h18" stroke="#8a6baa" stroke-width="4" stroke-linecap="round"/>'}
      ];
      return art.map(function(item){return {id:item.id,name:item.name,ratio:200/240,src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="240" viewBox="0 0 200 240">'+item.body+'</svg>')};});
    }
    function closeProductOptionsTour(){
      var saved=productOptionsTourState;if(!saved)return;
      productOptionsTourState=null;
      saved.events.forEach(function(type){modal.removeEventListener(type,saved.blockInput,true);});
      if(saved.previewRow.parentNode)saved.previewRow.parentNode.replaceChild(saved.row,saved.previewRow);
      staged=saved.staged;heroIdx=saved.heroIdx;rankOrder=saved.rankOrder;currentStep=saved.currentStep;dragSrc=saved.dragSrc;
      saved.views.forEach(function(view){
        view.attrs.forEach(function(attr){if(attr.value===null)view.el.removeAttribute(attr.name);else view.el.setAttribute(attr.name,attr.value);});
        if(view.text!==null)view.el.textContent=view.text;
      });
      if(saved.intro)saved.intro.el.innerHTML=saved.intro.html;
      if(saved.hint)saved.hint.el.textContent=saved.hint.text;
      if(saved.parent&&modal.parentNode!==saved.parent)saved.parent.insertBefore(modal,saved.next&&saved.next.parentNode===saved.parent?saved.next:null);
      saved.scrolls.forEach(function(scroll){scroll.el.scrollTop=scroll.top;scroll.el.scrollLeft=scroll.left;});
    }
    function openProductOptionsTour(options){
      if(productOptionsTourState||window._bnExporting||window._bnStateDownloading)return null;
      var interactive=!!(options&&options.interactiveDemo),host=interactive&&options.host;
      if(interactive&&(!host||host!==document.getElementById('shopee-tour-root')||!host.isConnected))return null;
      if(!modal)buildModal();
      if(!modal||modal.classList.contains('show'))return null;
      var row=document.getElementById('bn-rrow');if(!row)return null;
      var views=[modal].concat(['bn-sc1','bn-sc2','bn-st1','bn-st2','bn-mback','bn-mnext','bn-mskip','bn-mfinp','bn-mc'].map(function(id){return document.getElementById(id);}));
      if(views.some(function(el){return !el;}))return null;
      var saved={staged:staged,heroIdx:heroIdx,rankOrder:rankOrder,currentStep:currentStep,dragSrc:dragSrc,
        interactive:interactive,parent:modal.parentNode,next:modal.nextSibling,
        row:row,previewRow:row.cloneNode(false),events:['click','change','input','drop','dragstart','dragover'],
        views:views.map(function(el){return {el:el,text:/^(bn-mnext|bn-mskip)$/.test(el.id)?el.textContent:null,
          attrs:['class','style','hidden','disabled','inert','aria-hidden','data-bn-product-tour'].map(function(name){return {name:name,value:el.getAttribute(name)};})};}),
        scrolls:Array.from(modal.querySelectorAll('.bn-modal-body')).map(function(el){return {el:el,top:el.scrollTop,left:el.scrollLeft};})};
      saved.blockInput=function(event){
        if(interactive&&saved.previewRow.contains(event.target)&&/^(click|dragstart|dragover|drop)$/.test(event.type))return;
        event.preventDefault();event.stopImmediatePropagation();
      };
      productOptionsTourState=saved;
      try{
        row.parentNode.replaceChild(saved.previewRow,row);
        staged=interactive?productOptionsDemoItems():(window._bnProducts||[]).slice().sort(function(a,b){return (a.position||0)-(b.position||0);}).slice(0,MAX_PROD).map(function(p){
          return {src:p.src,name:p.name,ratio:p.ratio,fromExisting:true,id:p.id};
        });
        heroIdx=0;rankOrder=null;dragSrc=null;
        showStep(2);
        if(interactive){
          var intro=document.getElementById('bn-sc2').firstElementChild,hint=document.getElementById('bn-sc2').querySelector('.bn-rank-hint');
          if(intro){saved.intro={el:intro,html:intro.innerHTML};intro.innerHTML='・<b style="color:#dde3f0">中間 = 最大主品，圖層在最下面</b><br>・拖曳任一示範商品到另一張上，即可互換位置<br>・只調整教學示範，不會套用到正式商品';}
          if(hint){saved.hint={el:hint,text:hint.textContent};hint.textContent='試試滑鼠拖曳換位；也可用左右箭頭。中間始終是較大的主品。';}
          host.appendChild(modal);modal.removeAttribute('inert');modal.removeAttribute('aria-hidden');
        }
        if(!staged.length){
          var empty=document.createElement('div');empty.className='bn-rank-hint';
          empty.textContent='尚未上傳商品；上傳後，這裡會顯示商品的大小比例與左右排序。';
          saved.previewRow.appendChild(empty);
        }
        ['bn-mnext','bn-mskip','bn-mback','bn-st1','bn-st2','bn-mfinp','bn-mc'].forEach(function(id){document.getElementById(id).disabled=true;});
        saved.events.forEach(function(type){modal.addEventListener(type,saved.blockInput,true);});
        if(!interactive){modal.setAttribute('inert','');modal.setAttribute('aria-hidden','true');}
        modal.setAttribute('data-bn-product-tour',interactive?'interactive':'true');modal.classList.add('show');
        return {element:modal,panel:modal.querySelector('.bn-modal-box'),count:staged.length,interactive:interactive,
          close:function(){if(productOptionsTourState===saved)closeProductOptionsTour();}};
      }catch(error){closeProductOptionsTour();throw error;}
    }
    window.BNProductOptionsTour={version:'20261029-2',open:openProductOptionsTour,close:closeProductOptionsTour,
      isOpen:function(){return !!productOptionsTourState;}};

    function handleFiles(files){
      var imgs=files.filter(function(f){return f.type.startsWith('image/');});
      var toAdd=imgs.slice(0,Math.max(0,MAX_PROD-staged.length+(staged.filter(function(s){return s.fromExisting;}).length)));
      if(!toAdd.length){updateLimit();renderPreview();return;}
      Promise.all(toAdd.map(function(f){return readFile(f).then(function(src){return{file:f,src:src,name:f.name.replace(/\.[^.]+$/,''),ratio:1};});}))
        .then(function(results){results.forEach(function(r){if(staged.length<MAX_PROD)staged.push(r);});renderPreview();updateLimit();});
    }

    function updateLimit(){
      var el=document.getElementById('bn-mlimit');
      var n=staged.length;
      if(n>MAX_PROD){el.style.color='#f5a623';el.textContent='目前 '+n+' 張，請移除 '+(n-MAX_PROD)+' 張才可繼續';}
      else if(n===MAX_PROD){el.style.color='#4a90e2';el.textContent='✓ 已選 '+MAX_PROD+' 張，可繼續下一步';}
      else if(n>0){el.style.color='#687090';el.textContent='已選 '+n+' 張（最多'+MAX_PROD+'張）';}
      else{el.textContent='';}
      var btn=document.getElementById('bn-mnext');
      if(btn&&currentStep===1){var ok=n>0&&n<=MAX_PROD;btn.disabled=!ok;}
    }

    function renderPreview(){
      var grid=document.getElementById('bn-mpgrid');
      var noEl=document.getElementById('bn-mno');
      if(!grid)return;
      grid.innerHTML='';
      noEl.style.display=staged.length?'none':'';
      staged.forEach(function(item,i){
        var isHero=(i===heroIdx);
        var cell=document.createElement('div');
        cell.className='bn-preview-cell'+(isHero?' is-hero':'');
        cell.innerHTML=(isHero?'<div class="pc-hero">主品</div>':'')+
          '<img src="'+item.src+'">'+
          '<div class="pc-name">'+item.name+'</div>'+
          '<div class="pc-rm" data-ri="'+i+'">×</div>';
        cell.addEventListener('click',function(e){if(e.target.dataset.ri!==undefined)return;heroIdx=i;renderPreview();});
        cell.querySelector('.pc-rm').addEventListener('click',function(e){
          e.stopPropagation();
          staged.splice(+e.target.dataset.ri,1);
          if(heroIdx>=staged.length)heroIdx=Math.max(0,staged.length-1);
          renderPreview();updateLimit();
        });
        grid.appendChild(cell);
      });
    }

    /* ── Step 2: 排序 ── */
    /* 排序確認(step2)畫面的「視覺位置→角色」對照表，刻意跟最終畫布的排版視覺順序
       保持一致：主品(hero)在畫面上要「置中」，左配品在左、右配品在右
       （n=2 時比照畫布的特例：左＝配品、右＝主品，畫布本來就是這樣排）。
       這樣使用者在 step2 看到的排列，跟套用後畫布上看到的排列會是同一種視覺順序，
       不會出現「這裡明明排第一個，套用後卻跑到中間」的落差。 */
    function rankRoleMap(n){
      if(n<=1) return ['hero'];
      if(n===2) return ['left','hero'];
      return ['left','hero','right'];
    }

    /* 預設圖層順序：匯入後畫面上是左／中／右，
       中間主品固定在最下面，左右配品疊在主品前面。
       zOrder 越小代表越上層；因此主品（position=0）要放最後。 */
    function defaultProductZOrder(position, count){
      count = Math.max(1, Number(count) || 1);
      position = Number(position);
      if(!isFinite(position) || position < 0) position = 0;
      return position === 0 ? Math.max(0, count - 1) : Math.max(0, position - 1);
    }

    function initRankOrder(){
      var n = staged.length;
      var roles = rankRoleMap(n);
      var heroSlot = roles.indexOf('hero');
      var others = [];
      staged.forEach(function(_,i){ if(i!==heroIdx) others.push(i); });
      rankOrder = new Array(n);
      if(heroSlot >= 0 && heroSlot < n) rankOrder[heroSlot] = heroIdx;
      var oi = 0;
      for(var s=0; s<n; s++){
        if(s === heroSlot) continue;
        rankOrder[s] = others[oi++];
      }
    }

    function renderRankRow(){
      var row=document.getElementById('bn-rrow');
      if(!row)return;
      var demoMode=!!(productOptionsTourState&&productOptionsTourState.interactive);
      if(demoMode){
        var fresh=row.cloneNode(false);row.parentNode.replaceChild(fresh,row);row=fresh;productOptionsTourState.previewRow=row;
      }
      function currentDemo(){return !demoMode||productOptionsTourState&&productOptionsTourState.previewRow===row;}
      row.innerHTML='';
      var roles = rankRoleMap(rankOrder.length);
      var roleLabels  = {hero:'中間主品（最下面）', left:'左側配品', right:'右側配品'};
      var roleHeights = {hero:120, left:95, right:75};
      dragSrc=null;

      rankOrder.forEach(function(itemIdx,pos){
        var item=staged[itemIdx];
        if(!item)return;
        var role = roles[pos] || 'left';
        var h=roleHeights[role]||75;
        var w=Math.round(h*(item.ratio||1));

        var card=document.createElement('div');
        card.className='bn-rank-card'; card.dataset.pos=pos; card.draggable=true;
        if(demoMode)card.dataset.tourProduct=item.id;

        var wrap=document.createElement('div');
        wrap.className='bn-rank-img-wrap'; wrap.style.cssText='width:'+w+'px;height:'+h+'px;';
        var img=document.createElement('img');
        img.src=item.src; img.style.cssText='height:'+h+'px;width:auto;max-width:'+w+'px;';
        if(demoMode){img.draggable=false;img.alt=item.name+'（教學示範）';}
        wrap.appendChild(img);

        if(pos>0){
          var al=document.createElement('button');al.className='bn-rank-arrow left-arr';al.textContent='‹';al.title='往左移';
          al.addEventListener('click',function(e){e.stopPropagation();if(!currentDemo())return;var t=rankOrder[pos];rankOrder[pos]=rankOrder[pos-1];rankOrder[pos-1]=t;renderRankRow();});
          wrap.appendChild(al);
        }
        if(pos<rankOrder.length-1){
          var ar=document.createElement('button');ar.className='bn-rank-arrow right-arr';ar.textContent='›';ar.title='往右移';
          ar.addEventListener('click',function(e){e.stopPropagation();if(!currentDemo())return;var t=rankOrder[pos];rankOrder[pos]=rankOrder[pos+1];rankOrder[pos+1]=t;renderRankRow();});
          wrap.appendChild(ar);
        }
        card.appendChild(wrap);

        var nameEl=document.createElement('div');nameEl.className='bn-rank-name';nameEl.textContent=item.name;card.appendChild(nameEl);
        var tagEl=document.createElement('div');tagEl.className='bn-rank-tag '+role;tagEl.textContent=roleLabels[role]||'配品';card.appendChild(tagEl);

        card.addEventListener('dragstart',function(e){if(!currentDemo())return;dragSrc=+card.dataset.pos;e.dataTransfer.effectAllowed='move';if(demoMode)e.dataTransfer.setData('text/plain',item.id);setTimeout(function(){card.classList.add('dragging');},0);});
        card.addEventListener('dragend',function(){card.classList.remove('dragging');hideLine();dragSrc=null;});
        row.appendChild(card);
      });

      /* drop line */
      var line=document.createElement('div');line.className='bn-drop-line';row.appendChild(line);
      function hideLine(){line.style.display='none';}
      function getInsertIdx(cx){var cards=Array.from(row.querySelectorAll('.bn-rank-card'));for(var i=0;i<cards.length;i++){var r=cards[i].getBoundingClientRect();if(cx<r.left+r.width*.5)return i;}return cards.length;}
      function showLine(cx){var cards=Array.from(row.querySelectorAll('.bn-rank-card'));var rr=row.getBoundingClientRect();var idx=getInsertIdx(cx);var lx;if(!cards.length){lx=0;}else if(idx===0){lx=cards[0].getBoundingClientRect().left-rr.left-8;}else if(idx>=cards.length){lx=cards[cards.length-1].getBoundingClientRect().right-rr.left+8;}else{lx=(cards[idx-1].getBoundingClientRect().right+cards[idx].getBoundingClientRect().left)/2-rr.left;}line.style.left=Math.round(lx)+'px';line.style.display='block';}
      row.addEventListener('dragover',function(e){if(!currentDemo()||dragSrc===null)return;e.preventDefault();showLine(e.clientX);});
      row.addEventListener('dragleave',function(e){if(!row.contains(e.relatedTarget))hideLine();});
      row.addEventListener('drop',function(e){
        e.preventDefault();hideLine();if(!currentDemo()||dragSrc===null)return;
        var target=demoMode&&e.target.closest&&e.target.closest('.bn-rank-card');
        if(target&&row.contains(target)){var to=+target.dataset.pos,temp=rankOrder[dragSrc];rankOrder[dragSrc]=rankOrder[to];rankOrder[to]=temp;}
        else{var idx=getInsertIdx(e.clientX);var moved=rankOrder.splice(dragSrc,1)[0];if(idx>dragSrc)idx--;rankOrder.splice(idx,0,moved);}
        dragSrc=null;renderRankRow();
      });
    }

    function showStep(n){
      currentStep=n;
      document.getElementById('bn-sc1').style.display=n===1?'':'none';
      document.getElementById('bn-sc2').style.display=n===2?'':'none';
      document.getElementById('bn-st1').classList.toggle('on',n===1);
      document.getElementById('bn-st2').classList.toggle('on',n===2);
      document.getElementById('bn-mback').style.display=n===2?'':'none';
      document.getElementById('bn-mnext').textContent=n===1?'下一步 →':'確認並套用';
      document.getElementById('bn-mskip').textContent=n===1?'跳過，直接套用':'跳過比例，直接套用';
      document.getElementById('bn-mnext').disabled=false;
      if(n===1)updateLimit();
      if(n===2){initRankOrder();renderRankRow();}
    }

    /* ── 套用 ──
       注意：這裡假設 orderedItems 是「主品優先」順序：[0]=主品/中，[1]=左配，[2]=右配。
       step2 的 rankOrder 現在是「視覺左到右」順序（跟畫面看到的一致），
       呼叫端（確認並套用按鈕）需要先轉換成主品優先順序才能傳進來，
       「跳過，直接套用」這條路徑則本來就是用 staged 的上傳順序，也符合主品優先假設。 */
    async function applyWithOrder(orderedItems,skipRatio){
      if(productOptionsTourState)return;
      if(!orderedItems.length)return;
      /* 清除舊商品 */
      var oldIds=window._bnProducts.map(function(p){return p.id;});
      oldIds.forEach(function(id){broadcast({type:'bn-product-remove',id:id});});
      window._bnProducts=[];

      var sizeRatios=skipRatio?null:[1,0.85,0.72];
      for(var i=0;i<orderedItems.length;i++){
        var item=orderedItems[i];
        var src=item.src;
        /* 如果是已有的商品直接用，否則先 autoTrim */
        if(!item.fromExisting){
          var img=await loadImg(src);
          var trimmed=autoTrim(img);
          src=trimmed.src;
          item.ratio=trimmed.ratio;
        }
        var id='p'+Date.now()+'_'+i;
        var sizeScale=sizeRatios?sizeRatios[i]||0.72:1;
        /* position: 0=主品(中), 1=左配, 2=右配 */
        var positionMap = [0, 1, 2];
        var pos = positionMap[i] !== undefined ? positionMap[i] : i;
        var zOrder = defaultProductZOrder(pos, orderedItems.length);
        var prod = {id:id,src:src,ratio:item.ratio||1,name:item.name,sizeScale:sizeScale,position:pos,zOrder:zOrder};
        if(item.baseSrc) prod.baseSrc = item.baseSrc;
        if(item.meta) prod.meta = JSON.parse(JSON.stringify(item.meta));
        /* 新上傳的商品：自動合成貼地陰影（bn-shadow-plugin.js）。
           baseSrc 保留去背/裁切後的原圖，src 換成「原圖＋影子」。 */
        if(!item.fromExisting && !window._bnGroundShadow){
          /* 影子外掛按需載入：還沒載入就先載，不然新商品沒有影子也沒有商品本體範圍 */
          try{ await loadScriptOnce('js/bn-shadow-plugin.js?v=20261223-manualcolor'); }catch(err){ console.warn('[bn-editor] 影子外掛載入失敗', err); }
        }
        if(!item.fromExisting && window._bnGroundShadow){
          try{
            prod.baseSrc = src;
            await window._bnGroundShadow.applyToProduct(prod, window._bnGroundShadow.DEFAULT);
          }catch(err){ console.warn('[bn-editor] 自動影子合成失敗', err); prod.src = src; }
        }
        window._bnProducts.push(prod);
        broadcast({type:'bn-product-add',id:id,src:prod.src,ratio:prod.ratio||1,name:item.name,index:i,sizeScale:sizeScale,position:pos,zOrder:zOrder,layoutById:item.layouts||null,layout:item.layout||null,rotate:(prod.meta&&prod.meta.rotate)||0,productRect:prod.meta&&prod.meta.productRect});
        await new Promise(function(r){setTimeout(r,50);});
      }
      renderProdList();
      /* ★ 上傳後一定要補送一次 z-index 順序。bn-product-add 本身不設 z-index，
         這裡直接同步，確保畫布跟工具列都維持「中間主品在最下面」的預設。 */
      broadcastZOrder();
      markStateDirty();
    }

    /* 把 rankOrder（step2 畫面上的視覺左到右順序）轉換成 applyWithOrder 需要的
       「主品優先」順序：[主品, 左配, 右配]（缺誰就跳過）。 */
    function rankOrderToHeroFirst(){
      var roles = rankRoleMap(rankOrder.length);
      var out = [];
      var heroSlot = roles.indexOf('hero');
      if(heroSlot >= 0) out.push(rankOrder[heroSlot]);
      roles.forEach(function(r, idx){ if(r === 'left') out.push(rankOrder[idx]); });
      roles.forEach(function(r, idx){ if(r === 'right') out.push(rankOrder[idx]); });
      return out.map(function(i){ return staged[i]; });
    }

    /* 大中小位置標籤 */
    var POS_LABELS = ['主品（中）', '左配品', '右配品'];
    var POS_COLORS = ['#4a90e2', '#687090', '#687090'];

    /* 商品圖已滿 3 張時鎖住上傳鈕（比照代言人照／簽名檔），避免按了沒反應看起來像壞掉；
       原本的按鈕文字（曝光資源側欄會改成「點擊上傳商品圖」）先記下，移除商品後還原。 */
    function updateProdUploadBtn(){
      var btn=document.getElementById('bn-prod-open-btn');
      if(!btn)return;
      var full=!canAddProduct();
      if(full){
        if(!btn.classList.contains('at-cap'))btn.dataset.bnLabel=btn.textContent;
        var allowedProducts=getMaxProductsVisible();
        btn.textContent='商品圖已達上限';
      }else if(btn.classList.contains('at-cap')&&btn.dataset.bnLabel){
        btn.textContent=btn.dataset.bnLabel;
      }
      btn.classList.toggle('at-cap',full);
      btn.disabled=full;
      btn.style.opacity=full?'0.4':'1';
      btn.style.cursor=full?'not-allowed':'pointer';
    }
    function renderProdList(){
      updateProdUploadBtn();
      try{ updateEndorserPhotoBtn(); }catch(_){ }
      var list=document.getElementById('bn-prod-list');
      if(!list)return;
      list.innerHTML='';
      /* 依 position 排序顯示：主品第一 */
      var sorted = window._bnProducts.slice().sort(function(a,b){
        var pa = a.position !== undefined ? a.position : 99;
        var pb = b.position !== undefined ? b.position : 99;
        return pa - pb;
      });
      /* 初始化舊資料沒有記錄的 zOrder；新的預設是中間主品在最下面。 */
      sorted.forEach(function(p, i){
        if(p.zOrder === undefined){
          var position = p.position !== undefined ? p.position : i;
          p.zOrder = defaultProductZOrder(position, sorted.length);
        }
      });
      /* z-index 排序：zOrder 小的在上面（蓋住其他） */
      var zSorted = window._bnProducts.slice().sort(function(a,b){
        return (a.zOrder||0) - (b.zOrder||0);
      });
      /* 工具列顯示用 zSorted（前面的蓋住後面的）。
         人物圖現在是跟「目前最上層（z-order 排序最前面）」的商品放在一起，
         不再鎖死「主品(中)」——使用者拖動商品的上下層箭頭換了誰在最上層，
         人物圖互動的對象也會自動換成新的最上層商品，這裡 topIdxInZ 永遠是 0。
         現在最多可以有 2 個人物欄位，各自獨立比較「在最上層商品前面還後面」，
         同一側(前面/後面)有多個人物時，依人物1、人物2的順序排列。 */
      var topIdxInZ = 0;
      broadcastCharacterVisibility(zSorted);

      var charSlotKeys = ['_bnCharacter', '_bnCharacter2'];
      var activeCharKeys = charSlotKeys.filter(function(k){ return window[k]; });

      if(activeCharKeys.length === 2){
        /* 兩個人物都存在：一定緊鄰排在一起，不會被商品插在中間——
           這時候商品本來就完全不顯示（2張人物->商品可見數=0），
           跟商品比前後沒有意義，改成兩個人物互相比前後。 */
        var firstKey = (window._bnCharPairFirst && activeCharKeys.indexOf(window._bnCharPairFirst) !== -1)
          ? window._bnCharPairFirst : activeCharKeys[0];
        var secondKey = activeCharKeys.filter(function(k){ return k !== firstKey; })[0];
        list.appendChild(buildCharacterRowEl(firstKey,  {otherKey:secondKey, isFirst:true}));
        list.appendChild(buildCharacterRowEl(secondKey, {otherKey:firstKey,  isFirst:false}));

        /* 商品照常全部列出(方便管理/移除)，但不會有人物插在中間。 */
        zSorted.forEach(function(p){
          list.appendChild(buildProductRowEl(p, zSorted, null));
        });
      } else {
        var singleCharKey = activeCharKeys[0] || null;
        for(var zi=0; zi<zSorted.length; zi++){
          var p = zSorted[zi];
          /* 人物圖只跟「目前最上層」的商品放在一起，方便一起調整上下層——
             不再被「上傳人物圖」按鈕隔開。依 aboveMain 決定插在它前面或後面。 */
          if(singleCharKey && zi === topIdxInZ && window[singleCharKey].aboveMain !== false){
            list.appendChild(buildCharacterRowEl(singleCharKey, null));
          }
          var swapKeyForThis = (singleCharKey && zi === topIdxInZ) ? singleCharKey : null;
          list.appendChild(buildProductRowEl(p, zSorted, swapKeyForThis));
          if(singleCharKey && zi === topIdxInZ && window[singleCharKey].aboveMain === false){
            list.appendChild(buildCharacterRowEl(singleCharKey, null));
          }
        }
      }
      /* 沒有商品、但有人物圖（理論上少見，人物預設是跟主品綁在一起顯示）：
         至少讓人物卡片還是看得到、能編輯/移除。兩個人物同時存在、且沒有商品時
         已經在上面的分支處理過了，這裡只補「剛好只有 1 個人物、沒有商品」的情況。 */
      if(!zSorted.length && activeCharKeys.length === 1){
        list.appendChild(buildCharacterRowEl(activeCharKeys[0], null));
      }
    }

    /* 建立單一商品的清單卡片列。抽成獨立函式是因為現在有兩種呼叫情境：
       ①一般情況(0或1個人物)：商品可能需要跟人物比前後(swapKey 有值)
       ②兩個人物都存在時：商品照常列出但不跟人物比前後(swapKey傳null)。 */
    function buildProductRowEl(p, zSorted, swapKey){
        var row=document.createElement('div');row.className='bn-prod-item';
        row.style.flexWrap='wrap';row.style.gap='4px';

        var img=document.createElement('img');img.src=p.src;

        var infoWrap=document.createElement('div');
        infoWrap.style.cssText='flex:1;display:flex;flex-direction:column;gap:2px;min-width:0;';

        var name=document.createElement('span');
        name.textContent=p.name;
        name.style.cssText='overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;';

        var posLabel=document.createElement('span');
        var posIdx = p.position !== undefined ? p.position : 0;
        posLabel.textContent = POS_LABELS[posIdx] || '';
        posLabel.style.cssText='font-size:9px;font-weight:700;color:'+( POS_COLORS[posIdx]||'#687090')+';';

        infoWrap.appendChild(name);
        infoWrap.appendChild(posLabel);

        var editBtn=document.createElement('button');editBtn.textContent='編輯';
        editBtn.title='裁切・去背・擦除・影子';
        editBtn.addEventListener('click',(function(pid){return function(){
          openProductEditor(pid);
        };})(p.id));

        var shadowBtn=document.createElement('button');shadowBtn.textContent='影子';
        var gsOn = p.meta && p.meta.groundShadow && p.meta.groundShadow.enabled;
        shadowBtn.title = gsOn ? '編輯影子（目前：開）' : '編輯影子（目前：關）';
        if(gsOn) shadowBtn.style.color='#58a6ff';
        shadowBtn.addEventListener('click',(function(pid){return function(){
          openGroundShadowEditor(pid);
        };})(p.id));

        /* 旋轉角度：數字輸入，畫布上也有旋轉把手可以直接拖 */
        var rotWrap=document.createElement('label');
        rotWrap.title='旋轉角度（-180～180°）。也可以直接拖畫布上商品上方的旋轉把手，按住 Shift 以 15° 為單位。';
        rotWrap.style.cssText='display:inline-flex;align-items:center;gap:2px;font-size:10px;color:#8b949e;';
        var rotInp=document.createElement('input');
        rotInp.type='number'; rotInp.min='-180'; rotInp.max='180'; rotInp.step='1';
        rotInp.value=String(Math.round(Number(p.meta && p.meta.rotate) || 0));
        rotInp.style.cssText='width:46px;padding:2px 4px;font-size:11px;background:#0d1117;color:#e6e8ef;border:1px solid #30363d;border-radius:4px;';
        var rotUnit=document.createElement('span'); rotUnit.textContent='°';
        rotWrap.appendChild(rotInp); rotWrap.appendChild(rotUnit);
        var rotTimer=null;
        rotInp.addEventListener('input',(function(pid){return function(){
          var v=Number(rotInp.value);
          if(!isFinite(v)) return;
          clearTimeout(rotTimer);
          rotTimer=setTimeout(function(){
            rotInp.disabled=true;
            setProductRotation(pid, v, function(){ rotInp.disabled=false; });
          },250);
        };})(p.id));

        var swapBtn=document.createElement('button');swapBtn.textContent='更換';
        swapBtn.title='換成另一張圖，位置、大小、前後順序都沿用';
        swapBtn.addEventListener('click',(function(pid){return function(e){
          e.stopPropagation();
          bnPickImageFile(function(f){ replaceProductImage(pid,f); });
        };})(p.id));

        var rmBtn=document.createElement('button');rmBtn.textContent='移除';rmBtn.className='rm';
        rmBtn.addEventListener('click',function(){
          window._bnProducts=window._bnProducts.filter(function(x){return x.id!==p.id;});
          renderProdList();broadcast({type:'bn-product-remove',id:p.id});markStateDirty();
        });

        /* 上移/下移：調整 position 值 */
        var moveWrap=document.createElement('div');moveWrap.className='bn-prod-move';

        var upBtn=document.createElement('button');upBtn.textContent='▲';upBtn.title='往前';
        var downBtn=document.createElement('button');downBtn.textContent='▼';downBtn.title='往後';

        /* 依目前 sorted 裡的順序決定能否移動。
           人物插進清單後，實際上是跟「目前最上層那件商品(sortedIdx===0)」相鄰，
           所以只有這件商品的上/下箭頭需要额外判斷「隔壁是不是人物」；
           其他商品(sortedIdx>0)完全不受人物影響，維持原本商品之間互相交換的邏輯。
           swapKey 是 null 時(沒有人物，或兩個人物都存在時)，就完全不用考慮跟人物交換。 */
        var sortedIdx = zSorted.indexOf(p);
        var isTopmost = sortedIdx === 0;
        var isBottommost = sortedIdx === zSorted.length - 1;
        var swapUpKey = (swapKey && isTopmost && window[swapKey].aboveMain !== false) ? swapKey : null;
        var swapDownKey = (swapKey && isTopmost && window[swapKey].aboveMain === false) ? swapKey : null;

        upBtn.disabled   = isTopmost && !swapUpKey;   /* 最上層商品，且沒有人物擋在前面可以交換，才鎖死 */
        downBtn.disabled = isBottommost && !swapDownKey; /* 最下層商品，且沒有人物擋在後面可以交換，才鎖死 */
        upBtn.style.opacity   = upBtn.disabled   ? '0.3' : '1';
        downBtn.style.opacity = downBtn.disabled ? '0.3' : '1';
        if(swapUpKey) upBtn.title   = '往前（跟'+charSlotLabel(swapUpKey)+'交換，蓋過人物）';
        if(swapDownKey) downBtn.title = '往後（把'+charSlotLabel(swapDownKey)+'換到前面）';

        upBtn.addEventListener('click',(function(pid, si, swapKeyForClick){ return function(){
          if(swapKeyForClick){
            /* 這件商品已經是商品裡最上層，唯一能再往前的對象就是人物——
               直接把該人物切到「退到後面」，效果等同這件商品蓋過人物。 */
            if(!window[swapKeyForClick]) return;
            window[swapKeyForClick].aboveMain = false;
            renderProdList();
            broadcastCharacter(swapKeyForClick);
            markStateDirty();
            return;
          }
          /* 往上 = z-index 升高（蓋在前面） */
          var a = window._bnProducts.find(function(x){return x.id===pid;});
          var b = zSorted[si-1];
          if(!a||!b) return;
          var tmp = a.zOrder; a.zOrder = b.zOrder; b.zOrder = tmp;
          renderProdList();
          broadcastZOrder();
          markStateDirty();
        };})(p.id, sortedIdx, swapUpKey));

        downBtn.addEventListener('click',(function(pid, si, swapKeyForClick){ return function(){
          if(swapKeyForClick){
            /* 人物目前在這件商品後面——把該人物切到「在前面」，
               效果等同這件商品退到人物後面。 */
            if(!window[swapKeyForClick]) return;
            window[swapKeyForClick].aboveMain = true;
            renderProdList();
            broadcastCharacter(swapKeyForClick);
            markStateDirty();
            return;
          }
          /* 往下 = z-index 降低（被蓋在後面） */
          var a = window._bnProducts.find(function(x){return x.id===pid;});
          var b = zSorted[si+1];
          if(!a||!b) return;
          var tmp = a.zOrder; a.zOrder = b.zOrder; b.zOrder = tmp;
          renderProdList();
          broadcastZOrder();
          markStateDirty();
        };})(p.id, sortedIdx, swapDownKey));

        moveWrap.appendChild(upBtn);
        moveWrap.appendChild(downBtn);

        row.appendChild(img);row.appendChild(infoWrap);row.appendChild(moveWrap);row.appendChild(editBtn);row.appendChild(shadowBtn);row.appendChild(rotWrap);row.appendChild(swapBtn);row.appendChild(rmBtn);
        return row;
    }

    /* BODA 工單總覽素材橋接：
       BODA 只把「已依 B17／LOGO 欄位檔名配對成功」的 data URL 傳進來，
       這裡再沿用 Shopee 核心原本的 _bnProducts／_bnLogos 狀態與廣播流程。
       沒有收到這則 postMessage 時，Shopee 仍完全照原本的獨立工具運作。 */
    var _bnWorkorderAssetSignature = '';
    var _bnWorkorderAssetApplySeq = 0;
    /* BODA 每批素材會重送好幾次，代言人原圖動輒數 MB；同一張圖的指紋只算一次。 */
    var _bnWorkorderHashCache = new Map();
    function workorderAssetHash(value){
      var text = String(value || '');
      var cached = _bnWorkorderHashCache.get(text);
      if(cached) return cached;
      var hash = 2166136261;
      for(var i=0;i<text.length;i++){
        hash ^= text.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
      }
      var out = (hash >>> 0).toString(16);
      if(text.length > 4096){
        /* 一包素材最多約 8 張（商品 3、LOGO 3、代言人 2），只留最近的 10 張，避免舊圖一直佔記憶體 */
        if(_bnWorkorderHashCache.size >= 10) _bnWorkorderHashCache.delete(_bnWorkorderHashCache.keys().next().value);
        _bnWorkorderHashCache.set(text, out);
      }
      return out;
    }
    function workorderAssetKey(item){
      item = item || {};
      var src = String(item.src || '');
      return String(item.name || '') + '|' + src.length + '|' + workorderAssetHash(src) +
        '|' + String(item.logoBg || '').trim().toLowerCase();
    }
    function isWorkorderLogoPlaceholder(item){
      var name = String(item && (item.name || item.fileName || item.filename || '') || '')
        .trim().toLowerCase().replace(/[\s_\-（）()]/g, '');
      /* 空白工單的提示文字不是實際 Logo，不能讓它佔掉 Logo1～3。 */
      return /^(?:xxx|xxx品牌|xxxbrand)$/.test(name);
    }
    function normalizeWorkorderAssets(items, kind){
      return (Array.isArray(items) ? items : []).filter(function(item){
        return item && /^(?:data:image\/|blob:)/i.test(String(item.src || '')) &&
          !(kind === 'logo' && isWorkorderLogoPlaceholder(item));
      });
    }
    function workorderAssetSignature(payload){
      payload = payload || {};
      return JSON.stringify({
        replaceLogos: !!payload.replaceLogos,
        replaceProducts: !!payload.replaceProducts,
        replaceCampaignCard: !!payload.replaceCampaignCard,
        logos: normalizeWorkorderAssets(payload.logos, 'logo').map(workorderAssetKey),
        products: normalizeWorkorderAssets(payload.products, 'product').map(workorderAssetKey),
        campaignCard: {
          product: workorderAssetKey(payload.campaignCard && payload.campaignCard.product),
          logo: workorderAssetKey(payload.campaignCard && payload.campaignCard.logo)
        },
        replaceEndorser: !!payload.replaceEndorser,
        endorsers: normalizeWorkorderAssets(payload.endorsers, 'endorser').map(workorderAssetKey),
        endorserNote: String(payload.endorserNote || '')
      });
    }
    function workorderAssetStateMatches(currentItems, expectedItems, kind){
      var current = Array.isArray(currentItems) ? currentItems : [];
      var expected = normalizeWorkorderAssets(expectedItems, kind);
      if(current.length !== expected.length) return false;
      for(var i=0;i<expected.length;i++){
        var actual = current[i] || {};
        var wanted = expected[i] || {};
        if(String(actual.src || '') !== String(wanted.src || '')) return false;
      }
      return true;
    }
    function workorderCampaignCardStateSignature(card){
      card = card || {};
      return JSON.stringify([
        workorderAssetKey(card.product),
        workorderAssetKey(card.logo)
      ]);
    }
    function workorderAssetRatio(src){
      return loadImg(src).then(function(img){
        return img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1;
      }).catch(function(){ return 1; });
    }
    function applyBodaWorkorderAssets(payload){
      payload = payload || {};
      var logos = normalizeWorkorderAssets(payload.logos, 'logo');
      var products = normalizeWorkorderAssets(payload.products, 'product');
      var replaceLogos = payload.replaceLogos === true;
      var replaceProducts = payload.replaceProducts === true;
      var replaceCampaignCard = payload.replaceCampaignCard === true;
      var campaignCard = payload.campaignCard || {};
      var campaignCardProduct = normalizeWorkorderAssets([campaignCard.product], 'product')[0] || null;
      var campaignCardLogo = normalizeWorkorderAssets([campaignCard.logo], 'logo')[0] || null;
      /* 代言人照＋簽名檔／代言人小字：只有工單內容變了、或目前沒有時才套用（不覆蓋手動調整） */
      var clearEndorser = endorserWorkorderClearRequested(payload);
      var replaceEndorser = endorserWorkorderNeedsApply(payload);
      var endorserNoteText = (clearEndorser || endorserWorkorderNoteNeedsApply(payload)) ? endorserWorkorderNoteText(payload) : '';
      if(!replaceLogos && !replaceProducts && !replaceCampaignCard && !replaceEndorser && !endorserNoteText) return Promise.resolve(false);

      var seq = ++_bnWorkorderAssetApplySeq;
      /* 影子外掛是按需載入的：工單商品進來時若還沒載入，以前就直接用 BODA 傳來的圖（已烘活動頁影子），
         也沒有 productRect，選取框／移動範圍會變成整張圖（連影子、留白一起框）。先載入再處理。 */
      var shadowReady = replaceProducts && !window._bnGroundShadow
        ? loadScriptOnce('js/bn-shadow-plugin.js?v=20261223-manualcolor')['catch'](function(err){ console.warn('[bn-editor] 影子外掛載入失敗', err); })
        : Promise.resolve();
      var productJobs = replaceProducts ? shadowReady.then(function(){ return Promise.all(products.map(function(item){
        return workorderAssetRatio(item.src).then(function(ratio){
          /* 工單匯入的商品也自動合成貼地陰影：以 baseSrc（沒有影子的原圖）重新合成，商品本體範圍才正確（失敗就用原圖） */
          if(!window._bnGroundShadow) return { item:item, ratio:ratio };
          var tmp = { src:item.src, baseSrc:item.baseSrc || item.src, ratio:ratio, meta:{} };
          return window._bnGroundShadow.applyToProduct(tmp, window._bnGroundShadow.DEFAULT)
            .then(function(){ return { item:item, ratio:tmp.ratio, src:tmp.src, baseSrc:tmp.baseSrc, meta:tmp.meta }; })
            .catch(function(err){ console.warn('[bn-editor] 工單商品影子合成失敗', err); return { item:item, ratio:ratio }; });
        });
      })); }) : Promise.resolve([]);

      /* LOGO 比例要量實際圖片：BODA 傳來的素材沒有 ratio，若直接用 1 會永遠判成方版。
         2026-11-30（反饋V5）：工單 LOGO 也先裁掉透明／白／有色留白，量 LOGO 實際內容的比例與底色。 */
      var logoJobs = replaceLogos ? Promise.all(logos.map(function(item){
        return logoAutoTrimInfo(item.src).then(function(info){
          if(info) return info;
          return (item.ratio ? Promise.resolve(item.ratio) : workorderAssetRatio(item.src)).then(function(r){ return { ratio:r }; });
        })['catch'](function(){ return { ratio: item.ratio || 1 }; });
      })) : Promise.resolve([]);

      var endorserJob = replaceEndorser && !clearEndorser ? buildWorkorderEndorserSlots(payload)['catch'](function(err){
        console.warn('[bn-editor] 工單代言人圖讀取失敗', err);
        return null;
      }) : Promise.resolve(null);

      return Promise.all([productJobs, logoJobs, endorserJob]).then(function(jobResults){
        var productResults = jobResults[0];
        var logoInfos = jobResults[1];
        var endorserResult = jobResults[2];
        if(seq !== _bnWorkorderAssetApplySeq) return false;

        if(replaceLogos){
          window._bnLogos = logos.map(function(item, index){
            var lg = {
              id: 'wo_logo_' + Date.now() + '_' + index,
              src: item.src,
              baseSrc: item.baseSrc || item.src,
              name: item.name || '',
              ratio: 1
            };
            applyLogoTrimInfo(lg, logoInfos[index] || null);
            if(!(Number(lg.ratio) > 0)) lg.ratio = 1;
            if(!lg.shape) lg.shape = logoShapeOf(lg.ratio);
            /* MS 主頁對有色底 LOGO 已取樣過底色（logoBg）：本頁判斷不出底色時拿來用 */
            if((!lg.bgType || lg.bgType === 'none') && /^#[0-9a-f]{6}$/i.test(String(item.logoBg || ''))){
              lg.bgType = 'solid'; lg.bgColor = item.logoBg;
            }
            return lg;
          });
          window._bnLogoDataUrl = window._bnLogos.length ? window._bnLogos[0].src : null;
          window._bnLogoLayouts = {};
          broadcast({type:'bn-logos', logos:window._bnLogos, logoLayoutById:window._bnLogoLayouts});
          renderLogoList();
          if(typeof syncLogoLayoutSelection === 'function') syncLogoLayoutSelection();
        }

        if(replaceProducts){
          var oldIds = (window._bnProducts || []).map(function(product){ return product && product.id; }).filter(Boolean);
          oldIds.forEach(function(id){ broadcast({type:'bn-product-remove', id:id}); });
          window._bnProducts = productResults.map(function(result, index){
            var item = result.item;
            var prod = {
              id: 'wo_product_' + Date.now() + '_' + index,
              src: result.src || item.src,
              baseSrc: result.baseSrc || item.baseSrc || item.src,
              ratio: result.ratio || 1,
              name: item.name || '',
              sizeScale: 1,
              position: index,
              zOrder: defaultProductZOrder(index, products.length)
            };
            if(result.meta) prod.meta = result.meta;
            return prod;
          });
          window._bnProducts.forEach(function(product, index){
            broadcast({
              type:'bn-product-add', id:product.id, src:product.src, rotate:(product.meta&&product.meta.rotate)||0,
              ratio:product.ratio, name:product.name, index:index,
              sizeScale:product.sizeScale, position:product.position, zOrder:product.zOrder,
              productRect:product.meta && product.meta.productRect
            });
          });
          broadcastZOrder();
          renderProdList();
        }

        if(clearEndorser) clearWorkorderEndorserState();
        if(endorserResult && (endorserResult.photo || endorserResult.sign)){
          window._bnEndorserPhoto = endorserResult.photo;
          window._bnEndorserSign = endorserResult.sign;
          window._bnEndorserClassifyMethod = endorserResult.method;
          endorserNoteState().woSig = endorserResult.sig;
          /* 工單帶入新的代言人圖：小字也回到預設擺法（照片右、小字左上、簽名左下） */
          endorserNoteState().layouts = {};
        }
        if(endorserNoteText){
          endorserNoteState().text = endorserNoteText;
          endorserNoteState().woNote = endorserNoteText;
          var woNoteInp = document.getElementById('bn-endorser-note-inp');
          if(woNoteInp) woNoteInp.value = endorserNoteText;
        }
        if(clearEndorser || (endorserResult && (endorserResult.photo || endorserResult.sign)) || endorserNoteText){
          renderEndorserUI();
          broadcastAllEndorser();
        }
        if(replaceCampaignCard){
          window._bnCampaignCardAssets = { product:campaignCardProduct, logo:campaignCardLogo };
          broadcast({type:'bn-campaign-card-assets', assets:window._bnCampaignCardAssets});
        }

        markStateDirty();
        return true;
      });
    }


    /* 廣播 z-index 更新 */
    function broadcastZOrder(){
      /* zOrder：依工具列順序，index 0 = 最上層（z-index 最高） */
      var order = window._bnProducts.slice().sort(function(a,b){
        return (a.zOrder||0) - (b.zOrder||0);
      }).map(function(p){ return p.id; });
      broadcast({type:'bn-product-zorder', order: order});
    }
    /* 開啟 editor-plugin 編輯器（裁切/去背/擦除/影子） */
    function openProductEditor(pid){
      var p=window._bnProducts.find(function(x){return x.id===pid;});
      if(!p)return;

      /* 確保 editor-plugin.js 已載入 */
      if(!window.HBNProductEditorPlugin){
        loadScriptOnce('js/editor-plugin.js').then(function(){ doOpenEditor(pid); })['catch'](function(){ BnDialog.alert('editor-plugin.js 載入失敗'); });
        return;
      }
      doOpenEditor(pid);
    }

    /* ══ 更換圖片（商品／LOGO 共用的選檔） ══ */
    function bnPickImageFile(cb){
      var inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'image/*'; inp.style.display = 'none';
      inp.addEventListener('change', function(){
        var f = inp.files && inp.files[0];
        if(inp.parentNode) inp.parentNode.removeChild(inp);
        if(f) cb(f);
      });
      document.body.appendChild(inp);
      inp.click();
    }

    /* 更換商品圖：不刪除、不重新上傳，所有版位沿用原本的位置、大小、前後順序與主／配品角色，
       只換成新圖（新圖裡的商品本體對齊原本的外框）。舊圖上做過的裁切／去背／擦除／旋轉不會帶到新圖，
       貼地影子的設定（開關、角度、顏色）沿用，新圖自動重新合成。 */
    async function replaceProductImage(pid, file){
      var p = window._bnProducts.find(function(x){ return x.id === pid; });
      if(!p || !file) return;
      try{
        var srcData = await readFile(file);
        var img = await loadImg(srcData);
        var trimmed = autoTrim(img);
        var oldShadow = (p.meta && p.meta.groundShadow) ? JSON.parse(JSON.stringify(p.meta.groundShadow)) : null;
        var np = {src: trimmed.src, baseSrc: trimmed.src, ratio: trimmed.ratio, meta: {rotate: 0}};
        if(!window._bnGroundShadow){
          try{ await loadScriptOnce('js/bn-shadow-plugin.js?v=20261223-manualcolor'); }catch(err){ console.warn('[bn-editor] 影子外掛載入失敗', err); }
        }
        if(window._bnGroundShadow){
          try{ await window._bnGroundShadow.applyToProduct(np, oldShadow || window._bnGroundShadow.DEFAULT); }
          catch(err){ console.warn('[bn-editor] 更換商品：影子合成失敗', err); np.src = trimmed.src; }
        }
        p.src = np.src; p.baseSrc = np.baseSrc; p.ratio = np.ratio;
        p.name = file.name || p.name;
        p.meta = np.meta;
        broadcast({type:'bn-product-update-image', id:p.id, src:p.src, ratio:p.ratio,
          productRect:p.meta && p.meta.productRect, preserveFrame:true, rotate:0});
        renderProdList();
        markStateDirty();
      }catch(err){
        BnDialog.alert('更換商品圖失敗，請換一張圖片再試');
      }
    }

    /* 更換 LOGO：沿用同一個 LOGO 欄位（順序、首頁LOGO牆／Campaign Card 選的 LOGO 都不變），
       圖片換成新的，要重新在編輯視窗設定方／橫、裁切與位置，確認後各版位的 LOGO 位置依新圖重排。 */
    function replaceLogoImage(lid, file){
      var old = window._bnLogos.find(function(x){ return x.id === lid; });
      if(!old || !file) return;
      readFile(file).then(function(srcData){
        return Promise.all([logoAutoTrimInfo(srcData), loadImg(srcData)['catch'](function(){ return null; })]).then(function(results){
          var lg = {id: old.id, src: srcData, uploadSrc: srcData};
          if(results[1] && results[1].naturalWidth && results[1].naturalHeight) lg.ratio = results[1].naturalWidth / results[1].naturalHeight;
          applyLogoTrimInfo(lg, results[0]);
          if(!lg.shape) lg.shape = logoShapeOf(lg.ratio);
          return ensureLogoPlateEditor().then(function(){
            window.BNLogoPlateEditor.open(lg, {
              onConfirm: function(result){
                lg.shape = result.shape;
                lg.plate = result.plate;
                lg.editorPosition = result.editorPosition || null;
                if(result.src) lg.src = result.src;
                if(result.src && Number(result.ratio) > 0) lg.ratio = Number(result.ratio);
                lg.originalSrc = result.originalSrc || lg.originalSrc;
                lg.cropBoxNorm = result.cropBoxNorm || null;
                if(lg.plate) lg.plateColor = logoPlateColor(lg);
                var idx = window._bnLogos.findIndex(function(x){ return x.id === old.id; });
                if(idx < 0) return;
                window._bnLogos[idx] = lg;
                window._bnLogoDataUrl = window._bnLogos[0].src;
                refreshLogoPlate(lg).then(function(){
                  renderLogoList();
                  broadcast({type:'bn-logos', logos:window._bnLogos});
                  syncLogoLayoutSelection(true);
                  markStateDirty();
                });
              },
              onCancel: function(){}
            });
          });
        });
      })['catch'](function(){ BnDialog.alert('更換 LOGO 失敗，請換一張圖片再試'); });
    }

    /* 開啟貼地陰影編輯器（bn-shadow-plugin.js）。套用後 p.src 已換成合成圖，就地更新版位。 */
    function openGroundShadowEditor(pid){
      var p=window._bnProducts.find(function(x){return x.id===pid;});
      if(!p)return;
      if(!window._bnGroundShadow){
        loadScriptOnce('js/bn-shadow-plugin.js?v=20261223-manualcolor').then(function(){ openGroundShadowEditor(pid); })['catch'](function(){ BnDialog.alert('bn-shadow-plugin.js 載入失敗'); });
        return;
      }
      window._bnGroundShadow.openEditor(p, function(){
        markStateDirty();
        renderProdList();
        broadcast({type:'bn-product-update-image', id:p.id, src:p.src, ratio:p.ratio, productRect:p.meta && p.meta.productRect});
      });
    }

    /* ══ 商品旋轉 ══
       角度存在 p.meta.rotate，實際圖片走 bn-shadow-plugin 的管線：
       baseSrc（無影子原圖）→ 旋轉 → 合成影子 → p.src。
       畫布上的旋轉把手（layout-runtime）放開時送 bn-product-rotate，這裡重算後
       用 bn-product-update-image（keepScale）就地換圖，框的大小依新圖外接矩形等比調整。 */
    var _rotateJobs = {};
    var _rotatePromises = {};
    var _rotateCommittedAngles = {};
    function setProductRotation(pid, deg, done, rotationAnchorMode){
      var p=window._bnProducts.find(function(x){return x.id===pid;});
      if(!p){ if(done) done(); return Promise.resolve(); }
      if(!window._bnGroundShadow){
        var loadJob = loadScriptOnce('js/bn-shadow-plugin.js?v=20261223-manualcolor').then(function(){ return setProductRotation(pid, deg, done, rotationAnchorMode); })['catch'](function(){
          BnDialog.alert('bn-shadow-plugin.js 載入失敗');
          if(done) done();
        });
        _rotatePromises[pid] = loadJob;
        loadJob.then(function(){
          if(_rotatePromises[pid] === loadJob) delete _rotatePromises[pid];
        }, function(){
          if(_rotatePromises[pid] === loadJob) delete _rotatePromises[pid];
        });
        return loadJob;
      }
      var rot = window._bnGroundShadow.normalizeRotate(deg);
      p.meta = p.meta || {};
      if(!p.baseSrc){ p.baseSrc = p.meta.baseSrc || p.src; p.meta.baseSrc = p.baseSrc; }
      if(_rotateCommittedAngles[pid]===undefined)_rotateCommittedAngles[pid]=Number(p.meta.rotate)||0;
      p.meta.rotate = rot;
      var cfg = p.meta.groundShadow || {enabled:false};
      var rotationDraft=JSON.parse(JSON.stringify(p));
      var seq = (_rotateJobs[pid] = (_rotateJobs[pid] || 0) + 1);
      var job = window._bnGroundShadow.applyToProduct(rotationDraft, cfg).then(function(){
        if(_rotateJobs[pid] !== seq) return; /* 舊工作不能改寫正式商品，連續旋轉只套最後一次。 */
        p.src=rotationDraft.src;p.baseSrc=rotationDraft.baseSrc;p.ratio=rotationDraft.ratio;
        p.meta=Object.assign({},p.meta,rotationDraft.meta);
        _rotateCommittedAngles[pid]=rot;
        markStateDirty();
        renderProdList();
        /* 旋轉一律以中心點同步；rotationAnchorMode 保留在訊息格式中，
           讓舊版 iframe 也能收到完整資料，但不再採用 bottom 錨點。 */
        broadcast({type:'bn-product-update-image', id:p.id, src:p.src, ratio:p.ratio, keepScale:true, rotate:p.meta.rotate, rotationAnchorMode:'center', productRect:p.meta && p.meta.productRect});
      })['catch'](function(err){
        if(_rotateJobs[pid]!==seq)return;
        p.meta.rotate=_rotateCommittedAngles[pid]||0;
        console.warn('[bn-editor] 旋轉重算失敗', err);
        /* 失敗時把畫布上暫時的 CSS 旋轉還原 */
        broadcast({type:'bn-product-update-image', id:p.id, src:p.src, ratio:p.ratio, rotate:p.meta.rotate, productRect:p.meta && p.meta.productRect});
      }).then(function(){ if(done) done(); });
      _rotatePromises[pid] = job;
      job.then(function(){
        if(_rotatePromises[pid] === job) delete _rotatePromises[pid];
      }, function(){
        if(_rotatePromises[pid] === job) delete _rotatePromises[pid];
      });
      return job;
    }

    /* 下載前等待旋轉圖片完成合成與廣播，避免父層已經拿到新角度，
       但 iframe 還停在 CSS 即時預覽／舊圖片的中間狀態。 */
    window._bnWaitForProductRotations = function(timeoutMs){
      var jobs=Object.keys(_rotatePromises).map(function(id){return _rotatePromises[id];})
        .concat(Object.keys(_endorserRotatePromises).map(function(k){return _endorserRotatePromises[k];}));
      if(!jobs.length)return Promise.resolve();
      return new Promise(function(resolve,reject){
        var timer=setTimeout(function(){reject(new Error('商品旋轉尚未完成，請稍候再下載。'));},Math.max(1000,Number(timeoutMs)||12000));
        Promise.all(jobs).then(function(){clearTimeout(timer);resolve();},function(error){clearTimeout(timer);reject(error);});
      });
    };
    /* 畫布把手送來的是「這次拖曳的增量」，總角度以 _bnProducts 為準，
       這樣就算 iframe 重新載入、沒拿到目前角度也不會歸零。 */
    window.addEventListener('message', function(ev){
      var d = ev.data || {};
      if(d.type !== 'bn-product-rotate' || !d.id) return;
      if(window._bnExporting) return;
      var p=window._bnProducts.find(function(x){return x.id===d.id;});
      if(!p) return;
      var cur = Number(p.meta && p.meta.rotate) || 0;
      var total = d.absolute ? Number(d.rotate)||0 : cur + (Number(d.delta)||0);
      setProductRotation(d.id, total, null, d.rotationAnchorMode);
    });

    /* 攔截 editor-plugin 舊的「加 / 編輯影子」按鈕：改開新的貼地陰影編輯器。
       capture 階段攔下，editor-plugin 自己的 delegated click 就不會跑到 setShadowMode。 */
    var _editingShadowPid = null;
    document.addEventListener('click', function(e){
      var btn = e.target && e.target.closest ? e.target.closest('.hbn-plugin-modal [data-act="shadow"]') : null;
      if(!btn || !_editingShadowPid) return;
      e.stopPropagation(); e.preventDefault();
      var pid = _editingShadowPid;
      /* 先關掉 editor-plugin（走它的 nudge 關閉路徑，等同取消），再開影子編輯器 */
      var closeBtn = document.querySelector('.hbn-plugin-modal [data-act="pluginNudgeClose"]');
      if(closeBtn) closeBtn.click();
      _editingShadowPid = null;
      openGroundShadowEditor(pid);
    }, true);

    function doOpenEditor(pid){
      if(!window.HBNProductEditorPlugin){ BnDialog.alert('editor-plugin.js 未載入'); return; }
      var p=window._bnProducts.find(function(x){return x.id===pid;});
      if(!p)return;
      _editingShadowPid = pid;

      /* 建一個暫存的 .editor-item 結構讓 plugin 使用 */
      var wrap=document.getElementById('bn-edit-wrap');
      if(!wrap){
        wrap=document.createElement('div');
        wrap.id='bn-edit-wrap';
        wrap.style.cssText='position:fixed;left:-9999px;top:-9999px;width:400px;height:400px;';
        document.body.appendChild(wrap);
      }
      wrap.innerHTML='';
      var box=document.createElement('div');
      box.className='editor-item';
      var editMeta = p.meta || {};
      var shadowMeta = editMeta.shadow || null;
      var baseSrc = p.baseSrc || editMeta.baseSrc || p.src;
      box.dataset.baseSrc = baseSrc;
      if(shadowMeta && shadowMeta.enabled){
        box.dataset.shadowEnabled = '1';
        box.dataset.pluginShadowX = String(shadowMeta.x || 0);
        box.dataset.pluginShadowY = String(shadowMeta.y || 0);
        box.dataset.pluginShadowW = String(shadowMeta.w || 0);
        box.dataset.pluginShadowH = String(shadowMeta.h || 0);
      }
      box.style.cssText='position:relative;width:400px;height:400px;';
      var img=document.createElement('img');
      /* 有貼地陰影或有旋轉時，裁切/去背/擦除要在「沒有影子、沒有旋轉的原圖」上做，
         做完再重新跑 旋轉 → 影子 的管線 */
      var gsCfg = (editMeta.groundShadow && editMeta.groundShadow.enabled) ? editMeta.groundShadow : null;
      var hasRotate = !!(Number(editMeta.rotate) || 0);
      var needRebake = !!(gsCfg || hasRotate);
      var openSrc = needRebake ? baseSrc : p.src;
      img.src=openSrc;
      img.style.cssText='width:100%;height:100%;object-fit:contain;display:block;';
      box.appendChild(img);
      wrap.appendChild(box);

      /* 覆寫 imgRef.src 後同步回 _bnProducts 和 iframe */
      var origOnload=img.onload;
      var observer=new MutationObserver(function(){
        if(img.src && img.src!==openSrc && img.src.startsWith('data:')){
          observer.disconnect();
          _editingShadowPid = null;
          /* 有貼地陰影或旋轉：編輯結果當新的 baseSrc，重新跑 旋轉 → 影子 後再就地更新 */
          if(needRebake && window._bnGroundShadow){
            var newBase = img.src;
            p.baseSrc = newBase;
            p.meta = p.meta || {};
            p.meta.baseSrc = newBase;
            p.meta.shadow = {enabled:false};
            window._bnGroundShadow.applyToProduct(p, gsCfg || {enabled:false})['catch'](function(err){
              console.warn('[bn-editor] 影子重新合成失敗', err);
              p.src = newBase;
              p.ratio = img.naturalWidth && img.naturalHeight ? img.naturalWidth/img.naturalHeight : p.ratio;
            }).then(function(){
              markStateDirty();
              renderProdList();
              broadcast({type:'bn-product-update-image', id:p.id, src:p.src, ratio:p.ratio, productRect:p.meta && p.meta.productRect});
            });
            return;
          }
          /* 更新狀態 */
          p.src=img.src;
          p.baseSrc = (box.dataset && box.dataset.baseSrc) ? box.dataset.baseSrc : p.src;
          p.meta = p.meta || {};
          p.meta.baseSrc = p.baseSrc;
          p.meta.productOnlyRatio = box.dataset && box.dataset.productOnlyRatio ? parseFloat(box.dataset.productOnlyRatio) : undefined;
          if(box.dataset && box.dataset.shadowEnabled === '1'){
            p.meta.shadow = {
              enabled:true,
              x:parseFloat(box.dataset.pluginShadowX || '0'),
              y:parseFloat(box.dataset.pluginShadowY || '0'),
              w:parseFloat(box.dataset.pluginShadowW || '0'),
              h:parseFloat(box.dataset.pluginShadowH || '0')
            };
          } else {
            p.meta.shadow = {enabled:false};
          }
          var editedRatio = box.dataset && box.dataset.outputRatio ? parseFloat(box.dataset.outputRatio) : NaN;
          if(isFinite(editedRatio) && editedRatio > 0){
            p.ratio = editedRatio;
          } else if(img.naturalWidth && img.naturalHeight){
            p.ratio = img.naturalWidth / img.naturalHeight;
          }
          /* 保留使用者編輯前調整好的位置/大小（layout/layouts），不要清掉。
             之前這裡會 delete p.layout/p.layouts 並重設 width/height/x/y，
             導致編輯（去背/裁切/擦除/影子）完成回到畫布時，圖片會先閃一下、
             接著跳回「預設三角排版」的位置和放大後的尺寸，使用者原本手動調好的
             位置/大小整個消失，體驗很差。裁切/去背後圖片比例可能改變，但既有的
             box 尺寸用 object-fit:contain 顯示新圖片，畫面頂多留一點內縮空白，
             也遠比整個跳位置、跳大小來得好。 */
          markStateDirty();
          /* 更新左側預覽縮圖 */
          var listImg=document.querySelector('#bn-prod-list .bn-prod-item img[src]');
          document.querySelectorAll('#bn-prod-list .bn-prod-item').forEach(function(row){
            var rowImg=row.querySelector('img');
            /* 找對應的 product */
          });
          renderProdList();
          /* 只換圖片內容，不 remove+re-add——remove 商品會讓其餘商品的三角排版
             跟著重新計算、畫面跳一下，re-add 再套用回原本位置又是一次跳動，
             兩段式的閃爍感很明顯。改成單一則「就地換圖」訊息，完全不影響
             目前的位置/大小/其他商品排版。 */
          broadcast({type:'bn-product-update-image', id:p.id, src:p.src, ratio:p.ratio, productRect:p.meta && p.meta.productRect});
        }
      });
      observer.observe(img,{attributes:true,attributeFilter:['src']});

      window.HBNProductEditorPlugin.open(img);
    }

    /* ══ 廣告套裝版位素材編輯器使用條款（主頁 ⇄ 曝光資源，只用 postMessage） ══
       只有被 MS 主頁嵌入（網址 host=boda）時才需要主頁的同意狀態；獨立開啟（含 TP）時不擋。
       主頁回覆前先視為「未同意」，主頁會在載入與每次變更時送 ms-asset-terms-state。 */
    var _bnHostTermsAccepted = null;
    function bnHostedByMs(){
      try { return window.parent !== window && /(?:^|[?&])host=boda(?:&|$)/i.test(location.search); } catch(_) { return false; }
    }
    function bnHostTermsAccepted(){ return bnHostedByMs() ? _bnHostTermsAccepted === true : true; }
    function bnHostTermsPost(type, extra){
      if(!bnHostedByMs()) return;
      var msg = {type:type};
      if(extra) for(var k in extra) msg[k] = extra[k];
      try { window.parent.postMessage(msg, '*'); } catch(_) {}
    }
    window.addEventListener('message', function(e){
      if(!e.data || e.data.type !== 'ms-asset-terms-state' || e.source !== window.parent) return;
      _bnHostTermsAccepted = !!e.data.accepted;
      if(typeof window._bnSyncHostTerms === 'function') window._bnSyncHostTerms();
    });
    bnHostTermsPost('ms-asset-terms-request');

    /* ══ 下載 ══ */
    function insertDownloadBar(){
      var sidebar=document.getElementById('sidebar');
      if(!sidebar||document.getElementById('bn-download-bar'))return;
      var bar=document.createElement('div');bar.id='bn-download-bar';
      bar.innerHTML='<div class="bn-ms-terms-line"><input type="checkbox" id="bn-ms-terms-check" aria-label="我已閱讀並接受廣告套裝版位素材編輯器使用條款"><label for="bn-ms-terms-check">我已閱讀並接受 <a href="#ms-terms-modal" id="bn-ms-terms-link">「廣告套裝版位素材編輯器使用條款」</a></label></div><button class="bn-dl-btn" id="bn-dl-all">⬇ 下載全部勾選畫版</button><div class="bn-dl-progress" id="bn-dl-progress"></div>';
      /* 加到 sidebar 最底部（sidebar-scroll 下方）*/
      var scroll=document.getElementById('sidebar-scroll');
      if(scroll && scroll.nextSibling) sidebar.insertBefore(bar, scroll.nextSibling);
      else sidebar.appendChild(bar);
      var check=document.getElementById('bn-ms-terms-check'), link=document.getElementById('bn-ms-terms-link'), button=document.getElementById('bn-dl-all');
      /* 廣告套裝版位素材編輯器使用條款由 MS 主頁管理；主頁與 iframe 之間只用 postMessage（TP 上互相讀不到）。 */
      function parentTermsAccepted(){ return bnHostTermsAccepted(); }
      function parentTermsOpen(){ bnHostTermsPost('ms-asset-terms-open'); }
      function parentTermsSet(value){ bnHostTermsPost('ms-asset-terms-set', {accepted:!!value}); }
      function syncTerms(){ var ok=parentTermsAccepted(); check.checked=ok; button.disabled=!ok; }
      window._bnSyncHostTerms = syncTerms;
      check.addEventListener('click',function(e){ if(!parentTermsAccepted()){ e.preventDefault(); parentTermsOpen(); } });
      check.addEventListener('change',function(){ if(!check.checked){ parentTermsSet(false); syncTerms(); } });
      link.addEventListener('click',function(e){ e.preventDefault(); parentTermsOpen(); });
      window.addEventListener('storage',syncTerms);
      button.addEventListener('click',function(e){ if(!parentTermsAccepted()){ e.preventDefault(); parentTermsOpen(); return; } downloadAll(); });
      syncTerms();
    }

    function _bnClone(obj){
      try { return JSON.parse(JSON.stringify(obj)); }
      catch(_) { return obj; }
    }

    function _bnIsUsableColor(v){
      return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.trim());
    }

    var BN_DEFAULT_CANVAS_BG = '#6bc0ec';
    function _bnIsDefaultCanvasBg(v){ return _bnIsUsableColor(v) && String(v).toLowerCase() === BN_DEFAULT_CANVAS_BG; }
    function _bnIsUserCanvasBg(v){ return _bnIsUsableColor(v) && (window._bnUserCanvasBgLocked || !_bnIsDefaultCanvasBg(v)); }

    function _bnGetAuthoritativeCanvasBg(){
      /* 關鍵：多圖 ZIP 前，以父層 colorState 的目前值為最高優先。
         舊版會先吃 _bnCanvasBgHardLock/_bnPersistentCanvasBg；若它們仍是初始化預設藍，
         就會把使用者吸色後的背景覆蓋回藍色。 */
      if(window.colorState && _bnIsUserCanvasBg(window.colorState.canvasBg)) return window.colorState.canvasBg;
      if(_bnIsUserCanvasBg(window._bnCanvasBgHardLock)) return window._bnCanvasBgHardLock;
      if(_bnIsUserCanvasBg(window._bnPersistentCanvasBg)) return window._bnPersistentCanvasBg;
      if(window._bnLastUserColorState && _bnIsUserCanvasBg(window._bnLastUserColorState.canvasBg)) return window._bnLastUserColorState.canvasBg;
      if(window.colorState && _bnIsUsableColor(window.colorState.canvasBg)) return window.colorState.canvasBg;
      return null;
    }

    function _bnLockCanvasBg(hex){
      if(!_bnIsUsableColor(hex)) return;
      window._bnCanvasBgHardLock = hex;
      window._bnPersistentCanvasBg = hex;
      window._bnUserCanvasBgLocked = true;
      window._bnBgColorExportGuardUntil = Date.now() + 30000;
      if(window.colorState) window.colorState.canvasBg = hex;
      if(window._bnLastUserColorState) window._bnLastUserColorState.canvasBg = hex;
    }

    function _bnRgbToHex(rgb){
      if(!rgb || rgb === 'transparent') return null;
      var m = String(rgb).match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i);
      if(!m) return null;
      if(m[4] !== undefined && parseFloat(m[4]) === 0) return null;
      function h(n){ n=Math.max(0,Math.min(255,parseInt(n,10)||0)); return n.toString(16).padStart(2,'0'); }
      return '#'+h(m[1])+h(m[2])+h(m[3]);
    }

    function _bnGetLiveCanvasBgColor(){
      var found = null;
      document.querySelectorAll('.preview-block iframe').forEach(function(ifr){
        if(found) return;
        /* 背景色由版位用 bn-layout-metrics 回報（不直接讀 iframe 內容） */
        var m = bnFrameMetrics(ifr);
        var hex = m && _bnRgbToHex(m.bgColor);
        if(hex) found = hex;
      });
      return found;
    }

    function _bnBuildExportColorData(){
      var data = (typeof window.getColorData === 'function')
        ? window.getColorData()
        : (window.colorState ? _bnClone(window.colorState) : null);
      data = data ? _bnClone(data) : {};

      /* 多張 ZIP 匯出時，iframe 可能還沒同步完而回報預設藍。
         因此背景色一律以父層最後一次使用者設定值為最高優先，
         不再讓 iframe 的 live background 反向覆蓋父層狀態。 */
      var authoritativeBg = _bnGetAuthoritativeCanvasBg();
      if(_bnIsUsableColor(authoritativeBg)) data.canvasBg = authoritativeBg;
      else {
        var liveBg = _bnGetLiveCanvasBgColor();
        if(_bnIsUsableColor(liveBg)) data.canvasBg = liveBg;
      }
      return data;
    }

    function _bnFreezeExportColors(colorData){
      if(!colorData) return;
      var frozen = _bnClone(colorData);
      if(_bnIsUsableColor(frozen.canvasBg)) _bnLockCanvasBg(frozen.canvasBg);
      window._bnFrozenColorData = frozen;
      window._bnLastUserColorState = _bnClone(frozen);
      window._bnBgColorExportGuardUntil = Date.now() + 30000;
      if(window.colorState){ try{ Object.assign(window.colorState, frozen); }catch(_){} }
      if(_bnIsUsableColor(window._bnCanvasBgHardLock) && window.colorState) window.colorState.canvasBg = window._bnCanvasBgHardLock;
      if(typeof window.renderColorPickers === 'function') window.renderColorPickers();
      if(typeof window.broadcastColors === 'function') window.broadcastColors();
    }

    /* ── 主工具（BOD A）回收模式 ──
       「下載工單＋圖片＋暫存檔」要把曝光資源的成品一起放進它的 ZIP（活動頁資料夾）。
       走跟「下載全部勾選畫版」完全相同的截圖／KB 壓縮／SearchICON 84x84 流程，
       只是最後不產生 BN_Export.zip，改把 [{name,dataUrl}] 交回 callback。
       回收期間 _bnSilentHostLoading=true，本頁的下載浮層不再把 start／finish 推給父頁，
       否則父頁自己的 ZIP Loading 會被中途收掉。 */
    var _bnCollectCb = null;
    function _bnSettleCollect(err, files, report){
      var cb = _bnCollectCb;
      if(!cb) return false;
      _bnCollectCb = null;
      window._bnSilentHostLoading = false;
      try{ cb(err || null, files || [], report || null); }catch(_){ }
      return true;
    }
    window._bnCollectExportFiles = function(cb){
      if(typeof cb !== 'function') return false;
      if(window._bnDownloadBusy || _bnCollectCb){ cb(new Error('曝光資源正在下載中，請稍後再試')); return false; }
      _bnCollectCb = cb;
      window._bnSilentHostLoading = true;
      try{ downloadAll(); }
      catch(e){ _bnSettleCollect(e); return false; }
      /* downloadAll 可能在前置檢查就同步結束（例如字數超標）；那種情況 _bnSettleCollect 已經被呼叫。 */
      return true;
    };

    function downloadAll(_layoutSynced){
      if(_layoutSynced!==true&&window._bnDownloadBusy)return;
      if(!bnHostTermsAccepted()){
        bnHostTermsPost('ms-asset-terms-open');
        _bnSettleCollect(new Error('尚未同意廣告套裝版位素材編輯器使用條款'));
        return;
      }
      /* 字數硬擋／內容警語未確認：直接擋在 modal，不呼叫 setProgress，
         避免 setProgress 內的 bnUpdateDownloadOverlay 通知外層 BOD A
         顯示「LOADING · 曝光資源下載」浮層。 */
      if(typeof window.bnCanDownload === 'function' && !window.bnCanDownload()){
        var _el=document.getElementById('bn-dl-progress');
        if(_el){ _el.textContent='文字超出字數上限或內容提醒尚未確認，請修改後再下載'; setTimeout(function(){ if(_el) _el.textContent=''; }, 4000); }
        _bnSettleCollect(new Error('曝光資源文字超出字數上限或內容提醒尚未確認'));
        return;
      }

      /* 版位 iframe 是捲到附近才載入：下載前先把還沒載入的勾選版位都載好，再重新進來。 */
      if(typeof window._bnPendingPreviewCount==='function' && window._bnPendingPreviewCount()>0 &&
         typeof window._bnLoadAllPreviews==='function'){
        if(typeof window.bnShowDownloadOverlay==='function') window.bnShowDownloadOverlay('正在載入其他版位，載完就開始下載…');
        window._bnLoadAllPreviews().then(function(){
          /* 剛載入的版位要等一下才收到商品、LOGO、背景等狀態 */
          setTimeout(function(){ downloadAll(_layoutSynced); }, 800);
        });
        return;
      }
      /* 多圖恢復 ZIP：1 張直接 PNG；2 張以上先逐張截圖，最後打包 ZIP。 */
      var iframes=Array.from(document.querySelectorAll('.preview-block iframe'));
      if(!iframes.length){setProgress('沒有版位可下載');_bnSettleCollect(new Error('曝光資源沒有勾選任何版位'));return;}
      window._bnDownloadBusy=true;

      /* 必須在 _bnExporting / _bnSuppressProductLayoutWrite 鎖定前取回最新位置，
         否則最後一次拖曳可能尚未進入 ZIP 內附的暫存 JSON。 */
      if(_layoutSynced !== true && typeof window._bnSyncLayoutSnapshot === 'function'){
        if(typeof window.bnShowDownloadOverlay==='function')window.bnShowDownloadOverlay('正在同步商品旋轉與最新畫布位置…');
        var syncBtn=document.getElementById('bn-dl-all');
        if(syncBtn) syncBtn.disabled=true;
        setProgress('正在同步最新畫布位置…');
        var waitRotation = (typeof window._bnWaitForProductRotations === 'function')
          ? window._bnWaitForProductRotations(12000)
          : Promise.resolve();
        Promise.resolve(waitRotation).then(function(){
          return window._bnSyncLayoutSnapshot(900);
        }).then(function(){
          if(syncBtn) syncBtn.disabled=false;
          downloadAll(true);
        }).catch(function(error){
          if(syncBtn)syncBtn.disabled=false;
          window._bnDownloadBusy=false;
          if(typeof window.bnHideDownloadOverlay==='function')window.bnHideDownloadOverlay();
          setProgress('尚未開始下載：'+String(error&&error.message||'畫布仍在更新，請稍後再試。'));
          _bnSettleCollect(error || new Error('畫布仍在更新，請稍後再試'));
        });
        return;
      }

      /* 下載＋打包暫存檔現在需要一點時間，跟「剛進來時」的畫布/字體載入
         用同一種毛玻璃浮動提示，讓使用者知道還在跑，不要誤以為卡住。 */
      if(typeof window.bnShowDownloadOverlay === 'function'){
        window.bnShowDownloadOverlay(iframes.length > 1 ? '正在截圖並打包成 ZIP，請稍候，不要關閉分頁。' : '正在截圖，請稍候，不要關閉分頁。');
      }

      var btn=document.getElementById('bn-dl-all');
      btn.disabled=true;

      var total=iframes.length;
      var done=0, ok=0, fail=0;
      var failedNames=[];
      var failedReasons=[];
      var exportFinished=false;
      window._bnLastDownloadReport={started:Date.now(),finished:null,layouts:[]};
      var exportReport=window._bnLastDownloadReport;
      var files=[];
      window._bnExporting = true;
      window._bnSuppressProductLayoutWrite = true;
      var _exportUnlockTimer = null;

      /* 下載前先凍結父層目前狀態，避免截圖期間 iframe 收到舊的 ready/autoload
         或重繪訊息，造成背景色/文字色被還原成預設值。 */
      var exportTextData = (typeof window.getTextData === 'function') ? window.getTextData() : null;
      var exportColorData = _bnBuildExportColorData();
      _bnFreezeExportColors(exportColorData);
      var exportLogos = window._bnLogos ? JSON.parse(JSON.stringify(window._bnLogos)) : [];
      var exportProducts = window._bnProducts ? JSON.parse(JSON.stringify(window._bnProducts)) : [];
      var exportZOrder = exportProducts.slice().sort(function(a,b){ return (a.zOrder||0)-(b.zOrder||0); }).map(function(p){ return p.id; });

      setProgress(total===1 ? '準備下載 1 個版位…' : '準備打包 '+total+' 個版位…');

      function sendToIframe(iframeEl, msg){ return sendFrameMessage(iframeEl, msg); }

      function syncIframeForExport(iframeEl, cb){
        if(!iframeEl){ cb && cb(); return; }
        var id = getIfrBnidForExport(iframeEl);
        try{ if(typeof window._bnMirrorOverview === 'function') window._bnMirrorOverview(id, true); }catch(_){}
        if(exportTextData) sendToIframe(iframeEl, {type:'bn-text', data:exportTextData});
        if(exportColorData) sendToIframe(iframeEl, {type:'bn-color', data:(window._bnFrozenColorData || exportColorData)});
        sendToIframe(iframeEl, {type:'bn-advanced', adv:bnAdvancedClean(window._bnAdvanced)});
        if(exportLogos && exportLogos.length) sendToIframe(iframeEl, {type:'bn-logos', logos:exportLogos,
          logoLayoutById:window._bnLogoLayouts || {}});

        exportProducts.forEach(function(p, idx){
          sendToIframe(iframeEl, {
            type:'bn-product-add', preserveExistingLayout:true,
            id:p.id, src:p.src, baseSrc:p.baseSrc||(p.meta&&p.meta.baseSrc), ratio:p.ratio, name:p.name, rotate:(p.meta&&p.meta.rotate)||0,
            index:idx, sizeScale:p.sizeScale||1, position:p.position||0, zOrder:p.zOrder||0,
            layoutById:p.layouts||null, layout:p.layout||null, productRect:p.meta&&p.meta.productRect
          });
        });
        if(exportZOrder.length) sendToIframe(iframeEl, {type:'bn-product-zorder', order:exportZOrder});

        /* 商品的 preserveExistingLayout 讓 runtime 直接保留已顯示的商品節點，
           只有缺漏商品才補建。不能為了下載刪掉重建，因為 saved layout 的
           CTA／窄版連動邊界會重新 clamp 手動位置，導致三件商品擠在一起。 */
        /* ★ 人物圖也要重新同步給這個 iframe，跟商品/LOGO/文案一樣——之前這裡完全
           沒有送 bn-character-*，下載時商品又是整批用 bn-product-add 重新建立
           （每次都是全新的 DOM 節點，不會留著先前 bn-character-visibility 隱藏
           的 display:none 狀態），等於下載那一刻人物圖的「商品最多顯示幾件」
           限制完全失效，導致例如「1張人物→應該只顯示2件商品」，下載出來卻
           變成3件全開。這裡照著 broadcastCharacter/broadcastCharacterVisibility/
           broadcastCharacterPairOrder 同一套規則，改成只發給這個 iframe。 */
        ['_bnCharacter','_bnCharacter2'].forEach(function(slotKey){
          var slot = window[slotKey];
          if(slot){
            sendToIframe(iframeEl, {type:'bn-character-add', slot:slotKey, id:slot.id, src:slot.src,
              ratio:slot.ratio, layoutById:slot.layouts||null, aboveMain: slot.aboveMain !== false});
          } else {
            sendToIframe(iframeEl, {type:'bn-character-remove', slot:slotKey});
          }
        });
        var exportZSorted = exportProducts.slice().sort(function(a,b){ return (a.zOrder||0)-(b.zOrder||0); });
        var exportMaxVisible = getMaxProductsVisible();
        var exportVisibleIds = exportZSorted.slice(0, exportMaxVisible).map(function(p){ return p.id; });
        sendToIframe(iframeEl, {type:'bn-character-visibility', hasChar: productLimitActive(),
          maxVisible:exportMaxVisible, visibleIds:exportVisibleIds,
          topId: exportVisibleIds.length ? exportVisibleIds[0] : null});
        /* 代言人照／簽名檔／小字：跟人物圖一樣在下載前補送給這個 iframe（放在可見度之後，
           沒有存過位置時才會依「還顯示著的商品」決定預設擺放側）。 */
        sendEndorserStateTo(function(msg){ sendToIframe(iframeEl, msg); }, true);
        var exportActiveCharKeys = ['_bnCharacter','_bnCharacter2'].filter(function(k){ return window[k]; });
        var exportPairFirst = null;
        if(exportActiveCharKeys.length === 2){
          exportPairFirst = (window._bnCharPairFirst && exportActiveCharKeys.indexOf(window._bnCharPairFirst) !== -1)
            ? window._bnCharPairFirst : exportActiveCharKeys[0];
        }
        sendToIframe(iframeEl, {type:'bn-character-pair-order', pairFirst: exportPairFirst});

        /* 背景圖精準同步到目標 iframe。不要用全域刷新，避免下載某一張時
           把其他尚未 ready 的 iframe 背景/底色送成空值。 */
        if(typeof window._bnSendBgToIframe === 'function' && id){
          window._bnSendBgToIframe(iframeEl, id);
        } else if(typeof window._bnRefreshCanvasBackgrounds === 'function') {
          window._bnRefreshCanvasBackgrounds();
        }

        /* 給 iframe 一點時間套用 style / 圖片 / 背景後再截圖。 */
        waitForNoShadowFrameMessages(iframeEl).then(function(){ setTimeout(function(){ cb && cb(); }, 260); });
      }

      function resyncAllAfterExport(){
        document.querySelectorAll('.preview-block iframe').forEach(function(iframeEl){
          var id = getIfrBnidForExport(iframeEl);
          if(exportTextData) sendToIframe(iframeEl, {type:'bn-text', data:exportTextData});
          if(exportColorData) sendToIframe(iframeEl, {type:'bn-color', data:(window._bnFrozenColorData || exportColorData)});
          sendToIframe(iframeEl, {type:'bn-advanced', adv:bnAdvancedClean(window._bnAdvanced)});
          if(exportLogos && exportLogos.length) sendToIframe(iframeEl, {type:'bn-logos', logos:exportLogos,
            logoLayoutById:window._bnLogoLayouts || {}});
          if(typeof window._bnSendBgToIframe === 'function' && id) window._bnSendBgToIframe(iframeEl, id);
        });
      }

      function getIfrBnidForExport(ifrEl){
        try{
          var qs = (ifrEl.src||'').split('?')[1]||'';
          var id = new URLSearchParams(qs).get('bnid');
          if(id) return String(id);
        }catch(_){ }
        return null;
      }

      function safeName(name){
        return String(name||'layout').trim().replace(/[\/\\:*?"<>|]/g,'_') || 'layout';
      }

      /* JSZip 改由 js/vendor/browser-loader.js 從 cdnjs 載入（版本寫死、附 integrity），
         TP 不允許把函式庫放進包內。 */
      function loadJSZip(cb){
        if(window.JSZip){cb();return;}
        if(!window.BodaVendor){cb(new Error('函式庫載入元件未載入，請確認 js/vendor/browser-loader.js 已一起更新'));return;}
        window.BodaVendor.ensure('jszip').then(function(){
          cb(window.JSZip?null:new Error('JSZip 未正確載入'));
        },function(err){cb(err);});
      }

      function dataUrlToBase64(dataUrl){
        return String(dataUrl||'').split(',')[1] || '';
      }

      /* 下載 JPG KB 限制：依版位名稱自動套用目標大小。
         依現有流程優先調整 JPEG 品質；Coin Page 若仍超過硬上限，才逐步縮圖。 */
      var BN_DOWNLOAD_KB_LIMITS = [
        {keys:['coin_pagebn','coinpagebn'], kb:244, keepSize:false, mustMeetLimit:true},
        {keys:['dd card','ddcard','dd card','dd-card'], kb:245, keepSize:true},
        {keys:['hbn'], kb:145, keepSize:true},
        {keys:['活動總覽'], kb:145, keepSize:true},
        {keys:['fb','facebook'], kb:450, keepSize:true},
        {keys:['ig','instagram'], kb:450, keepSize:true},
        {keys:['scbn'], kb:60, keepSize:true},
        {keys:['sba'], kb:200, keepSize:true}
      ];

      function getDownloadLimitItemByName(name){
        var n = String(name||'').toLowerCase().replace(/\s+/g,'');
        for(var i=0;i<BN_DOWNLOAD_KB_LIMITS.length;i++){
          var item = BN_DOWNLOAD_KB_LIMITS[i];
          for(var j=0;j<item.keys.length;j++){
            var k = String(item.keys[j]).toLowerCase().replace(/\s+/g,'');
            if(k && n.indexOf(k) !== -1) return item;
          }
        }
        return null;
      }

      function getDownloadKbLimitByName(name){
        var item = getDownloadLimitItemByName(name);
        return item ? item.kb : null;
      }

      function dataUrlByteSize(dataUrl){
        var b64 = String(dataUrl||'').split(',')[1] || '';
        if(!b64) return 0;
        var pad = (b64.slice(-2)==='==' ? 2 : (b64.slice(-1)==='=' ? 1 : 0));
        return Math.max(0, Math.floor(b64.length * 3 / 4) - pad);
      }

      function canvasToJpegDataUrl(canvas, quality){
        try{ return canvas.toDataURL('image/jpeg', Math.max(0.05, Math.min(0.98, quality))); }catch(_){ return null; }
      }

      /* 把截圖縮成固定的正方形尺寸（例如 84x84），給 SearchICON 系列版位
         同時輸出 120x120（原尺寸）與 84x84 兩種尺寸使用。 */
      function resizeDataUrlSquare(dataUrl, size, cb){
        var img = new Image();
        img.onload = function(){
          try{
            var c = document.createElement('canvas');
            c.width = size; c.height = size;
            var ctx = c.getContext('2d');
            ctx.fillStyle = '#fff';
            ctx.fillRect(0,0,size,size);
            ctx.drawImage(img, 0, 0, size, size);
            cb(c.toDataURL('image/png'));
          }catch(e){ cb(null); }
        };
        img.onerror = function(){ cb(null); };
        img.src = dataUrl;
      }

      /* ★ 選擇性壓縮（2026-08）：
         layers = {bgUrl, fgUrl}（由 iframe 分層截圖提供，可能為空）。
         策略：先只處理背景層（照片最吃體積），商品圖/logo/文字維持
         原始像素尺寸；只有在原始尺寸、高品質 JPEG 仍塞不進目標 KB 時，
         才逐步降低背景層解析度，最後才退回整張一起壓。
         → 小幅超標時不會先把整張畫布縮小，降低預覽與下載的解析度落差。

         改進（2026-10）：
         - 品質梯度更細致，以線性插值預測逼近目標 KB
         - 背景層品質可降至 0.75，前景保持高質量
      */
      /* JPEG 品質下限：0.75 起，低於這個值畫面會有明顯色塊／馬賽克，寧可小幅超標也不要壓過頭。
         所有版位統一使用，只有 KB 上限與 keepSize 差異。 */
      var BN_JPEG_MIN_QUALITY = 0.75;
      /* 分層壓縮時背景最多軟化到幾成；再低背景就糊得太明顯。 */
      var BN_BG_MIN_SCALE = 0.55;

      /* 用 2 個數據點做線性預測，找出逼近目標 KB 的品質值。 */
      function predictQualityByLinear(point1, point2, targetBytes){
        var q1 = point1.q, s1 = point1.size;
        var q2 = point2.q, s2 = point2.size;
        if(s1 === s2) return (q1 + q2) / 2;
        /* 線性插值：(q - q1) / (q2 - q1) = (targetBytes - s1) / (s2 - s1) */
        var predictQ = q1 + (targetBytes - s1) * (q2 - q1) / (s2 - s1);
        return Math.max(0.1, Math.min(0.99, predictQ));
      }

      function compressSelectiveBgFirst(layers, targetKb, cb){
        var maxBytes = targetKb * 1024;
        var bgImg = new Image(), fgImg = new Image();
        var loaded = 0, failed = false;
        function onFail(){ if(!failed){ failed = true; cb(null); } }
        function onLoad(){
          if(failed || ++loaded < 2) return;
          try{
            var W = bgImg.naturalWidth, H = bgImg.naturalHeight;
            if(!W || !H || fgImg.naturalWidth !== W || fgImg.naturalHeight !== H){ cb(null); return; }
            var BG_SCALES = [1, 0.95, 0.9, 0.85, 0.75, 0.65, 0.55, 0.45, 0.35, 0.3]
              .filter(function(s){ return s >= BN_BG_MIN_SCALE; });
            /* 更細致的品質梯度：背景層可降至 0.75，步長 0.02 */
            var QUALITY_STEPS = [];
            for(var q = 0.98; q >= 0.75; q -= 0.02) QUALITY_STEPS.push(Math.round(q * 100) / 100);

            for(var i = 0; i < BG_SCALES.length; i++){
              var sc = BG_SCALES[i];
              var c = document.createElement('canvas');
              c.width = W; c.height = H;
              var ctx = c.getContext('2d');
              ctx.fillStyle = '#fff';
              ctx.fillRect(0, 0, W, H);
              if(sc < 1){
                /* 背景先縮小再放大 = 去掉高頻細節，JPEG 體積大降，視覺只是稍微變軟 */
                var tw = Math.max(1, Math.round(W * sc)), th = Math.max(1, Math.round(H * sc));
                var tmp = document.createElement('canvas');
                tmp.width = tw; tmp.height = th;
                tmp.getContext('2d').drawImage(bgImg, 0, 0, tw, th);
                ctx.imageSmoothingEnabled = true;
                ctx.drawImage(tmp, 0, 0, W, H);
              }else{
                ctx.drawImage(bgImg, 0, 0);
              }
              ctx.drawImage(fgImg, 0, 0); /* 前景原解析度疊上 */

              /* 用線性插值逼近目標 */
              var samplePoints = [];
              for(var q = 0; q < QUALITY_STEPS.length; q++){
                var out = canvasToJpegDataUrl(c, QUALITY_STEPS[q]);
                if(!out) continue;
                var size = dataUrlByteSize(out);
                if(size <= maxBytes){ cb(out, true); return; }
                samplePoints.push({q: QUALITY_STEPS[q], size: size, out: out});
                if(samplePoints.length >= 2){
                  var predictQ = predictQualityByLinear(samplePoints[samplePoints.length - 2], samplePoints[samplePoints.length - 1], maxBytes);
                  var predictOut = canvasToJpegDataUrl(c, predictQ);
                  if(predictOut && dataUrlByteSize(predictOut) <= maxBytes){ cb(predictOut, true); return; }
                }
              }
            }
            cb(null, false); /* 背景壓到底仍超標 → 交回整張壓縮 */
          }catch(e){ cb(null); }
        }
        bgImg.onload = onLoad; bgImg.onerror = onFail;
        fgImg.onload = onLoad; fgImg.onerror = onFail;
        bgImg.src = layers.bgUrl; fgImg.src = layers.fgUrl;
      }

      function compressDataUrlToTargetKb(dataUrl, targetKb, cb, layers, opts){
        targetKb = parseInt(targetKb,10) || 0;
        if(!targetKb || !dataUrl){ cb(dataUrl); return; }
        var maxBytes = targetKb * 1024;
        var keepSize = !!(opts && opts.keepSize);

        /* 原始 PNG 已經符合容量時，完全保留原始輸出，不重新編碼成 JPG。 */
        if(dataUrlByteSize(dataUrl) <= maxBytes){ cb(dataUrl, false); return; }

        if(layers && layers.bgUrl && layers.fgUrl){
          compressSelectiveBgFirst(layers, targetKb, function(selUrl, selCompressed){
            if(selUrl){ cb(selUrl, !!selCompressed); return; }
            compressDataUrlToTargetKb(dataUrl, targetKb, cb, null, opts); /* 退回整張壓縮 */
          });
          return;
        }
        var img = new Image();
        img.onload = function(){
          try{
            var srcW = img.naturalWidth || img.width;
            var srcH = img.naturalHeight || img.height;
            var scale = 1;
            var best = null;

            function drawCanvas(){
              var c = document.createElement('canvas');
              c.width = Math.max(1, Math.round(srcW * scale));
              c.height = Math.max(1, Math.round(srcH * scale));
              var ctx = c.getContext('2d');
              /* JPG 沒有透明度，先補白底避免透明區轉黑。 */
              ctx.fillStyle = '#fff';
              ctx.fillRect(0,0,c.width,c.height);
              ctx.drawImage(img,0,0,c.width,c.height);
              return c;
            }

            function tryQuality(canvas){
              /* 所有版位統一品質下限 0.75 */
              var minQ = BN_JPEG_MIN_QUALITY;
              var low = minQ, high = 0.95;
              var samplePoints = [];
              var localBest = null;

              /* 先試下限 */
              var lowOut = canvasToJpegDataUrl(canvas, low);
              if(lowOut){
                var lowSize = dataUrlByteSize(lowOut);
                if(lowSize <= maxBytes){ best = lowOut; return lowOut; }
                samplePoints.push({q: low, size: lowSize, out: lowOut});
              }

              /* 二分搜尋 + 線性插值預測 */
              for(var i = 0; i < 9; i++){
                var q = (low + high) / 2;
                var out = canvasToJpegDataUrl(canvas, q);
                if(!out){ high = q; continue; }
                var size = dataUrlByteSize(out);
                samplePoints.push({q: q, size: size, out: out});

                if(size <= maxBytes){
                  best = out;
                  localBest = out;
                  low = q;
                  /* 收集了 2+ 個點後，用線性插值預測逼近目標 */
                  if(samplePoints.length >= 2){
                    var idx1 = samplePoints.length - 2, idx2 = samplePoints.length - 1;
                    var predictQ = predictQualityByLinear(samplePoints[idx1], samplePoints[idx2], maxBytes);
                    var predictOut = canvasToJpegDataUrl(canvas, predictQ);
                    if(predictOut){
                      var predictSize = dataUrlByteSize(predictOut);
                      if(predictSize <= maxBytes && predictSize > (localBest ? dataUrlByteSize(localBest) : 0)){
                        best = predictOut;
                        localBest = predictOut;
                      }
                    }
                  }
                }else{
                  high = q;
                }
              }
              return localBest;
            }

            /* 品質不夠時才縮尺寸；每次只降 5%，避免原本 10% 一跳造成
               下載圖尺寸與編輯畫布出現明顯落差。
               keepSize（例如 SBA）：完全不縮圖，只跑一次品質搜尋，維持原始畫素尺寸。 */
            var maxSteps = keepSize ? 1 : 25;
            for(var step=0; step<maxSteps; step++){
              var canvas = drawCanvas();
              var out = tryQuality(canvas);
              if(out && dataUrlByteSize(out) <= maxBytes){ cb(out, true); return; }
              if(!keepSize) scale *= 0.95;
            }

            /* 一般版位到品質下限仍超標時沿用原有回退；Coin Page 有硬上限，
               會再逐步縮圖直到達標，絕不以超標圖片完成下載。 */
            var fallback = best || canvasToJpegDataUrl(drawCanvas(), BN_JPEG_MIN_QUALITY);
            if(opts && opts.mustMeetLimit && (!fallback || dataUrlByteSize(fallback) > maxBytes)){
              for(var hardStep=0; hardStep<240; hardStep++){
                scale *= 0.9;
                var hardW = Math.max(1, Math.round(srcW * scale));
                var hardH = Math.max(1, Math.round(srcH * scale));
                var hardCanvas = drawCanvas();
                var hardOut = canvasToJpegDataUrl(hardCanvas, BN_JPEG_MIN_QUALITY);
                if(hardOut && dataUrlByteSize(hardOut) <= maxBytes){ cb(hardOut, true); return; }
                if(hardW === 1 && hardH === 1) break;
              }
              cb(null, false);
              return;
            }
            cb(fallback || dataUrl, !!fallback);
          }catch(e){ cb(opts && opts.mustMeetLimit ? null : dataUrl, false); }
        };
        img.onerror = function(){ cb(opts && opts.mustMeetLimit ? null : dataUrl, false); };
        img.src = dataUrl;
      }

      function finishExport(){
        if(exportFinished)return;exportFinished=true;
        try{
          var safeColorData=window._bnFrozenColorData||exportColorData;
          if(safeColorData&&window.colorState){
            Object.assign(window.colorState,safeColorData);
            if(_bnIsUsableColor(window._bnCanvasBgHardLock))window.colorState.canvasBg=window._bnCanvasBgHardLock;
            window._bnLastUserColorState=_bnClone(window.colorState);
            window._bnPersistentCanvasBg=window.colorState.canvasBg;
            if(typeof window.renderColorPickers==='function')window.renderColorPickers();
          }
        }catch(err){console.warn('[bn-export] cleanup',err);}
        finally{
          window._bnBgColorExportGuardUntil=Date.now();
          window._bnExporting=false;window._bnSuppressProductLayoutWrite=false;window._bnDownloadBusy=false;
          delete window._bnFrozenColorData;
          clearTimeout(_exportUnlockTimer);
          if(btn)btn.disabled=false;
          window._bnLastDownloadReport.finished=Date.now();
          window._bnLastDownloadReport.success=ok;
          window._bnLastDownloadReport.failed=fail;
          if(typeof window.bnHideDownloadOverlay==='function')window.bnHideDownloadOverlay();
          try{document.dispatchEvent(new CustomEvent('bn-state-dirty'));}catch(_){}
        }
      }

      function makeZip(){
        /* 回收模式：不做 ZIP，把截好的檔案交回主工具。 */
        if(_bnCollectCb){
          btn.disabled=false;
          finishExport();
          var collectReport={ ok:ok, fail:fail, total:total, failedNames:failedNames.slice(), failedReasons:failedReasons.slice() };
          if(!files.length){
            setProgress('沒有版位截圖成功：'+failedNames.join('、'));
            _bnSettleCollect(new Error('沒有任何版位截圖成功（'+(failedReasons[0]||'截圖未完成')+'）'), [], collectReport);
          }else{
            setProgress('已交給主工具打包：成功 '+ok+' / '+total+(fail?'，失敗 '+fail+' 個已跳過（'+failedNames.join('、')+'）':''));
            _bnSettleCollect(null, files, collectReport);
          }
          return;
        }
        if(total===1){
          btn.disabled=false;
          finishExport();
          if(ok){setTimeout(function(){if(window._bnLastDownloadReport===exportReport)setProgress('');},2500);}
          else { setProgress('下載失敗：'+(failedNames[0]||'')+'（'+(failedReasons[0]||'版位截圖未完成，請重試')+'）'); }
          return;
        }

        if(!files.length){
          btn.disabled=false;
          finishExport();
          setProgress('ZIP 未產生：'+failedNames.join('、')+'（'+(failedReasons[0]||'截圖未完成，請重試')+'）');
          return;
        }

        setProgress('正在產生 ZIP（成功 '+ok+'，失敗 '+fail+'）…');

        loadJSZip(function(err){
          if(err || !window.JSZip){
            btn.disabled=false;
            finishExport();
            setProgress('ZIP 失敗：'+(err&&err.message||'JSZip 載入失敗'));
            return;
          }

          try{
            var zip=new JSZip();
            files.forEach(function(f){
              zip.file(f.name, dataUrlToBase64(f.dataUrl), {base64:true});
            });
            /* 把暫存檔（可以重新上傳、繼續編輯用的工單 JSON）一起打包進 ZIP，
               檔名固定叫「原始檔編輯」，跟下載的圖片放在同一包，
               不用另外再按一次「下載暫存」。 */
            try{
              var stateSnapshot = (window._bnStatePlugin && typeof window._bnStatePlugin.collect === 'function')
                ? window._bnStatePlugin.collect() : null;
              if(stateSnapshot){
                zip.file('原始檔編輯.json', JSON.stringify(stateSnapshot, null, 2));
              }
            }catch(_stateErr){
              /* 暫存檔打包失敗不應該擋下圖片本身的下載，忽略即可。 */
            }
            zip.generateAsync({type:'blob'}).then(function(blob){
              triggerBlobDownload(blob,'BN_Export.zip');
              btn.disabled=false;
              finishExport();
              setProgress('ZIP下載完成：成功 '+ok+' / '+total
                +(fail ? '，失敗 '+fail+' 個已跳過（'+failedNames.join('、')+'）' : ''));
            }).catch(function(){
              btn.disabled=false;
              finishExport();
              setProgress('ZIP 產生失敗');
            });
          }catch(e){
            btn.disabled=false;
            finishExport();
            setProgress('ZIP 產生失敗：'+e.message);
          }
        });
      }

      function captureOne(iframeEl,fileName,cb,wantLayers){
        var msgId='dl_'+Date.now()+'_'+Math.random().toString(36).slice(2);
        var settled=false,timer,started=Date.now();
        function settle(res){
          if(settled)return;settled=true;clearTimeout(timer);window.removeEventListener('message',onMsg);
          var result=res||{dataUrl:null,error:{code:'NO_SNAPSHOT',message:'版位沒有回傳截圖，請重新整理後再試。'}};
          window._bnLastDownloadReport.layouts.push({file:fileName,layers:!!wantLayers,elapsed:Date.now()-started,error:result.error||null,report:result.report||null});
          try{cb(result);}catch(err){
            finishExport();setProgress('下載失敗：'+fileName+'（'+String(err.message||err)+'）');
          }
        }
        function onMsg(event){
          if(event.source!==iframeEl.contentWindow||!event.data||event.data.msgId!==msgId)return;
          if(event.data.type==='bn-capture-progress'){
            setProgress('處理 '+fileName.replace(/\.png$/i,'')+'：'+(event.data.message||'正在截圖…'));return;
          }
          if(event.data.type==='bn-snapshot')settle(event.data);
        }
        window.addEventListener('message',onMsg);
        timer=setTimeout(function(){
          try{iframeEl.contentWindow.postMessage({type:'bn-capture-cancel',msgId:msgId},'*');}catch(_){}
          settle({dataUrl:null,error:{code:'IFRAME_TIMEOUT',message:'版位沒有在期限內回應；已取消本次截圖，可重新下載。'}});
        },50000);
        try{iframeEl.contentWindow.postMessage({type:'bn-capture',msgId:msgId,layers:!!wantLayers},'*');}
        catch(error){settle({dataUrl:null,error:{code:'IFRAME_ACCESS',message:'無法連接版位，請重新整理後再試。'}});}
      }

      /* 逾時自動重試：TP 平台頁面裡截圖比較慢，一次勾很多版位時，排在後面的版位
         可能碰到截圖逾時。第一輪逾時的版位先不算失敗，全部跑完後再單獨重截一次；
         第二次仍失敗才列入「失敗已跳過」。圖片讀不到等非逾時錯誤重試也沒用，照舊直接算失敗。 */
      var captureOrder=iframes.map(function(_,i){return i;});
      var retryQueue=[], retryPass=false;
      function isRetryableCaptureError(res){
        var code=String(res&&res.error&&res.error.code||'');
        return /TIMEOUT$/.test(code);
      }
      function next(pos){
        if(pos>=captureOrder.length){
          if(!retryPass && retryQueue.length){
            retryPass=true;
            captureOrder=retryQueue.slice();
            retryQueue=[];
            window._bnLastDownloadReport.retried=captureOrder.length;
            setProgress('打包中 '+done+' / '+total+'（逾時的 '+captureOrder.length+' 個版位重新截圖中）');
            /* 稍等一下，讓前一輪截圖釋放記憶體 */
            setTimeout(function(){ next(0); },800);
            return;
          }
          makeZip();
          return;
        }

        var idx=captureOrder[pos];
        var iframe=iframes[idx];
        var blockEl=iframe.closest('.preview-block');
        var baseName=safeName(blockEl ? ((blockEl.querySelector('.pname')||{}).textContent||'layout') : 'layout');

        var isSearchIcon0 = /SearchICON/i.test(iframe.src || '');
        var limitItem0 = isSearchIcon0 ? null : getDownloadLimitItemByName(baseName);
        var kbLimit0 = limitItem0 ? limitItem0.kb : null;
        var keepSize0 = !!(limitItem0 && limitItem0.keepSize);
        var mustMeetLimit0 = !!(limitItem0 && limitItem0.mustMeetLimit);
        syncIframeForExport(iframe, function(){
          captureOne(iframe, baseName+'.png', function(res){
            var dataUrl = res && res.dataUrl || null;
            done++;

            function afterCompress(outUrl, outName){
              if(outUrl){
                ok++;
                if(total===1 && !_bnCollectCb){
                  triggerDownload(outUrl, outName);
                }else{
                  files.push({name:outName, dataUrl:outUrl});
                }
              }else if(!retryPass && total>1 && isRetryableCaptureError(res)){
                /* 第一輪逾時：先排進重試，不計入完成數與失敗數 */
                done--;
                retryQueue.push(idx);
                setProgress('打包中 '+done+' / '+total+'（'+baseName+' 截圖逾時，稍後自動重試）');
                setTimeout(function(){ next(pos+1); },250);
                return;
              }else{
                fail++;
                failedNames.push(baseName);
                failedReasons.push(res&&res.error&&res.error.message||'截圖未完成，請重新下載');
              }

              if(total===1){
                setProgress(outUrl ? '已下載 1 / 1' : '下載失敗：'+baseName+'（'+(failedReasons[failedReasons.length-1]||'截圖未完成')+'）');
              }else{
                setProgress('打包中 '+done+' / '+total+'（成功 '+ok+'，失敗 '+fail+'）'
                  + (failedNames.length ? '　失敗清單：'+failedNames.join('、') : ''));
              }

              /* 稍微讓瀏覽器釋放資源，避免連續截圖卡住 */
              setTimeout(function(){ next(pos+1); },250);
            }

            if(dataUrl){
              var isSearchIcon = isSearchIcon0;
              var kbLimit = kbLimit0;
              var outName = baseName + '.png';

              function afterMainReady(mainUrl, mainName){
                if(!isSearchIcon){ afterCompress(mainUrl, mainName); return; }
                /* SearchICON 系列：不壓縮，維持原畫質；84x84 也是單純縮放，不額外壓縮 */
                resizeDataUrlSquare(dataUrl, 84, function(resized84){
                  if(resized84){
                    var name84 = baseName + '_84x84.png';
                    if(total===1 && !_bnCollectCb){ triggerDownload(resized84, name84); }
                    else { files.push({name:name84, dataUrl:resized84}); }
                  }
                  afterCompress(mainUrl, mainName);
                });
              }

              if(kbLimit){
                var sourceBytes = dataUrlByteSize(dataUrl);
                if(sourceBytes <= kbLimit * 1024){
                  /* 未超過 KB：維持原始 PNG 與原始畫素，不做任何重新編碼。 */
                  afterMainReady(dataUrl, baseName + '.png');
                  return;
                }
                setProgress('壓縮 '+baseName+' 至 '+kbLimit+'KB 以下…');
                compressDataUrlToTargetKb(dataUrl, kbLimit, function(jpgUrl, didCompress){
                  afterMainReady(jpgUrl, baseName + (didCompress ? '.jpg' : '.png'));
                }, {bgUrl: res && res.bgUrl, fgUrl: res && res.fgUrl},
                  {keepSize: keepSize0, mustMeetLimit: mustMeetLimit0});
              }else{
                afterMainReady(dataUrl, outName);
              }
            }else{
              afterCompress(null, baseName+'.png');
            }
          }, !!kbLimit0);
        });
      }

      next(0);
    }
    function setProgress(msg){
      var el=document.getElementById('bn-dl-progress');
      if(el)el.textContent=msg;
      if(typeof window.bnUpdateDownloadOverlay === 'function'){
        var m = /(\d+)\s*\/\s*(\d+)/.exec(msg||'');
        window.bnUpdateDownloadOverlay(msg, m?parseInt(m[1],10):0, m?parseInt(m[2],10):0);
      }
    }
    function triggerDownload(dataUrl,filename){var a=document.createElement('a');a.href=dataUrl;a.download=filename;a.style.display='none';document.body.appendChild(a);a.click();setTimeout(function(){a.remove();},1000);}
    function triggerBlobDownload(blob,filename){var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;a.style.display='none';document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},2000);}

    /* ── iframe ready 推送 ── */
    var origOnReady=window._bnOnIframeReady;
    window._bnOnIframeReady=function(id){
      if(origOnReady)origOnReady(id);
      /* iframe ready 只補送素材，不重新判斷版位；避免覆蓋使用者手動勾選。 */
      setTimeout(function(){
        /* 活動總覽跟 HBN 同版位：畫面上有 HBN 時，活動總覽唯讀（只跟著 HBN 同步） */
        try{
          var fb = document.getElementById('iframe-'+id);
          var blk = fb && fb.closest ? fb.closest('.preview-block') : null;
          if(blk && /^活動總覽/.test(blk.dataset.bnFile || '')){
            var hasHbn = Array.prototype.some.call(document.querySelectorAll('.preview-block'), function(b){ return /^HBN/i.test(b.dataset.bnFile || ''); });
            broadcastTo(id,{type:'bn-readonly', value:hasHbn});
          }
        }catch(_){}
        broadcastTo(id,{type:'bn-advanced', adv:bnAdvancedClean(window._bnAdvanced)});
        /* 首頁LOGO牆／Campaign Card 的 LOGO／商品選擇要比素材先到，素材進來時才會照選擇挑 */
        if(typeof window._bnSendSlotPick === 'function') window._bnSendSlotPick(id);
        if(window._bnCampaignCardAssets){
          broadcastTo(id,{type:'bn-campaign-card-assets',assets:window._bnCampaignCardAssets});
        }
        if(window._bnLogos&&window._bnLogos.length){
          broadcastTo(id,{type:'bn-logos',logos:window._bnLogos,
            logoLayoutById:window._bnLogoLayouts || {}});
        } else if(window._bnLogoDataUrl){
          broadcastTo(id,{type:'bn-logo',dataUrl:window._bnLogoDataUrl});
        }
        /* 先送 product-add，再送 zorder */
        window._bnProducts.forEach(function(p,idx){broadcastTo(id,{type:'bn-product-add',id:p.id,src:p.src,ratio:p.ratio,name:p.name,index:idx,sizeScale:p.sizeScale,position:p.position||0,zOrder:p.zOrder||0,layoutById:productLayoutsWithFamily(p,id),layout:p.layout||null,rotate:(p.meta&&p.meta.rotate)||0,productRect:p.meta&&p.meta.productRect});});
        setTimeout(function(){
          var order=window._bnProducts.slice().sort(function(a,b){return (a.zOrder||0)-(b.zOrder||0);}).map(function(p){return p.id;});
          broadcastTo(id,{type:'bn-product-zorder',order:order});
        },100);
        /* 人物圖：新 iframe 就緒後也要補送，否則新開的版位預覽會看不到人物圖 */
        ['_bnCharacter','_bnCharacter2'].forEach(function(slotKey){
          var slot = window[slotKey];
          if(slot){
            broadcastTo(id,{type:'bn-character-add', slot:slotKey, id:slot.id, src:slot.src,
              ratio:slot.ratio, layoutById:slot.layouts||null,
              aboveMain: slot.aboveMain !== false});
          }
        });
        var zSortedReady = window._bnProducts.slice().sort(function(a,b){return (a.zOrder||0)-(b.zOrder||0);});
        var maxVisibleReady = getMaxProductsVisible();
        var visibleIdsReady = zSortedReady.slice(0, maxVisibleReady).map(function(p){return p.id;});
        broadcastTo(id, {type:'bn-character-visibility', hasChar: productLimitActive(),
          maxVisible: maxVisibleReady, visibleIds: visibleIdsReady,
          topId: visibleIdsReady.length ? visibleIdsReady[0] : null});
        /* 代言人：新 iframe 就緒後也要補送；先把已編輯的大小／位置補進這個 BN。 */
        hydrateEndorserLayoutForReadyFrame(id);
        sendEndorserStateTo(function(msg){ broadcastTo(id, msg); }, false);
        requestEndorserMigrationIfNeeded(id);
        /* 兩個人物的前後順序也要補送給新就緒的 iframe */
        var activeCharKeysReady = ['_bnCharacter','_bnCharacter2'].filter(function(k){ return window[k]; });
        var pairFirstReady = null;
        if(activeCharKeysReady.length === 2){
          pairFirstReady = (window._bnCharPairFirst && activeCharKeysReady.indexOf(window._bnCharPairFirst) !== -1)
            ? window._bnCharPairFirst : activeCharKeysReady[0];
        }
        broadcastTo(id, {type:'bn-character-pair-order', pairFirst: pairFirstReady});
      },200);
    };

    /* ── 進階設定（預設收合，全站一次生效）：關閉掛標、LOGO 之間加直線 ── */
    window._bnAdvanced = window._bnAdvanced || {noTag:false, logoDivider:''};
    function bnAdvancedClean(a){
      a = a || {};
      return {noTag:!!a.noTag, logoDivider:a.logoDivider ? 'auto' : ''};
    }
    function bnAdvancedCount(){
      var a = bnAdvancedClean(window._bnAdvanced);
      return (a.noTag ? 1 : 0) + (a.logoDivider ? 1 : 0);
    }
    function bnAdvancedRefreshUI(){
      var a = bnAdvancedClean(window._bnAdvanced);
      var el = document.getElementById('bn-adv-noTag'); if(el) el.checked = a.noTag;
      var d = document.getElementById('bn-adv-div'); if(d) d.checked = !!a.logoDivider;
      var badge = document.getElementById('bn-adv-badge'); var n = bnAdvancedCount();
      if(badge){ badge.textContent = n ? ' ●' + n : ''; }
      if(n && typeof window._bnAdvUnlockIfActive === 'function') window._bnAdvUnlockIfActive();
    }
    /* send(msg)：預設廣播到所有版位；先送設定、再重送 LOGO，直線才會跟著重排 */
    window._bnApplyAdvanced = function(opts){
      window._bnAdvanced = bnAdvancedClean(window._bnAdvanced);
      bnAdvancedRefreshUI();
      broadcast({type:'bn-advanced', adv:window._bnAdvanced});
      if(window._bnLogos && window._bnLogos.length){
        broadcast({type:'bn-logos', logos:window._bnLogos, logoLayoutById:window._bnLogoLayouts || {}});
      }
      if(!(opts && opts.silent)) markStateDirty();
    };
    function insertAdvancedUI(){
      var scroll = document.getElementById('sidebar-scroll');
      if(!scroll || document.getElementById('bn-advanced')) return;
      var box = document.createElement('details');
      box.id = 'bn-advanced';
      box.style.cssText = 'margin:18px 0 8px;padding:8px 16px 0;border-top:1px solid #DDE3E1;';
      box.innerHTML = '<summary style="cursor:pointer;font-size:11px;color:#9aa7a4;user-select:none;list-style:none;">進階設定<span id="bn-adv-badge" style="color:#357872;font-weight:600;"></span></summary>' +
        '<div id="bn-adv-lock" style="padding:8px 2px 0;font-size:12px;color:#5B6A67;">' +
        '<div style="margin-bottom:4px;">特殊活動專用，請輸入 PIN 碼</div>' +
        '<input type="password" id="bn-adv-pin" autocomplete="off" style="width:140px;font-size:12px;border:1px solid #DDE3E1;border-radius:4px;padding:3px 6px;color:#5B6A67;">' +
        '<span id="bn-adv-pin-err" style="margin-left:6px;font-size:11px;color:#d0021b;"></span>' +
        '</div>' +
        '<div id="bn-adv-body" style="display:none;padding:8px 2px 0;font-size:12px;color:#5B6A67;line-height:1.6;">' +
        '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="bn-adv-noTag"> 關閉掛標</label>' +
        '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;margin-top:4px;"><input type="checkbox" id="bn-adv-div"> LOGO 間加直線</label>' +
        '</div>';
      var advStyle = document.createElement('style');
      advStyle.textContent = '#bn-advanced>summary::-webkit-details-marker{display:none;}';
      document.head.appendChild(advStyle);
      scroll.appendChild(box);
      var cur = bnAdvancedClean(window._bnAdvanced);
      document.getElementById('bn-adv-noTag').addEventListener('change', function(){
        window._bnAdvanced = bnAdvancedClean(Object.assign({}, window._bnAdvanced, {noTag:this.checked}));
        window._bnApplyAdvanced();
      });
      document.getElementById('bn-adv-div').addEventListener('change', function(){
        window._bnAdvanced = bnAdvancedClean(Object.assign({}, window._bnAdvanced, {logoDivider:this.checked ? 'auto' : ''}));
        window._bnApplyAdvanced();
      });
      /* 輸入 PIN 碼（festival，不分大小寫）才顯示開關；已經有開啟的項目時直接顯示，才關得掉 */
      function bnAdvUnlock(){
        document.getElementById('bn-adv-lock').style.display = 'none';
        document.getElementById('bn-adv-body').style.display = 'block';
        window._bnAdvUnlocked = true;
      }
      document.getElementById('bn-adv-pin').addEventListener('input', function(){
        var ok = String(this.value || '').trim().toLowerCase() === 'festival';
        document.getElementById('bn-adv-pin-err').textContent = '';
        if(ok){ this.value = ''; bnAdvUnlock(); }
      });
      document.getElementById('bn-adv-pin').addEventListener('keydown', function(e){
        if(e.key === 'Enter' && String(this.value || '').trim()) document.getElementById('bn-adv-pin-err').textContent = 'PIN 碼不正確';
      });
      window._bnAdvUnlockIfActive = function(){ if(bnAdvancedCount() > 0 || window._bnAdvUnlocked) bnAdvUnlock(); };
      bnAdvancedRefreshUI();
      window._bnAdvUnlockIfActive();
      if(cur.noTag || cur.logoDivider) box.open = true;
    }

    /* ── init ── */
    function init(){
      if(document.getElementById('sidebar-scroll')){insertLogoUI();insertProductUI();insertAdvancedUI();insertDownloadBar();}
      else setTimeout(init,200);
    }
    init();

    /* 暴露給 bn-state-plugin 使用 */
    window._bnRenderLogoList = function(){ renderLogoList(); };
    window._bnBroadcastLogos = function(){
      /* 還原／廣播狀態時保留已儲存或使用者手動調整的版位選擇。 */
      if(window._bnLogos && window._bnLogos.length){
        var needPlate = window._bnLogos.some(function(lg){ return lg && lg.plate && !lg.plateSrc; });
        broadcast({type:'bn-logos', logos:window._bnLogos,
          logoLayoutById:window._bnLogoLayouts || {}});
        /* 暫存檔不存「加圓邊和底色」的圖：還原後重畫完再送一次 */
        if(needPlate){
          refreshAllLogoPlates().then(function(){
            renderLogoList();
            broadcast({type:'bn-logos', logos:window._bnLogos,
              logoLayoutById:window._bnLogoLayouts || {}});
          });
        }
      }
    };
    /* 暫存還原 Campaign Card 專屬素材後重新送給各版位（沒有素材時送空的，版位會移除舊的） */
    window._bnBroadcastCampaignCardAssets = function(){
      broadcast({type:'bn-campaign-card-assets', assets:window._bnCampaignCardAssets || {}});
    };
    window._bnSyncLogoLayoutSelection = syncLogoLayoutSelection;
    window._bnRenderProdList = function(){ renderProdList(); };
    window._bnUpdateProductImageInPlace = updateProductImageInPlace;
    window._bnRequestProductLayouts = requestProductLayouts;
    window._bnSyncLayoutSnapshot = syncLayoutSnapshot;
    window._bnApplyWorkorderAssets = function(payload){
      var signature = workorderAssetSignature(payload);
      /* 不能只看上一筆訊息的簽章：使用者可能先清空 LOGO／商品圖，
         再匯入同一份試算表與圖片。此時訊息內容相同，但畫面狀態已不同，
         必須重新建回素材；只有目前狀態真的一致時才略過。 */
      var sameSignature = signature === _bnWorkorderAssetSignature;
      var logoStateSame = !payload || payload.replaceLogos !== true ||
        workorderAssetStateMatches(window._bnLogos, payload.logos, 'logo');
      var productStateSame = !payload || payload.replaceProducts !== true ||
        workorderAssetStateMatches(window._bnProducts, payload.products, 'product');
      var endorserStateSame = !endorserWorkorderNeedsApply(payload) && !endorserWorkorderNoteNeedsApply(payload);
      var campaignCardStateSame = workorderCampaignCardStateSignature(window._bnCampaignCardAssets) ===
        workorderCampaignCardStateSignature(payload && payload.campaignCard);
      if(sameSignature && logoStateSame && productStateSame && endorserStateSame && campaignCardStateSame) return Promise.resolve(false);
      _bnWorkorderAssetSignature = signature;
      return applyBodaWorkorderAssets(payload);
    };
    window._bnRebroadcastProducts = function(){
      var ids = (window._bnProducts||[]).map(function(p){ return p.id; });
      ids.forEach(function(id){ broadcast({type:'bn-product-remove', id:id}); });
      var reordered = (window._bnProducts||[]).slice().sort(function(a,b){
        return (a.position||0)-(b.position||0);
      });
      setTimeout(function(){
        reordered.forEach(function(p, idx){
          broadcast({type:'bn-product-add', id:p.id, src:p.src, ratio:p.ratio, rotate:(p.meta&&p.meta.rotate)||0,
            name:p.name, index:idx, sizeScale:p.sizeScale||1,
            position:p.position||0, zOrder:p.zOrder||0, layoutById:p.layouts||null, layout:p.layout||null, productRect:p.meta&&p.meta.productRect});
        });
        /* z-index */
        var order = (window._bnProducts||[]).slice().sort(function(a,b){
          return (a.zOrder||0)-(b.zOrder||0);
        }).map(function(p){ return p.id; });
        setTimeout(function(){ broadcast({type:'bn-product-zorder', order:order}); }, 100);
      }, 60);
    };
    /* jbpbn.html 可能在外層訊息先到時尚未完成外掛載入，補套用最後一筆暫存訊息。 */
    if(window._bnPendingWorkorderAssets){
      var pendingWorkorderAssets = window._bnPendingWorkorderAssets;
      var pendingWorkorderAssetsMessageId = window._bnPendingWorkorderAssetsMessageId || '';
      delete window._bnPendingWorkorderAssets;
      delete window._bnPendingWorkorderAssetsMessageId;
      setTimeout(function(){
        Promise.resolve(window._bnApplyWorkorderAssets(pendingWorkorderAssets)).then(function(applied){
          if(window._bnAckWorkorderOverviewAssets) window._bnAckWorkorderOverviewAssets(pendingWorkorderAssetsMessageId, true, applied);
        })['catch'](function(err){
          console.warn('工單曝光資源暫存素材訊息處理失敗', err);
          if(window._bnAckWorkorderOverviewAssets) window._bnAckWorkorderOverviewAssets(pendingWorkorderAssetsMessageId, false, false, err && (err.message || err));
        });
      }, 0);
    }
  });
})();
