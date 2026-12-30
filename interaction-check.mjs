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
  width: 1440,
  height: 1000,
  deviceScaleFactor: 1,
  mobile: false,
});
await send('Page.navigate', { url: 'http://127.0.0.1:4177' });
await new Promise((resolve) => setTimeout(resolve, 9000));

const region = await send('Runtime.evaluate', {
  expression: `(() => {
    const chip = [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Европа');
    chip?.click();
    return chip ? 'REGION_CLICKED' : 'REGION_NOT_FOUND';
  })()`,
  returnByValue: true,
});
console.log(region.result.value);
await new Promise((resolve) => setTimeout(resolve, 900));

const regionText = await send('Runtime.evaluate', {
  expression: `document.body.innerText.includes('гранты и обучение от €0') ? 'REGION_PREVIEW_OK' : 'REGION_PREVIEW_MISSING'`,
  returnByValue: true,
});
console.log(regionText.result.value);

const click = await send('Runtime.evaluate', {
  expression: `(() => {
    const button = [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Создать профиль'));
    button?.click();
    return button ? 'AUTH_OPENED' : 'AUTH_BUTTON_NOT_FOUND';
  })()`,
  returnByValue: true,
});
console.log(click.result.value);
await new Promise((resolve) => setTimeout(resolve, 700));

const modal = await send('Runtime.evaluate', {
  expression: `JSON.stringify({
    dialog: !!document.querySelector('[role="dialog"]'),
    text: document.querySelector('[role="dialog"]')?.innerText.slice(0, 220) ?? null,
    active: document.activeElement?.getAttribute('role') || document.activeElement?.tagName
  })`,
  returnByValue: true,
});
console.log('MODAL:', modal.result.value);

const shot = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync('auth-modal.png', Buffer.from(shot.data, 'base64'));
console.log('SAVED');
ws.close();
process.exit(0);
