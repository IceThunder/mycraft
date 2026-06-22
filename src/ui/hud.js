// 屏幕左上 HUD：FPS、坐标、当前方块、动物数
export class Hud {
  constructor() {
    this.root = document.createElement('div');
    this.root.id = 'hud';
    this.fpsEl = document.createElement('div');
    this.posEl = document.createElement('div');
    this.blockEl = document.createElement('div');
    this.entitiesEl = document.createElement('div');
    this.root.appendChild(this.fpsEl);
    this.root.appendChild(this.posEl);
    this.root.appendChild(this.blockEl);
    this.root.appendChild(this.entitiesEl);
    document.body.appendChild(this.root);
  }

  update(fps, player, hotbar, entityCount = 0) {
    this.fpsEl.textContent = `FPS: ${fps.toFixed(0)}`;
    const p = player.position;
    this.posEl.textContent = `坐标: ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`;
    this.blockEl.textContent = `方块: ${hotbar.currentBlockName}`;
    this.entitiesEl.textContent = `动物: ${entityCount}`;
  }
}
