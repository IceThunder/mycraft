// 区块：16x64x16 体素 + 关联 mesh + dirty 标志
import { CHUNK_W, CHUNK_H, CHUNK_D } from '../config/constants.js';
import { BLOCK } from '../blocks/blockId.js';

export class Chunk {
  constructor(cx, cz) {
    this.cx = cx;
    this.cz = cz;
    this.wx = cx * CHUNK_W;    // 世界坐标原点
    this.wz = cz * CHUNK_D;
    this.blocks = new Uint8Array(CHUNK_W * CHUNK_H * CHUNK_D);
    // 不透明 mesh + 透明 mesh（分两个以便正确深度排序）
    this.meshOpaque = null;
    this.meshTransparent = null;
    this.dirty = true;          // 需要重建 mesh
    this.generated = false;     // 是否已生成体素数据
  }

  static idx(x, y, z) {
    return x + z * CHUNK_W + y * CHUNK_W * CHUNK_D;
  }

  getBlockLocal(x, y, z) {
    if (x < 0 || x >= CHUNK_W || y < 0 || y >= CHUNK_H || z < 0 || z >= CHUNK_D) {
      return BLOCK.AIR;
    }
    return this.blocks[Chunk.idx(x, y, z)];
  }

  setBlockLocal(x, y, z, id) {
    if (x < 0 || x >= CHUNK_W || y < 0 || y >= CHUNK_H || z < 0 || z >= CHUNK_D) return;
    this.blocks[Chunk.idx(x, y, z)] = id;
    this.dirty = true;
  }

  // 取得本列地表 Y（最高的非空气方块的 y）；没有则返回 -1
  getColumnTop(x, z) {
    for (let y = CHUNK_H - 1; y >= 0; y--) {
      if (this.blocks[Chunk.idx(x, y, z)] !== BLOCK.AIR) return y;
    }
    return -1;
  }
}
