/* ============================================================
 * BN Logo Plate Editor Plugin — LOGO 外框編輯（方/橫、加圓邊和底色、滾輪縮放拖曳、裁切）
 * ------------------------------------------------------------
 * 單一浮動視窗：上方兩個模式鈕「裁切範圍」／「原始尺寸」，中間是編輯區，
 * 下方方形／橫式、加圓邊和底色。
 *
 * 編輯區的版面（2026-12-22 改版）：
 *   - 中間的虛線框 = 回到版位畫布後 LOGO 會出現的範圍（方形 1:1／橫式 2:1，
 *     版位排版用的就是這個比例的框，見 layout-runtime.js _bnLogoVisibleRect）。
 *   - LOGO 可以放大／拖到虛線框外面，框外的部份變暗，代表放到版位上會被切掉。
 *   - 「原始尺寸」模式：整張原圖、沒有裁切線，只能滾輪縮放、拖曳。
 *   - 「裁切範圍」模式：出現四條裁切線，標出目前要保留的範圍（上次存的裁切
 *     範圍 → 建議範圍（白底／透明底量到的內容框）→ 整張）。拉線放開後，保留
 *     的範圍會自動重新置中、放大到同樣的縮放比例，跟放到版位上的樣子一致。
 *     裁切範圍綁在圖片上：滾輪縮放、拖曳、切方形／橫式都不會弄掉。
 *
 * 使用：
 *   window.BNLogoPlateEditor.open(lg, { onConfirm: function(result){...}, onCancel: function(){...} })
 *     lg：window._bnLogos 裡的 logo 物件，或是還沒放進陣列、剛上傳的暫存
 *         logo 物件（讀取 lg.src／lg.originalSrc／lg.cropBoxNorm／lg.trimBox／
 *         lg.shape／lg.plate／lg.plateColor／lg.bgType／lg.bgColor／
 *         lg.editorPosition，不會修改傳入的物件本身）。
 *     result = { shape: 'square'|'horizontal', plate: boolean,
 *                editorPosition: {frameRatio, zoom, offsetX, offsetY, plateFrameRatio?},
 *                originalSrc, cropBoxNorm, src?, ratio? }
 *     editorPosition 一律是相對「result 之後的 lg.src」那張圖（有裁切就是裁好的圖）。
 *     src／ratio 只有在圖片要換掉時才會有值（新的裁切範圍、或改回原圖）。
 *     originalSrc／cropBoxNorm 務必存回 lg：下次打開才能從完整原圖開始、
 *     把裁切線還原在上次的範圍，裁掉的部份可以再要回來。
 *     onCancel 是選填：使用者按取消／×／Esc／點背景關閉時呼叫。
 * ============================================================ */
