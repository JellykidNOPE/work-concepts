// Node 24 and an installed Chromium browser are required.
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { readFile, mkdtemp, rm } = require('node:fs/promises');
const { createServer } = require('node:http');
const { tmpdir } = require('node:os');
const { resolve, extname, join, sep } = require('node:path');
const { pathToFileURL } = require('node:url');
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const root = resolve(__dirname, '../../..');
const browser = process.env.ASCENT_BROWSER || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

async function check() {
  const profile = await mkdtemp(join(tmpdir(), 'ascent-browser-'));
  const chrome = spawn(browser, ['--headless=new', '--disable-gpu', '--no-first-run',
    '--no-default-browser-check', '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'],
    { stdio: 'ignore', windowsHide: true });
  chrome.on('error', error => { console.error(error.message); });
  const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://localhost');
      if (url.pathname === '/favicon.ico') return response.writeHead(204).end();
      if (!url.pathname.startsWith('/work-concepts/')) return response.writeHead(404).end();
      const relative = url.pathname.slice('/work-concepts/'.length);
      const file = resolve(root, relative + (url.pathname.endsWith('/') ? 'index.html' : ''));
      if (!file.startsWith(root + sep)) return response.writeHead(404).end();
      const data = await readFile(file);
      response.writeHead(200, { 'Content-Type': (mime[extname(file)] || 'text/plain') + '; charset=utf-8' }).end(data);
    } catch {
      response.writeHead(404).end();
    }
  });
  let socket;
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    let port;
    for (let index = 0; index < 80 && !port; index++) {
      try { port = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split(/\r?\n/)[0]; }
      catch { await wait(100); }
    }
    assert.ok(port, 'Chromium debugging port');
    const pages = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
    socket = new WebSocket(pages.find(page => page.type === 'page').webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, { once: true });
      socket.addEventListener('error', reject, { once: true });
    });
    const pending = new Map();
    const errors = [];
    let id = 0;
    socket.addEventListener('message', message => {
      const data = JSON.parse(message.data);
      if (data.id) {
        const handler = pending.get(data.id);
        pending.delete(data.id);
        if (data.error) handler.reject(new Error(data.error.message));
        else handler.resolve(data.result);
      }
      if (data.method === 'Runtime.exceptionThrown') errors.push(data.params.exceptionDetails.text);
      if (data.method === 'Runtime.consoleAPICalled' && data.params.type === 'error') errors.push(data.params.args);
      if (data.method === 'Network.responseReceived' && data.params.response.status >= 400) errors.push(data.params.response.url);
    });
    const cdp = (method, params = {}) => new Promise((resolve, reject) => {
      pending.set(++id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
    const run = async expression => {
      const result = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || expression);
      return result.result.value;
    };
    const viewport = (width, height, mobile = false) => cdp('Emulation.setDeviceMetricsOverride',
      { width, height, deviceScaleFactor: 1, mobile });
    const checkPage = async selector => {
      for (let index = 0; index < 40; index++) {
        if (await run('Boolean(document.querySelector(' + JSON.stringify(selector) + ')?.checkVisibility())')) return;
        await wait(50);
      }
      assert.fail('Could not find visible ' + selector);
    };
    const click = selector => run('document.querySelector(' + JSON.stringify(selector) + ').click()');
    const fill = (selector, value) => run(`(() => { const field=document.querySelector(${JSON.stringify(selector)});
      field.value=${JSON.stringify(value)}; field.dispatchEvent(new Event('input',{bubbles:true})); })()`);
    const navigate = url => cdp('Page.navigate', { url });
    const location = 'http://127.0.0.1:' + server.address().port + '/work-concepts/';
    await cdp('Page.enable');
    await cdp('Runtime.enable');
    await cdp('Network.enable');
    await viewport(1920, 1080);
    await navigate(location);
    await checkPage('.cta');
    await click('.cta');
    await checkPage('.hero h1');
    await click('.hero .primary');
    await checkPage('#demo .payment-range');
    const readPayment = () => run('document.querySelector("#demo .payment-amount").value');
    assert.equal(await readPayment(), '500.00');
    for (const [peak, amount] of [['base', '35.00'], ['ridge', '1000.00'], ['summit', '1100.00']]) {
      await click('#demo .' + peak);
      assert.equal(await readPayment(), amount);
    }
    await fill('#demo .payment-range', '0');
    assert.equal(await readPayment(), '0.00');
    await fill('#demo .payment-amount', '525.12');
    assert.equal(await run('document.querySelector("#demo .payment-range").value'), '525.12');
    assert.equal(await run('document.querySelector("#demo .estimate strong").textContent'), '$8.19');
    const keyboard = async (selector, key) => {
      await run('document.querySelector(' + JSON.stringify(selector) + ').focus()');
      await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key, code: key });
      await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key });
    };
    await keyboard('#demo .trail-input', 'Home');
    assert.equal(await readPayment(), '0.00');
    await keyboard('#demo .trail-input', 'End');
    assert.equal(await readPayment(), '1100.00');
    const bounds = () => run('JSON.stringify(document.querySelector("#demo .landscape").getBoundingClientRect())').then(JSON.parse);
    const point = (bounds, x, y) => ({ x: bounds.left + bounds.width * x / 720, y: bounds.top + bounds.height * y / 348 });
    await run('document.querySelector("#demo .landscape").scrollIntoView({block:"center"})');
    await wait(100);
    let rect = await bounds();
    const mouse = (type, coords, buttons) => cdp('Input.dispatchMouseEvent',
      { type, ...coords, button: type === 'mouseMoved' ? 'none' : 'left', buttons, clickCount: 1 });
    await mouse('mousePressed', point(rect, 133, 278), 1);
    await mouse('mouseMoved', point(rect, 638, 102), 1);
    await mouse('mouseReleased', point(rect, 638, 102), 0);
    assert.ok(Number(await readPayment()) > 1090, JSON.stringify({ payment: await readPayment(), rect }));
    await click('#demo [data-payment="review"]');
    await checkPage('dialog[open]');
    await click('dialog button[type=button]');
    assert.equal(await run('document.querySelector("dialog").open'), false);
    await click('#demo [data-payment="review"]');
    await click('dialog .primary');
    assert.match(await run('document.querySelector("dialog h2").textContent'), /completed/);
    await click('dialog .primary');
    await click('#demo [data-payment="schedule"]');
    await checkPage('dialog input[type=date]');
    await click('dialog .primary');
    assert.match(await run('document.querySelector("dialog h2").textContent'), /scheduled/);
    await click('dialog .primary');
    await click('nav a[href="#scenarios"]');
    await checkPage('#scenario-form');
    await fill('#scenario-form [name=statement]', '5000');
    await click('#scenario-form button[value=demo]');
    assert.match(await run('document.querySelector("#scenario-error").textContent'), /statement balance/);
    await click('#presets button:nth-child(2)');
    await click('#scenario-form button[value=presentation]');
    await checkPage('#present-device .payment-amount');
    assert.equal(await run('document.querySelector("#present-device .member-scenario").textContent'), 'Higher Balance');
    await click('[data-quick=statement]');
    assert.equal(await run('document.querySelector("#leader-interest").textContent'), '$0.00');
    assert.equal(await run('document.querySelector("#present-device .payment-amount").value'), '5000.00');
    await click('#presentation [data-reset]');
    assert.equal(await run('document.querySelector("#leader-payment").textContent'), '$500.00');
    await click('#toggle-nav');
    assert.equal(await run('document.querySelector("#site-header").hidden'), true);
    await click('#toggle-nav');
    const clickFullscreen = async () => {
      const box = JSON.parse(await run('JSON.stringify(document.querySelector("#fullscreen").getBoundingClientRect())'));
      const coords = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      await mouse('mousePressed', coords, 1);
      await mouse('mouseReleased', coords, 0);
    };
    await clickFullscreen();
    await wait(300);
    const nativeFullscreen = await run('Boolean(document.fullscreenElement)');
    if (!nativeFullscreen) assert.equal(await run('document.body.classList.contains("viewport-presentation")'), true);
    await clickFullscreen();
    await wait(300);
    assert.equal(await run('Boolean(document.fullscreenElement) || document.body.classList.contains("viewport-presentation")'), false);
    console.log(nativeFullscreen ? 'Browser entered native fullscreen.' : 'Browser verified the expanded-view fallback.');
    assert.equal(await run('document.documentElement.scrollHeight <= innerHeight'), true);
    await viewport(768, 1024);
    assert.equal(await run('document.documentElement.scrollWidth <= innerWidth'), true);
    await viewport(390, 844, true);
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
    await click('nav a[href="#demo"]');
    await checkPage('#demo .trail-input');
    assert.equal(await run('document.documentElement.scrollWidth <= innerWidth'), true);
    await run('document.querySelector("#demo .landscape").scrollIntoView({block:"center"})');
    await wait(100);
    rect = await bounds();
    const touch = (type, coords) => cdp('Input.dispatchTouchEvent', {
      type, touchPoints: coords ? [coords] : []
    });
    await touch('touchStart', point(rect, 133, 278));
    await wait(80);
    await touch('touchMove', point(rect, 398, 174));
    await wait(80);
    await touch('touchEnd');
    assert.ok(Number(await readPayment()) > 800 && Number(await readPayment()) < 1000, JSON.stringify({ payment: await readPayment(), rect, errors }));
    // Milestone labels must stay inside the artwork and clear the marker dots.
    for (const width of [390, 320, 768, 1920]) {
      await viewport(width, 900, width < 400);
      await wait(60);
      const layout = await run(`(() => {
        const plot = document.querySelector('#demo .landscape').getBoundingClientRect();
        const milestones = [...document.querySelectorAll('#demo .peak')].map(peak => {
          const label = peak.getBoundingClientRect();
          const styles = getComputedStyle(peak);
          const markerY = plot.top + plot.height * parseFloat(styles.getPropertyValue('--point-y')) / 100;
          return {
            within: label.left >= plot.left - 1 && label.right <= plot.right + 1 && label.top >= plot.top - 1,
            gap: Math.round(markerY - label.bottom),
            top: label.top, bottom: label.bottom, left: label.left, right: label.right
          };
        });
        const overlap = milestones.some((label, index) => milestones.slice(index + 1).some(other =>
          label.left < other.right && label.right > other.left && label.top < other.bottom && label.bottom > other.top));
        return { milestones, overlap };
      })()`);
      assert.equal(layout.overlap, false, JSON.stringify({ width, layout }));
      assert.ok(layout.milestones.every(label => label.within && label.gap >= 9), JSON.stringify({ width, layout }));
    }
    await click('.back');
    await checkPage('.cta');
    await navigate(pathToFileURL(resolve(__dirname, '../offline.html')).href + '#presentation');
    await checkPage('#present-device .payment-range');
    await click('[data-quick=current]');
    assert.equal(await run('document.querySelector("#leader-payment").textContent'), '$1,100.00');
    assert.deepEqual(errors, []);
    console.log('Browser checks passed in Edge at 1920×1080, 768×1024 and 390×844.');
  } finally {
    if (socket) socket.close();
    server.close();
    chrome.kill();
    await wait(250);
    await rm(profile, { recursive: true, force: true, maxRetries: 3 }).catch(() => {});
  }
}

check().catch(error => { console.error(error); process.exitCode = 1; });
