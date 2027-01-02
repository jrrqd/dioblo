// DIOBLO — Loka Kadhaton · minimal DOM and Canvas stub.
//
// Enough of both to boot the real game code in plain Node, so runtime errors
// surface in the harness instead of in a browser console.

export function installDom() {
  function makeCtx(canvas) {
    const grad = { addColorStop() {} };
    return {
      canvas,
      fillStyle: '#000', strokeStyle: '#000', globalAlpha: 1,
      globalCompositeOperation: 'source-over',
      imageSmoothingEnabled: false, lineWidth: 1, font: '',
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h) * 4), width: w, height: h }),
      getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h) * 4), width: w, height: h }),
      putImageData: () => {},
      drawImage: () => {},
      fillRect: () => {}, strokeRect: () => {}, clearRect: () => {},
      save: () => {}, restore: () => {}, translate: () => {}, scale: () => {},
      rotate: () => {}, transform: () => {}, setTransform: () => {}, resetTransform: () => {},
      beginPath: () => {}, closePath: () => {}, moveTo: () => {}, lineTo: () => {},
      arc: () => {}, ellipse: () => {}, rect: () => {}, fill: () => {}, stroke: () => {}, clip: () => {},
      quadraticCurveTo: () => {}, bezierCurveTo: () => {}, arcTo: () => {},
      setLineDash: () => {}, getLineDash: () => [], isPointInPath: () => false,
      createPattern: () => null, drawFocusIfNeeded: () => {},
      measureText: (s) => ({ width: String(s).length * 6 }),
      fillText: () => {}, strokeText: () => {},
      createLinearGradient: () => grad,
      createRadialGradient: () => grad,
    };
  }

  function makeCanvas() {
    const c = {
      width: 480, height: 270,
      style: {},
      getContext: () => (c.__ctx ||= makeCtx(c)),
      getBoundingClientRect: () => ({ left: 0, top: 0, width: c.width, height: c.height }),
      addEventListener: () => {},
      removeEventListener: () => {},
      toDataURL: () => 'data:,',
    };
    return c;
  }

  function makeEl(tag) {
    const el = {
      tagName: (tag || 'div').toUpperCase(),
      width: 480, height: 270,
      style: {}, classList: { add: () => {}, remove: () => {}, contains: () => false },
      children: [],
      get childElementCount() { return this.children.length; },
      addEventListener: () => {}, removeEventListener: () => {},
      setPointerCapture: () => {},
      appendChild: (c) => el.children.push(c),
      remove: () => {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 480, height: 270 }),
    };
    el.getContext = () => (el.__ctx ||= makeCtx(el));
    return el;
  }

  const listeners = new Map();
  const win = {
    innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
    addEventListener: (t, fn) => {
      if (!listeners.has(t)) listeners.set(t, new Set());
      listeners.get(t).add(fn);
    },
    removeEventListener: () => {},
    matchMedia: () => ({ matches: false, addListener: () => {} }),
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
    AudioContext: null,
    location: { search: '' },
    performance: { now: () => Date.now() },
  };
  win.window = win;

  const store = new Map();
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };

  const els = { screen: makeCanvas() };
  const document = {
    getElementById: (id) => els[id] || null,
    createElement: (tag) => (tag === 'canvas' ? makeCanvas() : makeEl(tag)),
    body: makeEl('body'),
    addEventListener: () => {},
    removeEventListener: () => {},
  };

  globalThis.window = win;
  globalThis.document = document;
  globalThis.localStorage = localStorage;
  // Node 24 exposes `navigator` as a getter-only property, so it cannot be
  // assigned. Redefine it instead, and only when it is missing.
  if (!globalThis.navigator) {
    Object.defineProperty(globalThis, 'navigator', {
      value: { userAgent: 'node' }, configurable: true, writable: true,
    });
  }
  globalThis.location = win.location;
  globalThis.performance = win.performance;
  globalThis.requestAnimationFrame = win.requestAnimationFrame;
  globalThis.cancelAnimationFrame = win.cancelAnimationFrame;
  globalThis.addEventListener = win.addEventListener;
  globalThis.removeEventListener = win.removeEventListener;

  return { window: win, document, localStorage, screen: els.screen };
}
