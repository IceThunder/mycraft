// 物理：重力 + 分轴 AABB 碰撞 + 接地检测
import {
  GRAVITY, TERMINAL_VELOCITY,
  PLAYER_HALF_X, PLAYER_HEIGHT, PLAYER_HALF_Z,
} from '../config/constants.js';
import { isSolid } from '../blocks/blockRegistry.js';

// 测试玩家在某假设位置时是否与任何固体方块相交
function collidesAt(px, py, pz, world) {
  // 取 AABB 覆盖的整数格子范围 [x0, x1] × [y0, y1] × [z0, z1]
  const x0 = Math.floor(px - PLAYER_HALF_X);
  const x1 = Math.ceil(px + PLAYER_HALF_X) - 1;
  const y0 = Math.floor(py);
  const y1 = Math.ceil(py + PLAYER_HEIGHT) - 1;
  const z0 = Math.floor(pz - PLAYER_HALF_Z);
  const z1 = Math.ceil(pz + PLAYER_HALF_Z) - 1;

  for (let x = x0; x <= x1; x++) {
    for (let y = y0; y <= y1; y++) {
      for (let z = z0; z <= z1; z++) {
        if (isSolid(world.getBlock(x, y, z))) return true;
      }
    }
  }
  return false;
}

// 主物理步进：dt 已被夹紧（≤ 0.05）
export function physicsStep(player, dt, world) {
  // 1) 应用重力
  player.velocity.y += GRAVITY * dt;
  if (player.velocity.y < TERMINAL_VELOCITY) {
    player.velocity.y = TERMINAL_VELOCITY;
  }

  // 2) 把水平期望速度写入实际速度
  player.velocity.x = player.wishVelX;
  player.velocity.z = player.wishVelZ;

  // 3) 分轴移动 + 碰撞
  // X 轴
  if (player.velocity.x !== 0) {
    const dx = player.velocity.x * dt;
    const newX = player.position.x + dx;
    if (!collidesAt(newX, player.position.y, player.position.z, world)) {
      player.position.x = newX;
    } else {
      player.velocity.x = 0;
    }
  }
  // Z 轴
  if (player.velocity.z !== 0) {
    const dz = player.velocity.z * dt;
    const newZ = player.position.z + dz;
    if (!collidesAt(player.position.x, player.position.y, newZ, world)) {
      player.position.z = newZ;
    } else {
      player.velocity.z = 0;
    }
  }
  // Y 轴
  if (player.velocity.y !== 0) {
    const dy = player.velocity.y * dt;
    const newY = player.position.y + dy;
    if (!collidesAt(player.position.x, newY, player.position.z, world)) {
      player.position.y = newY;
    } else {
      // 撞顶/撞地
      player.velocity.y = 0;
    }
  }

  // 4) 接地检测（脚下 0.05 试探）
  player.onGround = collidesAt(player.position.x, player.position.y - 0.05, player.position.z, world);
}
