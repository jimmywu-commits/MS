const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const host = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const editor = fs.readFileSync(path.join(root, 'shopee2/js/bn-editor-plugin.js'), 'utf8');
const level = fs.readFileSync(path.join(root, 'jbp/js/boda-level-plugin.js'), 'utf8');

function section(source, start, end) {
  const from = source.indexOf(start);
  const to = source.indexOf(end, from + start.length);
  assert.ok(from >= 0 && to > from, `找不到測試程式區段：${start}`);
  return source.slice(from, to);
}

async function testShadowDispatch() {
  const product = {
    id: 'test-product', src: 'baked-shadow', baseSrc: 'original-product', ratio: 1,
    meta: { rotate: 27, productRect: { x: 10, y: 0, w: 50, h: 100 } }
  };
  const frames = ['HBN_橫式LOGO', 'Campaign_Card', '首頁LOGO牆', 'SearchICON_PRODUCT'].map(name => ({
    name,
    messages: [],
    getAttribute() { return `html/${encodeURIComponent(name)}.html?bnhash=SearchICON_PRODUCT`; },
    closest() { return { querySelector() { return { textContent: name }; } }; },
    contentWindow: null
  }));
  frames.forEach(frame => {
    frame.contentWindow = { postMessage(message) { frame.messages.push(message); } };
  });
  let variantsBuilt = 0;
  const context = vm.createContext({
    console,
    document: { querySelectorAll() { return frames; } },
    window: {
      _bnProducts: [product],
      _bnGroundShadow: {
        async applyToProduct(draft, config) {
          assert.equal(config.enabled, false);
          assert.equal(draft.meta.rotate, 0);
          variantsBuilt++;
          await new Promise(resolve => setImmediate(resolve));
          draft.src = 'plain-product';
          draft.ratio = 0.5;
          draft.meta.productRect = { x: 0, y: 0, w: 50, h: 100 };
        }
      }
    }
  });
  vm.runInContext(section(editor, 'var _bnNoShadowVariantCache', 'function broadcast(msg)'), context);
  assert.match(editor, /window\._bnUpdateProductImageInPlace\s*=\s*updateProductImageInPlace/);
  context.window._bnUpdateProductImageInPlace = context.updateProductImageInPlace;
  vm.runInContext(section(host, 'function updateExposureProductImageInPlace(', 'function applyExposureShadowBackgroundOnce('), context);
  vm.runInContext(section(level, 'function sendBodaShadowProductInPlace(', 'function applyBodaShadowColorFallback('), context);

  assert.equal(await context.updateExposureProductImageInPlace(context.window, product), true);
  assert.equal(await context.sendBodaShadowProductInPlace(product), true);
  assert.equal(await context.updateProductImageInPlace(null), false);
  assert.equal(variantsBuilt, 1, '相同商品的無影版本應共用快取，且完成更新後才回傳');
  frames.forEach(frame => {
    assert.equal(frame.messages.length, 2, `${frame.name} 必須收到父頁與後備入口的更新`);
    frame.messages.forEach(message => {
      assert.equal(message.type, 'bn-product-update-image', '不可移除／重建商品');
      assert.equal(message.preserveFrame, true, '必須保留使用者的商品框');
      assert.equal(message.keepScale, true);
      if (frame.name.startsWith('HBN')) {
        assert.equal(message.src, 'baked-shadow', '一般版型維持帶陰影商品');
        assert.equal(message.rotate, 27, '一般版型維持旋轉角度');
      } else {
        assert.equal(message.src, 'plain-product', `${frame.name} 不可被父頁換回帶影子圖片`);
        assert.equal(message.rotate, 0);
        assert.equal(message.shadowFree, true);
      }
    });
  });
}

