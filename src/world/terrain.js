// 城市生成器（接口名仍叫 terrain，保持上层 import 不变）
// 设计：
//   - 世界地面统一 y=GROUND_LEVEL，下方填充 STONE 作为地基
//   - 每个 chunk 是一个"街区单元"：
//     · 外圈 2 格（x ∈ {0,1,14,15}, z ∈ {0,1,14,15}）是道路 + 人行道
//       * 最外圈 (x|z ∈ {0,15}) 是 ROAD
//       * 次外圈 (x|z ∈ {1,14}) 是 CONCRETE 人行道
//     · 中央 12x12 是建筑物：四面 CONCRETE/BRICK 墙 + 玻璃窗 + 屋顶
//   - 每个 chunk 的建筑物有不同的材质、高度（按确定性 hash 决定）
//   - 一部分 chunk 不建建筑（公园），改放 GRASS + 树木
import { CHUNK_W, CHUNK_H, CHUNK_D, WORLD_SEED } from '../config/constants.js';
import { BLOCK } from '../blocks/blockId.js';
import { hash2 } from '../util/math.js';

// === 城市常量 ===
export const GROUND_LEVEL = 32;        // 地面高度（path top y）
const MIN_BUILDING_H = 6;              // 建筑最矮（不含地面）
const MAX_BUILDING_H = 26;             // 建筑最高
const PARK_CHANCE = 0.18;              // 某 chunk 是公园的概率
const TREE_IN_PARK_COUNT = 4;          // 公园内树木数量

// 兼容 main.js 调用：返回某点的"地面"高度（统一是 GROUND_LEVEL）
export function getHeightAt(_wx, _wz) {
  return GROUND_LEVEL;
}

// 兼容 world.js 调用：生成一个 chunk 的全部体素
export function generateChunkTerrain(chunk) {
  // 1) 地基：y=0..GROUND_LEVEL-1 全部 STONE
  for (let y = 0; y < GROUND_LEVEL; y++) {
    for (let lx = 0; lx < CHUNK_W; lx++) {
      for (let lz = 0; lz < CHUNK_D; lz++) {
        chunk.setBlockLocal(lx, y, lz, BLOCK.STONE);
      }
    }
  }

  // 2) 地面：道路 + 人行道
  for (let lx = 0; lx < CHUNK_W; lx++) {
    for (let lz = 0; lz < CHUNK_D; lz++) {
      const ring = ringOfBoundary(lx, lz); // 0=最外圈 道路, 1=人行道, 2+=内部
      let id;
      if (ring === 0)      id = BLOCK.ROAD;
      else if (ring === 1) id = BLOCK.CONCRETE;
      else                 id = BLOCK.CONCRETE; // 建筑用地下方也用混凝土地坪
      chunk.setBlockLocal(lx, GROUND_LEVEL, lz, id);
    }
  }

  // 3) 决定本 chunk 是建筑还是公园
  const r = hash2(chunk.cx, chunk.cz, WORLD_SEED + 101);
  const isPark = r < PARK_CHANCE;

  if (isPark) {
    generatePark(chunk);
  } else {
    generateBuilding(chunk);
  }

  chunk.generated = true;
  chunk.dirty = true;
}

// 取某 chunk 内部 (lx, lz) 距 chunk 边界的圈数：0=道路圈, 1=人行道圈, ≥2=建筑用地
function ringOfBoundary(lx, lz) {
  const dx = Math.min(lx, CHUNK_W - 1 - lx);
  const dz = Math.min(lz, CHUNK_D - 1 - lz);
  return Math.min(dx, dz);
}

// === 公园 ===
function generatePark(chunk) {
  // 把人行道内部（ring>=2）的地面改为 GRASS
  for (let lx = 2; lx <= CHUNK_W - 3; lx++) {
    for (let lz = 2; lz <= CHUNK_D - 3; lz++) {
      chunk.setBlockLocal(lx, GROUND_LEVEL, lz, BLOCK.GRASS);
    }
  }
  // 撒几棵树
  for (let i = 0; i < TREE_IN_PARK_COUNT; i++) {
    const seed = WORLD_SEED + 200 + i;
    const lx = 3 + Math.floor(hash2(chunk.cx, chunk.cz, seed) * (CHUNK_W - 6));
    const lz = 3 + Math.floor(hash2(chunk.cx, chunk.cz, seed + 50) * (CHUNK_D - 6));
    placeTree(chunk, lx, GROUND_LEVEL, lz);
  }
}

