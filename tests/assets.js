/* The files in assets/ may be missing, late, or still on their way when the
   reader acts. In each case a place must come up, and the last choice made
   must be the place that is shown.

     node assets.js */
'use strict';
var lib = require('./lib');
lib.parse('node assets.js', [], []);

var NOISE = /GPU stall|GroupMarkerNotSet|Automatic fallback|Failed to load resource/;
var LIMIT = 90000;

function gone() { return document.getElementById('curtain').classList.contains('gone'); }
/* the place is up, and settled: nothing under way, nothing waiting */
function isUp(want) { return window.__App.P && document.getElementById('curtain').classList.contains('gone') && !window.__App.waiting && window.__App.P.base === want; }

var CASES = {
  'no files: the drawn version comes up': {
    serve: { noAssets: true },
    run: async function (page) {
      await page.waitForFunction(gone, null, { timeout: LIMIT });
      return (await page.evaluate(function () { return window.__App.photo; })) === null || 'a photograph is in use with no files';
    }
  },
  'files: the photographed sky is used': {
    serve: {},
    run: async function (page) {
      await page.waitForFunction(gone, null, { timeout: LIMIT });
      return (await page.evaluate(function () { return !!window.__App.photo; })) || 'the photograph was not used';
    }
  },
  'sound: the recordings of the place play, evenly, and the made-up sound gives way': {
    serve: {},
    run: async function (page) {
      await page.waitForFunction(gone, null, { timeout: LIMIT });
      await page.click('#bSound', { force: true });
      await page.waitForFunction(function () { return window.__App.sound.recorded; }, null, { timeout: 20000 });
      return page.evaluate(async function () {
        var S = window.__App.sound, an = S.ctx.createAnalyser(), d = new Float32Array(16384), top = 0, sum = 0;
        an.fftSize = 16384; S.master.connect(an);
        await new Promise(function (r) { setTimeout(r, 5000); });
        for (var i = 0; i < 8; i++) {
          an.getFloatTimeDomainData(d);
          for (var v of d) { sum += v * v; top = Math.max(top, Math.abs(v)); }
          await new Promise(function (r) { setTimeout(r, 400); });
        }
        var rms = Math.sqrt(sum / d.length / 8);
        if (S.syn.gain.value > 0.2) return 'the made-up sound is still up';
        return (rms > 0.002 && top < 1) || 'level ' + rms.toFixed(4) + ', peak ' + top.toFixed(2);
      });
    }
  },
  'slow files: keys and choices while loading are safe, and a pasted seed is kept': {
    serve: { slowAssets: 2500 },
    run: async function (page) {
      for (var k of ['c', 'r', 'Escape']) await page.keyboard.press(k);
      await page.mouse.move(100, 100); await page.mouse.move(120, 110);
      if (await page.evaluate(function () { return !window.__App.wired && document.getElementById('hud').classList.contains('awake'); })) return 'the bar is up before its buttons work';
      await page.waitForFunction(gone, null, { timeout: LIMIT });
      var menu = await page.evaluate(function () { return document.getElementById('selBiome').value; });
      if (menu !== 'desert') return 'the choose panel does not show the link\'s landscape, but "' + menu + '"';
      await page.evaluate(function () {
        document.getElementById('bNew').click();
        document.getElementById('bPaste').click();
        document.getElementById('pasteIn').value = '1234abcd';
        document.getElementById('pasteGo').click();
      });
      await page.waitForFunction(isUp, '1234abcd', { timeout: LIMIT });
      return true;
    }
  }
};

(async function () {
  var browser = await lib.launch(), bad = 0;
  await Promise.all(Object.keys(CASES).map(async function (name) {
    var c = CASES[name], srv = await lib.serve(Object.assign({ expose: true }, c.serve)), errs = [], got;
    var page = await browser.newPage({ viewport: { width: 480, height: 320 } });
    page.on('pageerror', function (e) { errs.push(e.message); });
    page.on('console', function (m) { if (/error|warning/.test(m.type()) && !NOISE.test(m.text())) errs.push(m.text().slice(0, 300)); });
    try {
      await page.goto(srv.url('?seed=' + encodeURIComponent('8badf00d@b=desert,t=golden,w=fair')), { waitUntil: 'domcontentloaded' });
      got = await c.run(page);
    } catch (e) { got = e.message.split('\n')[0]; }
    if (got === true && errs.length) got = errs.join(' | ');
    if (got !== true) bad++;
    console.log((got === true ? 'ok   ' : 'FAIL ') + name + (got === true ? '' : ': ' + got));
    await page.close(); srv.close();
  }));
  await browser.close();
  console.log('assets: ' + (Object.keys(CASES).length - bad) + '/' + Object.keys(CASES).length + ' good');
  process.exit(bad ? 1 : 0);
})();
