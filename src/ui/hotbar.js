// 底部 Hotbar：7 个可放置方块的快捷栏，数字键 1-7 切换，鼠标滚轮也支持
import { PLACEABLE_BLOCKS, BLOCK_NAMES } from '../blocks/blockId.js';
import { TILE_SIZE, ATLAS_COLS } from '../config/constants.js';
import { getAtlasCanvas } from '../render/atlas.js';

const SLOT_PX = 48;          // 槽位边长
const TILE_PREVIEW_PX = 32;  // 槽位内 icon 边长

export class Hotbar {
  constructor() {
    this.slots = PLACEABLE_BLOCKS;
    this.currentIndex = 0;
    this.root = this._build();
    document.body.appendChild(this.root);

    // 键盘 1-7
    window.addEventListener('keydown', (e) => {
      const n = parseInt(e.key, 10);
      if (!Number.isNaN(n) && n >= 1 && n <= this.slots.length) {
        this.setIndex(n - 1);
      }
    });
    // 滚轮切换
    window.addEventListener('wheel', (e) => {
      const dir = e.deltaY > 0 ? 1 : -1;
      const n = this.slots.length;
      this.setIndex((this.currentIndex + dir + n) % n);
    }, { passive: true });
  }

  get currentBlockId() {
    return this.slots[this.currentIndex];
  }

  setIndex(i) {
    if (i === this.currentIndex) return;
    this.currentIndex = i;
    this._updateHighlight();
  }

  // 选中方块的中文名（用于其它 UI 显示）
  get currentBlockName() {
    return BLOCK_NAMES[this.currentBlockId] ?? '?';
  }

  _build() {
    const root = document.createElement('div');
    root.id = 'hotbar';

    // 获取 atlas 的 dataURL，给每个 slot 当背景图（CSS background-position 截出 tile）
    const atlasCanvas = getAtlasCanvas();
    const atlasURL = atlasCanvas.toDataURL();

    this._slotsEls = [];
    for (let i = 0; i < this.slots.length; i++) {
      const blockId = this.slots[i];
      const tileIdx = _previewTileFor(blockId);

      const slot = document.createElement('div');
      slot.className = 'slot';
      if (i === 0) slot.classList.add('active');

      const icon = document.createElement('div');
      icon.className = 'icon';
      icon.style.backgroundImage = `url(${atlasURL})`;
      // atlas 大小为 ATLAS_COLS * TILE_SIZE
      const atlasSizePx = ATLAS_COLS * TILE_SIZE;
      // 缩放比例：把 atlas 缩放到使 TILE_SIZE 对应 TILE_PREVIEW_PX
      const scale = TILE_PREVIEW_PX / TILE_SIZE;
      icon.style.backgroundSize = `${atlasSizePx * scale}px ${atlasSizePx * scale}px`;
      const col = tileIdx % ATLAS_COLS;
      const row = Math.floor(tileIdx / ATLAS_COLS);
      icon.style.backgroundPosition = `-${col * TILE_PREVIEW_PX}px -${row * TILE_PREVIEW_PX}px`;
      slot.appendChild(icon);

      const label = document.createElement('div');
      label.className = 'label';
      label.textContent = String(i + 1);
      slot.appendChild(label);

      root.appendChild(slot);
      this._slotsEls.push(slot);
    }
    return root;
  }

  _updateHighlight() {
    for (let i = 0; i < this._slotsEls.length; i++) {
      this._slotsEls[i].classList.toggle('active', i === this.currentIndex);
    }
  }
}

// 各方块在 hotbar 中预览用的 tile（一般用 top 面或最具识别度的面）
function _previewTileFor(blockId) {
  // 与 blockRegistry / textures 中定义一致：
  // 0 grass_top, 1 grass_side, 2 dirt, 3 stone, 4 wood_top, 5 wood_side,
  // 6 leaves, 7 sand, 8 glass, 9 road, 10 concrete, 11 brick
  switch (blockId) {
    case 1: return 1;   // GRASS 用侧面更直观
    case 2: return 2;   // DIRT
    case 3: return 3;   // STONE
    case 4: return 5;   // WOOD 用侧面
    case 5: return 6;   // LEAVES
    case 6: return 7;   // SAND
    case 7: return 8;   // GLASS
    case 8: return 9;   // ROAD
    case 9: return 10;  // CONCRETE
    case 10: return 11; // BRICK
    default: return 0;
  }
}
