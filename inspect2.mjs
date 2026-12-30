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

const result = await send('Runtime.evaluate', {
  expression: `JSON.stringify((() => {
    const info = (el) => {
      if (!el) return null;
      const s = getComputedStyle(el);
      const before = getComputedStyle(el, '::before');
      const after = getComputedStyle(el, '::after');
      const r = el.getBoundingClientRect();
      return {
        tag: el.tagName,
        cls: typeof el.className === 'string' ? el.className.slice(0, 200) : '',
        rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
        bg: s.backgroundColor,
        bgImage: s.backgroundImage.slice(0, 160),
        filter: s.filter,
        backdropFilter: s.backdropFilter,
        opacity: s.opacity,
        mixBlendMode: s.mixBlendMode,
        maskImage: s.maskImage,
        clipPath: s.clipPath,
        before: { content: before.content, bg: before.backgroundColor, bgImage: before.backgroundImage.slice(0, 120) },
        after: { content: after.content, bg: after.backgroundColor, bgImage: after.backgroundImage.slice(0, 120) },
      };
    };
    return {
      at1300_200: document.elementsFromPoint(1300, 200).map(info),
      at734_200: document.elementsFromPoint(734, 200).map(info),
      at800_200: document.elementsFromPoint(800, 200).map(info),
    };
  })())`,
  returnByValue: true,
});
console.log(result.result.value);
ws.close();
process.exit(0);
