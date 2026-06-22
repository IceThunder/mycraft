// 将程序化 Canvas 纹理转换为 Three.js Texture，并提供 UV 计算
import * as THREE from 'three';
import { ATLAS_COLS, TILE_SIZE, ATLAS_SIZE } from '../config/constants.js';
import { generateAtlasCanvas } from '../blocks/textures.js';

let _canvas = null;
let _texture = null;

// 单例 atlas Canvas（供 hotbar 直接取像素）
export function getAtlasCanvas() {
  if (!_canvas) _canvas = generateAtlasCanvas();
  return _canvas;
}

// 创建（单例）atlas 纹理，使用 NearestFilter 保留像素风
export function getAtlasTexture() {
  if (_texture) return _texture;
  const tex = new THREE.CanvasTexture(getAtlasCanvas());
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  _texture = tex;
  return tex;
}

// 取得指定 tile 在 atlas 中的 UV 矩形 (u0, v0, u1, v1)
// 注意 V 坐标：Three.js 默认 V=0 在纹理底部，而 Canvas Y=0 在顶部 → V 反转
// 同时收窄 0.5 像素（half-texel inset）防止相邻 tile 颜色渗透
export function getTileUV(tileIdx) {
  const col = tileIdx % ATLAS_COLS;
  const row = Math.floor(tileIdx / ATLAS_COLS);
  const inset = 0.5 / ATLAS_SIZE;
  const u0 = (col * TILE_SIZE) / ATLAS_SIZE + inset;
  const u1 = ((col + 1) * TILE_SIZE) / ATLAS_SIZE - inset;
  // V 反转：tile 顶部对应大 V，tile 底部对应小 V
  const v1 = 1 - (row * TILE_SIZE) / ATLAS_SIZE - inset;
  const v0 = 1 - ((row + 1) * TILE_SIZE) / ATLAS_SIZE + inset;
  return { u0, v0, u1, v1 };
}
