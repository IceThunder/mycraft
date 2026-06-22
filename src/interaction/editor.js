// 方块编辑：左键破坏、右键放置；右键放置前校验不与玩家 AABB 冲突
import {
  PLAYER_HALF_X, PLAYER_HEIGHT, PLAYER_HALF_Z,
} from '../config/constants.js';
import { BLOCK } from '../blocks/blockId.js';
import { pickBlock } from './raycast.js';

export class Editor {
  constructor(camera, world, player, controls, hotbar) {
    this.camera = camera;
    this.world = world;
    this.player = player;
    this.controls = controls;
    this.hotbar = hotbar;

    // 监听鼠标
    window.addEventListener('mousedown', (e) => this._onMouseDown(e));
    // 阻止右键菜单
    window.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _onMouseDown(e) {
    if (!this.controls.isLocked) return;
    const meshes = this.world.getAllChunkMeshes();
    if (meshes.length === 0) return;

    if (e.button === 0) {
      // 左键：破坏
      this.tryBreak(meshes);
    } else if (e.button === 2) {
      // 右键：放置
      this.tryPlace(meshes);
    }
  }

  tryBreak(meshes) {
    const pick = pickBlock(this.camera, meshes);
    if (!pick) return;
    this.world.setBlock(pick.blockPos.x, pick.blockPos.y, pick.blockPos.z, BLOCK.AIR);
  }

  tryPlace(meshes) {
    const pick = pickBlock(this.camera, meshes);
    if (!pick) return;
    const { x, y, z } = pick.placePos;
    // 范围检查：不超出世界高度
    if (y < 0 || y >= 64) return;
    // 已有非空气方块不覆盖
    if (this.world.getBlock(x, y, z) !== BLOCK.AIR) return;
    // 与玩家 AABB 不冲突
    if (intersectsPlayer(this.player, x, y, z)) return;

    const blockId = this.hotbar.currentBlockId;
    this.world.setBlock(x, y, z, blockId);
  }
}

// 方块格子 (x, y, z) 是否与玩家 AABB 相交
function intersectsPlayer(player, x, y, z) {
  const px0 = player.position.x - PLAYER_HALF_X;
  const px1 = player.position.x + PLAYER_HALF_X;
  const py0 = player.position.y;
  const py1 = player.position.y + PLAYER_HEIGHT;
  const pz0 = player.position.z - PLAYER_HALF_Z;
  const pz1 = player.position.z + PLAYER_HALF_Z;

  return px0 < x + 1 && px1 > x
      && py0 < y + 1 && py1 > y
      && pz0 < z + 1 && pz1 > z;
}
