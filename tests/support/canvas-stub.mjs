// Minimal canvas + 2D-context stub so procedural textures and geometry can be built under Node.

const gradient = { addColorStop() {} };

export function makeContext2D() {
  return {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    globalAlpha: 1,
    font: '12px sans-serif',
    textAlign: 'left',
    fillRect() {},
    stroke() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    bezierCurveTo() {},
    arc() {},
    ellipse() {},
    fill() {},
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    clearRect() {},
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    measureText: () => ({ width: 10 }),
    drawImage() {}
  };
}

export function installCanvasStub() {
  const hadDocument = Object.prototype.hasOwnProperty.call(globalThis, 'document');
  const previous = globalThis.document;
  globalThis.document = {
    createElement(tag) {
      if (tag === 'canvas') return { width: 0, height: 0, getContext: () => makeContext2D() };
      return { style: {}, appendChild() {} };
    }
  };
  return () => {
    if (hadDocument) globalThis.document = previous;
    else delete globalThis.document;
  };
}
