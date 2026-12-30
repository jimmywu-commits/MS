/*
 * 吸底等級預設。
 *
 * 主工具只需傳入目前等級；工單生成器吸底與主選單吸底會走同一條規則：
 * - 名稱含 BOD → BOD LOGO、紅色反白。
 * - 名稱含 MDD → MDD LOGO、紅色反白。
 * - 其餘所有等級 → #U4e3b#U6703#U5834.png、橘色反白。
 * 第一顆下方文字均預設為「主會場」。
 *
 * LOGO 正式素材位置：bottom/img/BOD LOGO.PNG、bottom/img/MDD LOGO.PNG。
 * 日後以正式 PNG 覆蓋同名檔案，再執行 bottom/tools/build-icon-manifest.js 即可。
 */
(function () {
  var PRESETS = {
    /* 第 1 顆文案固定「主會場」；圖示：BOD 預設今日旗艦店、MDD 預設品牌旗艦，兩者都可改成「房子」；其他等級只能是房子。 */
    default: { iconId: 'u4e3bu6703u5834', label: '主會場', accentColor: 'orange', type: 'icon', allowed: ['u4e3bu6703u5834'] },
    bod: { iconId: 'bod-logo', label: '主會場', accentColor: 'red', type: 'logo', allowed: ['bod-logo', 'u4e3bu6703u5834'] },
    mdd: { iconId: 'mdd-logo', label: '主會場', accentColor: 'red', type: 'logo', allowed: ['mdd-logo', 'u4e3bu6703u5834'] }
  };

  function presetForLevel(levelId) {
    var id = String(levelId || '').toLowerCase();
    if (id.indexOf('bod') !== -1) return PRESETS.bod;
    if (id.indexOf('mdd') !== -1) return PRESETS.mdd;
    return PRESETS.default;
  }

  function hasIcon(library, id) {
    return (library || []).some(function (item) { return item && item.id === id; });
  }

  /* 目前等級：reducer 依此判斷第 1 顆可用的圖示（沒設定過就不限制 BOD／MDD／房子三種） */
  var currentLevelId = null;
  function setLevel(levelId) { if (levelId) currentLevelId = String(levelId); }
  function firstSlotRule() {
    if (!currentLevelId) return { allowed: { 'bod-logo': true, 'mdd-logo': true, u4e3bu6703u5834: true }, defaultId: 'u4e3bu6703u5834', known: false };
    var preset = presetForLevel(currentLevelId);
    var allowed = {};
    preset.allowed.forEach(function (id) { allowed[id] = true; });
    return { allowed: allowed, defaultId: preset.iconId, known: true };
  }

  function applyLevel(levelId) {
    setLevel(levelId);
    if (!window.store || !window.Actions) return false;
    var state = window.store.getState();
    var preset = presetForLevel(levelId);
    if (!hasIcon(state.library, preset.iconId)) return false;

    var changed = false;
    var banners = state.banners.map(function (banner) {
      var slots = banner.slots;
      var bannerChanged = banner.accentColor !== preset.accentColor;

      if (slots[0]) {
        var first = slots[0];
        /* 已經是「房子」就保留（使用者可改）；其餘一律回到今日旗艦店 */
        var keepHouse = preset.allowed.indexOf(first.iconId) !== -1;
        var useIconId = keepHouse ? first.iconId : preset.iconId;
        var useType = keepHouse ? (first.type || (first.iconId === preset.iconId ? preset.type : 'icon')) : preset.type;
        if (first.iconId !== useIconId || first.iconText !== null || first.type !== useType || first.text !== preset.label) {
          slots = banner.slots.slice();
          slots[0] = Object.assign({}, first, {
            iconId: useIconId,
            iconText: null,
            type: useType,
            text: preset.label
          });
          bannerChanged = true;
        }
      }

      if (!bannerChanged) return banner;
      changed = true;
      return Object.assign({}, banner, { accentColor: preset.accentColor, slots: slots });
    });

    if (!changed) return false;
    window.store.beginBatch();
    window.store.dispatch(window.Actions.setBanners(banners, state.activeBannerIndex));
    window.store.endBatch();
    return true;
  }

  window.BottomLevelPreset = { applyLevel: applyLevel, presetForLevel: presetForLevel, setLevel: setLevel, firstSlotRule: firstSlotRule };
})();
