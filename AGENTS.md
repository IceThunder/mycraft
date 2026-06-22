# mycraft — 项目说明（Claude Code）

一个原生 HTML + Three.js 写的 Minecraft 风格 3D 建造游戏。**零构建**——所有依赖通过 CDN importmap 加载，没有 `package.json` / `node_modules`。

## 启动方式

```bash
# 在项目根目录起一个本地 HTTP 服务器（必需，不能 file:// 加载）
python3 -m http.server 8000
# 浏览器打开 http://localhost:8000/
```

## 技术栈

- 原生 ES Modules（`<script type="module">`）
- `importmap` 指向 esm.sh 上的 `three@0.160.0` 与 `simplex-noise@4.0.3`
- 无 TypeScript / 无 Vite / 无 npm 安装步骤

## 目录约定

```
src/
├── main.js              # 唯一入口
├── config/              # 常量（不依赖任何模块）
├── blocks/              # 方块定义、属性、纹理
├── world/               # 体素世界 / chunk / 地形生成
├── render/              # 渲染相关（atlas / mesh builder / scene 配置）
├── player/              # 玩家状态、物理、控制
├── interaction/         # raycast + 编辑（破坏/放置）
├── ui/                  # HTML/CSS 风格的 HUD / Hotbar / 菜单
└── util/                # 通用工具
```

依赖方向严格自顶向下：`main` → `world|player|interaction|ui` → `render` → `blocks` → `config|util`。新增模块时遵守此分层，避免环引用。

## 编码风格

- 中文注释（与用户其它项目一致）
- 文件名 camelCase（如 `chunkMeshBuilder.js`），导出函数也 camelCase
- 类用 PascalCase（`World`、`Chunk`、`Player`、`Hotbar`）
- 常量全大写下划线（`CHUNK_W`、`GRAVITY`）
- 内部辅助函数加前导下划线（`_loadChunk`）

## 核心设计

| 模块 | 职责 | 关键 API |
|---|---|---|
| `Chunk` | 16×64×16 体素的容器 + 关联 mesh | `getBlockLocal`, `setBlockLocal` |
| `World` | 全局 (cx,cz) → Chunk 字典 + 流式加载 | `getBlock`, `setBlock`, `streamChunks`, `rebuildDirtyMeshes` |
| `buildChunkGeometry` | 暴露面剔除 → 不透明/透明两个 BufferGeometry | 输入 (chunk, world) |
| `Player` + `physicsStep` | AABB 玩家 + 重力 + 分轴碰撞 | 每帧调用 |
| `Controls` | 键盘 + PointerLockControls，输出期望水平速度 | `applyInputs(camera)` |
| `Editor` | 鼠标左/右键 → raycast → world.setBlock | 自动绑定 mousedown |

## 修改时常见操作

| 想做什么 | 改哪里 |
|---|---|
| 加新方块 | `blocks/blockId.js` 加枚举 + `blocks/blockRegistry.js` 加属性 + `blocks/textures.js` 加绘制 + `render/atlas.js` 无需改 |
| 改地形参数 | `config/constants.js` 的 `TERRAIN_*` |
| 改视距 | `config/constants.js` 的 `RENDER_DISTANCE`（chunk 数） |
| 改物理参数 | `config/constants.js` 的 `GRAVITY`/`JUMP_SPEED`/`WALK_SPEED` |
| 改方块面贴图 | `blocks/blockRegistry.js` 的 `FACES_OF` 表 + `blocks/textures.js` 对应绘制函数 |

## 性能基线

- 桌面端 Chrome，视距 8 → 60 FPS 稳定
- 内存峰值 < 30 MB
- 每帧 chunk 加载/重建上限：2（在 `constants.js`）

## 未实现 / TODO

- 水方块、流体模拟
- greedy meshing 优化（视距 ≥ 12 时建议加）
- 世界持久化（IndexedDB）
- 昼夜与天空盒
- 跨 chunk 树木（当前只在 chunk 内 2..13 范围生成）
