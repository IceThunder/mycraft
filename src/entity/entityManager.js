// 实体管理：按已加载 chunk 按概率 spawn 动物，远离时清除
import { Animal } from './animal.js';
import { CHUNK_W, CHUNK_D, RENDER_DISTANCE, WORLD_SEED } from '../config/constants.js';
import { GROUND_LEVEL } from '../world/terrain.js';
import { chunkKey } from '../world/chunkKey.js';
import { hash2 } from '../util/math.js';

const SPAWN_RADIUS_CHUNKS = 5;            // 玩家附近多大范围尝试 spawn
const DESPAWN_DIST = (RENDER_DISTANCE + 2) * CHUNK_W;  // 距离玩家超过此值 → 销毁
const SPAWN_PROBABILITY = 0.55;           // 每个候选 chunk spawn 动物的概率
const MAX_ENTITIES = 40;                  // 全局动物上限，避免太多

export class EntityManager {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.entities = [];
    this.spawnedChunks = new Set();
  }

  update(dt, player) {
    // 1) 更新存活实体
    for (const e of this.entities) {
      if (e.alive) e.update(dt, this.world);
    }

    // 2) 距离过远 → 销毁（也允许 chunk 重 spawn）
    const dr2 = DESPAWN_DIST * DESPAWN_DIST;
    for (const e of this.entities) {
      if (!e.alive) continue;
      const dx = e.position.x - player.position.x;
      const dz = e.position.z - player.position.z;
      if (dx * dx + dz * dz > dr2) {
        // 标记其 spawn 的 chunk 可重新 spawn
        const ecx = Math.floor(e.position.x / CHUNK_W);
        const ecz = Math.floor(e.position.z / CHUNK_D);
        this.spawnedChunks.delete(chunkKey(ecx, ecz));
        e.destroy();
      }
    }
    this.entities = this.entities.filter((e) => e.alive);

    // 3) 在玩家附近尝试 spawn
    if (this.entities.length < MAX_ENTITIES) {
      this._trySpawnNearby(player);
    }
  }

  _trySpawnNearby(player) {
    const pcx = Math.floor(player.position.x / CHUNK_W);
    const pcz = Math.floor(player.position.z / CHUNK_D);
    for (let dx = -SPAWN_RADIUS_CHUNKS; dx <= SPAWN_RADIUS_CHUNKS; dx++) {
      for (let dz = -SPAWN_RADIUS_CHUNKS; dz <= SPAWN_RADIUS_CHUNKS; dz++) {
        if (this.entities.length >= MAX_ENTITIES) return;
        const cx = pcx + dx;
        const cz = pcz + dz;
        const key = chunkKey(cx, cz);
        if (this.spawnedChunks.has(key)) continue;
        // 需要 chunk 已加载（确保有地面）
        if (!this.world.chunks.has(key)) continue;
        this.spawnedChunks.add(key);
        // 按 hash 决定是否 spawn（确定性）
        if (hash2(cx, cz, WORLD_SEED + 301) > SPAWN_PROBABILITY) continue;
        // 类型 50/50
        const type = hash2(cx, cz, WORLD_SEED + 302) < 0.5 ? 'chicken' : 'cat';
        // 位置：chunk 的人行道角 (lx=1, lz=1)（在道路内侧、不卡墙）
        const spawnX = cx * CHUNK_W + 1.5;
        const spawnZ = cz * CHUNK_D + 1.5;
        this._spawnAnimal(type, spawnX, GROUND_LEVEL + 2, spawnZ);
      }
    }
  }

  _spawnAnimal(type, x, y, z) {
    const a = new Animal(this.scene, type);
    a.position.set(x, y, z);
    a.init();
    this.entities.push(a);
  }

  get count() { return this.entities.length; }
}
