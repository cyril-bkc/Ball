// 探查 PSD 图层结构（名称、尺寸、位置）
import { readFileSync } from 'node:fs';
import { readPsd } from './psd-utils.mjs';

const psdPath = new URL('../图片/黏黏.psd', import.meta.url);
const buffer = readFileSync(psdPath);
const psd = readPsd(buffer, { useImageData: true, skipLayerImageData: false });

console.log('画布尺寸:', psd.width, 'x', psd.height);
console.log('顶层图层数:', psd.children ? psd.children.length : 0);

function walk(layers, depth = 0) {
  for (const layer of layers || []) {
    const pad = '  '.repeat(depth);
    const hasImage = layer.imageData ? 'yes' : 'no';
    console.log(
      `${pad}- "${layer.name}" ` +
      `类型:${layer.children ? '组' : '图层'} ` +
      `可见:${layer.hidden === true ? '否' : '是'} ` +
      `矩形:(${layer.left},${layer.top})-(${layer.right},${layer.bottom}) ` +
      `有像素:${hasImage} 透明度:${layer.opacity}`
    );
    if (layer.children) walk(layer.children, depth + 1);
  }
}

walk(psd.children);
