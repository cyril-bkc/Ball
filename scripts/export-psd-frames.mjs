// 将 图片/黏黏.psd 的两个顶层图层导出为动画关键帧 PNG。
// 每帧按图层在画布中的原始位置合成并裁剪到公共包围盒，保证帧间对齐。
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { readPsd, compositeLayerToCanvas } from './psd-utils.mjs';

const require = createRequire(import.meta.url);
const { PNG } = require('pngjs');

const psdPath = new URL('../图片/黏黏.psd', import.meta.url);
const outputDir = new URL('../public/assets/niannian/', import.meta.url);
const psd = readPsd(readFileSync(psdPath), {
  useImageData: true,
  skipCompositeImageData: true,
});

// 只取像素图层（忽略空组），并按图层名排序保证关键帧顺序稳定。
const layers = (psd.children ?? []).filter((layer) => !layer.children).sort(
  (a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN', { numeric: true }),
);

if (layers.length !== 2) {
  console.error(`预期 2 个图层，实际找到 ${layers.length} 个，终止导出。`);
  process.exit(1);
}

// 计算所有图层的公共包围盒，帧间保持相对位置不变。
const bounds = layers.reduce(
  (box, layer) => ({
    left: Math.min(box.left, layer.left),
    top: Math.min(box.top, layer.top),
    right: Math.max(box.right, layer.right),
    bottom: Math.max(box.bottom, layer.bottom),
  }),
  { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity },
);
const frameWidth = bounds.right - bounds.left;
const frameHeight = bounds.bottom - bounds.top;
console.log(`公共包围盒: (${bounds.left},${bounds.top})-(${bounds.right},${bounds.bottom})，帧尺寸 ${frameWidth}x${frameHeight}`);

mkdirSync(fileURLToPath(outputDir), { recursive: true });

layers.forEach((layer, index) => {
  const fullFrame = compositeLayerToCanvas(layer, psd.width, psd.height);
  // 裁剪到公共包围盒，减少透明边距。
  const cropped = new Uint8ClampedArray(frameWidth * frameHeight * 4);
  for (let row = 0; row < frameHeight; row += 1) {
    const sourceOffset = ((bounds.top + row) * psd.width + bounds.left) * 4;
    cropped.set(fullFrame.subarray(sourceOffset, sourceOffset + frameWidth * 4), row * frameWidth * 4);
  }
  const png = new PNG({ width: frameWidth, height: frameHeight });
  png.data = Buffer.from(cropped.buffer);
  const outputPath = fileURLToPath(new URL(`niannian-frame-${index + 1}.png`, outputDir));
  writeFileSync(outputPath, PNG.sync.write(png));
  console.log(`图层 "${layer.name}" -> ${outputPath}`);
});
