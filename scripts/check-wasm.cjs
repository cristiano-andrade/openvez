'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const traces = JSON.parse(
  readFileSync(process.argv[3] || join(__dirname, '../docs/architecture/examples/transitions.json'), 'utf8')
);

const client = process.argv[2];
const pkg = join(client, 'node_modules/@openvez/talk');
const origin = 'http://127.0.0.1/';

// Runs in the browser after initialization, with the network offline.
async function exercise(traces) {
  const { example } = await import('/main.js');
  const { Talk } = await import('@openvez/talk');
  function check(ok, reason) {
    if (!ok) throw new Error(reason);
  }
  function describe(state) {
    check(!('effect' in state), 'A snapshot retained an effect');
    return (state.paused ? 'paused:' : '') + state.phase + ('id' in state ? ':' + state.id : '');
  }
  function reject(session, action, code) {
    const before = describe(session.state());
    try {
      session.dispatch(action);
    } catch (error) {
      check(error.code === code && Object.keys(error).length === 1, 'Unexpected error shape');
      check(describe(session.state()) === before, 'Rejection changed state');
      return;
    }
    throw new Error('Expected a rejected action');
  }

  check(example('pt-BR') === 'Quero beber água.', 'Portuguese example failed');
  check(example('en') === 'I want to drink water.', 'English example failed');
  const talk = new Talk();
  const first = talk.startSession();
  let steps = 0;
  try {
    const pt = talk.board();
    const en = talk.board('en');
    check(pt.id === traces.board && en.id === pt.id, 'Board ID mismatch');
    check(pt.locale === 'pt-BR' && en.locale === 'en', 'Unexpected locale');
    check(
      pt.quickReplies.some((c) => c.id === 'no' && c.label === 'Não'),
      'Missing reply'
    );
    check(pt.cards.map((c) => c.id).join() === en.cards.map((c) => c.id).join(), 'Card IDs differ');

    first.dispatch({ event: 'select', id: 'no' });
    first.dispatch({ event: 'select', id: 'more_time' });
    for (const { steps: conversation } of traces.cases) {
      const session = talk.startSession();
      try {
        check(conversation.length && describe(session.state()) === traces.initial, 'Initial state');
        for (const { event, id, state, effect, error } of conversation) {
          const action = id === undefined ? { event } : { event, id };
          if (error) {
            reject(session, action, error);
          } else {
            const update = session.dispatch(action);
            check(describe(update.state) === state, 'Unexpected state in update');
            const request = update.effect;
            const actual = request && request.kind + ':' + request.id;
            check(actual === effect, 'Unexpected speech request');
          }
          check(describe(session.state()) === state, 'Unexpected state in session');
          steps++;
        }
      } finally {
        session.free();
      }
    }
    check(describe(first.state()) === 'paused:reviewing:no', 'Sessions interfered');
    for (const id of ['', ' água', 'water\u2003']) reject(first, { event: 'select', id }, 'invalid_id');
    reject(first, { event: 'select' }, 'invalid_action');
    reject(first, { event: 'reset', id: 'unexpected' }, 'invalid_action');
    reject(first, { event: 'unsupported' }, 'invalid_action');
    check(describe(first.dispatch({ event: 'resume' }).state) === 'reviewing:no', 'Lost draft');
    check(!window.spoke, 'The SDK played audio');
    return steps;
  } finally {
    first.free();
    talk.free();
  }
}

async function run(browser, scenario) {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  try {
    // Only the installed package and the example are available. No API or live origin.
    const wasm = {
      installed: { path: join(pkg, 'openvez_talk_bg.wasm') },
      missing: { status: 404, body: '' },
      invalid: { body: 'invalid' },
    }[scenario];
    const assets = new Map([
      [
        origin,
        {
          contentType: 'text/html',
          body: '<script type="importmap">{"imports":{"@openvez/talk":"./sdk/openvez_talk.js"}}</script>',
        },
      ],
      [origin + 'main.js', { contentType: 'text/javascript', path: join(client, 'main.js') }],
      [origin + 'sdk/openvez_talk.js', { contentType: 'text/javascript', path: join(pkg, 'openvez_talk.js') }],
      [origin + 'sdk/openvez_talk_bg.wasm', { contentType: 'application/wasm', ...wasm }],
    ]);
    let unexpected = false;
    await context.routeWebSocket('**/*', (socket) => {
      unexpected = true;
      return socket.close();
    });
    await context.route('**/*', (route) => {
      const request = route.request();
      const asset = assets.get(request.url());
      if (request.method() !== 'GET' || !asset) {
        unexpected = true;
        return route.abort();
      }
      assets.delete(request.url());
      return route.fulfill(asset);
    });
    const page = await context.newPage();
    await page.goto(origin);
    const result = await page.evaluate(async () => {
      if (window.speechSynthesis)
        window.speechSynthesis.speak = () => {
          window.spoke = true;
        };
      try {
        await import('/main.js');
        return 'ready';
      } catch (error) {
        if (error instanceof WebAssembly.CompileError) return 'invalid';
        if (error.message.includes('404')) return 'missing';
        throw error;
      }
    });
    assert.equal(assets.size, 0, 'Expected the example and both package assets');
    if (scenario === 'installed') {
      assert.equal(result, 'ready');
      await context.setOffline(true);
      const steps = await page.evaluate(exercise, traces);
      assert.ok(steps > 0);
      console.log('JavaScript passed %d conversations, %d steps offline.', traces.cases.length, steps);
    } else {
      assert.equal(result, scenario, 'Wrong Wasm initialization failure');
    }
    assert.equal(unexpected, false, 'Unexpected request or retry');
  } finally {
    await context.close();
  }
}

async function main() {
  const browser = await chromium.launch(
    process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: 'chrome' }
  );
  try {
    console.log('Chromium', browser.version());
    for (const scenario of ['installed', 'missing', 'invalid']) await run(browser, scenario);
    console.log('Missing and invalid Wasm rejected without network fallback.');
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
