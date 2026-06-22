// 方块类型枚举：id 范围 0-255（Uint8Array 存储）

export const BLOCK = Object.freeze({
  AIR:      0,
  GRASS:    1,
  DIRT:     2,
  STONE:    3,
  WOOD:     4,
  LEAVES:   5,
  SAND:     6,
  GLASS:    7,
  ROAD:     8,   // 沥青路面（深灰 + 黄色虚线）
  CONCRETE: 9,   // 混凝土（浅灰，用于建筑外墙 / 人行道）
  BRICK:    10,  // 红砖（建筑外墙另一种风格）
});

// 可供玩家放置的方块（hotbar 顺序，按数字键 1-9 对应）
export const PLACEABLE_BLOCKS = [
  BLOCK.CONCRETE,
  BLOCK.BRICK,
  BLOCK.GLASS,
  BLOCK.ROAD,
  BLOCK.STONE,
  BLOCK.WOOD,
  BLOCK.GRASS,
  BLOCK.LEAVES,
  BLOCK.SAND,
];

// 方块中文名（用于 hotbar 显示）
export const BLOCK_NAMES = {
  [BLOCK.AIR]:      '空气',
  [BLOCK.GRASS]:    '草地',
  [BLOCK.DIRT]:     '泥土',
  [BLOCK.STONE]:    '石头',
  [BLOCK.WOOD]:     '木头',
  [BLOCK.LEAVES]:   '树叶',
  [BLOCK.SAND]:     '沙子',
  [BLOCK.GLASS]:    '玻璃',
  [BLOCK.ROAD]:     '沥青',
  [BLOCK.CONCRETE]: '混凝土',
  [BLOCK.BRICK]:    '红砖',
};
