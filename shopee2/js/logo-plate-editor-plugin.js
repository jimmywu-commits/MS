/* ============================================================
 * BN Logo Plate Editor Plugin — LOGO 外框編輯（方/橫、加圓邊和底色、滾輪縮放拖曳）
 * ------------------------------------------------------------
 * 取代原本「裁切」（CropperJS）＋「加圓邊和底色」兩個獨立入口：改成單一
 * 浮動視窗，使用者在視窗內的預覽框直接用滾輪縮放、拖曳調整 LOGO 顯示的
 * 部份與位置，並可切換方形／橫式、加圓邊和底色 開／關，一次確認套用。
 *
 * 使用：
 *   window.BNLogoPlateEditor.open(lg, { onConfirm: function(result){...}, onCancel: function(){...} })
 *     lg：window._bnLogos 裡的 logo 物件，或是還沒放進陣列、剛上傳的暫存
 *         logo 物件（讀取 lg.src／lg.shape／lg.plate／lg.plateColor／
 *         lg.bgType／lg.bgColor，不會修改傳入的物件本身）
 *     result = { shape: 'square'|'horizontal', plate: boolean,
 *                editorPosition: {frameRatio, zoom, offsetX, offsetY, plateFrameRatio?} }
 *     縮放與位移以完整放入視窗的 LOGO 尺寸為基準。
 *     onCancel 是選填：使用者按取消／×／Esc／點背景關閉時呼叫，沒有 result。
 * ============================================================ */
