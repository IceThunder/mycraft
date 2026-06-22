// 屏幕中心十字准星：纯 CSS 实现
export function createCrosshair() {
  const el = document.createElement('div');
  el.id = 'crosshair';
  el.innerHTML = '<div class="line h"></div><div class="line v"></div>';
  document.body.appendChild(el);
  return el;
}