function placeTree(chunk, lx, surfaceY, lz) {
  const trunkH = 4 + Math.floor(hash2(chunk.wx + lx, chunk.wz + lz, WORLD_SEED + 13) * 3);
  if (surfaceY + trunkH + 2 >= CHUNK_H) return;
  // 树干
  for (let dy = 1; dy <= trunkH; dy++) {
    chunk.setBlockLocal(lx, surfaceY + dy, lz, BLOCK.WOOD);
  }
  // 树冠（菱形）
  const topY = surfaceY + trunkH;
  for (let dx = -2; dx <= 2; dx++) {
    for (let dz = -2; dz <= 2; dz++) {
      for (let dy = -1; dy <= 2; dy++) {
        const d = Math.abs(dx) + Math.abs(dz) + Math.abs(dy);
        if (d > 3) continue;
        const x = lx + dx, y = topY + dy, z = lz + dz;
        if (x < 0 || x >= CHUNK_W || z < 0 || z >= CHUNK_D || y < 0 || y >= CHUNK_H) continue;
        if (chunk.getBlockLocal(x, y, z) === BLOCK.AIR) {
          chunk.setBlockLocal(x, y, z, BLOCK.LEAVES);
        }
      }
    }
  }
}

// === 建筑 ===
function generateBuilding(chunk) {
  // 建筑高度：hash 决定（5..25 格之间）
  const hRand = hash2(chunk.cx, chunk.cz, WORLD_SEED + 7);
  const buildingH = MIN_BUILDING_H + Math.floor(hRand * (MAX_BUILDING_H - MIN_BUILDING_H));

  // 材质：50/50 红砖或混凝土
  const wallMat = hash2(chunk.cx, chunk.cz, WORLD_SEED + 23) < 0.5 ? BLOCK.BRICK : BLOCK.CONCRETE;
  // 屋顶：用混凝土
  const roofMat = BLOCK.CONCRETE;

  // 建筑占地：x=2..13, z=2..13（12x12，外围 1 格人行道、再外围 1 格道路）
  const X0 = 2, X1 = CHUNK_W - 3;
  const Z0 = 2, Z1 = CHUNK_D - 3;

  // 墙体：建筑外圈（恰好在 X0/X1/Z0/Z1 上）
  for (let dy = 1; dy <= buildingH; dy++) {
    const y = GROUND_LEVEL + dy;
    if (y >= CHUNK_H - 1) break;
    for (let lx = X0; lx <= X1; lx++) {
      for (let lz = Z0; lz <= Z1; lz++) {
        const onWall = (lx === X0 || lx === X1 || lz === Z0 || lz === Z1);
        if (!onWall) continue;
        // 窗户规则：在墙上每 3 格放一个 GLASS（避开最底一行 + 最顶一行 + 角落）
        const isCorner = (lx === X0 || lx === X1) && (lz === Z0 || lz === Z1);
        const isWindowY = dy >= 2 && dy <= buildingH - 1 && (dy % 3 !== 0);
        // 水平窗户位置：边长 12，每 3 格一窗
        const isWindowX = (lx > X0 && lx < X1) ? ((lx - X0) % 3 === 1) : true;
        const isWindowZ = (lz > Z0 && lz < Z1) ? ((lz - Z0) % 3 === 1) : true;
        const isWindow = !isCorner && isWindowY && isWindowX && isWindowZ;
        chunk.setBlockLocal(lx, y, lz, isWindow ? BLOCK.GLASS : wallMat);
      }
    }
  }

  // 屋顶（实心一层）
  const roofY = GROUND_LEVEL + buildingH + 1;
  if (roofY < CHUNK_H) {
    for (let lx = X0; lx <= X1; lx++) {
      for (let lz = Z0; lz <= Z1; lz++) {
        chunk.setBlockLocal(lx, roofY, lz, roofMat);
      }
    }
  }

  // 入口：在 (X0+5, GROUND_LEVEL+1) 砌一扇"门"（清掉一格墙）
  // 选朝 -Z 方向开门（即 lz = Z0 处的 lx = (X0+X1)/2 列）
  const doorX = Math.floor((X0 + X1) / 2);
  const doorY1 = GROUND_LEVEL + 1;
  const doorY2 = GROUND_LEVEL + 2;
  chunk.setBlockLocal(doorX, doorY1, Z0, BLOCK.AIR);
  chunk.setBlockLocal(doorX, doorY2, Z0, BLOCK.AIR);
}
