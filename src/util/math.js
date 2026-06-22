// 通用数学工具

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

// 正确的取模（支持负数）：mod(-1, 16) === 15
export function mod(a, n) {
  return ((a % n) + n) % n;
}

// 取整除法（向下取整，支持负数）：div(-1, 16) === -1
export function div(a, n) {
  return Math.floor(a / n);
}

// 基于种子的确定性伪随机数生成器（mulberry32）
export function makeRng(seed) {
  let s = seed | 0;
  return function () {
    s = (s + 0x6D2B79F5) | 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 基于二维坐标 + 种子的稳定噪声（不依赖 RNG 状态）
export function hash2(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}