(function(){
  'use strict';
  if(window.BNLogoPlateEditor) return;

  /* 虛線框（版位顯示範圍）的大小；比例要跟版位排版一致：方形 1:1、橫式 2:1。 */
  /* 2026-12-22（反饋）：虛線框要等於版位畫布上的 LOGO 範圍。
     - 方形：方 LOGO 版位的 .logo範圍 都是 1:1（95～210px），LOGO 置中、
       縮放／位移照編輯器（_bnApplyCenteredLogoEditorPosition），1:1 框就是實際範圍。
     - 橫式（沒加圓邊底色）：橫 LOGO 版位的 .logo範圍 大多是 490×50（HBN／LPBN／SBA／
       ddcard／FB_POST／活動總覽；Coin 490×54、IG 815×86、AMS 445×53 也接近），
       LOGO 高度撐滿這條帶狀範圍、靠左排，所以虛線框改成 490:50 的帶狀框。
       版位排版（_bnLogoVisibleRect）讀 editorPosition.frameRatio，比例一致才會所見即所得。
     - 橫式＋加圓邊底色：外框是膠囊，維持 2:1（plateFrameRatio 也是 2:1）。 */
  var BAND_RATIO = 490 / 50;
  /* 2026-12-22（反饋）：視窗加寬到約 820px，橫式帶狀框跟著放大（約 740×76），
     框的實際像素依編輯區寬度算（窄螢幕會自動縮小），每次開啟時量一次。
     位置一律存成相對比例（editorPosition），框大小不同不影響結果。 */
  var FRAME = { square: {w:300,h:300}, horizontal: {w:740,h:740 / BAND_RATIO}, horizontalPlate: {w:440,h:220} };
  var STAGE_H = { square: 380, horizontal: 230, horizontalPlate: 330 };
  function computeFrames(stageW){
    var avail = Math.max(240, (stageW || 788) - 48);
    var bandW = Math.min(740, avail);
    var sq = Math.min(300, avail);
    var plW = Math.min(440, avail);
    FRAME = { square: {w:sq,h:sq}, horizontal: {w:bandW,h:bandW / BAND_RATIO}, horizontalPlate: {w:plW,h:plW / 2} };
  }
  var MIN_IMG = 24;
  var CROP_MIN = 16;
  var FULL = {x0:0, y0:0, x1:1, y1:1};

  var css = [
    '#bn-lpe-modal{display:none;position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100080;align-items:center;justify-content:center;backdrop-filter:blur(3px)}',
    /* 配色變數（淺色，與 MS 曝光資源介面一致：白底、品牌綠 #357872） */
    '#bn-lpe-modal{--lpe-box-bg:#FFFFFF;--lpe-line:#DDE3E1;--lpe-text:#26342F;--lpe-muted:#5B6A67;--lpe-stage-bg:#F4F6F5;--lpe-btn-bg:#FFFFFF;--lpe-btn-line:#C3CDC9;--lpe-accent:#357872;--lpe-on-accent:#FFFFFF;--lpe-link:#357872;--lpe-slot-line:#357872;--lpe-dim:rgba(244,246,245,.72);--lpe-label-bg:#357872;--lpe-label-text:#FFFFFF;--lpe-shadow:rgba(20,40,35,.25)}',
    '#bn-lpe-modal.show{display:flex}',
    '.bn-lpe-box{background:var(--lpe-box-bg);border:1px solid var(--lpe-line);border-radius:14px;width:min(820px,94vw);max-height:96vh;display:flex;flex-direction:column;box-shadow:0 24px 70px var(--lpe-shadow);overflow:hidden;color:var(--lpe-text);font-size:12px}',
    '.bn-lpe-head{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid var(--lpe-line)}',
    '.bn-lpe-head h3{margin:0;font-size:14px;font-weight:700}',
    '.bn-lpe-close{background:transparent;border:0;color:var(--lpe-muted);font-size:20px;cursor:pointer;line-height:1}',
    '.bn-lpe-body{padding:16px;display:flex;flex-direction:column;align-items:center;gap:12px}',
    /* 編輯區：圖片可以超出虛線框，超出的部份仍看得到（變暗），所以外層才裁切 */
    '.bn-lpe-stage{position:relative;width:100%;height:300px;overflow:hidden;border-radius:10px;background:var(--lpe-stage-bg);cursor:grab;user-select:none;touch-action:none}',
    '.bn-lpe-stage.panning{cursor:grabbing}',
    '.bn-lpe-frame{position:absolute;overflow:visible;background-color:#1c2030;background-image:linear-gradient(45deg,#262b3a 25%,transparent 25%,transparent 75%,#262b3a 75%),linear-gradient(45deg,#262b3a 25%,transparent 25%,transparent 75%,#262b3a 75%);background-size:16px 16px;background-position:0 0,8px 8px}',
    '.bn-lpe-frame[data-bg="light"]{background-color:#dfe3ea;background-image:linear-gradient(45deg,#cdd2db 25%,transparent 25%,transparent 75%,#cdd2db 75%),linear-gradient(45deg,#cdd2db 25%,transparent 25%,transparent 75%,#cdd2db 75%)}',
    '.bn-lpe-img{position:absolute;pointer-events:none;display:block;user-select:none;max-width:none;max-height:none}',
    /* 虛線框 = 版位顯示範圍；框外整片變暗 */
    '.bn-lpe-slot{position:absolute;inset:0;pointer-events:none;border:1.5px dashed var(--lpe-slot-line);box-shadow:0 0 0 9999px var(--lpe-dim);z-index:3}',
    '.bn-lpe-slot-label{position:absolute;left:-1.5px;bottom:100%;margin-bottom:6px;white-space:nowrap;font-size:10px;line-height:1;padding:4px 7px;border-radius:5px;background:var(--lpe-label-bg);color:var(--lpe-label-text);letter-spacing:.3px}',
    '.bn-lpe-anim .bn-lpe-img,.bn-lpe-anim .bn-lpe-cropsel{transition:left .2s ease,top .2s ease,width .2s ease,height .2s ease}',
    '.bn-lpe-tip{color:var(--lpe-muted);font-size:11px;text-align:center;line-height:1.5;min-height:16px}',
    /* 縮放列：− 滑桿 ＋ 百分比 重設 */
    '.bn-lpe-zoom{display:flex;align-items:center;gap:8px;width:100%}',
    '.bn-lpe-zoom-label{color:var(--lpe-muted);font-size:11px;white-space:nowrap}',
    '.bn-lpe-zoom input[type=range]{flex:1;accent-color:var(--lpe-accent);cursor:pointer}',
    '.bn-lpe-zoom-btn{width:28px;height:28px;padding:0;border-radius:7px;border:1px solid var(--lpe-btn-line);background:var(--lpe-btn-bg);color:var(--lpe-text);cursor:pointer;font-size:15px;line-height:1}',
    '.bn-lpe-zoom-val{min-width:46px;text-align:right;font-variant-numeric:tabular-nums;color:var(--lpe-text);font-size:12px}',
    '.bn-lpe-controls{display:flex;align-items:center;justify-content:space-between;width:100%;gap:8px}',
    '.bn-lpe-group{display:flex;gap:6px}',
    '.bn-lpe-btn{padding:7px 14px;border-radius:7px;border:1px solid var(--lpe-btn-line);background:var(--lpe-btn-bg);color:var(--lpe-text);cursor:pointer;font-size:12px}',
    '.bn-lpe-btn.active{border-color:var(--lpe-accent);background:var(--lpe-accent);color:var(--lpe-on-accent)}',
    '.bn-lpe-foot{display:flex;justify-content:flex-end;gap:8px;padding:10px 16px;border-top:1px solid var(--lpe-line)}',
    '.bn-lpe-btn.primary{padding:7px 16px;border-radius:7px;border:1px solid var(--lpe-accent);background:var(--lpe-accent);color:var(--lpe-on-accent);font-weight:600}',
    '.bn-lpe-btn.secondary{background:transparent;color:var(--lpe-text)}',
    '.bn-lpe-btn:disabled{opacity:.55;cursor:not-allowed}',
    /* 裁切範圍：範圍外變暗（只在虛線框附近看得出來，框外已經暗了） */
    '.bn-lpe-cropsel{position:absolute;box-shadow:0 0 0 9999px rgba(0,0,0,.45);pointer-events:none;z-index:2}',
    '.bn-lpe-cropline{position:absolute;pointer-events:auto;display:flex;align-items:center;justify-content:center;z-index:4}',
    '.bn-lpe-cropline-top,.bn-lpe-cropline-bottom{left:0;right:0;height:14px;margin-top:-7px;cursor:ns-resize}',
    '.bn-lpe-cropline-top{top:0}',
    '.bn-lpe-cropline-bottom{top:100%}',
    '.bn-lpe-cropline-left,.bn-lpe-cropline-right{top:0;bottom:0;width:14px;margin-left:-7px;cursor:ew-resize}',
    '.bn-lpe-cropline-left{left:0}',
    '.bn-lpe-cropline-right{left:100%}',
    '.bn-lpe-cropline::after{content:"";position:absolute;background:#ff9800;transition:background-color .1s}',
    '.bn-lpe-cropline-top::after,.bn-lpe-cropline-bottom::after{left:0;right:0;top:6px;height:2px}',
    '.bn-lpe-cropline-left::after,.bn-lpe-cropline-right::after{top:0;bottom:0;left:6px;width:2px}',
    '.bn-lpe-cropline-grip{pointer-events:none;position:relative;z-index:1;background:#ff9800;color:#fff;font-size:10px;line-height:1;border-radius:6px;box-shadow:0 0 0 1px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center}',
    '.bn-lpe-cropline-top .bn-lpe-cropline-grip,.bn-lpe-cropline-bottom .bn-lpe-cropline-grip{width:30px;height:12px}',
    '.bn-lpe-cropline-left .bn-lpe-cropline-grip,.bn-lpe-cropline-right .bn-lpe-cropline-grip{width:12px;height:30px}',
    '.bn-lpe-cropline:hover::after,.bn-lpe-cropsel.dragging .bn-lpe-cropline::after{background:#ffb74d}',
    '.bn-lpe-cropline:hover .bn-lpe-cropline-grip,.bn-lpe-cropsel.dragging .bn-lpe-cropline-grip{background:#ffb74d}',
    '.bn-lpe-crop-presets{display:flex;gap:6px;width:100%}',
    '.bn-lpe-preset{flex:1;display:flex;align-items:center;justify-content:center;gap:6px}',
    /* 「建議」標籤：依底色判斷這張 LOGO 比較適合裁切還是原始尺寸 */
    '.bn-lpe-rec{display:none;font-size:10px;line-height:1;padding:3px 6px;border-radius:999px;background:#2ea043;color:#fff;font-weight:600;pointer-events:none}',
    '.bn-lpe-preset.recommended .bn-lpe-rec{display:inline-block}',
    '.bn-lpe-tip-row{display:flex;flex-direction:column;align-items:center;gap:4px;width:100%}',
    '.bn-lpe-link{display:none;background:transparent;border:0;color:var(--lpe-link);font-size:11px;cursor:pointer;padding:0;text-decoration:underline}',
    '.bn-lpe-link.show{display:inline}'
  ].join('\n');

  function injectCSS(){
    if(document.getElementById('bn-lpe-css')) return;
    var s = document.createElement('style');
    s.id = 'bn-lpe-css';
    s.textContent = css;
    document.head.appendChild(s);
  }

  function injectHTML(){
    if(document.getElementById('bn-lpe-modal')) return;
    var tmp = document.createElement('div');
    tmp.innerHTML =
      '<div id="bn-lpe-modal">' +
        '<div class="bn-lpe-box">' +
          '<div class="bn-lpe-head"><h3>編輯 LOGO</h3><button type="button" class="bn-lpe-close" data-action="close">×</button></div>' +
          '<div class="bn-lpe-body">' +
            '<div class="bn-lpe-crop-presets" data-role="crop-presets">' +
              '<button type="button" class="bn-lpe-btn bn-lpe-preset" data-preset="crop" title="顯示裁切線，拖曳四邊裁掉多餘留白">裁切範圍<span class="bn-lpe-rec">建議</span></button>' +
              '<button type="button" class="bn-lpe-btn bn-lpe-preset" data-preset="original" title="使用整張原圖，不裁切">原始尺寸<span class="bn-lpe-rec">建議</span></button>' +
            '</div>' +
            '<div class="bn-lpe-stage" data-role="stage">' +
              '<div class="bn-lpe-frame" data-role="frame">' +
                '<img data-role="img" class="bn-lpe-img" draggable="false" alt=""/>' +
                '<div class="bn-lpe-cropsel" data-role="cropsel">' +
                  '<div class="bn-lpe-cropline bn-lpe-cropline-top" data-edge="top"><div class="bn-lpe-cropline-grip">&#8597;</div></div>' +
                  '<div class="bn-lpe-cropline bn-lpe-cropline-bottom" data-edge="bottom"><div class="bn-lpe-cropline-grip">&#8597;</div></div>' +
                  '<div class="bn-lpe-cropline bn-lpe-cropline-left" data-edge="left"><div class="bn-lpe-cropline-grip">&#8596;</div></div>' +
                  '<div class="bn-lpe-cropline bn-lpe-cropline-right" data-edge="right"><div class="bn-lpe-cropline-grip">&#8596;</div></div>' +
                '</div>' +
                '<div class="bn-lpe-slot" data-role="slot"><span class="bn-lpe-slot-label" data-role="slot-label"></span></div>' +
              '</div>' +
            '</div>' +
            '<div class="bn-lpe-zoom">' +
              '<span class="bn-lpe-zoom-label">縮放</span>' +
              '<button type="button" class="bn-lpe-zoom-btn" data-action="zoom-out" title="縮小">−</button>' +
              '<input type="range" data-role="zoom" min="20" max="400" step="1" value="100" aria-label="LOGO 縮放">' +
              '<button type="button" class="bn-lpe-zoom-btn" data-action="zoom-in" title="放大">+</button>' +
              '<span class="bn-lpe-zoom-val" data-role="zoom-val">100%</span>' +
              '<button type="button" class="bn-lpe-btn" data-action="zoom-reset" title="回到預設大小與位置">重設</button>' +
            '</div>' +
            '<div class="bn-lpe-tip-row">' +
              '<div class="bn-lpe-tip" data-role="tip"></div>' +
              '<button type="button" class="bn-lpe-link" data-action="crop-suggested">裁切線回到建議範圍</button>' +
            '</div>' +
            '<div class="bn-lpe-controls">' +
              '<div class="bn-lpe-group">' +
                '<button type="button" class="bn-lpe-btn" data-action="shape-square">方形</button>' +
                '<button type="button" class="bn-lpe-btn" data-action="shape-horizontal">橫式</button>' +
              '</div>' +
              '<div class="bn-lpe-group">' +
                '<button type="button" class="bn-lpe-btn" data-action="plate-toggle">加圓邊和底色</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="bn-lpe-foot">' +
            '<button type="button" class="bn-lpe-btn secondary" data-action="cancel">取消</button>' +
            '<button type="button" class="bn-lpe-btn primary" data-action="confirm">確認</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    while(tmp.firstChild) document.body.appendChild(tmp.firstChild);
  }

  var modal = null, state = null, animTimer = null;

  function isBand(){ return !!state && state.shape === 'horizontal' && !state.plate; }
  function frameSize(shape){
    if(shape === 'horizontal') return (state && state.plate) ? FRAME.horizontalPlate : FRAME.horizontal;
    return FRAME.square;
  }

  /* 帶狀範圍（橫式）照版位的排法擺：版位上 LOGO 是「靠左、上下置中」，
     只有超出範圍的部份才會被裁掉。所以 LOGO 比範圍窄就貼左邊、比範圍矮就上下置中；
     放大到超出範圍時，才可以拖曳選要露出哪一段（但不能拖出空白）。 */
  function alignToBand(){
    if(!isBand()) return;
    var f = frameSize(state.shape);
    var r = (state.mode === 'crop' && state.cropNorm) ? cropRect() : imageRect();
    var rw = r.x1 - r.x0, rh = r.y1 - r.y0, dx = 0, dy = 0;
    if(rw <= f.w + 0.5) dx = -r.x0;
    else if(r.x0 > 0) dx = -r.x0;
    else if(r.x1 < f.w) dx = f.w - r.x1;
    if(rh <= f.h + 0.5) dy = (f.h - rh) / 2 - r.y0;
    else if(r.y0 > 0) dy = -r.y0;
    else if(r.y1 < f.h) dy = f.h - r.y1;
    state.imgLeft += dx;
    state.imgTop += dy;
  }

  function fittedLogoSize(f, ratio){
    var w = Math.min(f.w, f.h * ratio);
    return {w: w, h: w / ratio};
  }

  function copyNorm(n){ return n ? {x0:n.x0, y0:n.y0, x1:n.x1, y1:n.y1} : null; }
  function validNorm(n){
    return !!n && isFinite(n.x0) && isFinite(n.y0) && isFinite(n.x1) && isFinite(n.y1) &&
      n.x1 > n.x0 && n.y1 > n.y0;
  }
  function normBoxesEqual(a, b, eps){
    if(!a || !b) return false;
    eps = eps || 0.01;
    return Math.abs(a.x0 - b.x0) < eps && Math.abs(a.y0 - b.y0) < eps &&
      Math.abs(a.x1 - b.x1) < eps && Math.abs(a.y1 - b.y1) < eps;
  }
  function isFullNorm(n){ return !n || normBoxesEqual(n, FULL, 0.002); }

  /* 原圖「自己」的寬高比（naturalWidth/naturalHeight），不能用 lg.ratio（那是裁邊後的內容比例）。 */
  function normRatio(n){
    var r = state.naturalRatio > 0 ? state.naturalRatio : 1;
    if(!n) return r;
    return r * (n.x1 - n.x0) / Math.max(1e-6, n.y1 - n.y0);
  }

  function shapeOfRatio(ratio){
    if(window.BNLogoTrim && window.BNLogoTrim.classify) return window.BNLogoTrim.classify(ratio);
    return ratio > 1.5 + 1e-6 ? 'horizontal' : 'square';
  }

  /* 整張原圖放進虛線框（zoom／offset 相對框內完整放入的大小）。 */
  function layoutDefault(position){
    var f = frameSize(state.shape);
    var ratio = state.naturalRatio > 0 ? state.naturalRatio : 1;
    var fit = fittedLogoSize(f, ratio);
    var zoom = position && position.zoom > 0 && isFinite(position.zoom) ? position.zoom : 1;
    var dx = position && isFinite(position.offsetX) ? Number(position.offsetX) : 0;
    var dy = position && isFinite(position.offsetY) ? Number(position.offsetY) : 0;
    var w = fit.w * zoom, h = fit.h * zoom;
    state.imgW = w; state.imgH = h;
    state.imgLeft = (f.w - w) / 2 + dx * fit.w;
    state.imgTop = (f.h - h) / 2 + dy * fit.h;
    alignToBand();
  }

  /* 依「裁切範圍那塊圖」的 editorPosition 擺原圖：先算出那塊在虛線框裡的位置，
     再把整張原圖對齊到那塊外面。position 為 null 時就是置中完整放入。 */
  function placeCrop(norm, position){
    var f = frameSize(state.shape);
    var fit = fittedLogoSize(f, normRatio(norm));
    var zoom = position && position.zoom > 0 && isFinite(position.zoom) ? position.zoom : 1;
    var dx = position && isFinite(position.offsetX) ? Number(position.offsetX) : 0;
    var dy = position && isFinite(position.offsetY) ? Number(position.offsetY) : 0;
    var w = fit.w * zoom, h = fit.h * zoom;
    var left = (f.w - w) / 2 + dx * fit.w, top = (f.h - h) / 2 + dy * fit.h;
    state.imgW = w / (norm.x1 - norm.x0);
    state.imgH = h / (norm.y1 - norm.y0);
    state.imgLeft = left - norm.x0 * state.imgW;
    state.imgTop = top - norm.y0 * state.imgH;
    alignToBand();
  }

  function imageRect(){
    return { x0: state.imgLeft, y0: state.imgTop, x1: state.imgLeft + state.imgW, y1: state.imgTop + state.imgH };
  }
  function cropRect(){
    var n = state.cropNorm || FULL;
    return {
      x0: state.imgLeft + n.x0 * state.imgW, y0: state.imgTop + n.y0 * state.imgH,
      x1: state.imgLeft + n.x1 * state.imgW, y1: state.imgTop + n.y1 * state.imgH
    };
  }
  function rectToNorm(r){
    function c(v){ return Math.max(0, Math.min(1, v)); }
    return {
      x0: c((r.x0 - state.imgLeft) / state.imgW), y0: c((r.y0 - state.imgTop) / state.imgH),
      x1: c((r.x1 - state.imgLeft) / state.imgW), y1: c((r.y1 - state.imgTop) / state.imgH)
    };
  }
  /* 某塊圖（rect，虛線框座標）在虛線框裡的位置 → editorPosition（相對這塊圖完整放入的大小）。 */
  function positionFromRect(r, ratio){
    var f = frameSize(state.shape);
    var fit = fittedLogoSize(f, ratio > 0 ? ratio : 1);
    return {
      frameRatio: f.w / f.h,
      zoom: (r.x1 - r.x0) / fit.w,
      offsetX: ((r.x0 + r.x1) / 2 - f.w / 2) / fit.w,
      offsetY: ((r.y0 + r.y1) / 2 - f.h / 2) / fit.h
    };
  }

  function animateNext(){
    if(!modal) return;
    var frameEl = modal.querySelector('[data-role="frame"]');
    frameEl.classList.add('bn-lpe-anim');
    clearTimeout(animTimer);
    animTimer = setTimeout(function(){ frameEl.classList.remove('bn-lpe-anim'); }, 240);
  }

  function render(){
    if(!modal || !state) return;
    var f = frameSize(state.shape);
    var stageEl = modal.querySelector('[data-role="stage"]');
    var frameEl = modal.querySelector('[data-role="frame"]');
    var imgEl = modal.querySelector('[data-role="img"]');
    /* 編輯區高度跟著框的形狀走：橫式帶狀框很扁，不用留一大片空白 */
    var sh = isBand() ? STAGE_H.horizontal : (state.shape === 'horizontal' ? STAGE_H.horizontalPlate : STAGE_H.square);
    stageEl.style.height = sh + 'px';
    var sw = stageEl.clientWidth || 788;
    /* 虛線框置中，標籤在框的上方，整體再往下一點讓標籤有位置 */
    frameEl.style.left = Math.round((sw - f.w) / 2) + 'px';
    frameEl.style.top = Math.round((sh - f.h) / 2 + 8) + 'px';
    frameEl.style.width = f.w + 'px';
    frameEl.style.height = f.h + 'px';
    var radius = state.plate ? (state.shape === 'horizontal' ? '9999px' : '50%') : '0';
    frameEl.style.borderRadius = radius;
    frameEl.style.backgroundColor = state.plate ? (state.plateColor || '#ffffff') : '';
    frameEl.style.backgroundImage = state.plate ? 'none' : '';
    frameEl.setAttribute('data-bg', state.previewBg || 'dark');
    /* 虛線框帶入畫布目前的背景色（預覽用，不會存進 LOGO、也不會輸出）。 */
    var _cvBg = state.plate ? null : canvasBgColor();
    if(_cvBg){ frameEl.style.backgroundColor = _cvBg; frameEl.style.backgroundImage = 'none'; }
    var slotEl = modal.querySelector('[data-role="slot"]');
    slotEl.style.borderRadius = radius;
    modal.querySelector('[data-role="slot-label"]').textContent =
      isBand() ? '版位 LOGO 範圍・橫式（490×50，靠左）'
        : state.shape === 'horizontal' ? '版位 LOGO 範圍・圓邊底色 2:1'
        : '版位 LOGO 範圍・方形 1:1（置中）';
    imgEl.style.width = state.imgW + 'px';
    imgEl.style.height = state.imgH + 'px';
    imgEl.style.left = state.imgLeft + 'px';
    imgEl.style.top = state.imgTop + 'px';
    var sqBtn = modal.querySelector('[data-action="shape-square"]');
    var hzBtn = modal.querySelector('[data-action="shape-horizontal"]');
    if(sqBtn) sqBtn.classList.toggle('active', state.shape !== 'horizontal');
    if(hzBtn) hzBtn.classList.toggle('active', state.shape === 'horizontal');
    var plateBtn = modal.querySelector('[data-action="plate-toggle"]');
    if(plateBtn){
      plateBtn.classList.toggle('active', !!state.plate);
      plateBtn.textContent = state.plate ? '取消圓邊和底色' : '加圓邊和底色';
    }
    var cropselEl = modal.querySelector('[data-role="cropsel"]');
    if(state.imageReady && state.mode === 'crop'){
      var box = cropRect();
      cropselEl.style.display = '';
      cropselEl.style.left = box.x0 + 'px';
      cropselEl.style.top = box.y0 + 'px';
      cropselEl.style.width = Math.max(0, box.x1 - box.x0) + 'px';
      cropselEl.style.height = Math.max(0, box.y1 - box.y0) + 'px';
      cropselEl.classList.toggle('dragging', !!state.cropDragging);
    } else {
      cropselEl.style.display = 'none';
    }
    var zoomEl = modal.querySelector('[data-role="zoom"]');
    var zoomValEl = modal.querySelector('[data-role="zoom-val"]');
    if(state.imageReady){
      var zp = Math.round(currentZoom() * 100);
      if(document.activeElement !== zoomEl || !state.zoomSliding) zoomEl.value = String(Math.max(20, Math.min(400, zp)));
      zoomValEl.textContent = zp + '%';
    }
    var rec = recommendedMode();
    var cropBtn = modal.querySelector('[data-preset="crop"]');
    var origBtn = modal.querySelector('[data-preset="original"]');
    cropBtn.classList.toggle('active', state.mode === 'crop');
    origBtn.classList.toggle('active', state.mode === 'original');
    cropBtn.classList.toggle('recommended', state.imageReady && rec === 'crop');
    origBtn.classList.toggle('recommended', state.imageReady && rec === 'original');
    modal.querySelector('[data-action="crop-suggested"]').classList.toggle('show',
      state.imageReady && state.mode === 'crop' && !!state.suggestedNorm && !state.cropDragging &&
      !normBoxesEqual(state.cropNorm, state.suggestedNorm, 0.002));
    modal.querySelector('[data-role="tip"]').textContent = state.mode === 'crop'
      ? '拖曳橘色線裁掉多餘留白；滾輪縮放、拖曳移動。虛線框外的部份不會出現在版位上'
      : (rec === 'original' && (state.bgType === 'white' || state.bgType === 'transparent')
          ? '這張 LOGO 四周沒有多餘留白，原始尺寸就是內容本身，不需要裁切。滾輪縮放、拖曳移動'
          : '滾輪縮放、拖曳移動。虛線框外的部份不會出現在版位上');
  }

  /* 滾輪縮放：原始尺寸模式以圖片中心縮放；裁切模式以裁切範圍中心縮放，
     裁切範圍跟著圖片一起縮放（綁在圖片上），不會被弄掉。 */
  function zoomAnchor(){ return state.mode === 'crop' ? cropRect() : imageRect(); }
  function anchorRatio(){ return state.mode === 'crop' ? normRatio(state.cropNorm) : (state.naturalRatio || 1); }
  /* 目前縮放倍率（1 = LOGO 剛好完整放進虛線框），跟存出去的 editorPosition.zoom 同一個定義 */
  function currentZoom(){ return positionFromRect(zoomAnchor(), anchorRatio()).zoom; }

  function zoomBy(sc){
    if(!state || !state.imageReady || !(sc > 0)) return;
    var anchor = zoomAnchor();
    var aw = anchor.x1 - anchor.x0, ah = anchor.y1 - anchor.y0;
    if(sc < 1 && Math.min(aw, ah) * sc < MIN_IMG) sc = Math.min(1, MIN_IMG / Math.max(1e-6, Math.min(aw, ah)));
    var maxZ = 4, z = currentZoom();
    if(z * sc > maxZ) sc = maxZ / z;
    if(!(sc > 0) || Math.abs(sc - 1) < 1e-4) { render(); return; }
    var cx = (anchor.x0 + anchor.x1) / 2, cy = (anchor.y0 + anchor.y1) / 2;
    state.imgLeft = cx - (cx - state.imgLeft) * sc;
    state.imgTop = cy - (cy - state.imgTop) * sc;
    state.imgW *= sc; state.imgH *= sc;
    alignToBand();
    render();
  }
  function zoomTo(z){ zoomBy(z / Math.max(1e-6, currentZoom())); }
  function resetView(){
    if(!state || !state.imageReady) return;
    animateNext();
    if(state.mode === 'crop' && state.cropNorm) placeCrop(state.cropNorm, null);
    else layoutDefault(null);
    render();
  }

  function onWheel(e){
    if(!state || !state.imageReady) return;
    e.preventDefault();
    zoomBy(e.deltaY < 0 ? 1.08 : 0.93);
  }

  function onMouseDown(e){
    if(!state || !state.imageReady || e.button !== 0) return;
    e.preventDefault();
    var stageEl = modal.querySelector('[data-role="stage"]');
    stageEl.classList.add('panning');
    var startX = e.clientX, startY = e.clientY;
    var startLeft = state.imgLeft, startTop = state.imgTop;
    function onMove(ev){
      state.imgLeft = startLeft + (ev.clientX - startX);
      state.imgTop = startTop + (ev.clientY - startY);
      alignToBand();
      render();
    }
    function onUp(){
      stageEl.classList.remove('panning');
      window.removeEventListener('mousemove', onMove, true);
      window.removeEventListener('mouseup', onUp, true);
    }
    window.addEventListener('mousemove', onMove, true);
    window.addEventListener('mouseup', onUp, true);
  }

  /* 裁切線：上下一組、左右一組，拉一條另一條同步往中間（或往外）移動，範圍維持置中；
     最多拉到圖片邊緣。放開後保留的範圍依原本的縮放比例重新置中排好（有動畫），
     畫面就是放到版位上的樣子。 */
  function beginCropLineDrag(edge, e){
    if(!state || !state.imageReady || state.mode !== 'crop') return;
    e.preventDefault();
    e.stopPropagation();
    var axis = (edge === 'top' || edge === 'bottom') ? 'v' : 'h';
    var grabbed = (edge === 'top' || edge === 'left') ? 'start' : 'end';
    var outer = imageRect();
    var box = cropRect();
    var before = positionFromRect(box, normRatio(state.cropNorm));
    var outerStart = axis === 'v' ? outer.y0 : outer.x0;
    var outerEnd = axis === 'v' ? outer.y1 : outer.x1;
    var start = { start: axis === 'v' ? box.y0 : box.x0, end: axis === 'v' ? box.y1 : box.x1 };
    var startX = e.clientX, startY = e.clientY;
    state.cropDragging = edge;
    render();
    function onMove(ev){
      var deltaScreen = axis === 'v' ? (ev.clientY - startY) : (ev.clientX - startX);
      var inward = grabbed === 'start' ? deltaScreen : -deltaScreen;
      var lowerBound = Math.max(outerStart - start.start, start.end - outerEnd);
      var upperBound = (start.end - start.start - CROP_MIN) / 2;
      if(upperBound < lowerBound) upperBound = lowerBound;
      inward = Math.max(lowerBound, Math.min(upperBound, inward));
      var newStart = start.start + inward, newEnd = start.end - inward;
      state.cropNorm = rectToNorm({
        x0: axis === 'v' ? box.x0 : newStart, y0: axis === 'v' ? newStart : box.y0,
        x1: axis === 'v' ? box.x1 : newEnd, y1: axis === 'v' ? newEnd : box.y1
      });
      render();
    }
    function onUp(){
      window.removeEventListener('mousemove', onMove, true);
      window.removeEventListener('mouseup', onUp, true);
      state.cropDragging = null;
      if(!state.imageReady) return;
      animateNext();
      placeCrop(state.cropNorm, before);
      render();
    }
    window.addEventListener('mousemove', onMove, true);
    window.addEventListener('mouseup', onUp, true);
  }

  /* 依裁切範圍（相對原圖 0~1）從原圖裁出一張新圖。 */
  function bakeNorm(n){
    var imgEl = modal.querySelector('[data-role="img"]');
    var nw = imgEl.naturalWidth, nh = imgEl.naturalHeight;
    if(!(nw > 0 && nh > 0)) return null;
    var sx = n.x0 * nw, sy = n.y0 * nh;
    var bw = Math.max(1, Math.round((n.x1 - n.x0) * nw)), bh = Math.max(1, Math.round((n.y1 - n.y0) * nh));
    try {
      var c = document.createElement('canvas');
      c.width = bw; c.height = bh;
      c.getContext('2d').drawImage(imgEl, sx, sy, bw, bh, 0, 0, bw, bh);
      return { src: c.toDataURL('image/png'), ratio: bw / bh };
    } catch(e) {
      if(window.BnDialog) BnDialog.alert('裁切失敗（可能是圖片來源跨網域限制）');
      return null;
    }
  }

  /* 建議裁切還是原始尺寸（跟匯入時 bn-editor-plugin.js applyLogoTrimInfo 同一套判斷）：
     白底／透明底、而且量得到可以裁掉的留白 → 建議「裁切範圍」（多半是截圖時留的白邊）；
     有色底（品牌色底，例如順發）或沒有可裁的留白 → 建議「原始尺寸」（底色是設計的一部份）。 */
  function recommendedMode(){
    if(!state) return 'original';
    var bgOk = state.bgType === 'white' || state.bgType === 'transparent';
    return (bgOk && state.suggestedNorm && !isFullNorm(state.suggestedNorm)) ? 'crop' : 'original';
  }

  /* 裁切線回到建議範圍（裁邊演算法量到的內容框）。 */
  function cropToSuggested(){
    if(!state || !state.imageReady || state.mode !== 'crop' || !state.suggestedNorm) return;
    state.cropNorm = copyNorm(state.suggestedNorm);
    autoShapeFor(normRatio(state.cropNorm));
    animateNext();
    placeCrop(state.cropNorm, null);
    render();
  }

  function autoShapeFor(ratio){
    var s = shapeOfRatio(ratio);
    if(s === 'square' || s === 'horizontal') state.shape = s;
  }

  /* 「裁切範圍」／「原始尺寸」：
     - 裁切範圍：出現裁切線，範圍依序取這次已經拉過的 → 上次存的 → 建議範圍 → 整張。
     - 原始尺寸：整張原圖、沒有裁切線（這次拉過的範圍先記著，切回裁切範圍時還在）。
     兩者都會依範圍比例自動選方形／橫式（> 1.5 才是橫式，跟匯入時同一條線）。 */
  function setMode(mode){
    if(!state || !state.imageReady || state.mode === mode) return;
    if(mode === 'crop'){
      var n = state.cropNorm ||
        (state.savedNorm && !isFullNorm(state.savedNorm) ? state.savedNorm : null) ||
        state.suggestedNorm || FULL;
      state.cropNorm = copyNorm(n);
      state.mode = 'crop';
      autoShapeFor(normRatio(state.cropNorm));
      placeCrop(state.cropNorm, null);
    } else {
      state.mode = 'original';
      autoShapeFor(state.naturalRatio);
      layoutDefault(null);
    }
    render();
  }

  /* 切方／橫：保留裁切範圍與模式，只是換一個框重新置中排好。 */
  function setShape(shape){
    if(!state || state.shape === shape) return;
    state.shape = shape;
    if(state.imageReady && state.mode === 'crop' && state.cropNorm) placeCrop(state.cropNorm, null);
    else layoutDefault(null);
    render();
  }

  function close(){
    if(modal) modal.classList.remove('show');
    state = null;
  }

  function cancel(){
    var cb = state && state.callbacks;
    close();
    if(cb && typeof cb.onCancel === 'function') cb.onCancel();
  }

  /* 回傳的 src／cropBoxNorm／editorPosition 一定描述同一張圖：
     有裁切 → 裁好的圖＋範圍＋那塊圖在框裡的位置；沒裁切 → 原圖＋原圖的位置。 */
  function confirm(){
    if(!state || !state.imageReady) return;
    var f = frameSize(state.shape);
    var result = { shape: state.shape, plate: !!state.plate };
    var n = state.mode === 'crop' ? state.cropNorm : null;
    if(n && !isFullNorm(n)){
      var ratio = normRatio(n);
      var unchanged = state.savedNorm && normBoxesEqual(n, state.savedNorm, 1e-4);
      if(!unchanged){
        var baked = bakeNorm(n);
        if(!baked) return;
        result.src = baked.src; result.ratio = baked.ratio; ratio = baked.ratio;
      }
      result.cropBoxNorm = copyNorm(n);
      result.editorPosition = positionFromRect(cropRect(), ratio);
    } else {
      result.src = state.originalSrc; result.ratio = state.naturalRatio;
      result.cropBoxNorm = null;
      result.editorPosition = positionFromRect(imageRect(), state.naturalRatio);
    }
    /* 橫式帶狀框：LOGO 沒有比框寬時，靠左只是橫式版位的排法，不是使用者的位移，
       存 0，置中排的版位（首頁LOGO牆／Campaign Card／AR LOGO）才不會整張偏左；
       上下同理。超出框時位移才有意義（決定露出哪一段）。 */
    if(isBand()){
      var br = (state.mode === 'crop' && state.cropNorm && !isFullNorm(state.cropNorm)) ? cropRect() : imageRect();
      if(br.x1 - br.x0 <= f.w + 0.5) result.editorPosition.offsetX = 0;
      if(br.y1 - br.y0 <= f.h + 0.5) result.editorPosition.offsetY = 0;
    }
    if(state.plate) result.editorPosition.plateFrameRatio = f.w / f.h;
    result.originalSrc = state.originalSrc;
    var cb = state.callbacks;
    close();
    if(cb && typeof cb.onConfirm === 'function') cb.onConfirm(result);
  }

  function buildModal(){
    if(modal) return modal;
    injectCSS();
    injectHTML();
    modal = document.getElementById('bn-lpe-modal');
    var stageEl = modal.querySelector('[data-role="stage"]');
    stageEl.addEventListener('wheel', onWheel, {passive:false});
    stageEl.addEventListener('mousedown', onMouseDown);
    modal.querySelectorAll('.bn-lpe-cropline').forEach(function(lineEl){
      lineEl.addEventListener('mousedown', function(e){ beginCropLineDrag(lineEl.getAttribute('data-edge'), e); });
    });
    modal.addEventListener('click', function(e){
      var presetEl = e.target && e.target.closest && e.target.closest('[data-preset]');
      if(presetEl){ setMode(presetEl.getAttribute('data-preset')); return; }
      var act = e.target && e.target.getAttribute && e.target.getAttribute('data-action');
      if(!act) return;
      if(act === 'close' || act === 'cancel') cancel();
      else if(act === 'confirm') confirm();
      else if(act === 'shape-square') setShape('square');
      else if(act === 'shape-horizontal') setShape('horizontal');
      else if(act === 'plate-toggle'){
        /* 橫式開／關圓邊底色時外框會在帶狀範圍和 2:1 膠囊之間切換，要重新排一次 */
        state.plate = !state.plate;
        if(state.imageReady && state.shape === 'horizontal'){
          if(state.mode === 'crop' && state.cropNorm) placeCrop(state.cropNorm, null);
          else layoutDefault(null);
        }
        render();
      }
      else if(act === 'crop-suggested') cropToSuggested();
      else if(act === 'zoom-in') zoomBy(1.1);
      else if(act === 'zoom-out') zoomBy(1 / 1.1);
      else if(act === 'zoom-reset') resetView();
    });
    var zoomEl = modal.querySelector('[data-role="zoom"]');
    zoomEl.addEventListener('input', function(){
      if(!state) return;
      state.zoomSliding = true;
      zoomTo(Number(zoomEl.value) / 100);
    });
    zoomEl.addEventListener('change', function(){ if(state){ state.zoomSliding = false; render(); } });
    modal.addEventListener('mousedown', function(e){ if(e.target === modal) cancel(); });
    document.addEventListener('keydown', function(e){
      if(!modal.classList.contains('show')) return;
      if(e.key === 'Escape') cancel();
    });
    return modal;
  }

  /* 跟 bn-editor-plugin.js 的 logoPlateColor() 同一套規則，兩邊要一起改。 */
  /* 預覽背景色：依 LOGO 內容自動選（深色 LOGO → 淺底、淺色 LOGO → 深底），
     只影響編輯視窗的虛線框，不會存進 LOGO、也不會輸出。 */
  function autoPreviewBg(imgEl){
    try{
      var w = imgEl.naturalWidth, h = imgEl.naturalHeight;
      if(!(w > 0 && h > 0)) return 'dark';
      var sc = Math.min(1, 96 / Math.max(w, h));
      var cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc));
      var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
      var cx = cv.getContext('2d'); cx.drawImage(imgEl, 0, 0, cw, ch);
      var d = cx.getImageData(0, 0, cw, ch).data, sum = 0, n = 0;
      for(var i = 0; i < d.length; i += 4){
        var a = d[i + 3] / 255;
        if(a < 0.2) continue;
        sum += (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) * a;
        n += a;
      }
      if(!n) return 'dark';
      return (sum / n) < 140 ? 'light' : 'dark';
    }catch(_){ return 'dark'; }
  }

  function canvasBgColor(){
    try{
      var cands = [window.colorState && window.colorState.canvasBg,
        window._bnLastUserColorState && window._bnLastUserColorState.canvasBg,
        window._bnCanvasBgHardLock, window._bnPersistentCanvasBg];
      for(var i = 0; i < cands.length; i++){
        var v = String(cands[i] || '').trim();
        if(/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(v)) return v;
      }
    }catch(_){}
    return null;
  }

  function plateColorOf(lg){
    if(lg && (lg.bgType === 'solid' || lg.bgType === 'white') && /^#[0-9a-f]{6}$/i.test(lg.bgColor || '')) return lg.bgColor;
    return (lg && lg.plateColor) || '#ffffff';
  }

  function open(lg, callbacks){
    buildModal();
    var confirmButton = modal.querySelector('[data-action="confirm"]');
    confirmButton.disabled = true;
    /* 編輯器一律從完整原圖開始：lg.originalSrc 是裁切前的原圖，lg.src 是裁好的版本。
       沒有完整原圖可用時（舊暫存），裁切範圍也無從還原，當作沒裁過。 */
    function realSrc(v){ return (typeof v === 'string' && v && v !== '__BN_IDB__') ? v : ''; }
    var originalSrc = realSrc(lg && lg.originalSrc) || realSrc(lg && lg.src);
    var savedNorm = (realSrc(lg && lg.originalSrc) && validNorm(lg.cropBoxNorm)) ? copyNorm(lg.cropBoxNorm) : null;
    var trimBox = (lg && lg.trimBox) || null;
    state = {
      shape: (lg && lg.shape === 'horizontal') ? 'horizontal' : 'square',
      plate: !!(lg && lg.plate),
      plateColor: plateColorOf(lg),
      bgType: (lg && lg.bgType) || 'none',
      naturalRatio: 1,
      imageReady: false,
      originalSrc: originalSrc,
      savedNorm: savedNorm,
      suggestedNorm: null,
      mode: 'original',
      cropNorm: null,
      cropDragging: null,
      callbacks: callbacks || {}
    };
    var imgEl = modal.querySelector('[data-role="img"]');
    imgEl.onload = function(){
      if(!state || state.imageReady) return;
      state.naturalRatio = (imgEl.naturalWidth && imgEl.naturalHeight) ? imgEl.naturalWidth / imgEl.naturalHeight : 1;
      state.previewBg = autoPreviewBg(imgEl);
      /* 建議範圍：裁邊演算法量到的內容框，只有跟這張原圖尺寸對得上時才採用。 */
      if(trimBox && trimBox.natural && trimBox.natural.width === imgEl.naturalWidth &&
         trimBox.natural.height === imgEl.naturalHeight && trimBox.width > 0 && trimBox.height > 0){
        state.suggestedNorm = {
          x0: trimBox.x / trimBox.natural.width, y0: trimBox.y / trimBox.natural.height,
          x1: (trimBox.x + trimBox.width) / trimBox.natural.width, y1: (trimBox.y + trimBox.height) / trimBox.natural.height
        };
      }
      /* 舊暫存的 LOGO 沒有存裁邊資料（trimBox）：當場掃一次透明／白色留白，補出建議範圍，
         這樣舊專案也能用「裁切範圍」把 LOGO 貼齊左邊（原始尺寸會連透明留白一起排，拉不到左邊）。 */
      if(!state.suggestedNorm && window.BNLogoTrim && window.BNLogoTrim.findBox){
        try{
          var fb = window.BNLogoTrim.findBox(imgEl);
          if(fb && fb.width > 0 && fb.height > 0 && fb.natural && fb.natural.width > 0 && fb.natural.height > 0){
            var fbArea = fb.width * fb.height, fbFull = fb.natural.width * fb.natural.height;
            if(fbArea >= fbFull * 0.01 && 1 - fbArea / fbFull >= 0.02){
              state.suggestedNorm = {
                x0: fb.x / fb.natural.width, y0: fb.y / fb.natural.height,
                x1: (fb.x + fb.width) / fb.natural.width, y1: (fb.y + fb.height) / fb.natural.height
              };
              if(!state.bgType || state.bgType === 'none'){
                state.bgType = fb.hasAlpha ? 'transparent' : (fb.whiteBackground ? 'white' : state.bgType);
              }
            }
          }
        }catch(_){ }
      }
      /* 舊的 editorPosition 是對當時的框比例算的（例如以前橫式是 2:1）；
         比例跟現在的框對不上就不沿用，回到預設擺法。 */
      var pos = lg && lg.shape === state.shape ? lg.editorPosition : null;
      if(pos){
        var curF = frameSize(state.shape);
        if(!(Math.abs(Number(pos.frameRatio) - curF.w / curF.h) < 0.05)) pos = null;
      }
      if(state.savedNorm && !isFullNorm(state.savedNorm)){
        /* 上次有裁切：開在裁切範圍模式，lg.editorPosition 是相對裁好的圖，照它擺回去。 */
        state.mode = 'crop';
        state.cropNorm = copyNorm(state.savedNorm);
        placeCrop(state.cropNorm, pos);
      } else if(!(lg && lg.editorPosition) && recommendedMode() === 'crop'){
        /* 從來沒確認過（沒有 editorPosition）、也還沒裁過，但判斷建議裁切：
           直接開在裁切範圍、裁切線放在建議範圍。確認過選原始尺寸的就不再強迫。 */
        state.mode = 'crop';
        state.cropNorm = copyNorm(state.suggestedNorm);
        state.shape = shapeOfRatio(normRatio(state.cropNorm)) === 'horizontal' ? 'horizontal' : 'square';
        placeCrop(state.cropNorm, null);
      } else {
        state.mode = 'original';
        layoutDefault(pos);
      }
      state.imageReady = true;
      confirmButton.disabled = false;
      render();
    };
    modal.classList.add('show');
    computeFrames(modal.querySelector('[data-role="stage"]').clientWidth);
    layoutDefault(null);
    imgEl.src = originalSrc;
    if(imgEl.complete && imgEl.naturalWidth) imgEl.onload();
    render();
  }

  window.BNLogoPlateEditor = { open: open };
})();
