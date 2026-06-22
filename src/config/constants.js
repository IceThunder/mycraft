// 全局常量配置

// === 区块（Chunk）尺寸 ===
export const CHUNK_W = 16;  // X 方向方块数
export const CHUNK_H = 64;  // Y 方向方块数（高度）
export const CHUNK_D = 16;  // Z 方向方块数

// === 世界生成 ===
export const SEA_LEVEL = 32;          // 海平面高度（低于此高度的地表为沙）
export const TERRAIN_BASE = 32;       // 噪声地形基准高度
export const TERRAIN_AMP_LOW = 16;    // 低频噪声振幅（大尺度起伏）
export const TERRAIN_AMP_HIGH = 3;    // 高频噪声振幅（表面细节）
export const TERRAIN_FREQ_LOW = 0.01; // 低频噪声频率
export const TERRAIN_FREQ_HIGH = 0.05;// 高频噪声频率
export const TREE_PROBABILITY = 0.005;// 每个地表格生成树的概率
export const WORLD_SEED = 1337;       // 世界种子

// === 渲染 ===
export const RENDER_DISTANCE = 8;     // 渲染半径（chunk 数）
export const MAX_CHUNK_LOAD_PER_FRAME = 2;  // 每帧最多加载 chunk 数
export const MAX_MESH_REBUILD_PER_FRAME = 2;// 每帧最多重建 mesh 数
export const FOG_NEAR_RATIO = 0.6;    // 雾近端 = 视距 * 此比例
export const SKY_COLOR = 0x88c5ff;    // 天空色

// === 物理 ===
export const GRAVITY = -28;           // 重力加速度 (m/s²)
export const JUMP_SPEED = 9;          // 跳跃初速度 (m/s)
export const TERMINAL_VELOCITY = -50; // 终端下落速度 (m/s)
export const WALK_SPEED = 4.5;        // 走路速度 (m/s)
export const RUN_SPEED = 7;           // 跑步（按 Shift）速度 (m/s)

// === 玩家碰撞盒 ===
export const PLAYER_HALF_X = 0.3;     // X 半宽
export const PLAYER_HEIGHT = 1.8;     // 整体高度
export const PLAYER_HALF_Z = 0.3;     // Z 半宽
export const EYE_HEIGHT = 1.62;       // 眼睛相对脚底高度

// === 交互 ===
export const REACH_DISTANCE = 6;      // 玩家伸手距离（raycast far）

// === 纹理 atlas ===
export const ATLAS_SIZE = 128;        // atlas 总边长（像素）
export const TILE_SIZE = 16;          // 单 tile 边长（像素）
export const ATLAS_COLS = ATLAS_SIZE / TILE_SIZE; // 每行 tile 数 = 8
