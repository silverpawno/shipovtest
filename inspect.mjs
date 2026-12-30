const targetResponse = await fetch(
  `http://127.0.0.1:9333/json/new?${encodeURIComponent('http://127.0.0.1:4174')}`,
  { method: 'PUT' }
);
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
  height: 1800,
  deviceScaleFactor: 1,
  mobile: false,
});
await send('Page.navigate', { url: 'http://127.0.0.1:4174' });
await new Promise((resolve) => setTimeout(resolve, 9000));

const result = await send('Runtime.evaluate', {
  expression: `JSON.stringify((() => {
    const info = (el) => {
      const s = getComputedStyle(el);
      return {
        tag: el.tagName,
        cls: (el.className && typeof el.className === 'string') ? el.className.slice(0, 160) : '',
        bg: s.backgroundColor,
        bgImage: s.backgroundImage.slice(0, 140),
        radius: s.borderRadius,
        border: s.border,
        boxShadow: s.boxShadow.slice(0, 120),
        rect: (() => { const r = el.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; })(),
      };
    };
    const canvas = document.querySelector('canvas');
    return {
      atPoint: document.elementsFromPoint(800, 200).map(info),
      canvas: canvas ? info(canvas) : null,
      canvasParent: canvas ? info(canvas.parentElement) : null,
      canvasGrandparent: canvas && canvas.parentElement ? info(canvas.parentElement.parentElement) : null,
    };
  })())`,
  returnByValue: true,
});
console.log(result.result.value);
ws.close();
process.exit(0);