(function(){
  'use strict';
  if(window.BNLogoPlateEditor) return;

  var FRAME = { square: {w:320,h:320}, horizontal: {w:320,h:160} };
  var MIN_IMG = 24;

  var css = [
    '#bn-lpe-modal{display:none;position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:100080;align-items:center;justify-content:center;backdrop-filter:blur(3px)}',
    '#bn-lpe-modal.show{display:flex}',
    '.bn-lpe-box{background:#13161f;border:1px solid #252b3d;border-radius:14px;width:min(420px,92vw);display:flex;flex-direction:column;box-shadow:0 24px 70px rgba(0,0,0,.6);overflow:hidden;color:#e6e8ef;font-size:12px}',
    '.bn-lpe-head{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid #252b3d}',
    '.bn-lpe-head h3{margin:0;font-size:14px;font-weight:700}',
    '.bn-lpe-close{background:transparent;border:0;color:#8b949e;font-size:20px;cursor:pointer;line-height:1}',
    '.bn-lpe-body{padding:16px;display:flex;flex-direction:column;align-items:center;gap:12px}',
    '.bn-lpe-frame-wrap{display:flex;align-items:center;justify-content:center;width:100%;min-height:330px}',
    '.bn-lpe-frame{position:relative;overflow:hidden;cursor:move;background-color:#1c2030;background-image:linear-gradient(45deg,#262b3a 25%,transparent 25%,transparent 75%,#262b3a 75%),linear-gradient(45deg,#262b3a 25%,transparent 25%,transparent 75%,#262b3a 75%);background-size:16px 16px;background-position:0 0,8px 8px;flex-shrink:0}',
    '.bn-lpe-img{position:absolute;pointer-events:none;display:block;user-select:none}',
    '.bn-lpe-tip{color:#8b949e;font-size:11px}',
    '.bn-lpe-controls{display:flex;align-items:center;justify-content:space-between;width:100%;gap:8px}',
    '.bn-lpe-group{display:flex;gap:6px}',
    '.bn-lpe-btn{padding:7px 14px;border-radius:7px;border:1px solid #30363d;background:#1c2333;color:#e6e8ef;cursor:pointer;font-size:12px}',
    '.bn-lpe-btn.active{border-color:#1f6feb;background:#1f6feb;color:#fff}',
    '.bn-lpe-foot{display:flex;justify-content:flex-end;gap:8px;padding:10px 16px;border-top:1px solid #252b3d}',
    '.bn-lpe-btn.primary{padding:7px 16px;border-radius:7px;border:1px solid #1f6feb;background:#1f6feb;color:#fff;font-weight:600}',
    '.bn-lpe-btn.secondary{background:transparent}',
    '.bn-lpe-btn:disabled{opacity:.55;cursor:not-allowed}'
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
            '<div class="bn-lpe-frame-wrap"><div class="bn-lpe-frame" data-role="frame"><img data-role="img" class="bn-lpe-img" draggable="false" alt=""/></div></div>' +
            '<div class="bn-lpe-tip">滾輪縮放，拖曳調整位置</div>' +
            '<div class="bn-lpe-controls">' +
              '<div class="bn-lpe-group">' +
                '<button type="button" class="bn-lpe-btn" data-action="shape-square">方形</button>' +
                '<button type="button" class="bn-lpe-btn" data-action="shape-horizontal">橫式</button>' +
              '</div>' +
              '<button type="button" class="bn-lpe-btn" data-action="plate-toggle">加圓邊和底色</button>' +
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

  var modal = null, state = null;

  function frameSize(shape){ return FRAME[shape] || FRAME.square; }

  function fittedLogoSize(f, ratio){
    var w = Math.min(f.w, f.h * ratio);
    return {w: w, h: w / ratio};
  }

  /* 用原圖「自己」的寬高比（naturalWidth/naturalHeight）排版，不能用 lg.ratio——
     lg.ratio 是 BNLogoTrim 量出來的「去背景留白後的內容」比例，跟原圖整張的
     寬高比常常不一樣（例如整張是正方形、但文字內容偏橫），拿來硬套在原圖的
     <img> 寬高上會把原圖壓扁/拉長。 */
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
  }

  function render(){
    if(!modal || !state) return;
    var f = frameSize(state.shape);
    var frameEl = modal.querySelector('[data-role="frame"]');
    var imgEl = modal.querySelector('[data-role="img"]');
    frameEl.style.width = f.w + 'px';
    frameEl.style.height = f.h + 'px';
    frameEl.style.borderRadius = state.plate ? (state.shape === 'horizontal' ? '9999px' : '50%') : '10px';
    frameEl.style.backgroundColor = state.plate ? (state.plateColor || '#ffffff') : '';
    frameEl.style.backgroundImage = state.plate ? 'none' : '';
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
  }

  function onWheel(e){
    if(!state || !state.imageReady) return;
    e.preventDefault();
    var sc = e.deltaY < 0 ? 1.08 : 0.93;
    var ratio = state.imgH > 0 ? state.imgW / state.imgH : 1;
    var newW = Math.max(MIN_IMG, state.imgW * sc);
    var newH = ratio > 0 ? newW / ratio : newW;
    var cx = state.imgLeft + state.imgW / 2, cy = state.imgTop + state.imgH / 2;
    state.imgW = newW; state.imgH = newH;
    state.imgLeft = cx - newW / 2; state.imgTop = cy - newH / 2;
    render();
  }

  function onMouseDown(e){
    if(!state || !state.imageReady || e.button !== 0) return;
    e.preventDefault();
    var startX = e.clientX, startY = e.clientY;
    var startLeft = state.imgLeft, startTop = state.imgTop;
    function onMove(ev){
      state.imgLeft = startLeft + (ev.clientX - startX);
      state.imgTop = startTop + (ev.clientY - startY);
      render();
    }
    function onUp(){
      window.removeEventListener('mousemove', onMove, true);
      window.removeEventListener('mouseup', onUp, true);
    }
    window.addEventListener('mousemove', onMove, true);
    window.addEventListener('mouseup', onUp, true);
  }

  function close(){
    if(modal) modal.classList.remove('show');
    state = null;
  }

  /* 使用者主動取消（×／取消／Esc／點背景）才算取消，跟「確認」區分開，
     讓呼叫端（例如上傳 LOGO 後依序彈窗）知道這張沒有被套用，可以接著
     處理下一張，不會卡住。 */
  function cancel(){
    var cb = state && state.callbacks;
    close();
    if(cb && typeof cb.onCancel === 'function') cb.onCancel();
  }

  function confirm(){
    if(!state || !state.imageReady) return;
    var f = frameSize(state.shape);
    var fit = fittedLogoSize(f, state.naturalRatio);
    var result = {
      shape: state.shape,
      plate: !!state.plate,
      editorPosition: {
        frameRatio: f.w / f.h,
        zoom: state.imgW / fit.w,
        offsetX: (state.imgLeft + state.imgW / 2 - f.w / 2) / fit.w,
        offsetY: (state.imgTop + state.imgH / 2 - f.h / 2) / fit.h
      }
    };
    if(state.plate) result.editorPosition.plateFrameRatio = f.w / f.h;
    var cb = state.callbacks;
    close();
    if(cb && typeof cb.onConfirm === 'function') cb.onConfirm(result);
  }

  function buildModal(){
    if(modal) return modal;
    injectCSS();
    injectHTML();
    modal = document.getElementById('bn-lpe-modal');
    var frameEl = modal.querySelector('[data-role="frame"]');
    frameEl.addEventListener('wheel', onWheel, {passive:false});
    frameEl.addEventListener('mousedown', onMouseDown);
    modal.addEventListener('click', function(e){
      var act = e.target && e.target.getAttribute && e.target.getAttribute('data-action');
      if(!act) return;
      if(act === 'close' || act === 'cancel' || e.target === modal) cancel();
      else if(act === 'confirm') confirm();
      else if(act === 'shape-square'){ state.shape = 'square'; layoutDefault(); render(); }
      else if(act === 'shape-horizontal'){ state.shape = 'horizontal'; layoutDefault(); render(); }
      else if(act === 'plate-toggle'){ state.plate = !state.plate; render(); }
    });
    modal.addEventListener('mousedown', function(e){ if(e.target === modal) cancel(); });
    document.addEventListener('keydown', function(e){
      if(e.key === 'Escape' && modal.classList.contains('show')) cancel();
    });
    return modal;
  }

  /* 跟 bn-editor-plugin.js 的 logoPlateColor() 同一套規則，兩邊要一起改：
     有實際吸到的純色/白底才用，否則用先前存過的 plateColor，都沒有才回退白色。
     這裡要能算出「即時」顏色，不能只靠 lg.plateColor——第一次編輯剛上傳的
     LOGO 時 lg.plateColor 根本還沒被算過（只有按過一次確認、且當時有開加圓邊
     底色才會寫入），不即時算的話浮動視窗預覽永遠看到預設白色，看不到吸色結果。 */
  function plateColorOf(lg){
    if(lg && (lg.bgType === 'solid' || lg.bgType === 'white') && /^#[0-9a-f]{6}$/i.test(lg.bgColor || '')) return lg.bgColor;
    return (lg && lg.plateColor) || '#ffffff';
  }

  function open(lg, callbacks){
    buildModal();
    var confirmButton = modal.querySelector('[data-action="confirm"]');
    confirmButton.disabled = true;
    state = {
      shape: (lg && lg.shape === 'horizontal') ? 'horizontal' : 'square',
      plate: !!(lg && lg.plate),
      plateColor: plateColorOf(lg),
      naturalRatio: 1,
      imageReady: false,
      callbacks: callbacks || {}
    };
    var imgEl = modal.querySelector('[data-role="img"]');
    imgEl.onload = function(){
      if(!state || state.imageReady) return;
      state.naturalRatio = (imgEl.naturalWidth && imgEl.naturalHeight) ? imgEl.naturalWidth / imgEl.naturalHeight : 1;
      layoutDefault(lg && lg.shape === state.shape ? lg.editorPosition : null);
      state.imageReady = true;
      confirmButton.disabled = false;
      render();
    };
    layoutDefault(lg && lg.editorPosition);
    imgEl.src = (lg && lg.src) || '';
    if(imgEl.complete && imgEl.naturalWidth) imgEl.onload();
    render();
    modal.classList.add('show');
  }

  window.BNLogoPlateEditor = { open: open };
})();
