// 开屏 / ESC 暂停菜单：点击锁定指针进入游戏
export class PauseMenu {
  constructor(controls) {
    this.controls = controls;
    this.root = this._build();
    document.body.appendChild(this.root);

    controls.onLock(() => this.hide());
    controls.onUnlock(() => this.show());

    // 点击页面任意位置（菜单可见时）即锁定
    this.root.addEventListener('click', () => controls.lock());
  }

  show() { this.root.classList.remove('hidden'); }
  hide() { this.root.classList.add('hidden'); }

  _build() {
    const root = document.createElement('div');
    root.id = 'pause-menu';
    root.innerHTML = `
      <div class="panel">
        <h1>mycraft</h1>
        <p class="sub">点击屏幕开始 / ESC 暂停</p>
        <div class="controls-list">
          <div><span class="key">W A S D</span> 移动</div>
          <div><span class="key">空格</span> 跳跃</div>
          <div><span class="key">Shift</span> 加速</div>
          <div><span class="key">鼠标左键</span> 破坏方块</div>
          <div><span class="key">鼠标右键</span> 放置方块</div>
          <div><span class="key">1 - 9 / 滚轮</span> 切换方块</div>
          <div><span class="key">V</span> 切换第一 / 第三人称</div>
          <div><span class="key">ESC</span> 暂停</div>
        </div>
        <p class="hint">点击此处开始</p>
      </div>
    `;
    return root;
  }
}
