const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const runtime = fs.readFileSync(path.join(root, 'shopee2/js/layout-runtime.js'), 'utf8');
const config = fs.readFileSync(path.join(root, 'shopee2/html/AR_LOGO.config.css'), 'utf8');
function section(start, end) {
  const from = runtime.indexOf(start);
  const to = runtime.indexOf(end, from + start.length);
  assert.ok(from >= 0 && to > from, `Missing runtime section: ${start}`);
  return runtime.slice(from, to);
}
function rect(image) {
  return Object.fromEntries(['left', 'top', 'width', 'height'].map(key => [key, parseFloat(image.style[key])]));
}
function near(actual, expected) {
  for (const key of Object.keys(expected)) {
    assert.ok(Math.abs(actual[key] - expected[key]) < 0.00001, `${key}: ${actual[key]} != ${expected[key]}`);
  }
}
function fixture() {
  const messages = [];
  const context = vm.createContext({
    Image: class {
      constructor() {
        this.dataset = {};
        this.style = {};
        this.classList = { contains: name => this.className === name };
      }
    },
    fname: 'AR_LOGO',
    _bnSingleLogoTemplate: true,
    _bnCampaignCardTemplate: false,
    getCurrentBnId: () => '7',
    window: { parent: { postMessage(message) { messages.push(JSON.parse(JSON.stringify(message))); } } }
  });
  vm.runInContext([
    section('function bnLogoShownSrc(', 'function bnLogoRoundCss('),
    section('function _bnLogoEditorRect(', 'function _bnApplyLogoEditorPosition('),
    section('function _bnSetArLogoRect(', '/* 其他版位同步過來時套用：'),
    section('function _bnPersistSingleLogoTemplateLayout(', '/* 記住最新的商品可見清單：')
  ].join('\n'), context);
  const zone = {
    style: {}, children: [], listeners: [], clientWidth: 100, clientHeight: 100,
    appendChild(image) { image.parentNode = this; this.children.push(image); },
    querySelector() { return this.children[0] || null; },
    addEventListener(type, listener, options) { this.listeners.push({type, listener, options}); }
  };
  function render(width, height, saved, props = {}) {
    zone.children.forEach(image => { image.parentNode = null; });
    zone.children = [];
    context._bnRenderArLogo(zone, {src: 'test-logo', ...props}, saved);
    const image = zone.children[0];
    image.naturalWidth = width;
    image.naturalHeight = height;
    image.onload();
    return image;
  }
  function wheel(deltaY) {
    const event = {deltaY, prevented: false, stopped: false,
      preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; }};
    zone.listeners.forEach(entry => { if (entry.type === 'wheel') entry.listener(event); });
    return event;
  }
  return {zone, messages, render, wheel};
}

assert.match(config, /\.logo範圍\{[^}]*left:0;top:0;width:100px;height:100px/);
assert.match(runtime, /if\(_bnArLogoTemplate\)\{ _bnRenderArLogo\(zone, logos\[0\], savedLogoLayout\); return; \}/);

for (const [width, height, expected] of [
  [200, 200, {left: 0, top: 0, width: 100, height: 100}],
  [400, 100, {left: -150, top: 0, width: 400, height: 100}],
  [100, 400, {left: 0, top: -150, width: 100, height: 400}]
]) {
  const f = fixture();
  const image = f.render(width, height);
  near(rect(image), expected);
  assert.equal(f.zone.style.overflow, 'hidden');
  assert.equal(image.dataset.manualLayout, '1', 'Capture must preserve the cover geometry');
}

{
  const f = fixture();
  const image = f.render(200, 200, null, {
    contentBox: {x: 50, y: 50, width: 100, height: 100, naturalWidth: 200, naturalHeight: 200}
  });
  near(rect(image), {left: 0, top: 0, width: 100, height: 100});
  const edited = f.render(200, 200, null, {editorPosition: {zoom: 2, offsetX: 0.1, offsetY: 0}});
  near(rect(edited), {left: -40, top: -50, width: 200, height: 200});
}

{
  const f = fixture();
  let image = f.render(200, 200);
  const event = f.wheel(-120);
  assert.ok(event.prevented && event.stopped, 'Wheel must not scroll the surrounding page');
  near(rect(image), {left: -5, top: -5, width: 110, height: 110});
  assert.equal(f.messages.at(-1).type, 'bn-searchicon-logo-layout-update');
  assert.equal(f.messages.at(-1).bnid, '7');
  near(f.messages.at(-1).layout, rect(image));
  image = f.render(200, 200);
  near(rect(image), {left: -5, top: -5, width: 110, height: 110});
  assert.equal(f.zone.listeners.length, 1, 'Rebroadcast must not duplicate wheel listeners');
  assert.equal(f.zone.listeners[0].options.passive, false);
  f.wheel(120);
  near(rect(image), {left: 0, top: 0, width: 100, height: 100});
  for (let i = 0; i < 150; i++) f.wheel(120);
  near(rect(image), {width: 8, height: 8});
  for (let i = 0; i < 150; i++) f.wheel(-120);
  near(rect(image), {width: 1000, height: 1000});
  image = f.render(200, 200, null, {src: 'new-logo'});
  near(rect(image), {left: 0, top: 0, width: 100, height: 100});
}

{
  const f = fixture();
  const saved = {left: -23, top: -8, width: 146, height: 146};
  const image = f.render(200, 200, saved);
  near(rect(image), saved);
  const before = f.messages.length;
  f.wheel(0);
  assert.equal(f.messages.length, before, 'Horizontal-only wheel must not modify the logo');
  const invalid = f.render(200, 200, {left: 0, top: 0, width: Infinity});
  near(rect(invalid), {left: 0, top: 0, width: 100, height: 100});
}

console.log('AR_LOGO: full canvas, cover fit, original image, editor position, wheel zoom, limits, persistence and rebroadcast passed.');
