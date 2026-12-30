import fs from 'node:fs';

const CDP = 'http://127.0.0.1:9333';
const URL_TO_CHECK = 'http://127.0.0.1:4177';

const targetResponse = await fetch(`${CDP}/json/new?${encodeURIComponent(URL_TO_CHECK)}`, {
  method: 'PUT',
});
const target = await targetResponse.json();

const ws = new WebSocket(target.webSocketDebuggerUrl);
let messageId = 0;
const pending = new Map();

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++messageId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);

  if (message.id && pending.has(message.id)) {
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
    return;
  }

  if (message.method === 'Runtime.exceptionThrown') {
    console.log(
      'EXCEPTION:',
      message.params.exceptionDetails?.exception?.description ||
        message.params.exceptionDetails?.text
    );
  }

  if (message.method === 'Runtime.consoleAPICalled') {
    const text = message.params.args
      .map((arg) => arg.value ?? arg.description ?? '')
      .join(' ');
    console.log(`CONSOLE ${message.params.type}:`, text);
  }

  if (message.method === 'Log.entryAdded') {
    console.log(`LOG ${message.params.entry.level}:`, message.params.entry.text);
  }
};

await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = reject;
});

await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');
await send('Emulation.setDeviceMetricsOverride', {
  width: 1440,
  height: 1800,
  deviceScaleFactor: 1,
  mobile: false,
});

await send('Page.navigate', { url: URL_TO_CHECK });
await new Promise((resolve) => setTimeout(resolve, 12000));

const state = await send('Runtime.evaluate', {
  expression: `JSON.stringify({
    text: document.body.innerText.slice(0, 700),
    htmlLength: document.body.innerHTML.length,
    rootChildren: document.getElementById('root')?.children.length ?? 0,
    scrollHeight: document.documentElement.scrollHeight
  })`,
  returnByValue: true,
});
console.log('STATE:', state.result.value);

const hero = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync('landing-hero.png', Buffer.from(hero.data, 'base64'));

await send('Runtime.evaluate', {
  expression: 'window.scrollTo(0, 1450)',
});
await new Promise((resolve) => setTimeout(resolve, 1200));

const features = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync('landing-features.png', Buffer.from(features.data, 'base64'));

await send('Runtime.evaluate', {
  expression: 'window.scrollTo(0, 3100)',
});
await new Promise((resolve) => setTimeout(resolve, 900));

const catalog = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync('landing-catalog.png', Buffer.from(catalog.data, 'base64'));

console.log('SCREENSHOTS_SAVED');
ws.close();
process.exit(0);
