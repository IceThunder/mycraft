// 程序化生成方块纹理 atlas（Canvas 2D）
// 8x8 个 tile，每个 16x16 像素，总 atlas 128x128
import { ATLAS_SIZE, TILE_SIZE, ATLAS_COLS } from '../config/constants.js';
import { hash2 } from '../util/math.js';

// tile 索引 → atlas 像素左上角坐标
function tilePos(idx) {
  return {
    x: (idx % ATLAS_COLS) * TILE_SIZE,
    y: Math.floor(idx / ATLAS_COLS) * TILE_SIZE,
  };
}

// 在指定 tile 内绘制一个像素（屏蔽越界）
function setPixel(ctx, tileIdx, dx, dy, color) {
  if (dx < 0 || dx >= TILE_SIZE || dy < 0 || dy >= TILE_SIZE) return;
  const { x, y } = tilePos(tileIdx);
  ctx.fillStyle = color;
  ctx.fillRect(x + dx, y + dy, 1, 1);
}

// 用基色填充整个 tile
function fillTile(ctx, tileIdx, color) {
  const { x, y } = tilePos(tileIdx);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
}

// 添加伪随机噪点（基于 hash2，刷新页面纹理稳定）
function addNoise(ctx, tileIdx, colors, density, seed) {
  const { x, y } = tilePos(tileIdx);
  for (let dy = 0; dy < TILE_SIZE; dy++) {
    for (let dx = 0; dx < TILE_SIZE; dx++) {
      const r = hash2(x + dx, y + dy, seed);
      if (r < density) {
        const ci = Math.floor(hash2(x + dx, y + dy, seed + 1) * colors.length);
        ctx.fillStyle = colors[ci];
        ctx.fillRect(x + dx, y + dy, 1, 1);
      }
    }
  }
}

// === 各方块绘制 ===

function drawGrassTop(ctx, idx) {
  fillTile(ctx, idx, '#5fa040');
  addNoise(ctx, idx, ['#4d8a32', '#6cb44a', '#3f7128'], 0.45, 11);
}

function drawGrassSide(ctx, idx) {
  // 下方 12 行为泥土，上方 4 行为草顶
  const { x, y } = tilePos(idx);
  ctx.fillStyle = '#8b5a2b';
  ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
  // 草帽
  ctx.fillStyle = '#5fa040';
  ctx.fillRect(x, y, TILE_SIZE, 4);
  // 草与土的过渡边缘（随机伸入）
  for (let dx = 0; dx < TILE_SIZE; dx++) {
    const r = hash2(dx, 0, 23);
    if (r > 0.5) {
      ctx.fillRect(x + dx, y + 4, 1, 1);
    }
  }
  // 泥土噪点
  for (let dy = 4; dy < TILE_SIZE; dy++) {
    for (let dx = 0; dx < TILE_SIZE; dx++) {
      const r = hash2(x + dx, y + dy, 31);
      if (r < 0.35) {
        ctx.fillStyle = r < 0.18 ? '#6a4220' : '#9c6735';
        ctx.fillRect(x + dx, y + dy, 1, 1);
      }
    }
  }
}

function drawDirt(ctx, idx) {
  fillTile(ctx, idx, '#8b5a2b');
  addNoise(ctx, idx, ['#6a4220', '#9c6735', '#7a4d27'], 0.5, 41);
}

function drawStone(ctx, idx) {
  fillTile(ctx, idx, '#888888');
  addNoise(ctx, idx, ['#666666', '#a0a0a0', '#777777'], 0.55, 53);
}

function drawWoodTop(ctx, idx) {
  const { x, y } = tilePos(idx);
  fillTile(ctx, idx, '#7a4d22');
  // 同心圆年轮
  const cx = x + 8;
  const cy = y + 8;
  for (let dy = 0; dy < TILE_SIZE; dy++) {
    for (let dx = 0; dx < TILE_SIZE; dx++) {
      const r = Math.sqrt((x + dx - cx) ** 2 + (y + dy - cy) ** 2);
      const band = Math.floor(r) % 3;
      if (band === 0) {
        ctx.fillStyle = '#5d3a18';
        ctx.fillRect(x + dx, y + dy, 1, 1);
      } else if (band === 1 && hash2(x + dx, y + dy, 61) < 0.3) {
        ctx.fillStyle = '#9c6735';
        ctx.fillRect(x + dx, y + dy, 1, 1);
      }
    }
  }
}

