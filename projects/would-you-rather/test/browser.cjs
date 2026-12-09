// Node 24 and an installed Chromium browser are required.
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { readFile, writeFile, mkdtemp, rm } = require('node:fs/promises');
const { createServer } = require('node:http');
const { tmpdir } = require('node:os');
const { resolve, extname, join, sep } = require('node:path');
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const root = resolve(__dirname, '../../..');
const browser = process.env.WYR_BROWSER || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

async function check() {
  const profile = await mkdtemp(join(tmpdir(), 'wyr-browser-'));
  const chrome = spawn(browser, ['--headless=new', '--disable-gpu', '--no-first-run',
    '--no-default-browser-check', '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'],
    { stdio: 'ignore', windowsHide: true });
  chrome.on('error', error => { console.error(error.message); });
  const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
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
    let dialog;
    const deadline = setTimeout(() => { console.error('Browser test timed out'); chrome.kill(); }, 45000);
    chrome.once('exit', () => clearTimeout(deadline));
    socket.addEventListener('message', message => {
      const data = JSON.parse(message.data);
      if (data.method === 'Page.javascriptDialogOpening') dialog = data.params;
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

    const action = name => '[data-action="' + name + '"]';
    const act = name => click(action(name));
    const read = selector => run('document.querySelector(' + JSON.stringify(selector) + ').textContent');
    const disabled = selector => run('document.querySelector(' + JSON.stringify(selector) + ').disabled');
    const counts = () => run('Array.from(document.querySelectorAll(".counter output"), node => Number(node.value))');
    const game = location + 'projects/would-you-rather/';
    const screenshot = async name => {
      if (!process.env.WYR_SCREENSHOTS) return;
      const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
      await writeFile(join(process.env.WYR_SCREENSHOTS, name + '.png'), Buffer.from(data, 'base64'));
    };
    const fullscreen = async () => {
      await run('document.querySelector(".presenter").open = true');
      await act('full');
      await wait(100);
      assert.ok(await run('Boolean(document.fullscreenElement || document.querySelector(".expanded"))'));
      await act('full');
      await wait(100);
      assert.equal(await run('Boolean(document.fullscreenElement || document.querySelector(".expanded"))'), false);
    };
    const key = value => run('document.activeElement.dispatchEvent(new KeyboardEvent("keydown", {key:' +
      JSON.stringify(value) + ', bubbles:true}))');
    const reveal = async (first = 0, keyboard = false) => {
      if (keyboard) await key(String(first + 1));
      else await click(action('reveal') + '[data-index="' + first + '"]');
      assert.ok(await disabled(action('lock')));
      if (!keyboard && first === 0 && !await run('matchMedia("(prefers-reduced-motion: reduce)").matches')) {
        assert.ok(await run('document.querySelector(".flipper").getAnimations().length > 0'));
      }
      await click(action('reveal') + '[data-index="' + (1 - first) + '"]');
      await checkEnabled(action('plus'));
      assert.ok(await disabled(action('lock')));
    };
    const checkEnabled = async selector => {
      for (let attempt = 0; attempt < 50; attempt++) {
        if (!await disabled(selector)) return;
        await wait(25);
      }
      assert.fail('Control still disabled: ' + selector);
    };
    const vote = (index, side = 'plus') => click(action(side) + '[data-index="' + index + '"]');
    const select = id => run('for (const input of document.querySelectorAll("input[name=deck]")) {' +
      ' if (input.checked !== (input.value === ' + JSON.stringify(id) + ')) input.click(); }');
    const cancelDialog = async (action, accept) => {
      const clicking = act(action);
      for (let attempt = 0; attempt < 40 && !dialog; attempt++) await wait(25);
      assert.ok(dialog, 'Expected confirmation for ' + action);
      dialog = null;
      await cdp('Page.handleJavaScriptDialog', { accept });
      await clicking;
    };
    await cdp('Page.enable');
    await cdp('Runtime.enable');
    await cdp('Network.enable');
    await viewport(1366, 768);
    await navigate(location);
    await checkPage('#training-development .cta');
    assert.ok(await run('document.querySelector("#projects .cta").href.endsWith("/mountain-ascent/")'));
    await screenshot('00-portfolio');
    await click('#training-development .cta');
    await checkPage('.logo-title');
    await screenshot('01-home');
    await act('help');
    assert.equal(await run('document.querySelectorAll("ol li").length'), 6);
    await act('home');
    await act('decks');
    assert.deepEqual(await run('Array.from(document.querySelectorAll(".deck-count"), node => parseInt(node.textContent))'),
      [10, 10, 8, 8, 8, 8, 10]);
    assert.ok(await disabled(action('start')));
    assert.equal(await run('getComputedStyle(document.querySelector(".deck-grid")).gridTemplateColumns.split(" ").length'), 4);
    await select('leadership');
    await screenshot('02-decks');
    await act('home');
    await act('quick');
    assert.match(await read('.progress'), /Leadership & Management/);
    assert.equal(await run('document.querySelectorAll(".front:enabled").length'), 2);
    await screenshot('03-face-down');
    await reveal(0);
    await vote(0, 'minus');
    assert.deepEqual(await counts(), [0, 0]);
    await vote(0);
    await vote(0);
    await vote(0);
    await vote(0);
    await vote(0, 'minus');
    await vote(1);
    await vote(1);
    assert.deepEqual(await counts(), [3, 2]);
    assert.equal(await read('.total'), 'Total votes: 5');
    await fullscreen();
    await screenshot('04-voting');
    const retained = await read('[data-choice="0"] .answer p');
    await key('Enter');
    assert.ok(await run('document.querySelector(".winner").getAnimations().length > 0'));
    await checkPage('.discussion');
    assert.equal(await read('h1'), 'The group has spoken!');
    assert.equal(await read('.winner p'), retained);
    assert.match(await read('.winner .result-metric'), /3 votes.*60%/);
    assert.equal(await run('document.querySelectorAll(".winner .crown").length'), 1);
    assert.match(await read('.runner-up .result-metric'), /2 votes.*40%/);
    await vote(0);
    assert.deepEqual(await counts(), [3, 2]);
    if (process.env.WYR_SCREENSHOTS) await wait(650);
    await screenshot('05-winner');
    await key('Enter');
    assert.deepEqual(await counts(), [0, 0]);
    assert.equal(await read('h1'), 'Would you rather…');
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await reveal(1, true);
    await vote(1);
    await act('lock');
    await checkPage('.discussion');
    assert.match(await read('.winner .result-metric'), /1 vote.*100%/);
    assert.ok(await run('document.querySelector(".winner").classList.contains("green")'));
    await act('next');
    await reveal(0, true);
    await vote(1);
    await vote(0);
    await act('lock');
    await checkPage('.discussion');
    assert.equal(await read('h1'), 'It’s a tie!');
    assert.equal(await run('document.querySelectorAll(".crown").length'), 0);
    assert.equal(await run('Array.from(document.querySelectorAll(".result-metric")).every(node => node.textContent.includes("50%"))'), true);
    await screenshot('06-tie');
    await cancelDialog('restart', false);
    assert.equal(await read('h1'), 'It’s a tie!');
    await cancelDialog('restart', true);
    assert.match(await read('.progress'), /Question 1 of 10/);
    await reveal(0, true);
    await vote(0);
    await cancelDialog('skip', false);
    assert.deepEqual(await counts(), [1, 0]);
    await cancelDialog('skip', true);
    assert.match(await read('.progress'), /Question 2 of 10/);
    await cancelDialog('decks', false);
    assert.match(await read('.progress'), /Question 2 of 10/);
    await cancelDialog('decks', true);
    await select('leadership');
    await click('input[name=deck][value="lightning"]');
    assert.equal(await run('document.querySelectorAll("input[name=deck]:checked").length'), 2);
    assert.ok(await disabled(action('copy')));
    await act('start');
    const mixedHeadings = new Set();
    for (let index = 0; index < 20; index++) {
      mixedHeadings.add(await read('h1'));
      assert.match(await read('.progress'), /of 20/);
      if (index === 0 || index === 1) {
        await reveal(0, true);
        await vote(index);
        await act('lock');
        await checkPage('.discussion');
        if (index === 0) await act('next');
        else {
          await run('document.querySelector(".presenter").open = true');
          await checkPage(action('end'));
          await act('end');
        }
      } else await act('skip');
      if (index === 1) {
        assert.equal(await read('h1'), 'Session Recap');
        assert.equal(await run('document.querySelectorAll(".recap-list li").length'), 2);
        assert.match(await read('.recap-list'), /1 vote · 100% · Winner/);
        await screenshot('11-recap');
        await cdp('Page.setDownloadBehavior', { behavior: 'deny' });
        await run('window.recapFile = null; const capture = URL.createObjectURL; URL.createObjectURL = file => { void file.text().then(text => window.recapFile = text); return capture(file); };');
        await act('save-recap');
        await wait(40);
        assert.match(await run('window.recapFile'), /Would You Rather\? Session Recap/);
        await act('again');
        await act('skip');
        await act('skip');
      }
    }
    assert.equal(mixedHeadings.size, 2);
    await act('decks');
    await select('lightning');
    await act('start');
    const seen = new Set();
    for (let index = 0; index < 10; index++) {
      assert.equal(await read('h1'), 'This or that?');
      seen.add(await read('[data-choice="0"] .answer p'));
      await reveal(index % 2, true);
      await vote(0);
      await act('lock');
      await checkPage('.discussion');
      await act('next');
    }
    assert.equal(seen.size, 10);
    assert.equal(await read('h1'), 'That’s a wrap!');
    assert.match(await read('.completion p'), /10 questions completed/);
    await screenshot('07-complete');
    await act('again');
    assert.match(await read('.progress'), /Question 1 of 10/);
    await cancelDialog('decks', true);
    await select('debate');
    await act('start');
    let context = false;
    for (let index = 0; index < 8; index++) {
      context ||= (await read('.question-context')) === 'If you could only choose one.';
      await act('skip');
    }
    assert.ok(context);
    assert.match(await read('.completion p'), /0 questions completed/);
    await act('decks');
    await act('add');
    await screenshot('08-editor');
    await click('button[type=submit]');
    assert.match(await read('#editor-error'), /Deck name/);
    await fill('input[name=title]', 'Facilitator deck');
    await fill('textarea[name=a]', 'Same choice');
    await fill('textarea[name=b]', 'same choice');
    await click('button[type=submit]');
    assert.match(await read('#editor-error'), /different options/);
    const long = 'Coordinate a detailed team training session '.repeat(5).trim();
    await fill('textarea[name=a]', long);
    await fill('textarea[name=b]', 'Take the group outside');
    await act('add-question');
    await fill('[data-index="1"] textarea[name=a]', 'Take the group outside');
    await fill('[data-index="1"] textarea[name=b]', long);
    await click('button[type=submit]');
    assert.match(await read('#editor-error'), /repeats/);
    await fill('[data-index="1"] textarea[name=b]', 'Stay in the meeting room');
    await click(action('up') + '[data-index="1"]');
    assert.equal(await run('document.querySelector("textarea[name=a]").value'), 'Take the group outside');
    await click(action('remove') + '[data-index="0"]');
    await click('button[type=submit]');
    await checkPage('.custom-tile');
    await act('edit');
    await fill('input[name=title]', 'Renamed deck');
    await cancelDialog('cancel', false);
    await click('button[type=submit]');
    await checkPage('.custom-tile');
    assert.match(await read('.custom-tile strong'), /Renamed deck/);
    await act('copy');
    assert.equal(await run('document.querySelectorAll("fieldset").length'), 1);
    await fill('input[name=title]', 'Local copy');
    await click('button[type=submit]');
    await checkPage('.custom-tile');
    await select('leadership');
    await act('copy');
    assert.equal(await run('document.querySelectorAll("fieldset").length'), 10);
    await click('button[type=submit]');
    await checkPage('.custom-tile');
    assert.equal(await run('document.querySelectorAll(".custom-tile").length'), 3);
    await navigate(game);
    await checkPage('.logo-title');
    await act('decks');
    assert.equal(await run('document.querySelectorAll(".custom-tile").length'), 3);
    await run('window.downloaded = null; const createUrl = URL.createObjectURL; URL.createObjectURL = file => { void file.text().then(text => window.downloaded = text); return createUrl(file); };');
    await cdp('Page.setDownloadBehavior', { behavior: 'deny' });
    await act('export');
    await wait(40);
    assert.equal(await run('JSON.parse(window.downloaded).version'), 1);
    const importText = text => run('(() => {const input = document.querySelector("#import-file"); const transfer = new DataTransfer();' +
      ' transfer.items.add(new File([' + text + '], "deck.json")); input.files = transfer.files; input.dispatchEvent(new Event("change", {bubbles:true}));})()');
    await importText('"{"');
    await wait(40);
    assert.match(await read('#library-notice'), /not valid JSON/);
    await importText('window.downloaded');
    await wait(40);
    assert.equal(await run('document.querySelectorAll(".custom-tile").length'), 4);
    await cancelDialog('delete', true);
    assert.equal(await run('document.querySelectorAll(".custom-tile").length'), 3);
    assert.equal(await run('document.querySelectorAll(".deck-grid:first-of-type input").length'), 7);
    for (const [width, height, mobile] of [[1920, 1080, false], [2560, 1080, false], [768, 1024, true], [390, 844, true], [320, 568, true]]) {
      await viewport(width, height, mobile);
      assert.ok(await run('document.documentElement.scrollWidth <= innerWidth'));
      if (width === 768) await screenshot('09-tablet-decks');
    }
    await act('play-custom');
    await checkPage('.front');
    await reveal(0, true);
    await vote(0);
    await act('lock');
    await checkPage('.discussion');
    assert.ok(await run('Array.from(document.querySelectorAll(".answer")).every(node => node.scrollHeight <= node.clientHeight + 1)'));
    await viewport(390, 844, true);
    await screenshot('10-mobile-results');
    await cancelDialog('home', true);
    await click('.hero .quiet');
    await checkPage('#training-development .cta');
    assert.ok(await run('location.hash === "#training-development"'));
    assert.deepEqual(errors, []);
    console.log('Would You Rather browser checks passed in Edge.');
  } finally {
    if (socket) socket.close();
    server.close();
    chrome.kill();
    await wait(250);
    await rm(profile, { recursive: true, force: true, maxRetries: 3 }).catch(() => {});
  }
}

check().catch(error => { console.error(error); process.exitCode = 1; });