async function testEndorserReset() {
  const slots = ['_bnEndorserPhoto', '_bnEndorserPhoto2', '_bnEndorserSign', '_bnEndorserSign2'];
  const noteInput = { value: '手動小字' };
  const messages = [];
  let renders = 0, dirty = 0;
  const context = vm.createContext({
    console,
    window: { _bnProducts: [], _bnLogos: [], _bnEndorserClassifyMethod: 'name' },
    document: { getElementById(id) { return id === 'bn-endorser-note-inp' ? noteInput : null; } },
    ENDORSER_SLOTS: slots,
    _endorserRotateJobs: {},
    _endorserResetSeq: 0,
    _bnWorkorderAssetApplySeq: 0,
    _bnWorkorderAssetSignature: '',
    normalizeEndorserNoteText(text) { return text; },
    renderEndorserUI() { renders++; },
    broadcast(message) { messages.push(message); },
    broadcastCharacterVisibility() { messages.push({ type: 'visibility' }); },
    markStateDirty() { dirty++; },
    isEndorserPhotoSlot(slot) { return slot.includes('Photo'); },
    async buildWorkorderEndorserSlots() { throw new Error('清除或同一工單重送不應重新讀取圖片'); }
  });
  const snippets = [
    section(editor, 'function hasEndorserImage()', 'function getEndorserImageCount()'),
    section(editor, 'function endorserNoteState()', 'function endorserAlphaTrim('),
    section(editor, 'function endorserItemsSignature(', 'function buildWorkorderEndorserSlots('),
    section(editor, 'var _bnWorkorderHashCache', 'function workorderAssetRatio('),
    section(editor, 'function applyBodaWorkorderAssets(', 'function broadcastZOrder('),
    section(editor, 'window._bnApplyWorkorderAssets = function(', 'window._bnRebroadcastProducts = function(')
  ];
  snippets.forEach(code => vm.runInContext(code, context));
  slots.forEach(slot => { context.window[slot] = { id: slot, src: 'data:image/png;base64,test', layouts: {} }; });
  context.window._bnEndorserNote = { text: '手動小字', color: '#123456', layouts: { test: { x: 0.5 } }, woNote: '工單小字' };

  for (const payload of [
    { endorsers: [], endorserNote: '' },
    { replaceEndorser: true },
    { replaceEndorser: true, endorsers: [{ src: 'not-an-image' }] }
  ]) {
    assert.equal(await context.window._bnApplyWorkorderAssets(payload), false);
    slots.forEach(slot => assert.ok(context.window[slot], '缺少或尚未解析的素材不可清掉手動上傳'));
    assert.equal(context.window._bnEndorserNote.text, '手動小字');
  }
  const sameAssets = [{ name: 'photo.png', src: 'data:image/png;base64,source' }];
  context.window._bnEndorserNote.woSig = context.endorserItemsSignature(sameAssets);
  assert.equal(await context.window._bnApplyWorkorderAssets({
    replaceEndorser: true, endorsers: sameAssets, endorserNote: '工單小字'
  }), false, '同一工單重送仍須保留手動編輯與第二組素材');
  assert.equal(context.window._bnEndorserNote.text, '手動小字');

  const clearPayload = { replaceEndorser: true, endorsers: [], endorserNote: '' };
  assert.equal(await context.window._bnApplyWorkorderAssets(clearPayload), true);
  slots.forEach(slot => {
    assert.equal(context.window[slot], null, `${slot} 必須清空`);
    assert.equal(context._endorserRotateJobs[slot], 1, '清除時必須作廢舊旋轉工作');
  });
  assert.deepEqual(JSON.parse(JSON.stringify(context.window._bnEndorserNote)), { text: '', color: '', layouts: {} });
  assert.equal(context.window._bnEndorserClassifyMethod, '');
  assert.equal(noteInput.value, '', '即使小字欄有焦點，也必須清空顯示');
  assert.equal(renders, 1);
  assert.equal(dirty, 1);
  assert.deepEqual(messages.filter(message => message.type === 'bn-endorser-remove').map(message => message.slot), slots);
  assert.ok(messages.some(message => message.type === 'bn-endorser-note' && message.text === ''));
  assert.ok(messages.some(message => message.type === 'visibility'), '清除代言人後須恢復商品可見數');

  context.window._bnEndorserPhoto2 = { id: 'new-photo' };
  context.window._bnEndorserNote.text = '只有小字';
  await context.window._bnApplyWorkorderAssets(clearPayload);
  assert.equal(context.window._bnEndorserPhoto2, null, '相同清除訊息不可因簽章相同而漏清新增素材');
  assert.equal(context.window._bnEndorserNote.text, '');
  await context.window._bnApplyWorkorderAssets({ ...clearPayload, endorserNote: '新小字' });
  assert.equal(context.window._bnEndorserNote.text, '新小字', '清圖指令仍可同時帶入新的小字');

  // 上傳尚未完成時重置，舊的 FileReader／圖片載入不得把素材寫回。
  const handlers = {};
  const uploadInput = { files: [{ name: 'pending.png' }], value: '', addEventListener(type, fn) { handlers[type] = fn; } };
  const uploadButton = { addEventListener() {} };
  let finishRead;
  context.document.getElementById = id => ({
    'bn-endorser-note-inp': noteInput,
    'bn-endorser-photo-inp': uploadInput,
    'bn-endorser-photo-btn': uploadButton
  })[id] || null;
  context.firstEmptyEndorserSlot = () => '_bnEndorserPhoto';
  context.readFile = () => new Promise(resolve => { finishRead = resolve; });
  context.makeEndorserSlotFromSrc = async () => ({ id: 'pending-photo' });
  context.BnDialog = { alert(message) { throw new Error(message); } };
  vm.runInContext(section(editor, 'function initEndorserUpload(', '/* ── BODA 工單：'), context);
  context.initEndorserUpload('photo');
  handlers.change.call(uploadInput);
  await context.window._bnApplyWorkorderAssets(clearPayload);
  finishRead('data:image/png;base64,pending');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(context.window._bnEndorserPhoto, null, '重置後舊上傳不得復活');
}

(async () => {
  await testShadowDispatch();
  await testEndorserReset();
  console.log('曝光資源 MS 橋接測試通過：版型專用陰影更新、完整代言人清除、重送保護與上傳競態。');
})().catch(error => { console.error(error); process.exitCode = 1; });
