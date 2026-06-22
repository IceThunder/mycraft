// 简易 FPS 计数器（滑动窗口）

export class FpsCounter {
  constructor(windowSize = 60) {
    this.windowSize = windowSize;
    this.samples = [];
    this.fps = 0;
  }

  // 每帧调用，传入帧间隔 (秒)
  tick(dt) {
    if (dt <= 0) return;
    this.samples.push(1 / dt);
    if (this.samples.length > this.windowSize) {
      this.samples.shift();
    }
    let sum = 0;
    for (const s of this.samples) sum += s;
    this.fps = sum / this.samples.length;
  }
}
