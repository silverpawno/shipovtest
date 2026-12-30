import fs from 'node:fs';

const response = await fetch(
  `http://127.0.0.1:9333/json/new?${encodeURIComponent('http://127.0.0.1:4176')}`,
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
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
  mobile: false,
});
await send('Page.navigate', { url: 'http://127.0.0.1:4176' });
await new Promise((resolve) => setTimeout(resolve, 9000));

await send('Runtime.evaluate', {
  expression: `document.querySelectorAll('canvas').forEach((canvas) => { canvas.style.visibility = 'hidden'; })`,
});
await new Promise((resolve) => setTimeout(resolve, 600));

const shot = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync('landing-no-canvas.png', Buffer.from(shot.data, 'base64'));

const pixels = await send('Runtime.evaluate', {
  expression: `JSON.stringify([canvasPoint = (() => { const el = document.elementFromPoint(800, 200); return el ? el.tagName : null; })()])`,
  returnByValue: true,
});
console.log(pixels.result.value);
console.log('SAVED');
ws.close();
process.exit(0);
