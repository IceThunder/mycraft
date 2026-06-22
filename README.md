# mycraft

一个用原生 HTML + Three.js 写的 Minecraft 风格 3D 体素建造游戏。**零构建步骤**——双击 `index.html`（配合本地 HTTP 服务器）即可游玩。

## 特性

- ✅ **无构建依赖**：原生 ES Modules + CDN importmap，不需要 `npm install`
- ✅ **无限地形**：基于 simplex-noise 的高度图，区块按需流式加载
- ✅ **8 种方块**：草地 / 泥土 / 石头 / 木头 / 树叶 / 沙子 / 玻璃 + 空气
- ✅ **完整物理**：AABB 分轴碰撞、重力、跳跃，不能穿墙
- ✅ **暴露面剔除**：每个 chunk 只生成可见面，单 chunk 一个 draw call
- ✅ **交互**：左键破坏、右键放置、数字键 / 滚轮切换方块
- ✅ **程序化纹理**：所有方块纹理由 Canvas 2D 在运行时生成

## 启动

由于使用 ES Modules，必须通过 HTTP 服务器加载（不能直接 `file://`）。

任选一种本地服务器启动：

```bash
# 方式 1: Python（macOS / Linux 内置）
cd /path/to/mycraft
python3 -m http.server 8000

# 方式 2: Node.js（需先 npm install -g http-server）
http-server -p 8000

# 方式 3: VS Code 的 Live Server 扩展
```

然后浏览器打开 `http://localhost:8000/` 即可。

## 操作

| 键位 | 动作 |
|---|---|
| `W` / `A` / `S` / `D` | 移动 |
| `空格` | 跳跃 |
| `Shift` | 加速（跑） |
| `鼠标左键` | 破坏方块 |
| `鼠标右键` | 放置方块 |
| `1` ~ `7` 或 滚轮 | 切换 Hotbar 选中方块 |
| `ESC` | 暂停 / 释放鼠标 |

## 浏览器要求

- Chrome / Edge / Firefox 现代版本
- Safari 16.4 及以上（需要 `importmap` 支持）
- 必须支持 WebGL2 与 Pointer Lock API

## 项目结构

```
mycraft/
├── index.html                 # 入口 + importmap + UI CSS
├── README.md                  # 本文件
├── CLAUDE.md                  # 项目说明（Claude Code 用）
├── AGENTS.md                  # 同 CLAUDE.md
└── src/
    ├── main.js                # 主循环组装
    ├── config/constants.js    # 全局常量
    ├── blocks/
    │   ├── blockId.js         # 方块枚举 + 中文名
    │   ├── blockRegistry.js   # 属性表（固体/透明/面 tile）
    │   └── textures.js        # 程序化纹理生成
    ├── world/
    │   ├── world.js           # chunk 流式加载管理器
    │   ├── chunk.js           # Uint8Array 体素 + mesh
    │   ├── chunkKey.js        # 坐标键工具
    │   └── terrain.js         # simplex-noise 地形 + 树木
    ├── render/
    │   ├── atlas.js           # atlas Canvas / Texture / UV
    │   ├── chunkMeshBuilder.js# 暴露面剔除 → BufferGeometry
    │   └── sceneSetup.js      # renderer/scene/camera/灯光/fog
    ├── player/
    │   ├── player.js          # 玩家状态
    │   ├── physics.js         # 重力 + AABB 分轴碰撞
    │   └── controls.js        # 键盘 + PointerLockControls
    ├── interaction/
    │   ├── raycast.js         # 屏幕中心 raycast
    │   └── editor.js          # 破坏/放置 逻辑
    ├── ui/
    │   ├── hotbar.js          # 底部 7 槽 Hotbar
    │   ├── crosshair.js       # 十字准星
    │   ├── hud.js             # FPS / 坐标 / 当前方块
    │   └── pauseMenu.js       # 开屏/暂停菜单
    └── util/
        ├── math.js            # clamp/lerp/mod/div/hash2/mulberry32
        └── perf.js            # FPS 计数器
```

## 关键技术决策

### 渲染：暴露面剔除而非 greedy meshing

每个 chunk 一个合并 `BufferGeometry`。遍历 16×64×16 体素时，只在"邻居是空气或异类透明方块"时生成该面顶点。视距 8 chunk 内可稳定 60 FPS。

后续可升级为 greedy meshing 进一步减少顶点数 50% 以上。

### 存储：Uint8Array

单 chunk 16 KB 体素数据，索引 `x + z*W + y*W*D`（Y 在最外层让同 Y 切片在内存中连续）。

### 物理：分轴 AABB

每帧依次尝试 X、Z、Y 方向移动；某轴碰撞就回退并把该轴速度归零。简单且稳定，速度 < 30 m/s 时不会穿墙。

### 跨 chunk 邻居查询

构建 mesh 时遇到 chunk 边界，通过 `world.getBlock` 查询邻居 chunk；若邻居未加载，视为空气（会有多余面，但邻居加载后会触发自身重建）。

## 已知限制

- 视距外世界状态不持久化（关闭页面就消失）
- 无水方块、无昼夜、无生物
- 跨 chunk 的树木可能被截断（生成时只在内圈 2..13 放置以规避）
- 玻璃透明排序在密集多层时可能有 z-fighting

## License

MIT
