/* ══════════════════════════════════════════════════════════════
   等級 × 版位詳情表外掛（boda-level-plugin.js）
   ──────────────────────────────────────────────────────────────
   1. 在左側「文字內容」上面顯示目前等級；曝光資源端僅供查看、不可下拉，
      等級由主工具／工單透過本機暫存（BnStore）與 postMessage 單向同步進來。
   2. 「排版選擇」依照 MS與BN曝光版位 Google Sheet D 欄名稱、K:Y 勾選矩陣過濾；
      V 預設勾選、- 不顯示、「有資源才做」由「＋追加版位」顯示且預設不勾選。
   3. 曝光人物圖片只允許在商品／人物區內移動，不可拖進文字區或畫布外。
   4. 商品影子顏色移到左側全域色票，一次套用全部商品；單品編輯只保留幾何設定。
   5. 這支是獨立外掛，整段刪掉就會回到原本的行為。
══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var _scriptDir = (document.currentScript && document.currentScript.src || '').replace(/[^\/\\]*$/, '');

  /* 等級表（與 BODA index.html 的 LEVELS 同一份 id／名稱／MSBN 張數）。 */
  var LEVELS = [
    { id: 'brand_star_mega',    label: '大促 Brand star',      msbnMax: 16 },
    { id: 'brand_star_mega_zj', label: '大促 Brand star 資交', msbnMax: 12 },
    { id: 'ad_multi',           label: 'AD單買(多店活動)',     msbnMax: 8 },
    { id: 'ad_single',          label: 'AD單買(單店活動)',     msbnMax: 8 },
    { id: 'ad_bn_only',         label: 'AD單買(BN Only)',      msbnMax: 0 },
    { id: 'bod_a_plus',         label: 'A BOD+',               msbnMax: 16 },
    { id: 'bod_a',              label: 'A BOD',                msbnMax: 16 },
    { id: 'bod_a_plus_zj',      label: 'A BOD+(資交)',         msbnMax: 8 },
    { id: 'bod_a_zj',           label: 'A BOD(資交)',          msbnMax: 8 },
    { id: 'jbp_multi',          label: 'B級 JBP(多店活動)',     msbnMax: 3 }
  ];
  /* 舊版等級 id（本機暫存）對應到新等級；沒列到的退回預設等級。 */
  var LEGACY_LEVEL_IDS = { mdd: 'bod_a', mdd_zj: 'bod_a_zj' };
  var LEVEL_KEY = 'wo_level_v1';
  var DEFAULT_LEVEL_ID = 'brand_star_mega';

  var SLOT_RULES = [
    { key: 'ddcard',      test: /^ddcard/i },
    { key: 'hbn',         test: /^HBN_/i },
    { key: 'mallhbn',     test: /^HBN_/i },
    { key: 'amsbn',       test: /^AMS(?: BN)?/i },
    { key: 'ams',         test: /^AMS(?: BN)?/i },
    { key: '活動總覽',     test: /^活動總覽/i },
    { key: '首頁LOGO牆',   test: /^首頁\s*LOGO\s*牆/i },
    { key: 'ig',          test: /^IG/i },
    { key: 'coinpage',    test: /^Coin_page/i },
    { key: 'ar',         test: /^AR/i },
    { key: 'fbpost',      test: /^FB_POST/i },
    { key: 'searchicon',  test: /^SearchICON_/i },
    { key: 'searchimage', test: /^Search_Image/i },
    /* Campaign Card 和 SCBN 是不同的版位；Campaign_Card.html 對應 Campaign Card。
       SCBN 的公版是 SCBN_APP.html。 */
    { key: 'campaigncard', test: /^Campaign[\s_-]*Card/i },
    { key: 'popup',        test: /^POPUP/i },
    { key: 'scbn',        test: /^SCBN/i },
    { key: 'lpbnapp',     test: /^LPBN_APP/i },
    { key: 'lpbnpc',      test: /^LPBN_PC/i },
    { key: 'lpbn',        test: /^LPBN_/i }
  ];
  function normKey(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[\s_\-　]/g, '').trim();
  }
  var SHEET_SLOT_HEADERS = {
    lpbn: 'LPBN',
    ddcard: 'DDCARD',
    mallhbn: 'MALL HBN',
    '活動總覽': '活動總覽',
    '首頁logo牆': '首頁LOGO牆',
    ar: 'AR',
    scbn: 'SCBN',
    popup: 'POPUP',
    fbpost: 'FB POST',
    amsbn: 'AMS BN',
    campaigncard: 'Campaign Card',
    coinpage: 'Coinpage',
    ig: 'IG',
    searchicon: 'Search Icon',
    searchimage: 'Search Image'
  };

  /* ── 工單總覽的版位名稱 ↔ 排版檔（名字模糊比對）────────────────
     工單寫法很多（DD Card BN (APP)、DDCard、C2C HBN (PC)、Mall HBN、FB POST、FB_Post、
     AMS BN 推廣者後臺BN、Coin_page、Campaign Card、SCPN…），統一先轉成版位類別再比對排版檔。 */
  function workorderSlotsOfName(name) {
    var spaced = String(name == null ? '' : name).toLowerCase().replace(/[_\-　]+/g, ' ');
    var c = spaced.replace(/\s+/g, '');
    var word = function (w) { return new RegExp('(^|[^a-z0-9])' + w + '([^a-z0-9]|$)').test(spaced); };
    var out = [];
    if (/ddcard/.test(c)) {
      /* DD Card BN (PC) 與 Mall HBN 是同一個版位；DD Card BN (APP) 才是 ddcard */
      if (word('pc') && !/app/.test(c)) out.push('hbn'); else out.push('ddcard');
    }
    if (/lpbn/.test(c)) {
      var app = /app/.test(c), pc = word('pc');
      if (app && !pc) out.push('lpbnapp');
      else if (pc && !app) out.push('lpbnpc');
      else out.push('lpbnapp', 'lpbnpc');
    }
    if (/hbn/.test(c) && out.indexOf('hbn') < 0) out.push('hbn');
    if (/活動總覽/.test(c)) out.push('活動總覽');
    if (/logo牆|logowall/.test(c)) out.push('logowall');
    if (/fbpost|facebook/.test(c)) out.push('fbpost');
    if (/ams/.test(c)) out.push('ams');
    if (word('ar')) out.push('ar');
    if (/coin/.test(c)) out.push('coin');
    if (word('ig') || /instagram/.test(c)) out.push('ig');
    if (/scbn/.test(c)) out.push('scbn');
    if (/campaigncard|scpn/.test(c)) out.push('campaigncard');
    if (/sba/.test(c)) out.push('sba');
    if (/searchicon/.test(c)) out.push('searchicon');
    if (/searchimage|searchimg/.test(c)) out.push('searchimage');
    return out;
  }
  function workorderSlotOfLayout(layout) {
    var f = String(layout && (layout.file || layout.name) || '').replace(/^.*[\\/]/, '')
      .toLowerCase().replace(/[\s\-　]+/g, '');
    if (/^ddcard/.test(f)) return 'ddcard';
    if (/^lpbn_?app/.test(f)) return 'lpbnapp';
    if (/^lpbn_?pc/.test(f)) return 'lpbnpc';
    if (/^hbn/.test(f)) return 'hbn';
    if (/^活動總覽/.test(f)) return '活動總覽';
    if (/^首頁logo牆/.test(f)) return 'logowall';
    if (/^fb_?post/.test(f)) return 'fbpost';
    if (/^ams/.test(f)) return 'ams';
    if (/^ar(?:[._]|$)/.test(f)) return 'ar';
    if (/^coin/.test(f)) return 'coin';
    if (/^ig/.test(f)) return 'ig';
    if (/^scbn/.test(f)) return 'scbn';
    if (/^campaign_?card/.test(f)) return 'campaigncard';
    if (/^sba/.test(f)) return 'sba';
    if (/^searchicon/.test(f)) return 'searchicon';
    if (/^search_?image/.test(f)) return 'searchimage';
    return '';
  }

  /* 工單總覽由上到下的版位順序。名稱仍走上面同一套模糊比對；同類版位
     （例如 C2C HBN／Mall HBN）只建立一個排序位置，版型變體維持原先次序。 */
  function workorderSlotOrder(resources) {
    var order = [], seen = {};
    (resources || []).forEach(function (resource) {
      workorderSlotsOfName(resource && resource.key).forEach(function (slot) {
        if (!slot || seen[slot]) return;
        seen[slot] = true;
        order.push(slot);
      });
    });
    return order;
  }
  function workorderSlotRank(slot, placement) {
    var order = placement && Array.isArray(placement.order) ? placement.order : [];
    var rank = order.indexOf(slot);
    return rank < 0 ? Number.MAX_SAFE_INTEGER : rank;
  }
  function workorderRowRank(row, placement) {
    var slots = [];
    var layoutSlot = row && row.layout ? workorderSlotOfLayout(row.layout) : '';
    if (layoutSlot) slots.push(layoutSlot);
    workorderSlotsOfName(row && row.slot).forEach(function (slot) {
      if (slots.indexOf(slot) === -1) slots.push(slot);
    });
    return slots.reduce(function (best, slot) {
      return Math.min(best, workorderSlotRank(slot, placement));
    }, Number.MAX_SAFE_INTEGER);
  }
  /* 活動總覽跟 HBN 是同一個版位：不管工單順序，一律緊接在 HBN 下方，中間不隔別的版位（例如 DD Card）。 */
  function placeOverviewAfterHbn(items, fileOf) {
    var follow = items.filter(function (x) { return /^活動總覽/.test(String(fileOf(x) || '')); });
    if (!follow.length) return items;
    var rest = items.filter(function (x) { return follow.indexOf(x) === -1; });
    var last = -1;
    rest.forEach(function (x, i) { if (/^HBN/i.test(String(fileOf(x) || ''))) last = i; });
    if (last < 0) return items;
    Array.prototype.splice.apply(rest, [last + 1, 0].concat(follow));
    return rest;
  }
  function sortLayoutsForWorkorder(layouts, placement) {
    var sorted = (layouts || []).map(function (layout, index) {
      return { layout: layout, index: index, rank: workorderSlotRank(workorderSlotOfLayout(layout), placement) };
    }).sort(function (a, b) {
      return a.rank === b.rank ? a.index - b.index : a.rank - b.rank;
    }).map(function (item) { return item.layout; });
    return placeOverviewAfterHbn(sorted, function (l) { return l && (l.file || l.name); });
  }
  function sortPlanRowsForWorkorder(rows, placement) {
    var sorted = (rows || []).map(function (row, index) {
      return { row: row, index: index, rank: workorderRowRank(row, placement) };
    }).sort(function (a, b) {
      return a.rank === b.rank ? a.index - b.index : a.rank - b.rank;
    }).map(function (item) { return item.row; });
    return placeOverviewAfterHbn(sorted, function (r) { return r && r.layout && (r.layout.file || r.layout.name); });
  }

  /* 工單總覽列出的曝光資源版位（BODA 匯入工單時送來）：{ importId, slots: { 類別: [工單名稱…] } }。
     存在本機暫存（BnStore，bn 開頭，「清除本機暫存」會一起清），重新整理後清單照樣在。 */
  var WORKORDER_PLACEMENT_KEY = 'bn-workorder-placement-v1';
  var workorderPlacement = readWorkorderPlacement();
  var workorderAppliedIds = {}; /* { 版位 id: 工單勾的值 }：這次開頁後由工單勾選過的版位，晚到的暫存還原不可蓋回舊勾選 */
  /* 最近一次「上傳暫存檔」的時間：比它舊的工單（主頁重送的同一份）只當重播，不再覆蓋暫存的勾選。 */
  var RESTORE_AUTHORITY_KEY = 'bn-restore-authority-at-v1';
  var restoreAuthorityAt = 0;
  try { restoreAuthorityAt = Number(window.BnStore.local.get(RESTORE_AUTHORITY_KEY)) || 0; } catch (e) {}
  /* 工單 importId 是「匯入時間（36 進位）-流水號」，取出匯入時間。 */
  function workorderImportTime(importId) {
    var t = parseInt(String(importId || '').split('-')[0], 36);
    return isFinite(t) && t > 0 ? t : 0;
  }
  function readWorkorderPlacement() {
    try {
      var saved = JSON.parse(window.BnStore.local.get(WORKORDER_PLACEMENT_KEY) || 'null');
      return saved && saved.slots && typeof saved.slots === 'object' ? saved : null;
    } catch (e) { return null; }
  }
  function writeWorkorderPlacement(value) {
    workorderPlacement = value;
    try {
      if (value) window.BnStore.local.set(WORKORDER_PLACEMENT_KEY, JSON.stringify(value));
      else window.BnStore.local.remove(WORKORDER_PLACEMENT_KEY);
    } catch (e) {}
  }
  function clearWorkorderPlacement() { writeWorkorderPlacement(null); }
  function workorderListsSlot(slot) {
    return !!(workorderPlacement && slot && workorderPlacement.slots[slot]);
  }
  /* 工單沒列到的版位：自動選 LOGO 方／橫版、無 LOGO 版時不可再自動勾回來（使用者手動勾不受限）。 */
  function workorderBlocksAutoCheck(layout) {
    /* 使用者用「＋追加版位」加進來的版位等同手動列入，LOGO 方／橫自動判斷要照常套用。 */
    if (layout && additionalFamilyOfLayout(layout.id)) return false;
    return !!workorderPlacement && !workorderListsSlot(workorderSlotOfLayout(layout));
  }
  /* shopee2/index.html 的預覽畫布在建立 iframe 前會呼叫這個排序器，讓右側畫布
     與左側排版選擇使用同一個工單順序。沒有工單時原樣回傳。 */
  window._bnSortLayoutsForDisplay = function (layouts) {
    return sortLayoutsForWorkorder(layouts, workorderPlacement);
  };
  var currentLevelId = readLevel();
  /* 新版以版位家族記錄追加選擇；保留 boolean 供舊暫存相容。 */
  var additionalSlotsRevealed = {};
  var additionalSlotsSelected = {};
  /* { 等級: { 版位 id: 追加家族 key } }：追加進來的實際版位，用來判斷 LOGO 自動選版與整組取消。 */
  var additionalSlotLayoutIds = {};
  function additionalFamilyOfLayout(id) {
    var map = additionalSlotLayoutIds[currentLevelId];
    return map ? (map[String(id)] || '') : '';
  }
  var SHEET = {};
  var sheetError = '';
  /* 版位規則（exposure-placement-rules.js）載入完成前，planForLevel() 是空的：
     這時候不能用空清單去改勾選，否則還原的勾選（含追加版位）會在規則到之前全部被清掉。 */
  var sheetReady = false;

  function normalizeLevelId(v) {
    v = String(v == null ? '' : v);
    if (LEGACY_LEVEL_IDS[v]) v = LEGACY_LEVEL_IDS[v];
    for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].id === v) return v;
    return DEFAULT_LEVEL_ID;
  }
  function readLevel() {
    var v = null;
    try { v = window.BnStore.local.get(LEVEL_KEY); } catch (e) {}
    return normalizeLevelId(v);
  }
  function levelOf(id) {
    for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].id === id) return LEVELS[i];
    for (var j = 0; j < LEVELS.length; j++) if (LEVELS[j].id === DEFAULT_LEVEL_ID) return LEVELS[j];
    return LEVELS[0];
  }
  function levelLabel(id) { return levelOf(id).label; }
  /* MS與BN曝光版位表 D 欄以顯示名稱作為唯一等級 key。 */
  function levelSheetConf(id) {
    var level = levelOf(id || currentLevelId);
    return SHEET[level.label] || { order: [], def: {}, files: {}, conditional: [], msbnMax: null };
  }

  /* ── 等級下拉：插在「文字內容」上面 ───────────────────── */
  function mountSelect() {
    var sel = document.getElementById('lv-select');
    if (!sel) return;
    sel.innerHTML = LEVELS.map(function (l) { return '<option value="' + l.id + '">' + l.label + '</option>'; }).join('');
    sel.value = currentLevelId;
    /* 曝光資源只能查看工單／主工具帶入的活動等級，避免在子頁自行切換後
       版位清單與工單內容失去一致。程式仍可透過 applyLevel 更新顯示值。 */
    sel.disabled = true;
    sel.setAttribute('aria-disabled', 'true');
    sel.title = '活動等級由工單決定，曝光資源僅供查看';
    /* 不再顯示下拉選單：改成純文字，顯示首頁選好的活動等級（下拉仍留在頁面上給程式同步用，只是藏起來） */
    sel.style.display = 'none';
    var shown = document.getElementById('lv-display');
    if (!shown) {
      shown = document.createElement('div');
      shown.id = 'lv-display';
      shown.title = '活動等級在首頁設定';
      shown.style.cssText = 'padding:8px 12px;border:1px solid #e3e8e7;border-radius:8px;background:#f5f7f7;' +
        'font-size:13px;font-weight:700;color:#1f2a28;line-height:1.4;';
      sel.parentNode.insertBefore(shown, sel.nextSibling);
    }
    paintLevelDisplay();
  }
  function paintLevelDisplay() {
    var shown = document.getElementById('lv-display');
    if (!shown) return;
    var lv = LEVELS.filter(function (l) { return l.id === currentLevelId; })[0];
    shown.textContent = lv ? lv.label : '未選擇';
  }

  function applyLevel(id, broadcast) {
    if (id) id = normalizeLevelId(id);
    if (id && id !== currentLevelId) {
      userTouched = {};
      /* 換等級＝改用新等級的預設勾選：還原的勾選、上一份工單的版位清單都不再適用。 */
      restoredChecked = {};
      clearWorkorderPlacement();
      _logoVariantManualOverride = false;
    }
    if (id) currentLevelId = id;
    else currentLevelId = readLevel();
    try { window.BnStore.local.set(LEVEL_KEY, currentLevelId); } catch (e) {}
    var sel = document.getElementById('lv-select');
    if (sel && sel.value !== currentLevelId) sel.value = currentLevelId;
    paintLevelDisplay();
    /* 同頁的背景圖庫依 A／B 等級切換完整／精簡介面；事件可避免外掛載入順序造成漏同步。 */
    try {
      window.dispatchEvent(new CustomEvent('bn-level-change', { detail: { levelId: currentLevelId } }));
    } catch (e) {}
    if (typeof window._bnBgLibraryApplyLevelMode === 'function') {
      try { window._bnBgLibraryApplyLevelMode(currentLevelId); } catch (e) {}
    }
    if (broadcast && window.parent && window.parent !== window) {
      try { window.parent.postMessage({ type: 'wo-level', level: currentLevelId }, '*'); } catch (e) {}
    }
    paintNote();
    if (typeof window.renderChecks === 'function') window.renderChecks();
    if (typeof window.renderPreviews === 'function') window.renderPreviews();
  }
  window._bnApplyLevel = applyLevel;
  window._bnGetCurrentLevelId = function () { return currentLevelId; };
  /* 主工具匯入工單或左側下拉變更時，父頁會把權威等級送回曝光資源 iframe；
     必須在這裡真正套用下拉與版位清單，不能只讓背景圖庫切換外觀。 */
  window.addEventListener('message', function (event) {
    var message = event && event.data;
    if (message && message.type === 'wo-level' && message.level) {
      applyLevel(String(message.level), false);
    }
  });

  /* ── 代言人字色：曝光資源單向同步到活動頁 ─────────────────
     _bnEndorserNote.color 有色碼＝手動色；空字串＝自動黑白。父頁只讀這個狀態，
     不提供反向套色訊息，避免兩頁各自保存一份後互相覆蓋。 */
  var _lastEndorserTextColorSignature = null;
  var _endorserTextColorReportTimer = 0;
  function currentEndorserTextColorState() {
    var note = window._bnEndorserNote;
    var color = note && /^#[0-9a-fA-F]{6}$/.test(String(note.color || ''))
      ? String(note.color).toLowerCase() : '';
    return { color: color, manual: !!color };
  }
  function reportEndorserTextColor(force) {
    if (!window.parent || window.parent === window) return;
    var state = currentEndorserTextColorState();
    var signature = (state.manual ? 'manual:' : 'auto:') + state.color;
    if (!force && signature === _lastEndorserTextColorSignature) return;
    _lastEndorserTextColorSignature = signature;
    try {
      window.parent.postMessage({
        type: 'wo-endorser-text-color', color: state.color, manual: state.manual,
        source: 'BODA_EXPOSURE'
      }, '*');
    } catch (e) {}
  }
  function scheduleEndorserTextColorReport(force, delay) {
    clearTimeout(_endorserTextColorReportTimer);
    _endorserTextColorReportTimer = setTimeout(function () {
      reportEndorserTextColor(!!force);
    }, typeof delay === 'number' ? delay : 20);
  }
  function ensureEndorserTextColorTargetStyle() {
    if (document.getElementById('boda-endorser-color-target-style')) return;
    var style = document.createElement('style');
    style.id = 'boda-endorser-color-target-style';
    style.textContent =
      '#bn-endorser-section.boda-endorser-color-target{animation:bodaEndorserColorTarget 1.4s ease-out;}' +
      '@keyframes bodaEndorserColorTarget{0%,45%{box-shadow:0 0 0 2px #a855f7,0 0 0 7px rgba(168,85,247,.18);}100%{box-shadow:none;}}';
    (document.head || document.documentElement).appendChild(style);
  }
  function openEndorserTextColorEditor(attempt) {
    var section = document.getElementById('bn-endorser-section');
    if (!section) {
      if ((attempt || 0) < 12) setTimeout(function () { openEndorserTextColorEditor((attempt || 0) + 1); }, 120);
      return false;
    }
    ensureEndorserTextColorTargetStyle();
    try { section.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' }); }
    catch (e) { try { section.scrollIntoView(); } catch (_) {} }
    section.classList.remove('boda-endorser-color-target');
    /* 重新觸發動畫，即使使用者連續從活動頁點進來也能看見定位提示。 */
    void section.offsetWidth;
    section.classList.add('boda-endorser-color-target');
    setTimeout(function () { section.classList.remove('boda-endorser-color-target'); }, 1500);
    var target = document.getElementById('bn-endorser-note-color') || document.getElementById('bn-endorser-note-auto');
    if (target && typeof target.focus === 'function') {
      try { target.focus({ preventScroll: true }); } catch (e) { try { target.focus(); } catch (_) {} }
    }
    reportEndorserTextColor(true);
    return true;
  }
  function hookEndorserTextColorBridge() {
    if (window.__bodaEndorserTextColorBridgeInstalled) return;
    window.__bodaEndorserTextColorBridgeInstalled = true;
    document.addEventListener('bn-state-dirty', function () {
      scheduleEndorserTextColorReport(false, 30);
    });
    /* 編輯器的目標 listener 會先更新 _bnEndorserNote，事件冒泡到這裡後再回報最新狀態。 */
    document.addEventListener('input', function (event) {
      if (event.target && event.target.id === 'bn-endorser-note-color') {
        scheduleEndorserTextColorReport(false, 0);
      }
    });
    document.addEventListener('click', function (event) {
      if (event.target && event.target.id === 'bn-endorser-note-auto') {
        scheduleEndorserTextColorReport(false, 0);
      }
    });
    window.addEventListener('message', function (event) {
      var message = event && event.data;
      if (!message) return;
      if (message.type === 'wo-request-endorser-text-color') reportEndorserTextColor(true);
      if (message.type === 'wo-open-endorser-text-color') openEndorserTextColorEditor(0);
    });
    /* 本機暫存還原與編輯器 UI 建立的時序不固定，多補幾次只讀回報。 */
    [0, 220, 800, 1800].forEach(function (delay) {
      setTimeout(function () { reportEndorserTextColor(delay === 1800); }, delay);
    });
  }

  function paintNote() {
    var note = document.getElementById('lv-note');
    if (!note) return;
    if (sheetError) { note.className = 'warn'; note.textContent = sheetError; return; }
    note.className = '';
    var conf = levelSheetConf(currentLevelId);
    if (!conf) { note.textContent = '版位詳情表裡沒有這個等級，先顯示全部排版。'; return; }
    var levelMsbn = levelOf(currentLevelId).msbnMax;
    var msbnTxt = levelMsbn > 0 ? '　MSBN 可放 ' + levelMsbn + ' 顆。' : '　此等級不提供 MSBN。';
    var plan = planForLevel();
    var layoutCount = plan.rows.filter(function (r) { return !!r.layout; }).length;
    if (!conf.order.length && !layoutCount) {
      note.textContent = '此等級在版位詳情表裡沒有曝光資源版位。' + msbnTxt;
      return;
    }
    note.textContent = '此等級：曝光版位 ' + conf.order.length + ' 項、可用排版 ' + layoutCount + ' 個（試算表有打勾才顯示）。' + msbnTxt +
      (workorderPlacement ? '　已依工單總覽的版位勾選。' : '');
  }

  var EMPTY_TEXT_DEFAULT = '請在左側勾選排版';
  var EMPTY_TEXT_NO_SLOT = '此等級無曝光資源編輯器';
  function paintEmptyText() {
    var el = document.getElementById('preview-empty-text');
    if (!el) return;
    var conf = levelSheetConf(currentLevelId);
    var plan = planForLevel();
    el.textContent = (conf && !conf.order.length && !plan.rows.some(function (r) { return !!r.layout; }))
      ? EMPTY_TEXT_NO_SLOT : EMPTY_TEXT_DEFAULT;
  }

  /* ── 讀版位詳情表 ─────────────────────────────────── */
  function parseSheet(source) {
    var out = {};
    var resources = source && Array.isArray(source.resources) ? source.resources : [];
    (source && Array.isArray(source.levels) ? source.levels : []).forEach(function (level) {
      var levelName = String(level && level.label || '').trim();
      if (!levelName) return;
      var conf = out[levelName] = { order: [], def: {}, files: {}, conditional: [], msbnMax: null };
      var checkedColumns = Array.isArray(level.checkedColumns) ? level.checkedColumns : [];
      var optionalColumns = Array.isArray(level.optionalColumns) ? level.optionalColumns : [];
      resources.forEach(function (resource) {
        var slotName = SHEET_SLOT_HEADERS[normKey(resource && resource.header)];
        if (!slotName) return;
        var isOptional = optionalColumns.indexOf(resource.column) !== -1 ||
          (!optionalColumns.length && resource.mode === 'workorder-presence');
        if (isOptional) {
          if (conf.conditional.indexOf(slotName) === -1) conf.conditional.push(slotName);
          return;
        }
        if (checkedColumns.indexOf(resource.column) === -1) return;
        if (conf.order.indexOf(slotName) === -1) conf.order.push(slotName);
        conf.def[slotName] = true;
      });
    });
    return out;
  }

  function loadSheet(cb) {
    function applyRules() {
      if (window.BODA_EXPOSURE_PLACEMENT_RULES && Array.isArray(window.BODA_EXPOSURE_PLACEMENT_RULES.levels)) {
        SHEET = parseSheet(window.BODA_EXPOSURE_PLACEMENT_RULES);
        sheetError = '';
      } else {
        SHEET = {};
        sheetError = '讀不到曝光資源版位規則；未確認的版位不會顯示。';
      }
      sheetReady = true;
      /* 暫存比規則早還原時（慢電腦、第一次開），當時認不出追加家族；規則到了再補一次。 */
      reattachRestoredAdditionalFamilies();
      cb();
    }
    if (window.BODA_EXPOSURE_PLACEMENT_RULES) { applyRules(); return; }
    var s = document.createElement('script');
    s.src = _scriptDir + '../../data/exposure-placement-rules.js?v=20261201-abod-scbn';
    s.onload = applyRules;
    s.onerror = applyRules;
    document.head.appendChild(s);
  }

  /* ── 版位名稱 ↔ 排版檔案 ───────────────────────────── */
  /* SCBN 現在由試算表 Q 欄直接控制，不再以工單存在與否繞過等級規則。 */
  var WORKORDER_ONLY_SLOTS = [];
  function filesForSlot(conf, name, layouts) {
    if (conf.files[name] && conf.files[name].length) {
      var want = conf.files[name].map(function (f) { return normKey(f.replace(/\.html$/i, '')); });
      return layouts.filter(function (l) {
        return want.indexOf(normKey(String(l.file).replace(/\.html$/i, ''))) !== -1;
      });
    }
    var k = normKey(name);
    var rule = null;
    for (var i = 0; i < SLOT_RULES.length; i++) if (normKey(SLOT_RULES[i].key) === k) { rule = SLOT_RULES[i]; break; }
    if (!rule) return [];
    return layouts.filter(function (l) { return rule.test.test(String(l.file)); });
  }

  function planForLevel() {
    var layouts = (typeof window.loadLayouts === 'function' ? window.loadLayouts() : [])
      .filter(function (l) { return l.enabled; });
    var conf = levelSheetConf(currentLevelId);

    function layoutKey(l) {
      return String(l && l.id != null ? l.id : (l && (l.file || l.name) || ''));
    }

    var rows = [];
    var usedIds = {};
    var names = conf.order.slice();
    var optionalNames = [];
    /* 「有資源才做」版位由試算表定義；不要求工單先列出，按下「＋追加版位」後才列入清單，並維持未勾選。 */
    (conf.conditional || []).concat(WORKORDER_ONLY_SLOTS).forEach(function (name) {
      if (names.indexOf(name) === -1 && optionalNames.indexOf(name) === -1) optionalNames.push(name);
    });
    var selectedOptional = additionalSlotsSelected[currentLevelId] || {};
    var selectedKeys = Object.keys(selectedOptional);
    var revealOptional = !!additionalSlotsRevealed[currentLevelId] || selectedKeys.length > 0;
    if (revealOptional) {
      names = names.concat(optionalNames.filter(function (name) {
        if (!selectedKeys.length) return true;
        return !!selectedOptional[additionalSlotFamilyKey(name)];
      }));
    }
    names.forEach(function (name) {
      var hits = filesForSlot(conf, name, layouts).filter(function (l) {
        return !usedIds[layoutKey(l)];
      });
      if (!hits.length) {
        rows.push({ slot: name, layout: null, def: conf.def[name], optional: optionalNames.indexOf(name) !== -1 });
        return;
      }
      hits.forEach(function (l) {
        usedIds[layoutKey(l)] = true;
        rows.push({ slot: name, layout: l, def: conf.def[name], optional: optionalNames.indexOf(name) !== -1 });
      });
    });
    rows = sortPlanRowsForWorkorder(rows, workorderPlacement);
    return {
      all: rows.filter(function (r) { return r.layout; }).map(function (r) { return r.layout; }),
      rows: rows,
      optionalAvailable: optionalNames.length > 0,
      optionalRevealed: revealOptional
    };
  }

  function arLevelHasSlot(){
    var conf = levelSheetConf(currentLevelId);
    if(!conf) return false;
    return conf.order.some(function(name){ return normKey(name).indexOf('ar') === 0; });
  }
  function updateArTextFieldVisibility(){
    var wrap = document.getElementById('ar-text-field');
    if(!wrap) return;
    var show = arLevelHasSlot();
    wrap.style.display = show ? '' : 'none';
    if(show && typeof bnSyncArTextDefault === 'function') bnSyncArTextDefault();
  }

  /* ── 覆寫勾選清單 ─────────────────────────────────── */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  var userTouched = {};
  var restoredChecked = {};
  /* bn-state-plugin 還原暫存時呼叫：還原的勾選要贏過等級預設，重新整理後手動調整才不會被改回去。
     這次開頁後工單已經勾過的版位不讓晚到的暫存蓋回去（暫存是匯入前的舊勾選）。 */
  window._bnSetRestoredChecked = function (map, levelId, opts) {
    /* 暫存的勾選是在別的等級做的（例如這次匯入了別的等級的工單）：不還原，用目前等級的預設。 */
    if (levelId && normalizeLevelId(levelId) !== currentLevelId) return;
    /* 使用者主動「上傳暫存檔」：暫存檔就是最後的意圖，勾選要完整照暫存，
       不讓這次開頁前已經套過的工單勾選蓋回去；之後晚到、但比這次上傳還舊的工單也只當重播。 */
    var authoritative = !!(opts && opts.explicit);
    if (authoritative) {
      workorderAppliedIds = {};
      restoreAuthorityAt = Date.now();
      try { window.BnStore.local.set(RESTORE_AUTHORITY_KEY, String(restoreAuthorityAt)); } catch (e) {}
    }
    restoredChecked = {};
    Object.keys(map || {}).forEach(function (id) {
      if (!authoritative && Object.prototype.hasOwnProperty.call(workorderAppliedIds, String(id))) {
        /* saveChecked 已經先把舊值寫進 checked，這裡改回工單勾的值 */
        if (window.checked) window.checked[String(id)] = workorderAppliedIds[String(id)];
        return;
      }
      restoredChecked[String(id)] = !!map[id];
      userTouched[String(id)] = true;
      if (window.checked) window.checked[String(id)] = !!map[id];
    });
    reattachRestoredAdditionalFamilies();
  };

  /* 「＋追加版位」選過的版位家族不在等級預設清單裡；暫存只記得各版位的勾選，
     所以還原時依「有勾、但不在目前清單」的版位，把它所屬的追加家族補回來，
     否則 syncChecked 會把這些版位當成清單外而取消勾選（看起來就是消失了）。 */
  function restoreAdditionalFamiliesFromChecked(map) {
    var on = Object.keys(map || {}).filter(function (id) { return !!map[id]; });
    if (!on.length) return;
    var inPlan = {};
    (planForLevel().rows || []).forEach(function (r) { if (r.layout) inPlan[String(r.layout.id)] = true; });
    var missing = {};
    on.forEach(function (id) { if (!inPlan[id]) missing[id] = true; });
    if (!Object.keys(missing).length) return;
    var selected = additionalSlotsSelected[currentLevelId] || {};
    var addedIds = additionalSlotLayoutIds[currentLevelId] || {};
    getAdditionalSlotFamilies().forEach(function (group) {
      var hit = group.members.some(function (layout) { return missing[String(layout.id)]; });
      if (!hit) return;
      selected[group.key] = true;
      group.members.forEach(function (layout) { addedIds[String(layout.id)] = group.key; });
    });
    additionalSlotsSelected[currentLevelId] = selected;
    additionalSlotLayoutIds[currentLevelId] = addedIds;
  }
  /* 每次重畫勾選清單前補一次：只要還原的勾選裡有「有勾、但目前清單沒有」的版位，就把它的追加家族接回來。
     使用者之後手動取消的版位會同步改 restoredChecked（見 myOnCheck），不會被這裡又接回來。 */
  function reattachRestoredAdditionalFamilies() {
    if (!sheetReady) return;
    var has = Object.keys(restoredChecked).some(function (id) { return !!restoredChecked[id]; });
    if (has) restoreAdditionalFamiliesFromChecked(restoredChecked);
  }
  /* 使用者手動改勾選後，還原紀錄跟著改，避免之後重畫時用舊的還原值把追加家族接回來。 */
  function noteRestoredChange(id, val) {
    if (Object.prototype.hasOwnProperty.call(restoredChecked, String(id))) restoredChecked[String(id)] = !!val;
  }

  function syncChecked(plan) {
    /* 規則還沒載入：清單是空的，不要把所有版位都改成未勾選。 */
    if (!sheetReady) return;
    var checked = window.checked || (window.checked = {});
    var allow = {};
    plan.rows.forEach(function (r) {
      if (!r.layout) return;
      allow[r.layout.id] = true;
      var hasRestored = Object.prototype.hasOwnProperty.call(restoredChecked, String(r.layout.id));
      checked[r.layout.id] = userTouched[r.layout.id] ? !!checked[r.layout.id] : (hasRestored ? !!restoredChecked[r.layout.id] : !!r.def);
    });
    (typeof window.loadLayouts === 'function' ? window.loadLayouts() : []).forEach(function (l) {
      if (!allow[l.id]) checked[l.id] = false;
    });
    enforceLpbnSingleVariant(plan);
  }

  function additionalSlotFamilyKey(name) {
    return normKey(String(name == null ? '' : name)
      .replace(/(?:方|橫|横|無)\s*(?:logo)?$/i, '')
      .replace(/(?:square|horizontal|landscape|portrait|no[-_ ]?logo)$/i, ''));
  }

  function ensureAdditionalSlotsModal() {
    var modal = document.getElementById('bn-additional-modal');
    if (modal) return modal;
    /* 舊版 shopee2 沒有浮動視窗時，由 MS 外掛補上同一個 DOM，避免退回頁尾展開。 */
    if (!document.getElementById('boda-additional-modal-style')) {
      var style = document.createElement('style');
      style.id = 'boda-additional-modal-style';
      style.textContent = '#bn-additional-modal{position:fixed;inset:0;z-index:10050;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.62)}#bn-additional-modal.show{display:flex}.bn-additional-card{width:min(430px,calc(100vw - 32px));max-height:min(78vh,620px);display:flex;flex-direction:column;border:1px solid #d9e1df;border-radius:12px;background:#fff;box-shadow:0 18px 60px rgba(0,0,0,.35);overflow:hidden}.bn-additional-head{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid #e1e8e6}.bn-additional-head strong{flex:1;font-size:14px}.bn-additional-close{width:28px;height:28px;border:1px solid #d9e1df;border-radius:6px;background:#f4f6f5;color:#5b6b67;cursor:pointer}.bn-additional-note{padding:10px 16px;color:#7a8a86;font-size:11px;line-height:1.6;border-bottom:1px solid #e1e8e6}.bn-additional-options{padding:10px;overflow:auto}.bn-additional-option{display:flex;align-items:center;gap:9px;padding:9px 10px;border-radius:7px;cursor:pointer}.bn-additional-option:hover{background:#eef2f1}.bn-additional-option input{width:15px;height:15px;accent-color:#4d9b95}.bn-additional-option span{font-size:12px;font-weight:600}.bn-additional-option small{margin-left:auto;color:#7a8a86;font-size:10px}.bn-additional-foot{display:flex;justify-content:flex-end;gap:8px;padding:10px 16px;border-top:1px solid #e1e8e6}.bn-additional-foot button{padding:6px 12px;border:1px solid #d9e1df;border-radius:6px;background:#f4f6f5;color:#5b6b67;cursor:pointer;font:inherit;font-size:11px}.bn-additional-foot .primary{border-color:#4d9b95;background:#4d9b95;color:#fff}';
      document.head.appendChild(style);
    }
    modal = document.createElement('div');
    modal.id = 'bn-additional-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.innerHTML = '<div class="bn-additional-card"><div class="bn-additional-head"><strong id="bn-additional-title">追加版位</strong><button type="button" class="bn-additional-close" aria-label="關閉">×</button></div><div class="bn-additional-note">勾選要追加的版位。方形或橫式會依 LOGO 編輯器確認的方向套用。</div><div id="bn-additional-options" class="bn-additional-options"></div><div class="bn-additional-foot"><button type="button" data-additional-cancel>取消</button><button type="button" class="primary" data-additional-apply>追加選取版位</button></div></div>';
    document.body.appendChild(modal);
    modal.querySelector('.bn-additional-close').addEventListener('click', closeAdditionalSlots);
    modal.querySelector('[data-additional-cancel]').addEventListener('click', closeAdditionalSlots);
    modal.querySelector('[data-additional-apply]').addEventListener('click', applyAdditionalSlots);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeAdditionalSlots(); });
    return modal;
  }

  function getAdditionalSlotFamilies() {
    var conf = levelSheetConf(currentLevelId);
    var layouts = (typeof window.loadLayouts === 'function' ? window.loadLayouts() : [])
      .filter(function (l) { return l && l.enabled !== false; });
    var base = conf.order || [];
    var selected = additionalSlotsSelected[currentLevelId] || {};
    var groups = {};
    (conf.conditional || []).concat(WORKORDER_ONLY_SLOTS).forEach(function (name) {
      if (base.indexOf(name) !== -1) return;
      var key = additionalSlotFamilyKey(name);
      if (!key || selected[key]) return;
      var hits = filesForSlot(conf, name, layouts);
      if (!hits.length) return;
      if (!groups[key]) groups[key] = { key: key, label: String(name), members: [] };
      groups[key].members = groups[key].members.concat(hits);
    });
    return Object.keys(groups).map(function (key) { return groups[key]; })
      .sort(function (a, b) { return a.label.localeCompare(b.label, 'zh-Hant'); });
  }

  function updateAdditionalSlotsButton(plan) {
    var button = document.getElementById('bn-additional-layouts');
    if (!button) return;
    var available = getAdditionalSlotFamilies().length > 0;
    /* 按鈕固定在「全消」右側；按下後開浮動視窗，不再把清單推到頁尾。 */
    button.hidden = false;
    button.disabled = !available;
    button.setAttribute('aria-disabled', available ? 'false' : 'true');
    button.setAttribute('aria-expanded', 'false');
    button.style.cursor = available ? 'pointer' : 'not-allowed';
    button.textContent = '＋追加版位';
    button.title = available ? '開啟追加版位選擇視窗' : '目前沒有可追加的版位';
  }

  function toggleAdditionalSlots() {
    var groups = getAdditionalSlotFamilies();
    if (!groups.length) { updateAdditionalSlotsButton(); return; }
    var modal = ensureAdditionalSlotsModal();
    var options = modal.querySelector('#bn-additional-options');
    options.innerHTML = groups.map(function (group, index) {
      return '<label class="bn-additional-option"><input type="checkbox" data-additional-family="' + esc(group.key) + '" id="bn-additional-' + index + '"><span>' + esc(group.label) + '</span></label>';
    }).join('');
    modal.classList.add('show');
    var button = document.getElementById('bn-additional-layouts');
    if (button) button.setAttribute('aria-expanded', 'true');
  }

  function closeAdditionalSlots() {
    var modal = document.getElementById('bn-additional-modal');
    if (modal) modal.classList.remove('show');
    var button = document.getElementById('bn-additional-layouts');
    if (button) button.setAttribute('aria-expanded', 'false');
  }

  function logoVariantOf(layout) {
    var s = String((layout && (layout.name || layout.file)) || '');
    if (/(無logo|no[-_ ]?logo)/i.test(s)) return 'none';
    if (/(方式logo|方(?:式|版)?logo|方logo|square|vertical|portrait)/i.test(s)) return 'square';
    if (/(橫(?:式|版)?logo|橫logo|horizontal|landscape)/i.test(s)) return 'horizontal';
    return '';
  }
  function currentLogoVariantMode() {
    if (typeof window._bnGetLogoLayoutVariant === 'function') return window._bnGetLogoLayoutVariant();
    return (window._bnLogos || []).length ? '' : 'none';
  }
  function pickLogoVariantMembers(members, mode) {
    var picks = {};
    var byVariant = { none: [], square: [], horizontal: [] };
    (members || []).forEach(function (layout) {
      var v = logoVariantOf(layout);
      if (v) byVariant[v].push(layout);
      else picks[String(layout.id)] = true; /* 沒有方／橫之分的版位一律勾選 */
    });
    var variantCount = byVariant.none.length + byVariant.square.length + byVariant.horizontal.length;
    if (!variantCount) return picks;
    var chosen;
    if (mode === 'none') chosen = byVariant.none.length ? byVariant.none : byVariant.square.concat(byVariant.horizontal);
    else if (mode && byVariant[mode].length) chosen = byVariant[mode];
    else if (mode) chosen = byVariant.square.concat(byVariant.horizontal);
    else chosen = byVariant.none.concat(byVariant.square, byVariant.horizontal); /* LOGO 尺寸量測中：先全勾，量完由自動選版收斂 */
    if (!chosen.length) chosen = byVariant.none.concat(byVariant.square, byVariant.horizontal);
    chosen.forEach(function (layout) { picks[String(layout.id)] = true; });
    return picks;
  }

  function applyAdditionalSlots() {
    var modal = document.getElementById('bn-additional-modal');
    if (!modal) return;
    var wanted = {};
    modal.querySelectorAll('input[data-additional-family]:checked').forEach(function (input) {
      wanted[input.getAttribute('data-additional-family')] = true;
    });
    if (!Object.keys(wanted).length) { closeAdditionalSlots(); return; }
    var families = getAdditionalSlotFamilies();
    var selected = additionalSlotsSelected[currentLevelId] || {};
    var addedIds = additionalSlotLayoutIds[currentLevelId] || {};
    var checked = window.checked || (window.checked = {});
    var mode = currentLogoVariantMode();
    Object.keys(wanted).forEach(function (key) { selected[key] = true; });
    additionalSlotsSelected[currentLevelId] = selected;
    additionalSlotLayoutIds[currentLevelId] = addedIds;
    additionalSlotsRevealed[currentLevelId] = false;
    /* 追加的版位直接預設勾選；有方／橫（／無）LOGO 版本的，只勾目前 LOGO 對應的那一張，
       另一張不勾、也不顯示，跟等級原本就有的版位呈現一致。 */
    families.forEach(function (group) {
      if (!wanted[group.key]) return;
      var picks = pickLogoVariantMembers(group.members, mode);
      group.members.forEach(function (layout) {
        addedIds[String(layout.id)] = group.key;
        checked[layout.id] = !!picks[String(layout.id)];
        userTouched[layout.id] = true;
        noteManualCheck(layout.id, checked[layout.id]);
        noteRestoredChange(layout.id, checked[layout.id]);
      });
    });
    closeAdditionalSlots();
    myRenderChecks();
    if (typeof window.renderPreviews === 'function') window.renderPreviews();
    /* 追加視窗不在側欄裡，自動暫存聽不到它的勾選；主動通知存檔，
       否則 30 秒內重新整理或關頁，追加的版位就沒存進本機暫存。 */
    try { document.dispatchEvent(new CustomEvent('bn-state-dirty')); } catch (e) {}
    if (typeof window._bnSyncLogoLayoutSelection === 'function') {
      try { Promise.resolve(window._bnSyncLogoLayoutSelection()).catch(function () {}); } catch (e) {}
    }
  }
  window.toggleAdditionalSlots = toggleAdditionalSlots;
  window.closeAdditionalSlots = closeAdditionalSlots;
  window.applyAdditionalSlots = applyAdditionalSlots;

  /* 依目前 LOGO 選模板；家族的勾選沿用工單、使用者選擇或暫存。 */
  function enforceLpbnSingleVariant(plan) {
    var mode = currentLogoVariantMode();
    if (!mode) return false;
    var checked = window.checked || (window.checked = {});
    var families = { APP: {}, PC: {} };
    plan.rows.forEach(function (r) {
      if (!r.layout) return;
      var file = String(r.layout.file || r.layout.name || '').replace(/^.*[\\/]/, '');
      var match = /^LPBN_(APP|PC)(方LOGO|橫LOGO)?(?:\.html)?$/i.exec(file);
      if (!match) return;
      var variant = match[2] ? (match[2][0] === '方' ? 'square' : 'horizontal') : 'none';
      families[match[1].toUpperCase()][variant] = r.layout;
    });
    var changed = false;
    Object.keys(families).forEach(function (device) {
      var family = families[device];
      var variants = [family.none, family.square, family.horizontal].filter(Boolean);
      var active = variants.find(function (layout) {
        return checked[layout.id] && !workorderBlocksAutoCheck(layout);
      });
      if (!active) return;
      var desired = family[mode] || family.none || active;
      variants.forEach(function (layout) {
        var next = layout === desired && !workorderBlocksAutoCheck(layout);
        if (!!checked[layout.id] !== next) changed = true;
        checked[layout.id] = next;
        userTouched[layout.id] = true;
      });
    });
    return changed;
  }

  function myRenderChecks() {
    updateArTextFieldVisibility();
    paintEmptyText();
    var wrap = document.getElementById('layout-checks');
    if (!wrap) return;
    reattachRestoredAdditionalFamilies();
    var plan = planForLevel();
    updateAdditionalSlotsButton(plan);
    syncChecked(plan);
    var checked = window.checked || {};
    /* 工單等級沒有、工單未勾選，或 Logo 方／橫尺寸不符的版型都不顯示。
       plan 仍保留完整可用清單給程式同步，這裡只篩選工具列的可見項目。 */
    /* 追加版位跟一般版位同樣只顯示已勾選的那張（方／橫 LOGO 不符的不顯示）；
       只有舊暫存的「展開全部有資源才做版位」模式才連未勾選的一起列出。 */
    var legacyRevealed = !!additionalSlotsRevealed[currentLevelId];
    var visibleRows = plan.rows.filter(function (r) {
      return !!(r.layout && (checked[r.layout.id] || (r.optional && legacyRevealed)));
    });
    if (!visibleRows.length) {
      wrap.innerHTML = '<div class="no-layouts">目前工單與 Logo 沒有符合的版位</div>';
      return;
    }
    var lastSlot = null;
    wrap.innerHTML = visibleRows.map(function (r) {
      var head = '';
      if (r.slot && r.slot !== lastSlot) {
        lastSlot = r.slot;
        head = '<div class="lc-group">' + esc(r.slot) + '</div>';
      }
      var hasRestored = Object.prototype.hasOwnProperty.call(restoredChecked, String(r.layout.id));
      var on = userTouched[r.layout.id] ? !!checked[r.layout.id] : (hasRestored ? !!restoredChecked[r.layout.id] : !!r.def);
      return head +
        '<label class="layout-check-item">' +
          '<input type="checkbox" data-layout-id="' + r.layout.id + '" ' + (on ? 'checked' : '') + '>' +
          '<span class="lc-name">' + esc(r.layout.name) + '</span>' +
          '<span class="lc-size">' + (r.layout.w ? r.layout.w + '×' + r.layout.h : '') + '</span>' +
        '</label>';
    }).join('');
    /* TP 規則：不用行內 onchange，改在這裡綁定；呼叫當下的 window.onCheck（同原本行內寫法）。 */
    wrap.querySelectorAll('input[data-layout-id]').forEach(function (el) {
      el.addEventListener('change', function () {
        if (typeof window.onCheck === 'function') window.onCheck(Number(el.dataset.layoutId), el.checked);
      });
    });
  }

  /* 手動勾選後，晚到的暫存還原也要以使用者最後的選擇為準。 */
  function noteManualCheck(id, val) {
    if (Object.prototype.hasOwnProperty.call(workorderAppliedIds, String(id))) workorderAppliedIds[String(id)] = !!val;
  }

  function myCheckAll(val) {
    var plan = planForLevel();
    var checked = window.checked || (window.checked = {});
    plan.rows.forEach(function (r) {
      if (!r.layout) return;
      if (r.optional && !plan.optionalRevealed) return;
      checked[r.layout.id] = !!val && !workorderBlocksAutoCheck(r.layout);
      userTouched[r.layout.id] = true;
      noteManualCheck(r.layout.id, checked[r.layout.id]);
      noteRestoredChange(r.layout.id, checked[r.layout.id]);
    });
    if (plan.rows.some(function (r) { return r.layout && isLogoVariantLayout(r.layout); })) {
      _logoVariantManualOverride = false;
    }
    myRenderChecks();
    if (typeof window.renderPreviews === 'function') window.renderPreviews();
    /* 全選也只能回復目前 Logo 尺寸對應的版型，不可把方／橫版同時叫回來。 */
    if (val && typeof window._bnSyncLogoLayoutSelection === 'function') {
      try { Promise.resolve(window._bnSyncLogoLayoutSelection()).catch(function () {}); } catch (e) {}
    }
  }

  var _logoVariantManualOverride = false;
  var _logoVariantSignature = '';
  function isLogoVariantLayout(layout) {
    var s = String((layout && (layout.name || layout.file)) || '');
    return /(無logo|no[-_ ]?logo|方式logo|方(?:式|版)?logo|方logo|square|vertical|portrait|橫(?:式|版)?logo|橫logo|horizontal|landscape)/i.test(s);
  }
  function logoVariantSignature() {
    return (window._bnLogos || []).map(function (l) {
      var src = String((l && l.src) || '');
      return String((l && l.id) || '') + '|' + String((l && l.ratio) || '') + '|' + src.slice(0, 32) + '|' + src.slice(-32);
    }).join('||');
  }

  /* 追加的版位整組都被取消勾選後，從清單移除並放回「＋追加版位」視窗，之後可以再追加。 */
  function releaseUncheckedAdditionalFamily(id) {
    var key = additionalFamilyOfLayout(id);
    if (!key) return;
    var ids = additionalSlotLayoutIds[currentLevelId] || {};
    var checked = window.checked || {};
    var members = Object.keys(ids).filter(function (layoutId) { return ids[layoutId] === key; });
    if (members.some(function (layoutId) { return !!checked[layoutId]; })) return;
    members.forEach(function (layoutId) { delete ids[layoutId]; });
    var selected = additionalSlotsSelected[currentLevelId];
    if (selected) delete selected[key];
  }

  function myOnCheck(id, val) {
    var checked = window.checked || (window.checked = {});
    checked[id] = !!val;
    userTouched[id] = true;
    noteManualCheck(id, val);
    noteRestoredChange(id, val);
    var selected = (planForLevel().rows || []).find(function (r) {
      return r.layout && String(r.layout.id) === String(id);
    });
    if (selected && isLogoVariantLayout(selected.layout)) {
      _logoVariantManualOverride = true;
    }
    releaseUncheckedAdditionalFamily(id);
    myRenderChecks();
    if (typeof window.renderPreviews === 'function') window.renderPreviews();
  }

  window.bnAutoSelectLogoVariant = function (variant, fromLogoAuto, confirmedInEditor) {
    variant = variant === 'none' ? 'none' : (variant === 'all' ? 'all' : (variant === 'square' ? 'square' : 'horizontal'));
    if (fromLogoAuto) {
      var signature = logoVariantSignature();
      if (confirmedInEditor === true || signature !== _logoVariantSignature) {
        _logoVariantSignature = signature;
        _logoVariantManualOverride = false;
      }
    }
    var plan = planForLevel(), groups = {};
    function pairKey(layout) { return normKey(String((layout && (layout.name || layout.file)) || '').replace(/\.html$/i, '').replace(/無logo|no[-_ ]?logo|方式logo|方(?:式|版)?logo|方logo|橫(?:式|版)?logo|橫logo|square|vertical|portrait|horizontal|landscape/gi, '')); }
    plan.rows.forEach(function (r) {
      var key = pairKey(r.layout), mode = logoVariantOf(r.layout);
      if (!key || !mode || /^lpbn(?:app|pc)$/.test(key)) return;
      if (!groups[key]) groups[key] = {};
      groups[key][mode] = r.layout;
    });
    var checked = window.checked || (window.checked = {});
    var changed = enforceLpbnSingleVariant(plan);
    Object.keys(groups).forEach(function (k) {
      var pair = groups[k];
      if (_logoVariantManualOverride) return;
      var variants = [pair.none, pair.square, pair.horizontal].filter(Boolean);
      if (!variants.length || (!pair.none && (!pair.square || !pair.horizontal))) return;
      /* 工單總覽沒列到的版位（已取消勾選）：自動選 LOGO 版本時不要再勾回來。 */
      if (variants.every(workorderBlocksAutoCheck)) return;
      /* 整組（方／橫／無）都沒勾＝使用者或暫存把這個版位拿掉了：LOGO 自動選版只換方／橫，不把它勾回來
         （否則上傳暫存、換 LOGO 後，拿掉的等級預設版位又會跑回來）。 */
      if (fromLogoAuto && !variants.some(function (layout) { return !!checked[layout.id]; })) return;
      variants.forEach(function (layout) {
        var currentVariant = logoVariantOf(layout);
        /* 沒有 LOGO：有「無 LOGO」版的版位用無 LOGO 版；沒有無 LOGO 版的只留橫版（不再方／橫兩版都出現） */
        var next = variant === 'none' ? (pair.none ? currentVariant === 'none' : (pair.horizontal ? currentVariant === 'horizontal' : true)) :
          (variant === 'all' ? currentVariant !== 'none' : currentVariant === variant);
        if (checked[layout.id] !== next) { checked[layout.id] = next; changed = true; }
        userTouched[layout.id] = true;
      });
    });
    if (changed) { myRenderChecks(); if (typeof window.renderPreviews === 'function') window.renderPreviews(); }
    return changed;
  };

  function hook() {
    window.renderChecks = myRenderChecks;
    window.checkAll = myCheckAll;
    window.onCheck = myOnCheck;
    var orig = window.renderPreviews;
    if (typeof orig === 'function' && !orig._lvWrapped) {
      var wrapped = function () { paintEmptyText(); syncChecked(planForLevel()); return orig.apply(this, arguments); };
      wrapped._lvWrapped = true;
      window.renderPreviews = wrapped;
    }
    /* 自動勾選（無 LOGO 版、LOGO 方／橫版）走 setLayoutChecks；工單沒列到的版位不讓它自動勾回來。 */
    var origSet = window.setLayoutChecks;
    if (typeof origSet === 'function' && !origSet._lvWrapped) {
      var wrappedSet = function (nextById) {
        var byId = {}, next = {};
        (typeof window.loadLayouts === 'function' ? window.loadLayouts() : []).forEach(function (l) { byId[String(l.id)] = l; });
        Object.keys(nextById || {}).forEach(function (id) {
          if (nextById[id] && byId[String(id)] && workorderBlocksAutoCheck(byId[String(id)])) return;
          next[id] = nextById[id];
        });
        return origSet.call(this, next);
      };
      wrappedSet._lvWrapped = true;
      window.setLayoutChecks = wrappedSet;
    }
  }

  function workorderResourceListed(r) {
    if (r && String(r.check || '') === '未選') return false;
    var count = r && r.count;
    if (count === '' || count == null) return true;
    var n = Number(count);
    return !isFinite(n) || n > 0;
  }
  /* 勾選結果回報給 BODA（顯示在「匯入工單」頁 STEP 1 下方）。 */
  function reportWorkorderPlacement(info) {
    if (!window.parent || window.parent === window) return;
    var checked = window.checked || {};
    var names = (planForLevel().rows || []).filter(function (r) {
      return r.layout && checked[r.layout.id];
    }).map(function (r) { return r.layout.name; });
    try {
      window.parent.postMessage({
        type: 'wo-workorder-exposure-spec-result', importId: info.importId || '', replay: !!info.replay,
        checked: names, listed: info.listed || [], unmatched: info.unmatched || [],
        skipped: info.skipped || [], noLayout: info.noLayout || []
      }, '*');
    } catch (e) {}
  }
  /* 新版工單（工單總覽「版位」欄，BODA 送 exhaustive）：列出的就是這次要做的曝光資源，
     有列到的勾選、沒列到的取消勾選；名字模糊比對成版位類別。
     同一次匯入重送（曝光資源晚開、iframe 重載）只補回清單，不覆蓋之後的手動調整。 */
  function applyWorkorderPlacementList(spec) {
    var importId = String(spec.importId || '');
    var slots = {}, listed = [], unmatched = [], skipped = [];
    var slotOrder = workorderSlotOrder(spec.resources);
    spec.resources.forEach(function (r) {
      var name = String(r && r.key || '').replace(/\s+/g, ' ').trim();
      if (!name) return;
      var found = workorderSlotsOfName(name);
      if (!found.length) { unmatched.push(name); return; }
      if (!workorderResourceListed(r)) { skipped.push(name); return; }
      listed.push(name);
      found.forEach(function (slot) {
        if (!slots[slot]) slots[slot] = [];
        if (slots[slot].indexOf(name) === -1) slots[slot].push(name);
      });
    });
    var importTime = workorderImportTime(importId);
    var replay = !!(importId && workorderPlacement && workorderPlacement.importId === importId) ||
      !!(restoreAuthorityAt && importTime && importTime <= restoreAuthorityAt);
    writeWorkorderPlacement({ importId: importId, slots: slots, order: slotOrder });
    /* 新匯入的工單比之前還原的暫存新：舊暫存的追加家族不要再被接回來。 */
    if (!replay) restoredChecked = {};
    var checked = window.checked || (window.checked = {});
    var present = {};
    (planForLevel().rows || []).forEach(function (r) {
      if (!r.layout) return;
      var slot = workorderSlotOfLayout(r.layout);
      var on = workorderListsSlot(slot);
      if (on) present[slot] = true;
      if (replay) return;
      checked[r.layout.id] = on;
      userTouched[r.layout.id] = true;
      workorderAppliedIds[String(r.layout.id)] = on;
    });
    var noLayout = Object.keys(slots).filter(function (slot) { return !present[slot]; })
      .map(function (slot) { return slots[slot][0]; });
    if (!replay) _logoVariantManualOverride = false;
    myRenderChecks();
    paintNote();
    if (typeof window.renderPreviews === 'function') window.renderPreviews();
    /* 工單勾的是整類（例如 ddcard 的方／橫／無 LOGO 版都勾），再依目前的 LOGO 自動挑版本。 */
    var variantSync = null;
    /* 沒放 LOGO 也要挑版本（有「無 LOGO」版用它；沒有的只留橫版），不能只在有 LOGO 時才做 */
    if (!replay && typeof window._bnSyncLogoLayoutSelection === 'function') {
      try { variantSync = window._bnSyncLogoLayoutSelection(); } catch (e) { variantSync = null; }
    }
    if (!replay) { try { document.dispatchEvent(new CustomEvent('bn-state-dirty')); } catch (e) {} }
    Promise.resolve(variantSync).catch(function () {}).then(function () {
      reportWorkorderPlacement({ importId: importId, replay: replay, listed: listed, unmatched: unmatched, skipped: skipped, noLayout: noLayout });
    });
    return true;
  }
  function applyWorkorderExposureSpec(spec) {
    if (!spec) return false;
    if (spec.exhaustive && Array.isArray(spec.resources)) return applyWorkorderPlacementList(spec);
    /* 舊版工單（0918V3 曝光資源矩陣）或沒有版位清單：不使用工單版位清單，只調整有列到的版位。 */
    clearWorkorderPlacement();
    if (!Array.isArray(spec.resources) || !spec.resources.length) { myRenderChecks(); paintNote(); return false; }
    var resources = spec.resources.map(function (r) {
      return {
        key: normKey(String(r && r.key || '')),
        slots: workorderSlotsOfName(r && r.key),
        count: Number(r && r.count) || 0,
        selected: Number(r && r.count) > 0 && String(r && r.check || '') !== '未選'
      };
    }).filter(function (r) { return !!r.key; });
    if (!resources.length) return false;
    var layouts = typeof window.loadLayouts === 'function' ? window.loadLayouts() : [];
    var changed = false;
    layouts.forEach(function (layout) {
      var layoutKey = normKey(String(layout && (layout.file || layout.name) || ''));
      if (!layoutKey) return;
      var slot = workorderSlotOfLayout(layout);
      /* 先比版位類別；名字認不出類別時才退回舊的字串包含比對（避免 AR 被 ddcard、Search_Image 吃掉）。 */
      var hit = resources.filter(function (resource) {
        return slot && resource.slots.indexOf(slot) !== -1;
      })[0] || resources.filter(function (resource) {
        return !resource.slots.length &&
          (layoutKey.indexOf(resource.key) !== -1 || resource.key.indexOf(layoutKey) !== -1);
      })[0];
      if (!hit) return;
      var next = !!hit.selected;
      if (window.checked[layout.id] !== next) { window.checked[layout.id] = next; changed = true; }
      userTouched[layout.id] = true;
    });
    if (changed) {
      myRenderChecks();
      if (typeof window.renderPreviews === 'function') window.renderPreviews();
    }
    return changed;
  }
  window._bnApplyWorkorderExposureSpec = applyWorkorderExposureSpec;

  /* 外層 BODA 可能在本外掛完成載入前就送出工單勾選規則；
     先套用一次，並在版位詳情表載入完成後再補套用，確保 layout 清單已就緒。 */
  function applyPendingWorkorderExposureSpec() {
    var pending = window._bnPendingWorkorderExposureSpec;
    if (!pending) return;
    delete window._bnPendingWorkorderExposureSpec;
    applyWorkorderExposureSpec(pending);
  }

  /* ── 全體商品影子顏色 ────────────────────────────────────────
     shopee 的影子是烘進每件商品 PNG，原本顏色藏在單品「影子」視窗裡；
     這裡把顏色提升成曝光資源左欄的全域設定。套色只更新商品影像內容，
     不 remove/add 商品，因此既有位置、大小、裁切、旋轉與前後順序都保留。

     空值＝依背景自動；HEX＝固定色。固定色存在同源本機暫存（BnStore），父層 BODA
     的背景同步會尊重它，不會在下一次換底時又把手動色蓋掉。 */
  var BODA_GLOBAL_SHADOW_COLOR_KEY = 'bn_global_product_shadow_color_v1';
  var bodaGlobalShadowBusy = false;

  function normalizeBodaShadowColor(value) {
    var color = String(value || '').trim();
    if (/^#[0-9a-f]{3}$/i.test(color)) color = '#' + color.slice(1).split('').map(function (ch) { return ch + ch; }).join('');
    return /^#[0-9a-f]{6}$/i.test(color) ? color.toLowerCase() : '';
  }
  function readBodaShadowColorOverride() {
    try { return normalizeBodaShadowColor(window.BnStore.local.get(BODA_GLOBAL_SHADOW_COLOR_KEY)); }
    catch (e) { return ''; }
  }
  function writeBodaShadowColorOverride(value) {
    var color = normalizeBodaShadowColor(value);
    try {
      if (color) window.BnStore.local.set(BODA_GLOBAL_SHADOW_COLOR_KEY, color);
      else window.BnStore.local.remove(BODA_GLOBAL_SHADOW_COLOR_KEY);
    } catch (e) {}
    return color;
  }
  function getBodaShadowColorSetting() {
    try {
      if (window.parent && window.parent !== window &&
          typeof window.parent._bodaGetExposureShadowColorSetting === 'function') {
        var parentSetting = window.parent._bodaGetExposureShadowColorSetting();
        if (parentSetting && normalizeBodaShadowColor(parentSetting.color)) {
          return {
            manual: normalizeBodaShadowColor(parentSetting.manual),
            color: normalizeBodaShadowColor(parentSetting.color),
            background: normalizeBodaShadowColor(parentSetting.background)
          };
        }
      }
    } catch (e) {}
    var manual = readBodaShadowColorOverride();
    var fallback = normalizeBodaShadowColor(window._bnGroundShadow && window._bnGroundShadow.DEFAULT && window._bnGroundShadow.DEFAULT.color) || '#5a5a5a';
    return { manual: manual, color: manual || fallback, background: '' };
  }
  function setBodaShadowDefaultColor(color) {
    var normalized = normalizeBodaShadowColor(color);
    if (normalized && window._bnGroundShadow && window._bnGroundShadow.DEFAULT) {
      window._bnGroundShadow.DEFAULT.color = normalized;
    }
    return normalized;
  }
  /* 只替換 color；enabled、角度、位移、寬度、長度與旋轉一律沿用單品設定。 */
  function bodaShadowConfigForProduct(product, color, shadowApi) {
    var existing = product && product.meta && product.meta.groundShadow;
    /* 單品手動指定的影子色（colorManual）一律保留，全域／背景自動都不覆蓋。 */
    var manualColor = existing && existing.colorManual ? normalizeBodaShadowColor(existing.color) : '';
    var cfg = Object.assign({}, shadowApi && shadowApi.DEFAULT || {}, existing || {}, {
      color: manualColor || normalizeBodaShadowColor(color) || '#5a5a5a',
      colorManual: !!manualColor
    });
    return shadowApi && typeof shadowApi.normalize === 'function' ? shadowApi.normalize(cfg) : cfg;
  }
  function sendBodaShadowProductInPlace(product) {
    if (!product || !product.id) return false;
    if (typeof window._bnUpdateProductImageInPlace === 'function') {
      return window._bnUpdateProductImageInPlace(product);
    }
    var sent = false;
    document.querySelectorAll('.preview-block iframe').forEach(function (frame) {
      try {
        if (!frame.contentWindow) return;
        frame.contentWindow.postMessage({
          type: 'bn-product-update-image',
          id: product.id,
          src: product.src,
          ratio: product.ratio,
           /* 全域影子換色與背景自動換色相同：只換像素，不重算商品框。 */
           preserveFrame: true,
          keepScale: true,
          rotate: Number(product.meta && product.meta.rotate) || 0,
          productRect: product.meta && product.meta.productRect
        }, '*');
        sent = true;
      } catch (e) {}
    });
    return sent;
  }
  /* 正常情況交給父層既有的序列重製流程；獨立開啟 iframe 時才走這個後備。 */
  function applyBodaShadowColorFallback(color) {
    var shadowApi = window._bnGroundShadow;
    var products = Array.isArray(window._bnProducts) ? window._bnProducts : [];
    color = setBodaShadowDefaultColor(color);
    if (!shadowApi || typeof shadowApi.applyToProduct !== 'function' || !color || !products.length) {
      return Promise.resolve({ color: color || '#5a5a5a', manual: readBodaShadowColorOverride(), changed: false });
    }
    var changed = 0, skipped = 0;
    var job = Promise.resolve();
    products.forEach(function (product) {
      if (!product) return;
      job = job.then(function () {
        var meta = product.meta || {};
        var existing = meta.groundShadow;
        if (existing && existing.colorManual) return; /* 單品手動色不受全域換色影響 */
        var cfg = bodaShadowConfigForProduct(product, color, shadowApi);
        if (existing && existing.enabled === false) {
          product.meta = meta;
          product.meta.groundShadow = cfg;
          changed++;
          return;
        }
        /* 已有烘製影子卻找不到無影子底圖時不可再疊一層；保留畫面並回報略過。 */
        if (existing && !(product.baseSrc || meta.baseSrc)) { skipped++; return; }
        var sourceBase = product.baseSrc || meta.baseSrc || product.src;
        var sourceRotate = Number(meta.rotate) || 0;
        var sourceSignature = JSON.stringify(existing || null);
        var sourceProductRect = meta.productRect ? JSON.parse(JSON.stringify(meta.productRect)) : null;
        var draft = Object.assign({}, product, {
          baseSrc: sourceBase,
          meta: Object.assign({}, meta, {
            groundShadow: existing ? Object.assign({}, existing) : existing
          })
        });
        return shadowApi.applyToProduct(draft, cfg).then(function () {
          var liveMeta = product.meta || {};
          if ((product.baseSrc || liveMeta.baseSrc || product.src) !== sourceBase ||
              (Number(liveMeta.rotate) || 0) !== sourceRotate ||
              JSON.stringify(liveMeta.groundShadow || null) !== sourceSignature) {
            skipped++;
            return;
          }
          product.src = draft.src;
          product.baseSrc = draft.baseSrc;
          product.ratio = draft.ratio;
          product.meta = Object.assign({}, liveMeta, draft.meta || {});
          product.meta.productRect = sourceProductRect;
          return Promise.resolve(sendBodaShadowProductInPlace(product)).then(function () {
            changed++;
          });
        })['catch'](function () { skipped++; });
      });
    });
    return job.then(function () {
      if (typeof window._bnRenderProdList === 'function') window._bnRenderProdList();
      if (changed) {
        try { document.dispatchEvent(new CustomEvent('bn-state-dirty')); } catch (e) {}
      }
      return { color: color, manual: readBodaShadowColorOverride(), changed: !!changed, skipped: skipped };
    });
  }
  function applyBodaGlobalShadowSetting(manualColor) {
    var manual = writeBodaShadowColorOverride(manualColor);
    try {
      if (window.parent && window.parent !== window &&
          typeof window.parent._bodaApplyExposureShadowColorSetting === 'function') {
        return Promise.resolve(window.parent._bodaApplyExposureShadowColorSetting(manual));
      }
    } catch (e) {}
    var setting = getBodaShadowColorSetting();
    return applyBodaShadowColorFallback(manual || setting.color);
  }

  function setBodaShadowToolBusy(busy, message) {
    bodaGlobalShadowBusy = !!busy;
    var tool = document.getElementById('boda-global-shadow-tool');
    if (!tool) return;
    tool.querySelectorAll('input,button').forEach(function (control) {
      if (control.id !== 'boda-global-shadow-mode') control.disabled = !!busy;
    });
    var status = document.getElementById('boda-global-shadow-status');
    if (status && message) status.textContent = message;
    tool.classList.toggle('is-busy', !!busy);
  }
  function refreshBodaShadowTool(info) {
    var setting = info && normalizeBodaShadowColor(info.color) ? {
      manual: normalizeBodaShadowColor(info.manual),
      color: normalizeBodaShadowColor(info.color),
      background: normalizeBodaShadowColor(info.background)
    } : getBodaShadowColorSetting();
    setBodaShadowDefaultColor(setting.color);
    var picker = document.getElementById('boda-global-shadow-picker');
    var hex = document.getElementById('boda-global-shadow-hex');
    var mode = document.getElementById('boda-global-shadow-mode');
    var status = document.getElementById('boda-global-shadow-status');
    if (picker && document.activeElement !== picker) picker.value = setting.color;
    if (hex && document.activeElement !== hex) hex.value = setting.color.toUpperCase();
    if (mode) mode.value = setting.manual ? 'manual' : 'auto';
    if (status && !bodaGlobalShadowBusy) {
      var count = Array.isArray(window._bnProducts) ? window._bnProducts.length : 0;
      status.textContent = setting.manual
        ? '固定色已套用' + (count ? '至 ' + count + ' 件商品' : '；之後新增商品也會沿用') + '，換背景不會覆蓋。'
        : '目前依背景自動' + (setting.background ? '（' + setting.background.toUpperCase() + '）' : '') + '；背景各異時可固定一個全域色。';
    }
    return setting;
  }
  window._bnRefreshGlobalShadowColorTool = refreshBodaShadowTool;

  /* 單品影子視窗的「陰影顏色」欄恢復顯示：未手動時跟隨左側全體設定／背景自動，
     在這裡改色就變成該商品的手動色（colorManual），旁邊「恢復吸背景色」可解除。 */
  function hidePerProductShadowColor() {
    var hint = document.querySelector('#bn-shadow-modal .bn-shadow-hint');
    if (hint && !hint.dataset.bodaGlobalColorNote) {
      hint.dataset.bodaGlobalColorNote = '1';
      hint.textContent += ' 影子顏色未手動指定時，跟隨左側「全體商品影子顏色」或背景自動。';
    }
  }
  function installBodaShadowEditorGuard() {
    var shadowApi = window._bnGroundShadow;
    if (!shadowApi || typeof shadowApi.openEditor !== 'function') return false;
    if (!shadowApi.openEditor.__bodaGlobalColorWrapped) {
      var originalOpen = shadowApi.openEditor;
      var wrappedOpen = function (product, onApplied) {
        if (!product) return originalOpen.apply(shadowApi, arguments);
        var setting = getBodaShadowColorSetting();
        setBodaShadowDefaultColor(setting.color);
        product.meta = product.meta || {};
        var hadShadow = Object.prototype.hasOwnProperty.call(product.meta, 'groundShadow');
        var previousShadow = product.meta.groundShadow;
        /* openEditor 會同步複製設定；呼叫後立刻還原正式資料，按取消不會偷改商品。 */
        product.meta.groundShadow = bodaShadowConfigForProduct(product, setting.color, shadowApi);
        var result;
        try { result = originalOpen.call(shadowApi, product, onApplied); }
        finally {
          if (hadShadow) product.meta.groundShadow = previousShadow;
          else delete product.meta.groundShadow;
        }
        setTimeout(hidePerProductShadowColor, 0);
        return result;
      };
      wrappedOpen.__bodaGlobalColorWrapped = true;
      shadowApi.openEditor = wrappedOpen;
    }
    hidePerProductShadowColor();
    return true;
  }

  function mountBodaGlobalShadowTool() {
    installBodaShadowEditorGuard();
    if (document.getElementById('boda-global-shadow-tool')) return true;
    var list = document.getElementById('bn-prod-list');
    if (!list || !list.parentElement) return false;
    if (!document.getElementById('boda-global-shadow-style')) {
      var style = document.createElement('style');
      style.id = 'boda-global-shadow-style';
      style.textContent = [
        '#boda-global-shadow-tool{margin:7px 0 6px;padding:8px;border:1px solid var(--border,#30363d);border-radius:7px;background:rgba(255,255,255,.025)}',
        '#boda-global-shadow-tool .bgs-title{font-size:11px;font-weight:800;color:var(--text2,#c9d1d9);margin-bottom:6px}',
        '#boda-global-shadow-tool .bgs-row{display:grid;grid-template-columns:34px minmax(74px,1fr) auto;gap:5px;align-items:center}',
        '#boda-global-shadow-tool input[type=color]{width:34px;height:28px;padding:1px;border:1px solid var(--border,#30363d);border-radius:5px;background:transparent;cursor:pointer}',
        '#boda-global-shadow-tool .bgs-hex{min-width:0;width:100%;box-sizing:border-box;padding:5px 6px;border:1px solid var(--border,#30363d);border-radius:5px;background:var(--bg,#0d1117);color:var(--text,#e6edf3);font:11px/1.3 ui-monospace,monospace;text-transform:uppercase}',
        '#boda-global-shadow-tool button{padding:5px 7px;border:1px solid var(--border,#30363d);border-radius:5px;background:var(--bg2,#1c2333);color:var(--text2,#c9d1d9);font-size:10px;cursor:pointer;white-space:nowrap}',
        '#boda-global-shadow-tool button:hover{border-color:var(--accent,#1f6feb);color:var(--accent,#58a6ff)}',
        '#boda-global-shadow-tool .bgs-actions{display:flex;justify-content:flex-end;gap:5px;margin-top:6px}',
        '#boda-global-shadow-tool .bgs-apply{background:var(--accent,#1f6feb);border-color:var(--accent,#1f6feb);color:#fff}',
        '#boda-global-shadow-tool .bgs-status{margin-top:6px;color:var(--text3,#8b949e);font-size:9.5px;line-height:1.45}',
        '#boda-global-shadow-tool.is-busy{opacity:.72}'
      ].join('\n');
      document.head.appendChild(style);
    }
    var tool = document.createElement('div');
    tool.id = 'boda-global-shadow-tool';
    tool.innerHTML = [
      '<div class="bgs-title">全體商品影子顏色</div>',
      '<div class="bgs-row">',
      '  <input id="boda-global-shadow-picker" type="color" aria-label="全體商品影子顏色">',
      '  <input id="boda-global-shadow-hex" class="bgs-hex" type="text" maxlength="7" spellcheck="false" aria-label="影子色碼">',
      '  <button type="button" class="bgs-apply" id="boda-global-shadow-apply">套用全部</button>',
      '</div>',
      '<div class="bgs-actions"><button type="button" id="boda-global-shadow-auto">依背景自動</button></div>',
      '<input id="boda-global-shadow-mode" type="hidden" value="auto">',
      '<div class="bgs-status" id="boda-global-shadow-status">讀取影子設定中…</div>'
    ].join('');
    list.parentElement.insertBefore(tool, list);
    var picker = document.getElementById('boda-global-shadow-picker');
    var hex = document.getElementById('boda-global-shadow-hex');
    var mode = document.getElementById('boda-global-shadow-mode');
    var applyBtn = document.getElementById('boda-global-shadow-apply');
    var autoBtn = document.getElementById('boda-global-shadow-auto');
    function chosenColor() { return normalizeBodaShadowColor(hex.value) || normalizeBodaShadowColor(picker.value); }
    function runSetting(manual) {
      if (bodaGlobalShadowBusy) return;
      if (manual && !chosenColor()) {
        document.getElementById('boda-global-shadow-status').textContent = '請輸入完整的 6 位 HEX 色碼。';
        return;
      }
      if (mode) mode.value = manual ? 'manual' : 'auto';
      setBodaShadowToolBusy(true, manual ? '正在重製全部商品影子…' : '正在恢復依背景自動並重製影子…');
      applyBodaGlobalShadowSetting(manual ? chosenColor() : '').then(function (result) {
        setBodaShadowToolBusy(false);
        refreshBodaShadowTool(result);
      }, function (error) {
        setBodaShadowToolBusy(false, '影子顏色套用失敗，商品與排版已保留。');
        console.warn('[BODA] 全體商品影子顏色套用失敗', error);
      });
    }
    picker.addEventListener('input', function () { hex.value = picker.value.toUpperCase(); });
    hex.addEventListener('input', function () {
      var color = normalizeBodaShadowColor(hex.value);
      if (color) picker.value = color;
    });
    hex.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') { event.preventDefault(); runSetting(true); }
    });
    applyBtn.addEventListener('click', function () { runSetting(true); });
    autoBtn.addEventListener('click', function () { runSetting(false); });
    /* 下載暫存會保存 hidden mode；上傳暫存還原時由這個 change 套回自訂／自動模式。 */
    mode.addEventListener('change', function () {
      var restore = function () { runSetting(mode.value === 'manual'); };
      if (window._bnStateApplying) setTimeout(restore, 120);
      else restore();
    });
    refreshBodaShadowTool();
    return true;
  }
  function hookBodaGlobalShadowTool() {
    [0, 120, 500].forEach(function (delay) { setTimeout(mountBodaGlobalShadowTool, delay); });
    if (window.__bodaGlobalShadowToolObserver) return;
    window.__bodaGlobalShadowToolObserver = new MutationObserver(function () {
      mountBodaGlobalShadowTool();
      hidePerProductShadowColor();
    });
    window.__bodaGlobalShadowToolObserver.observe(document.body, { childList:true, subtree:true });
  }

  /* ── 人物圖片邊界 ────────────────────────────────────────────
     有漸層界線的版型由畫布程式限制人物的位置。
     其他版型的一般人物圖須留在「商品範圍／商品圖範圍」，因為那個
     範圍就是設計稿預留的人物安全區，外面是主標／副標／日期等文字區。

     只限制一般人物1／人物2；代言人照片、簽名檔有自己的文字避讓與連動規則，
     不在這裡重複限制。父頁外掛不修改 shopee Junction，而是在每張版位 iframe
     ready 後掛入同源的邊界守門，拖曳、四角縮放、滾輪、暫存還原與版位連動
     都會經過同一套 clamp。 */
  var BODA_CHARACTER_SELECTOR = [
    '.bn-char-box[data-slot="_bnCharacter"]:not(.bn-endorser-box)',
    '.bn-char-box[data-slot="_bnCharacter2"]:not(.bn-endorser-box)'
  ].join(',');
  var _characterBoundsRequestSeq = 0;

  function clampCharacterRect(rect, zoneWidth, zoneHeight) {
    var zw = Number(zoneWidth), zh = Number(zoneHeight);
    var left = Number(rect && rect.left), top = Number(rect && rect.top);
    var width = Number(rect && rect.width), height = Number(rect && rect.height);
    if(!(zw > 0) || !(zh > 0) || !(width > 0) || !(height > 0)) return null;
    if(!isFinite(left)) left = 0;
    if(!isFinite(top)) top = 0;
    /* 人物比安全區大時先等比例縮小；否則單靠位移永遠不可能完全避開文字區。 */
    var scale = Math.min(1, zw / width, zh / height);
    width *= scale;
    height *= scale;
    left = Math.max(0, Math.min(zw - width, left));
    top = Math.max(0, Math.min(zh - height, top));
    return { left:left, top:top, width:width, height:height };
  }

  function installCharacterBoundsForFrame(frame) {
    var childWindow, childDocument;
    try {
      childWindow = frame && frame.contentWindow;
      childDocument = frame && (frame.contentDocument || (childWindow && childWindow.document));
    } catch (e) { return false; }
    if(!childWindow || !childDocument || !childDocument.documentElement) return false;
    if(childDocument.__bodaCharacterBoundsInstalled) return true;
    childDocument.__bodaCharacterBoundsInstalled = true;

    var lastInteractiveAt = 0;
    var snapshotTimer = 0;
    var observer = null;

    function isManagedCharacter(box) {
      return !!(box && box.matches && box.matches(BODA_CHARACTER_SELECTOR)
        && box.dataset.bnPersonSideLimits !== '1');
    }
    function characterFromEvent(event) {
      var target = event && event.target;
      var box = target && target.closest ? target.closest(BODA_CHARACTER_SELECTOR) : null;
      return isManagedCharacter(box) ? box : null;
    }
    function clampBox(box) {
      if(!isManagedCharacter(box)) return false;
      var zone = box.parentElement;
      if(!zone || !zone.matches || !zone.matches('.商品範圍,.商品圖範圍')) return false;
      var zoneStyle = childWindow.getComputedStyle(zone);
      var zw = parseFloat(zoneStyle.width) || zone.offsetWidth || 0;
      var zh = parseFloat(zoneStyle.height) || zone.offsetHeight || 0;
      var rect = {
        left: parseFloat(box.style.left),
        top: parseFloat(box.style.top),
        width: parseFloat(box.style.width) || box.offsetWidth,
        height: parseFloat(box.style.height) || box.offsetHeight
      };
      var next = clampCharacterRect(rect, zw, zh);
      if(!next) return false;
      var changed = !isFinite(rect.left) || !isFinite(rect.top) ||
        Math.abs(rect.left - next.left) > 0.05 || Math.abs(rect.top - next.top) > 0.05 ||
        Math.abs(rect.width - next.width) > 0.05 || Math.abs(rect.height - next.height) > 0.05;
      if(!changed) return false;
      box.style.left = next.left + 'px';
      box.style.top = next.top + 'px';
      box.style.width = next.width + 'px';
      box.style.height = next.height + 'px';
      box.title = '人物圖片僅能在商品／人物區內移動';
      return true;
    }
    function clampAll() {
      var changed = false;
      Array.prototype.forEach.call(childDocument.querySelectorAll(BODA_CHARACTER_SELECTOR), function (box) {
        if(clampBox(box)) changed = true;
      });
      return changed;
    }
    /* 直接使用 layout-runtime 既有的快照入口回寫座標，避免在外掛複製
       getProductSyncArea 的百分比換算。snapshotOnly 也不會再次觸發方橫連動。 */
    function requestCorrectedSnapshot() {
      clearTimeout(snapshotTimer);
      snapshotTimer = setTimeout(function () {
        try {
          childWindow.postMessage({
            type: 'bn-layout-snapshot-request',
            requestId: 'boda-character-bounds-' + Date.now() + '-' + (++_characterBoundsRequestSeq)
          }, '*');
          document.dispatchEvent(new CustomEvent('bn-state-dirty'));
        } catch (e) {}
      }, 40);
    }

    /* document bubble 會在 layout-runtime 的 box/handle listener 之後執行；同一幀
       內立刻拉回，瀏覽器還沒繪製就已是合法位置，因此不會閃進文字區。 */
    childDocument.addEventListener('pointermove', function (event) {
      if(!characterFromEvent(event)) return;
      lastInteractiveAt = Date.now();
      clampAll();
    }, false);
    childDocument.addEventListener('pointerup', function (event) {
      if(!characterFromEvent(event)) return;
      lastInteractiveAt = Date.now();
      if(clampAll()) requestCorrectedSnapshot();
    }, false);
    childDocument.addEventListener('pointercancel', function (event) {
      if(!characterFromEvent(event)) return;
      lastInteractiveAt = Date.now();
      if(clampAll()) requestCorrectedSnapshot();
    }, false);
    childDocument.addEventListener('wheel', function (event) {
      if(!characterFromEvent(event)) return;
      lastInteractiveAt = Date.now();
      /* 原本 wheel handler 已先回報一次；若被邊界修正，再用快照覆蓋成正確值。 */
      if(clampAll()) requestCorrectedSnapshot();
    }, false);

    /* 舊暫存、人物新增與方橫版位連動都是程式直接改 inline style，不會經過
       pointer 事件；監看人物框本身的新增／style 變化後同樣拉回安全區。 */
    observer = new childWindow.MutationObserver(function (mutations) {
      var relevant = mutations.some(function (mutation) {
        if(mutation.type === 'attributes') return isManagedCharacter(mutation.target);
        return Array.prototype.some.call(mutation.addedNodes || [], function (node) {
          return node && node.nodeType === 1 &&
            (isManagedCharacter(node) || (node.querySelector && node.querySelector(BODA_CHARACTER_SELECTOR)));
        });
      });
      if(!relevant) return;
      var changed = clampAll();
      if(changed && Date.now() - lastInteractiveAt > 120) requestCorrectedSnapshot();
    });
    observer.observe(childDocument.documentElement, {
      childList: true, subtree: true, attributes: true,
      attributeFilter: ['style', 'class', 'data-slot']
    });
    childDocument.__bodaCharacterBoundsObserver = observer;
    if(clampAll()) requestCorrectedSnapshot();
    return true;
  }

  function installCharacterBoundsForId(id) {
    var frame = id != null ? document.getElementById('iframe-' + id) : null;
    if(frame) installCharacterBoundsForFrame(frame);
  }
  function installCharacterBoundsForAllFrames() {
    document.querySelectorAll('.preview-block iframe').forEach(installCharacterBoundsForFrame);
  }
  function hookCharacterBounds() {
    var originalReady = window._bnOnIframeReady;
    if(typeof originalReady === 'function' && !originalReady.__bodaCharacterBoundsWrapped) {
      var wrappedReady = function (id) {
        var result = originalReady.apply(this, arguments);
        [0, 120, 500].forEach(function (delay) {
          setTimeout(function () { installCharacterBoundsForId(id); }, delay);
        });
        return result;
      };
      wrappedReady.__bodaCharacterBoundsWrapped = true;
      window._bnOnIframeReady = wrappedReady;
    }
    installCharacterBoundsForAllFrames();
    if(!window.__bodaCharacterBoundsFrameObserver) {
      var frameInstallTimer = 0;
      window.__bodaCharacterBoundsFrameObserver = new MutationObserver(function () {
        clearTimeout(frameInstallTimer);
        frameInstallTimer = setTimeout(installCharacterBoundsForAllFrames, 0);
      });
      window.__bodaCharacterBoundsFrameObserver.observe(document.body, { childList:true, subtree:true });
    }
  }

  function boot() {
    var sharedBg = typeof readSharedCanvasBg === 'function' ? readSharedCanvasBg() : null;
    if (sharedBg && typeof applySharedCanvasBg === 'function') applySharedCanvasBg(sharedBg, true);
    hookEndorserTextColorBridge();
    mountSelect();
    hook();
    hookBodaGlobalShadowTool();
    hookCharacterBounds();
    paintNote();
    myRenderChecks();
    loadSheet(function () {
      paintNote();
      myRenderChecks();
      applyPendingWorkorderExposureSpec();
      if (typeof window.renderPreviews === 'function') window.renderPreviews();
      /* 等級規則外掛比主編輯器晚載入時，主編輯器第一次 Logo 判斷已經錯過這個橋接。
         規則就緒後主動補跑一次，確保 LPBN APP／PC 各只留一張。 */
      if (typeof window._bnSyncLogoLayoutSelection === 'function') {
        try { Promise.resolve(window._bnSyncLogoLayoutSelection()).catch(function () {}); } catch (e) {}
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); });
  else setTimeout(boot, 0);
})();
