// 方块属性表：是否固体、是否透明、6 面对应的 atlas tile 索引
import { BLOCK } from './blockId.js';

// === Atlas tile 索引（与 textures.js 中绘制顺序对应）===
const TILE = {
  GRASS_TOP:    0,
  GRASS_SIDE:   1,
  DIRT:         2,
  STONE:        3,
  WOOD_TOP:     4,
  WOOD_SIDE:    5,
  LEAVES:       6,
  SAND:         7,
  GLASS:        8,
  ROAD:         9,
  CONCRETE:     10,
  BRICK:        11,
};

// 每个方块在 6 个面上的 tile 索引
// 面方向：top (+Y), bottom (-Y), side (其余 4 个水平面)
const FACES_OF = {
  [BLOCK.GRASS]:    { top: TILE.GRASS_TOP,  bottom: TILE.DIRT,     side: TILE.GRASS_SIDE },
  [BLOCK.DIRT]:     { top: TILE.DIRT,       bottom: TILE.DIRT,     side: TILE.DIRT },
  [BLOCK.STONE]:    { top: TILE.STONE,      bottom: TILE.STONE,    side: TILE.STONE },
  [BLOCK.WOOD]:     { top: TILE.WOOD_TOP,   bottom: TILE.WOOD_TOP, side: TILE.WOOD_SIDE },
  [BLOCK.LEAVES]:   { top: TILE.LEAVES,     bottom: TILE.LEAVES,   side: TILE.LEAVES },
  [BLOCK.SAND]:     { top: TILE.SAND,       bottom: TILE.SAND,     side: TILE.SAND },
  [BLOCK.GLASS]:    { top: TILE.GLASS,      bottom: TILE.GLASS,    side: TILE.GLASS },
  [BLOCK.ROAD]:     { top: TILE.ROAD,       bottom: TILE.ROAD,     side: TILE.ROAD },
  [BLOCK.CONCRETE]: { top: TILE.CONCRETE,   bottom: TILE.CONCRETE, side: TILE.CONCRETE },
  [BLOCK.BRICK]:    { top: TILE.BRICK,      bottom: TILE.BRICK,    side: TILE.BRICK },
};

// 是否固体（参与碰撞）
const SOLID = {
  [BLOCK.AIR]:      false,
  [BLOCK.GRASS]:    true,
  [BLOCK.DIRT]:     true,
  [BLOCK.STONE]:    true,
  [BLOCK.WOOD]:     true,
  [BLOCK.LEAVES]:   true,
  [BLOCK.SAND]:     true,
  [BLOCK.GLASS]:    true,
  [BLOCK.ROAD]:     true,
  [BLOCK.CONCRETE]: true,
  [BLOCK.BRICK]:    true,
};

// 是否透明（影响暴露面剔除：邻居是透明方块时也生成面）
// 注：树叶视为不透明以提升性能并避免内部排序问题（纹理本身密集填充）
const TRANSPARENT = {
  [BLOCK.AIR]:      true,
  [BLOCK.GRASS]:    false,
  [BLOCK.DIRT]:     false,
  [BLOCK.STONE]:    false,
  [BLOCK.WOOD]:     false,
  [BLOCK.LEAVES]:   false,
  [BLOCK.SAND]:     false,
  [BLOCK.GLASS]:    true,
  [BLOCK.ROAD]:     false,
  [BLOCK.CONCRETE]: false,
  [BLOCK.BRICK]:    false,
};

export function isSolid(id) {
  return SOLID[id] === true;
}

export function isTransparent(id) {
  return TRANSPARENT[id] === true;
}

export function isAir(id) {
  return id === BLOCK.AIR;
}

// 取得某方块某面对应的 atlas tile 索引
// faceDir: 'top' | 'bottom' | 'side'
export function getFaceTile(blockId, faceDir) {
  const faces = FACES_OF[blockId];
  if (!faces) return 0;
  return faces[faceDir] ?? faces.side;
}

// 决定 "当前方块的某面" 是否需要渲染（暴露面剔除核心规则）
// 规则：
//   - 当前是空气：不渲染
//   - 邻居是空气：渲染
//   - 邻居是透明但 当前不透明（如不透明方块紧贴玻璃）：渲染
//   - 邻居是透明且 当前也透明且 邻居类型与当前相同：不渲染（避免玻璃-玻璃内部夹层）
//   - 邻居是不透明固体：不渲染（被遮挡）
export function shouldRenderFace(currentId, neighborId) {
  if (currentId === BLOCK.AIR) return false;
  if (neighborId === BLOCK.AIR) return true;
  const neighborTransp = isTransparent(neighborId);
  if (!neighborTransp) return false;
  // 邻居是透明
  if (neighborId === currentId) return false; // 同类透明方块不渲染共享面
  return true;
}
