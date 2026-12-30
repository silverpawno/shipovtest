import fs from 'node:fs';

const response = await fetch(
  `http://127.0.0.1:9333/json/new?${encodeURIComponent('http://127.0.0.1:4177')}`,
  { method: 'PUT' }
);
const target = await response.json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const messageId = ++id;
    pending.set(messageId, { resolve, reject });
    ws.send(JSON.stringify({ id: messageId, method, params }));
  });
}

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
  }
};

await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = reject;
});
await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', {
  width: 390,
  height: 844,
  deviceScaleFactor: 2,
  mobile: true,
});
await send('Page.navigate', { url: 'http://127.0.0.1:4177' });
await new Promise((resolve) => setTimeout(resolve, 10000));

const state = await send('Runtime.evaluate', {
  expression: `JSON.stringify({
    innerWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    overflow: document.documentElement.scrollWidth > window.innerWidth,
    text: document.body.innerText.slice(0, 260),
    scrollHeight: document.documentElement.scrollHeight
  })`,
  returnByValue: true,
});
console.log('MOBILE:', state.result.value);

const shot = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync('landing-mobile.png', Buffer.from(shot.data, 'base64'));

await send('Runtime.evaluate', { expression: 'window.scrollTo(0, 1200)' });
await new Promise((resolve) => setTimeout(resolve, 700));
const shot2 = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync('landing-mobile-features.png', Buffer.from(shot2.data, 'base64'));

console.log('SAVED');
ws.close();
process.exit(0);
