// ag-psd 在 Node 环境下的共享初始化与图层合成工具。
// 仅读取/合成 imageData，不依赖真实 canvas，使用轻量桩对象即可。
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const agPsd = require('ag-psd');

agPsd.initializeCanvas(
  (width, height) => ({
    width,
    height,
    getContext: () => ({
      putImageData() {},
      drawImage() {},
      createImageData: (...args) => createImageDataStub(...args),
      getImageData: (x, y, w, h) => createImageDataStub(w, h),
    }),
  }),
  (...args) => createImageDataStub(...args),
);

function createImageDataStub(...args) {
  if (args.length === 3) {
    const [data, width, height] = args;
    return { width, height, data };
  }
  const [width, height] = args;
  return { width, height, data: new Uint8ClampedArray(width * height * 4) };
}

export const { readPsd } = agPsd;

// ag-psd 不同版本下 opacity 可能是 0~1 或 0~255，统一归一化到 0~1。
function normalizeOpacity(value) {
  if (value === undefined || value === null) return 1;
  return value > 1 ? value / 255 : value;
}

// 将图层（可能包含子图层组）按原位置合成到全画布尺寸的 RGBA 数组上。
export function compositeLayerToCanvas(layer, canvasWidth, canvasHeight, applyOpacity = true) {
  const output = new Uint8ClampedArray(canvasWidth * canvasHeight * 4);
  const baseOpacity = applyOpacity ? normalizeOpacity(layer.opacity) : 1;
  if (layer.hidden || baseOpacity <= 0) return output;

  function draw(layerNode, inheritedOpacity) {
    if (layerNode.hidden) return;
    const opacity = inheritedOpacity * normalizeOpacity(layerNode.opacity);
    if (opacity <= 0) return;

    if (layerNode.children) {
      layerNode.children.forEach((child) => draw(child, opacity));
      return;
    }
    const imageData = layerNode.imageData;
    if (!imageData) return;
    const source = imageData.data ?? imageData;

    const width = layerNode.right - layerNode.left;
    const height = layerNode.bottom - layerNode.top;
    for (let row = 0; row < height; row += 1) {
      const targetY = layerNode.top + row;
      if (targetY < 0 || targetY >= canvasHeight) continue;
      for (let col = 0; col < width; col += 1) {
        const targetX = layerNode.left + col;
        if (targetX < 0 || targetX >= canvasWidth) continue;
        const sourceIndex = (row * width + col) * 4;
        const alpha = source[sourceIndex + 3] * opacity;
        if (alpha <= 0) continue;
        const targetIndex = (targetY * canvasWidth + targetX) * 4;
        const blend = alpha / 255;
        const inverse = 1 - blend;
        output[targetIndex] = source[sourceIndex] * blend + output[targetIndex] * inverse;
        output[targetIndex + 1] = source[sourceIndex + 1] * blend + output[targetIndex + 1] * inverse;
        output[targetIndex + 2] = source[sourceIndex + 2] * blend + output[targetIndex + 2] * inverse;
        output[targetIndex + 3] = alpha + output[targetIndex + 3] * inverse;
      }
    }
  }

  draw(layer, 1);
  return output;
}
