// Procedural canvas textures. Keeps the repository free of external art assets.

import * as THREE from '../../vendor/three.module.js';

export function makeTexture(draw, { size = 128, repeatX = 1, repeatY = 1 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  draw(context, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function createTextures() {
  const wood = makeTexture((ctx, size) => {
    ctx.fillStyle = '#6f4a2d';
    ctx.fillRect(0, 0, size, size);
    const planks = 6;
    const plankHeight = size / planks;
    for (let i = 0; i < planks; i += 1) {
      const y = i * plankHeight;
      ctx.fillStyle = i % 2 === 0 ? '#7a5233' : '#744c2e';
      ctx.fillRect(0, y, size, plankHeight);
      ctx.strokeStyle = 'rgba(35, 18, 8, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(size, y + 0.5);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(30, 14, 6, 0.22)';
      for (let line = 0; line < 4; line += 1) {
        const offset = (line * 37 + i * 19) % size;
        ctx.beginPath();
        ctx.moveTo(offset, y + 2);
        ctx.bezierCurveTo(offset + size * 0.1, y + plankHeight * 0.35, offset + size * 0.2, y + plankHeight * 0.7, offset + size * 0.05, y + plankHeight - 2);
        ctx.stroke();
      }
    }
  });

  const wallpaper = makeTexture((ctx, size) => {
    ctx.fillStyle = '#8f816d';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i < size; i += 12) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    for (let y = 4; y < size; y += 18) {
      for (let x = 4; x < size; x += 18) {
        ctx.beginPath();
        ctx.arc(x, y, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  const tile = makeTexture((ctx, size) => {
    ctx.fillStyle = '#6d6a63';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(30, 30, 28, 0.45)';
    ctx.lineWidth = 2;
    const cells = 4;
    const cell = size / cells;
    for (let i = 1; i < cells; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * cell, 0);
      ctx.lineTo(i * cell, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cell);
      ctx.lineTo(size, i * cell);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
    for (let y = 0; y < size; y += cell) {
      for (let x = 0; x < size; x += cell) {
        if ((x + y) / cell % 2 === 0) ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
      }
    }
  });

  const carpet = makeTexture((ctx, size) => {
    ctx.fillStyle = '#4a3a2d';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 900; i += 1) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255, 255, 255, 0.035)' : 'rgba(0, 0, 0, 0.08)';
      ctx.fillRect(x, y, 1.5, 1.5);
    }
  });

  const metal = makeTexture((ctx, size) => {
    const gradient = ctx.createLinearGradient(0, 0, size, size);
    gradient.addColorStop(0, '#5b5b58');
    gradient.addColorStop(0.5, '#8b8b86');
    gradient.addColorStop(1, '#444441');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(20, 20, 19, 0.35)';
    for (let i = 0; i < size; i += 18) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
    }
  });

  const paper = makeTexture((ctx, size) => {
    ctx.fillStyle = '#d6c9b0';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(90, 75, 50, 0.25)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 12; i += 1) {
      const y = (i * size) / 12 + 2;
      ctx.beginPath();
      ctx.moveTo(8, y);
      ctx.lineTo(size - 8, y);
      ctx.stroke();
    }
  });

  return { wood, wallpaper, tile, carpet, metal, paper };
}