function drawWoodSide(ctx, idx) {
  const { x, y } = tilePos(idx);
  fillTile(ctx, idx, '#7a4d22');
  // 竖向木纹
  for (let dx = 0; dx < TILE_SIZE; dx++) {
    const shade = hash2(dx, 0, 71);
    let color;
    if (shade < 0.3) color = '#5d3a18';
    else if (shade < 0.7) color = '#7a4d22';
    else color = '#9c6735';
    ctx.fillStyle = color;
    ctx.fillRect(x + dx, y, 1, TILE_SIZE);
  }
  // 横向小斑点（树节）
  for (let dy = 0; dy < TILE_SIZE; dy++) {
    for (let dx = 0; dx < TILE_SIZE; dx++) {
      if (hash2(x + dx, y + dy, 79) < 0.08) {
        ctx.fillStyle = '#5d3a18';
        ctx.fillRect(x + dx, y + dy, 1, 1);
      }
    }
  }
}

function drawLeaves(ctx, idx) {
  fillTile(ctx, idx, '#3d7a2a');
  addNoise(ctx, idx, ['#2d5a1f', '#52a039', '#264f1a', '#65b54b'], 0.7, 89);
}

function drawSand(ctx, idx) {
  fillTile(ctx, idx, '#e8d49a');
  addNoise(ctx, idx, ['#d8c082', '#f0deaa', '#cdb37a'], 0.45, 97);
}

function drawGlass(ctx, idx) {
  const { x, y } = tilePos(idx);
  // 边框深色，中间几乎透明（半透明白）
  ctx.clearRect(x, y, TILE_SIZE, TILE_SIZE);
  ctx.fillStyle = 'rgba(180, 220, 240, 0.25)';
  ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
  ctx.fillStyle = 'rgba(220, 235, 245, 0.85)';
  ctx.fillRect(x, y, TILE_SIZE, 1);
  ctx.fillRect(x, y + TILE_SIZE - 1, TILE_SIZE, 1);
  ctx.fillRect(x, y, 1, TILE_SIZE);
  ctx.fillRect(x + TILE_SIZE - 1, y, 1, TILE_SIZE);
}

function drawRoad(ctx, idx) {
  const { x, y } = tilePos(idx);
  // 深灰沥青基底
  fillTile(ctx, idx, '#2c2c30');
  addNoise(ctx, idx, ['#1c1c20', '#3a3a3e', '#252528'], 0.5, 109);
  // 中央黄色虚线（横向 2 段）
  ctx.fillStyle = '#e8c14c';
  ctx.fillRect(x + 2, y + 7, 4, 2);
  ctx.fillRect(x + 10, y + 7, 4, 2);
}

function drawConcrete(ctx, idx) {
  // 浅灰平整 + 细密噪点
  fillTile(ctx, idx, '#c4c4be');
  addNoise(ctx, idx, ['#b0b0aa', '#d4d4cd', '#a8a8a2'], 0.35, 127);
  // 边缘略深（板缝感）
  const { x, y } = tilePos(idx);
  ctx.fillStyle = '#8e8e88';
  ctx.fillRect(x, y, TILE_SIZE, 1);
  ctx.fillRect(x, y + TILE_SIZE - 1, TILE_SIZE, 1);
  ctx.fillRect(x, y, 1, TILE_SIZE);
  ctx.fillRect(x + TILE_SIZE - 1, y, 1, TILE_SIZE);
}

function drawBrick(ctx, idx) {
  const { x, y } = tilePos(idx);
  // 红砖底色 + 砂浆缝
  fillTile(ctx, idx, '#a8462c');
  addNoise(ctx, idx, ['#8d3a23', '#bd5638', '#94402a'], 0.5, 139);
  // 砂浆缝（深灰）：每 4 行水平线，每行错开半块绘制竖线
  ctx.fillStyle = '#6e6e68';
  // 水平缝（y = 3, 7, 11, 15）
  for (let dy = 3; dy < TILE_SIZE; dy += 4) {
    ctx.fillRect(x, y + dy, TILE_SIZE, 1);
  }
  // 竖直缝：偶数行 x = 0 和 8；奇数行 x = 4 和 12（砌砖错位）
  for (let row = 0; row < 4; row++) {
    const offset = (row % 2 === 0) ? 0 : 4;
    ctx.fillRect(x + offset, y + row * 4, 1, 4);
    ctx.fillRect(x + offset + 8, y + row * 4, 1, 4);
  }
}

// 主入口：生成 atlas Canvas 并返回
export function generateAtlasCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_SIZE;
  canvas.height = ATLAS_SIZE;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, ATLAS_SIZE, ATLAS_SIZE);

  drawGrassTop(ctx, 0);
  drawGrassSide(ctx, 1);
  drawDirt(ctx, 2);
  drawStone(ctx, 3);
  drawWoodTop(ctx, 4);
  drawWoodSide(ctx, 5);
  drawLeaves(ctx, 6);
  drawSand(ctx, 7);
  drawGlass(ctx, 8);
  drawRoad(ctx, 9);
  drawConcrete(ctx, 10);
  drawBrick(ctx, 11);

  return canvas;
}
